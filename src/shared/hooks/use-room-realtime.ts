"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getAvatarUrl, type AvatarStyle } from "@/shared/lib/avatar";
import {
  ChannelStatus,
  TransportKind,
  computeRoomSeats,
  createRoomChannel,
  findSeatedOpponent,
  getOrCreateClientId,
  getTransportKind,
  renewClientId,
  type RoomChannel,
} from "@/shared/lib/realtime";
import { useAppStore } from "@/shared/store/app.store";
import {
  PlayerRole,
  type PlayerPresence,
  type PlayerProfile,
  type RealtimeEvent,
  type RealtimeEventLike,
} from "@/shared/types";
import { clearRoomRole } from "@/shared/utils/room-role";

interface UseRoomRealtimeOptions<
  TEvent extends RealtimeEventLike = RealtimeEvent,
> {
  roomCode: string;
  myRole: PlayerRole;
  profile?: PlayerProfile;
  isInMatch?: boolean;
  onRoleAssigned?: (assignedRole: PlayerRole) => void;
  onEventReceived?: (event: TEvent) => void;
}

const OPPONENT_OFFLINE_GRACE_MS = 4000;

export function useRoomRealtime<
  TEvent extends RealtimeEventLike = RealtimeEvent,
>({
  roomCode,
  myRole,
  profile,
  isInMatch = false,
  onRoleAssigned,
  onEventReceived,
}: UseRoomRealtimeOptions<TEvent>) {
  const [peers, setPeers] = useState<PlayerPresence[]>([]);
  const [transportKind] = useState<TransportKind>(() => getTransportKind());
  const [channelStatus, setChannelStatus] = useState<ChannelStatus>(() =>
    transportKind === TransportKind.NONE
      ? ChannelStatus.CLOSED
      : ChannelStatus.CONNECTING,
  );
  const [clientId, setClientId] = useState(() => getOrCreateClientId());

  const channelRef = useRef<RoomChannel<TEvent> | null>(null);
  const eventHandlerRef = useRef(onEventReceived);
  const onRoleAssignedRef = useRef(onRoleAssigned);
  const profileRef = useRef(profile);
  const myRoleRef = useRef(myRole);
  const requestedRoleRef = useRef<PlayerRole>(myRole);
  const lastSentRoleRef = useRef<PlayerRole>(myRole);
  const isInMatchRef = useRef(isInMatch);
  const seatedOpponentIdRef = useRef<string | undefined>(undefined);
  const disconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    myRoleRef.current = myRole;
  }, [myRole]);

  useEffect(() => {
    profileRef.current = profile;
    channelRef.current?.updatePresence({
      name: profile?.name,
      avatarSeed: profile?.avatarSeed,
      avatarStyle: profile?.avatarStyle,
    });
  }, [profile]);

  useEffect(() => {
    eventHandlerRef.current = onEventReceived;
  }, [onEventReceived]);

  useEffect(() => {
    onRoleAssignedRef.current = onRoleAssigned;
  }, [onRoleAssigned]);

  const seats = useMemo(() => computeRoomSeats(peers), [peers]);

  const opponentPresence = useMemo(
    () => findSeatedOpponent(peers, seats, clientId),
    [peers, seats, clientId],
  );

  useEffect(() => {
    isInMatchRef.current = isInMatch;
    if (isInMatch) {
      if (opponentPresence) {
        seatedOpponentIdRef.current = opponentPresence.id;
      }
    } else {
      seatedOpponentIdRef.current = undefined;
    }
    channelRef.current?.updatePresence({
      inMatch: isInMatch,
      opponentId: isInMatch ? seatedOpponentIdRef.current : undefined,
    });
  }, [isInMatch, opponentPresence]);

  const [isOpponentOnline, setIsOpponentOnline] = useState(false);

  useEffect(() => {
    return () => {
      if (disconnectTimerRef.current) {
        clearTimeout(disconnectTimerRef.current);
        disconnectTimerRef.current = null;
      }
    };
  }, []);

  const expectedOpponentRole: PlayerRole =
    myRole === PlayerRole.HOST ? PlayerRole.GUEST : PlayerRole.HOST;

  const opponentProfile = useMemo(() => {
    if (!opponentPresence) return null;
    const seed = opponentPresence.avatarSeed || opponentPresence.id;
    const style =
      (opponentPresence.avatarStyle as AvatarStyle) || "bottts-neutral";
    const opponentRole =
      seats.roles.get(opponentPresence.id) ?? expectedOpponentRole;
    return {
      name: opponentPresence.name || `Player ${opponentRole}`,
      avatarUrl: getAvatarUrl(style, seed),
      role: opponentRole,
    };
  }, [opponentPresence, seats, expectedOpponentRole]);

  useEffect(() => {
    if (!roomCode) return;

    let active = true;
    const store = useAppStore.getState();
    store.setTransportKind(transportKind);

    const channel = createRoomChannel<TEvent>(roomCode, {
      onPeers: (nextPeers) => {
        if (!active) return;
        setPeers(nextPeers);
        const nextSeats = computeRoomSeats(nextPeers);
        const nextOpponent = findSeatedOpponent(nextPeers, nextSeats, clientId);
        if (nextOpponent) {
          if (disconnectTimerRef.current) {
            clearTimeout(disconnectTimerRef.current);
            disconnectTimerRef.current = null;
          }
          setIsOpponentOnline(true);
        } else if (!disconnectTimerRef.current) {
          disconnectTimerRef.current = setTimeout(() => {
            setIsOpponentOnline(false);
            disconnectTimerRef.current = null;
          }, OPPONENT_OFFLINE_GRACE_MS);
        }

        const assignedRole = nextSeats.roles.get(clientId);
        if (!assignedRole) return;

        if (assignedRole !== myRoleRef.current) {
          onRoleAssignedRef.current?.(assignedRole);
        }
        // Keep a waiting visitor's requested player role in presence so a
        // free seat reaches them; only update presence when seated.
        if (
          assignedRole !== PlayerRole.SPECTATOR &&
          assignedRole !== lastSentRoleRef.current
        ) {
          requestedRoleRef.current = assignedRole;
          lastSentRoleRef.current = assignedRole;
          channel.updatePresence({ role: assignedRole });
        }
      },
      onEvent: (event) => {
        if (!active) return;
        eventHandlerRef.current?.(event);
      },
      onStatus: (status) => {
        if (!active) return;
        setChannelStatus(status);
        useAppStore.getState().setChannelStatus(status);
      },
      onClientIdTaken: () => {
        if (!active) return;
        active = false;
        channel.leave();
        channelRef.current = null;
        clearRoomRole(roomCode);
        const nextClientId = renewClientId();
        setClientId(nextClientId);
      },
    });

    channelRef.current = channel;
    lastSentRoleRef.current = requestedRoleRef.current;

    channel.join({
      id: clientId,
      role: requestedRoleRef.current,
      joinedAt: Date.now(),
      name: profileRef.current?.name,
      avatarSeed: profileRef.current?.avatarSeed,
      avatarStyle: profileRef.current?.avatarStyle,
      inMatch: isInMatchRef.current,
      opponentId: isInMatchRef.current
        ? seatedOpponentIdRef.current
        : undefined,
    });

    return () => {
      active = false;
      channel.leave();
      if (channelRef.current === channel) {
        channelRef.current = null;
      }
      useAppStore.getState().setChannelStatus(null);
    };
  }, [roomCode, clientId, transportKind]);

  const sendEvent = useCallback(async (event: TEvent): Promise<boolean> => {
    if (!channelRef.current) return false;
    return channelRef.current.send(event);
  }, []);

  return {
    peers,
    isOpponentOnline,
    opponentProfile,
    isChannelReady: channelStatus === ChannelStatus.READY,
    sendEvent,
    isSupabaseConfigured: transportKind === TransportKind.SUPABASE,
    expectedOpponentRole,
    transportKind,
    channelStatus,
  };
}
