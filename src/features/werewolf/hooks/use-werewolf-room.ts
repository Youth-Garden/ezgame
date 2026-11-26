"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabaseClient, isSupabaseConfigured } from "@/shared/lib/supabase";
import { getAvatarUrl, type AvatarStyle } from "@/shared/lib/avatar";
import {
  PlayerRole,
  RealtimeEventType,
  type PlayerPresence,
  type PlayerProfile,
  type RealtimeEvent,
} from "@/shared/types";
import { usePlayerProfile } from "@/shared/hooks/use-player-profile";
import { ApiRouteEnum } from "@/shared/constants/routes";
import { GameType } from "@/shared/types/room";
import { DEFAULT_WEREWOLF_CONFIG } from "../config/werewolf-config";
import {
  applyWerewolfAction,
  createSeededRng,
  createWerewolfMatch,
  deriveWerewolfRoles,
  evaluateWerewolfWin,
  getRoleFaction,
  resolveDayVote,
  skipCurrentPhase,
} from "../utils/werewolf-rules";
import {
  WerewolfActionType,
  WerewolfPhase,
  WerewolfRole,
  WerewolfSeerResult,
  type WerewolfMatchState,
  type WerewolfPlayerInput,
  type WerewolfPlayerState,
  type WerewolfPublicState,
} from "../types";

export interface WerewolfRoomPlayer {
  id: string;
  name: string;
  avatarUrl: string;
  avatarSeed: string;
  avatarStyle: AvatarStyle;
  joinedAt: number;
}

interface WerewolfDeal {
  seed: number;
  playerIds: string[];
}

const LEAVE_GRACE_MS = 10000;

function getOrCreateClientId(): string {
  if (typeof window === "undefined") return "client_ssr";
  let id = window.sessionStorage.getItem("client_id");
  if (!id) {
    id = `client_${Math.random().toString(36).substring(2, 9)}`;
    window.sessionStorage.setItem("client_id", id);
  }
  return id;
}

function toPublicState(state: WerewolfMatchState): WerewolfPublicState {
  return {
    phase: state.phase,
    round: state.round,
    players: state.players.map((player) => ({
      id: player.id,
      name: player.name,
      avatarUrl: player.avatarUrl,
      isAlive: player.isAlive,
      votedTargetId: player.votedTargetId,
    })),
    lastNightEliminatedId: state.lastNightEliminatedId,
    lastDayEliminatedId: state.lastDayEliminatedId,
    winnerFaction: state.winnerFaction,
    winReason: state.winReason,
    logs: state.logs,
    pendingHunterShot: state.pendingHunterShot,
  };
}

function timeoutForPhase(
  phase: WerewolfPhase,
  nightSeconds: number,
  daySeconds: number,
): number | null {
  if (
    phase === WerewolfPhase.NIGHT_DOCTOR ||
    phase === WerewolfPhase.NIGHT_WEREWOLF ||
    phase === WerewolfPhase.NIGHT_SEER ||
    phase === WerewolfPhase.HUNTER_SHOT
  ) {
    return nightSeconds;
  }
  if (phase === WerewolfPhase.DAY_DAWN) {
    return 8;
  }
  if (phase === WerewolfPhase.DAY_VOTE) {
    return daySeconds;
  }
  return null;
}

function phaseActorMissing(state: WerewolfMatchState): boolean {
  if (state.phase === WerewolfPhase.NIGHT_DOCTOR) {
    return !state.players.some(
      (player) => player.isAlive && player.role === WerewolfRole.DOCTOR,
    );
  }
  if (state.phase === WerewolfPhase.NIGHT_WEREWOLF) {
    return !state.players.some(
      (player) => player.isAlive && player.role === WerewolfRole.WEREWOLF,
    );
  }
  if (state.phase === WerewolfPhase.NIGHT_SEER) {
    return !state.players.some(
      (player) => player.isAlive && player.role === WerewolfRole.SEER,
    );
  }
  return false;
}

function buildRoster(
  playerIds: string[],
  peers: PlayerPresence[],
  profile: PlayerProfile | null,
): WerewolfPlayerInput[] {
  return playerIds.map((id) => {
    const peer = peers.find((item) => item.id === id);
    if (peer) {
      const style = (peer.avatarStyle as AvatarStyle) || "bottts-neutral";
      return {
        id,
        name: peer.name || "Player",
        avatarUrl: getAvatarUrl(style, peer.avatarSeed || id),
        isBot: false,
      };
    }
    if (profile && profile.id === id) {
      return {
        id,
        name: profile.name,
        avatarUrl: profile.avatarUrl,
        isBot: false,
      };
    }
    return { id, name: "Player", avatarUrl: "/logo.png", isBot: false };
  });
}

export interface WerewolfRoomConfig {
  playerCount?: number;
  nightActionTimeoutSeconds?: number;
  dayVoteTimeoutSeconds?: number;
}

export function useWerewolfRoom({ roomCode }: { roomCode: string }) {
  const { profile } = usePlayerProfile();
  const [clientId] = useState(() => getOrCreateClientId());
  const [isConfigured] = useState(() => isSupabaseConfigured());
  const [peers, setPeers] = useState<PlayerPresence[]>([]);
  const [isChannelReady, setIsChannelReady] = useState(false);
  const [deal, setDeal] = useState<WerewolfDeal | null>(null);
  const [publicState, setPublicState] = useState<WerewolfPublicState | null>(
    null,
  );
  const [hostState, setHostState] = useState<WerewolfMatchState | null>(null);
  const [phaseDeadline, setPhaseDeadline] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [lastSeerResult, setLastSeerResult] =
    useState<WerewolfSeerResult | null>(null);
  const [lastErrorCode, setLastErrorCode] = useState<string | null>(null);
  const [roomConfig, setRoomConfig] = useState<WerewolfRoomConfig | null>(null);
  const [roomErrorCode, setRoomErrorCode] = useState<
    "roomNotFound" | "roomNotWerewolf" | "roomUnverified" | null
  >(null);

  // The room config (player count, phase timeouts) lives on the server;
  // fetch it here so callers only need the room code.
  useEffect(() => {
    if (!roomCode) return;
    let cancelled = false;
    fetch(ApiRouteEnum.ROOMS + "?code=" + roomCode)
      .then((res) => res.json().catch(() => ({})))
      .then((data) => {
        if (cancelled) return;
        if (!data?.success || !data?.room) {
          setRoomErrorCode("roomNotFound");
        } else if (data.room.gameType !== GameType.WEREWOLF) {
          setRoomErrorCode("roomNotWerewolf");
        } else {
          setRoomErrorCode(null);
        }
        if (data?.room?.config) {
          setRoomConfig(data.room.config);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRoomErrorCode("roomUnverified");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [roomCode]);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const hostStateRef = useRef<WerewolfMatchState | null>(null);
  const dealRef = useRef<WerewolfDeal | null>(null);
  const peersRef = useRef<PlayerPresence[]>([]);
  const profileRef = useRef<PlayerProfile | null>(null);
  const clientIdRef = useRef(clientId);
  const phaseTimerRef = useRef<NodeJS.Timeout | null>(null);
  const leaveTimersRef = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const lastMergedStateRef = useRef<WerewolfMatchState | null>(null);
  const phaseDeadlineRef = useRef<number | null>(null);
  const handleRealtimeEventRef = useRef<(event: RealtimeEvent) => void>(
    () => {},
  );
  const markPlayerOutRef = useRef<(playerId: string) => void>(() => {});
  const broadcastHostStateRef = useRef<() => void>(() => {});
  const handlePhaseTimeoutRef = useRef<() => void>(() => {});

  useEffect(() => {
    peersRef.current = peers;
  }, [peers]);

  useEffect(() => {
    profileRef.current = profile ?? null;
  }, [profile]);

  useEffect(() => {
    phaseDeadlineRef.current = phaseDeadline;
  }, [phaseDeadline]);

  const timeoutsRef = useRef({
    night:
      roomConfig?.nightActionTimeoutSeconds ??
      DEFAULT_WEREWOLF_CONFIG.nightActionTimeoutSeconds,
    day:
      roomConfig?.dayVoteTimeoutSeconds ??
      DEFAULT_WEREWOLF_CONFIG.dayVoteTimeoutSeconds,
  });
  useEffect(() => {
    timeoutsRef.current = {
      night:
        roomConfig?.nightActionTimeoutSeconds ??
        DEFAULT_WEREWOLF_CONFIG.nightActionTimeoutSeconds,
      day:
        roomConfig?.dayVoteTimeoutSeconds ??
        DEFAULT_WEREWOLF_CONFIG.dayVoteTimeoutSeconds,
    };
  }, [roomConfig]);

  const targetPlayerCount = roomConfig?.playerCount ?? 8;

  const players: WerewolfRoomPlayer[] = useMemo(() => {
    return peers
      .map((peer) => {
        const style = (peer.avatarStyle as AvatarStyle) || "bottts-neutral";
        const seed = peer.avatarSeed || peer.id;
        return {
          id: peer.id,
          name: peer.name || "Player",
          avatarUrl: getAvatarUrl(style, seed),
          avatarSeed: seed,
          avatarStyle: style,
          joinedAt: peer.joinedAt,
        };
      })
      .sort((a, b) => a.joinedAt - b.joinedAt);
  }, [peers]);

  const isHost = players.length > 0 && players[0].id === clientId;
  const isHostRef = useRef(isHost);
  useEffect(() => {
    isHostRef.current = isHost;
  }, [isHost]);

  const isGameStarted = deal !== null;

  const sendEvent = useCallback(
    async (event: RealtimeEvent) => {
      if (isConfigured && channelRef.current) {
        try {
          await channelRef.current.send({
            type: "broadcast",
            event: "game_event",
            payload: event,
          });
        } catch {
          // Broadcast failures are non-fatal; the next state sync recovers.
        }
      }
    },
    [isConfigured],
  );

  const broadcastHostState = useCallback(() => {
    const state = hostStateRef.current;
    if (!state) return;
    const timeoutSeconds = timeoutForPhase(
      state.phase,
      timeoutsRef.current.night,
      timeoutsRef.current.day,
    );
    const deadline = timeoutSeconds ? Date.now() + timeoutSeconds * 1000 : null;
    setPhaseDeadline(deadline);
    if (phaseTimerRef.current) {
      clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = null;
    }
    if (deadline && timeoutSeconds) {
      phaseTimerRef.current = setTimeout(() => {
        handlePhaseTimeoutRef.current();
      }, timeoutSeconds * 1000);
    }
    void sendEvent({
      type: RealtimeEventType.WEREWOLF_STATE_SYNC,
      payload: {
        state: toPublicState(state),
        phaseDeadline: deadline,
        timestamp: Date.now(),
      },
    });
  }, [sendEvent]);

  useEffect(() => {
    broadcastHostStateRef.current = broadcastHostState;
  }, [broadcastHostState]);

  const handlePhaseTimeout = useCallback(() => {
    const state = hostStateRef.current;
    if (!state || state.phase === WerewolfPhase.GAME_OVER) return;
    const res = skipCurrentPhase(state);
    if (!res.ok) return;
    hostStateRef.current = res.state;
    setHostState(res.state);
    broadcastHostStateRef.current();
  }, []);

  useEffect(() => {
    handlePhaseTimeoutRef.current = handlePhaseTimeout;
  }, [handlePhaseTimeout]);

  const markPlayerOut = useCallback((playerId: string) => {
    const state = hostStateRef.current;
    if (!state || state.phase === WerewolfPhase.GAME_OVER) return;
    const player = state.players.find((item) => item.id === playerId);
    if (!player || !player.isAlive) return;
    const updatedPlayers = state.players.map((item) =>
      item.id === playerId ? { ...item, isAlive: false } : item,
    );
    const winStatus = evaluateWerewolfWin(updatedPlayers);
    let next: WerewolfMatchState;
    if (winStatus.winnerFaction) {
      next = {
        ...state,
        phase: WerewolfPhase.GAME_OVER,
        players: updatedPlayers,
        winnerFaction: winStatus.winnerFaction,
        winReason: winStatus.winReason,
      };
    } else {
      next = { ...state, players: updatedPlayers };
      if (phaseActorMissing(next)) {
        const advanced = skipCurrentPhase(next);
        if (advanced.ok) next = advanced.state;
      }
    }
    hostStateRef.current = next;
    setHostState(next);
    broadcastHostStateRef.current();
  }, []);

  useEffect(() => {
    markPlayerOutRef.current = markPlayerOut;
  }, [markPlayerOut]);

  const derivedRoles = useMemo(() => {
    if (!deal) return null;
    return deriveWerewolfRoles(deal.playerIds.length, deal.seed);
  }, [deal]);

  const matchState: WerewolfMatchState | null = useMemo(() => {
    if (isHost) return hostState;
    if (!publicState || !deal || !derivedRoles) return null;
    const mergedPlayers: WerewolfPlayerState[] = publicState.players.map(
      (pub, index) => {
        const role = derivedRoles[index];
        return {
          id: pub.id,
          name: pub.name,
          avatarUrl: pub.avatarUrl,
          role,
          faction: getRoleFaction(role),
          isAlive: pub.isAlive,
          isBot: false,
          lastProtectedRound: null,
          votedTargetId: pub.votedTargetId,
          lastInspectedPlayerId: null,
          lastInspectedResult: null,
        };
      },
    );
    return {
      phase: publicState.phase,
      round: publicState.round,
      players: mergedPlayers,
      nightSavedPlayerId: null,
      nightKillTargetId: null,
      nightWolfVotes: {},
      pendingHunterShot: publicState.pendingHunterShot,
      lastNightEliminatedId: publicState.lastNightEliminatedId,
      lastDayEliminatedId: publicState.lastDayEliminatedId,
      winnerFaction: publicState.winnerFaction,
      winReason: publicState.winReason,
      logs: publicState.logs,
    };
  }, [isHost, hostState, publicState, deal, derivedRoles]);

  const matchStateRef = useRef<WerewolfMatchState | null>(null);
  useEffect(() => {
    matchStateRef.current = matchState;
    if (matchState && !isHost) {
      lastMergedStateRef.current = matchState;
    }
  }, [matchState, isHost]);

  const localPlayer = matchState?.players.find(
    (player) => player.id === clientId,
  );

  // Host migration: the new host rebuilds the authoritative state from the
  // last public state it received. Night targets are lost in the handover
  // (they are never broadcast), so a pending night kill/save may be skipped.
  useEffect(() => {
    if (isHost && !hostStateRef.current && deal && lastMergedStateRef.current) {
      const rebuilt = lastMergedStateRef.current;
      hostStateRef.current = rebuilt;
      setHostState(rebuilt);
      broadcastHostStateRef.current();
    }
  }, [isHost, deal]);

  useEffect(() => {
    if (phaseDeadline === null) {
      setTimeLeft(null);
      return;
    }
    const update = () =>
      setTimeLeft(Math.max(0, Math.ceil((phaseDeadline - Date.now()) / 1000)));
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [phaseDeadline]);

  const startGame = useCallback(() => {
    if (!isHostRef.current) return;
    const ordered = [...peersRef.current].sort(
      (a, b) => a.joinedAt - b.joinedAt,
    );
    if (ordered.length < DEFAULT_WEREWOLF_CONFIG.minPlayers) {
      setLastErrorCode("MIN_PLAYERS_REQUIRED");
      return;
    }
    const playerIds = ordered.map((peer) => peer.id);
    const seed = (Math.random() * 0x7fffffff) | 0;
    const inputs = buildRoster(playerIds, peersRef.current, profileRef.current);
    const created = createWerewolfMatch(inputs, createSeededRng(seed));
    if (!created.ok) {
      setLastErrorCode(created.errorCode ?? null);
      return;
    }
    dealRef.current = { seed, playerIds };
    setDeal({ seed, playerIds });
    hostStateRef.current = created.state;
    setHostState(created.state);
    setPublicState(toPublicState(created.state));
    setLastSeerResult(null);
    setLastErrorCode(null);
    broadcastHostStateRef.current();
    void sendEvent({
      type: RealtimeEventType.WEREWOLF_GAME_START,
      payload: {
        seed,
        playerIds,
        startedBy: clientIdRef.current,
        timestamp: Date.now(),
      },
    });
  }, [sendEvent]);

  const submitAction = useCallback(
    (actionType: WerewolfActionType, targetId?: string | null): boolean => {
      const state = matchStateRef.current;
      if (!state) return false;
      const local = state.players.find(
        (player) => player.id === clientIdRef.current,
      );
      const isHunterShot =
        state.phase === WerewolfPhase.HUNTER_SHOT &&
        state.pendingHunterShot?.hunterId === clientIdRef.current;
      if (!local || (!local.isAlive && !isHunterShot)) return false;
      setLastErrorCode(null);
      // The Seer learns the result locally: the role deck is deterministic
      // from the shared seed, so no private message is needed.
      if (actionType === WerewolfActionType.INSPECT && targetId) {
        const target = state.players.find((player) => player.id === targetId);
        if (target) {
          setLastSeerResult(
            target.role === WerewolfRole.WEREWOLF
              ? WerewolfSeerResult.WEREWOLF
              : WerewolfSeerResult.VILLAGER,
          );
        }
      }
      if (isHostRef.current) {
        const host = hostStateRef.current;
        if (!host) return false;
        const res = applyWerewolfAction(host, {
          actionType,
          actorId: local.id,
          targetId: targetId ?? null,
        });
        if (!res.ok) {
          setLastErrorCode(res.errorCode ?? null);
          return false;
        }
        hostStateRef.current = res.state;
        setHostState(res.state);
        broadcastHostStateRef.current();
        return true;
      }
      void sendEvent({
        type: RealtimeEventType.WEREWOLF_ACTION,
        payload: {
          actorId: local.id,
          actionType,
          targetId: targetId ?? null,
          timestamp: Date.now(),
        },
      });
      return true;
    },
    [sendEvent],
  );

  const finalizeDayVote = useCallback(() => {
    if (!isHostRef.current) return;
    const state = hostStateRef.current;
    if (!state || state.phase !== WerewolfPhase.DAY_VOTE) return;
    const res = resolveDayVote(state);
    if (!res.ok) return;
    hostStateRef.current = res.state;
    setHostState(res.state);
    broadcastHostStateRef.current();
  }, []);

  const leaveMatch = useCallback(() => {
    const state = matchStateRef.current;
    if (!state) return;
    const local = state.players.find(
      (player) => player.id === clientIdRef.current,
    );
    if (!local || !local.isAlive) return;
    void sendEvent({
      type: RealtimeEventType.WEREWOLF_PLAYER_LEFT,
      payload: { playerId: clientIdRef.current, timestamp: Date.now() },
    });
    if (isHostRef.current) {
      markPlayerOutRef.current(clientIdRef.current);
    }
  }, [sendEvent]);

  const handleRealtimeEvent = useCallback(
    (event: RealtimeEvent) => {
      switch (event.type) {
        case RealtimeEventType.WEREWOLF_GAME_START: {
          // The host already holds the authoritative state; everyone else
          // derives the same match from the shared seed.
          if (isHostRef.current && hostStateRef.current) break;
          const { seed, playerIds } = event.payload;
          const inputs = buildRoster(
            playerIds,
            peersRef.current,
            profileRef.current,
          );
          const created = createWerewolfMatch(inputs, createSeededRng(seed));
          if (!created.ok) break;
          dealRef.current = { seed, playerIds };
          setDeal({ seed, playerIds });
          setPublicState(toPublicState(created.state));
          setPhaseDeadline(Date.now() + timeoutsRef.current.night * 1000);
          setLastSeerResult(null);
          setLastErrorCode(null);
          break;
        }
        case RealtimeEventType.WEREWOLF_ACTION: {
          if (!isHostRef.current) break;
          const state = hostStateRef.current;
          if (!state) break;
          const res = applyWerewolfAction(state, {
            actionType: event.payload.actionType as WerewolfActionType,
            actorId: event.payload.actorId,
            targetId: event.payload.targetId ?? null,
          });
          if (!res.ok) break;
          hostStateRef.current = res.state;
          setHostState(res.state);
          broadcastHostStateRef.current();
          break;
        }
        case RealtimeEventType.WEREWOLF_STATE_SYNC: {
          if (isHostRef.current && hostStateRef.current) break;
          setPublicState(event.payload.state as unknown as WerewolfPublicState);
          setPhaseDeadline(event.payload.phaseDeadline);
          break;
        }
        case RealtimeEventType.WEREWOLF_REQUEST_SYNC: {
          if (!isHostRef.current) break;
          const currentDeal = dealRef.current;
          const state = hostStateRef.current;
          if (currentDeal) {
            void sendEvent({
              type: RealtimeEventType.WEREWOLF_GAME_START,
              payload: {
                seed: currentDeal.seed,
                playerIds: currentDeal.playerIds,
                startedBy: clientIdRef.current,
                timestamp: Date.now(),
              },
            });
          }
          if (state) {
            void sendEvent({
              type: RealtimeEventType.WEREWOLF_STATE_SYNC,
              payload: {
                state: toPublicState(state),
                phaseDeadline: phaseDeadlineRef.current,
                timestamp: Date.now(),
              },
            });
          }
          break;
        }
        case RealtimeEventType.WEREWOLF_PLAYER_LEFT: {
          if (!isHostRef.current) break;
          markPlayerOutRef.current(event.payload.playerId);
          break;
        }
        default:
          break;
      }
    },
    [sendEvent],
  );

  useEffect(() => {
    handleRealtimeEventRef.current = handleRealtimeEvent;
  }, [handleRealtimeEvent]);

  useEffect(() => {
    if (!roomCode || !isConfigured) return;

    let active = true;
    const supabase = getSupabaseClient();
    const channelName = `room-${roomCode}`;
    const channel = supabase.channel(channelName, {
      config: {
        private: false,
        presence: {
          key: clientId,
        },
        broadcast: {
          self: false,
          ack: true,
        },
      },
    });
    channelRef.current = channel;

    const syncPeers = async () => {
      if (!active) return;
      const presenceState = channel.presenceState<PlayerPresence>();
      const currentPeers: PlayerPresence[] = [];
      Object.values(presenceState).forEach((presences) => {
        presences.forEach((peer) => currentPeers.push(peer));
      });
      setPeers(currentPeers);
    };

    channel
      .on("presence", { event: "sync" }, syncPeers)
      .on("presence", { event: "join" }, ({ newPresences }) => {
        if (!active) return;
        const incoming = newPresences as unknown as PlayerPresence[];
        setPeers((prev) => {
          const ids = new Set(prev.map((peer) => peer.id));
          const added = incoming.filter((peer) => !ids.has(peer.id));
          return [...prev, ...added];
        });
        incoming.forEach((peer) => {
          const timer = leaveTimersRef.current.get(peer.id);
          if (timer) {
            clearTimeout(timer);
            leaveTimersRef.current.delete(peer.id);
          }
        });
      })
      .on("presence", { event: "leave" }, ({ leftPresences }) => {
        if (!active) return;
        const leftIds = new Set(
          (leftPresences as unknown as PlayerPresence[]).map((peer) => peer.id),
        );
        setPeers((prev) => prev.filter((peer) => !leftIds.has(peer.id)));
        if (isHostRef.current && dealRef.current) {
          leftIds.forEach((id) => {
            if (id === clientIdRef.current) return;
            const existing = leaveTimersRef.current.get(id);
            if (existing) clearTimeout(existing);
            const timer = setTimeout(() => {
              leaveTimersRef.current.delete(id);
              if (!peersRef.current.some((peer) => peer.id === id)) {
                markPlayerOutRef.current(id);
              }
            }, LEAVE_GRACE_MS);
            leaveTimersRef.current.set(id, timer);
          });
        }
      })
      .on("broadcast", { event: "game_event" }, ({ payload }) => {
        if (!active) return;
        if (payload) {
          handleRealtimeEventRef.current?.(payload as RealtimeEvent);
        }
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          setIsChannelReady(true);
          await channel.track({
            id: clientId,
            role: PlayerRole.SPECTATOR,
            joinedAt: Date.now(),
            name: profileRef.current?.name,
            avatarSeed: profileRef.current?.avatarSeed,
            avatarStyle: profileRef.current?.avatarStyle,
          });
          // Late joiners ask the host for the current deal + state.
          setTimeout(() => {
            if (active) {
              void sendEvent({
                type: RealtimeEventType.WEREWOLF_REQUEST_SYNC,
                payload: { from: clientId, timestamp: Date.now() },
              });
            }
          }, 800);
        }
      });

    return () => {
      active = false;
      if (phaseTimerRef.current) {
        clearTimeout(phaseTimerRef.current);
        phaseTimerRef.current = null;
      }
      leaveTimersRef.current.forEach((timer) => clearTimeout(timer));
      leaveTimersRef.current.clear();
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [roomCode, isConfigured, clientId, sendEvent]);

  return {
    roomCode,
    clientId,
    players,
    isHost,
    isChannelReady,
    isSupabaseConfigured: isConfigured,
    isGameStarted,
    targetPlayerCount,
    matchState,
    localPlayer,
    lastSeerResult,
    lastErrorCode,
    roomErrorCode,
    timeLeft,
    startGame,
    submitAction,
    finalizeDayVote,
    leaveMatch,
  };
}
