"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabaseClient, isSupabaseConfigured } from "@/shared/lib/supabase";
import { getAvatarUrl, type AvatarStyle } from "@/shared/lib/avatar";
import {
  PlayerRole,
  type PlayerPresence,
  type PlayerProfile,
} from "@/shared/types";
import { usePlayerProfile } from "@/shared/hooks/use-player-profile";
import { ApiRouteEnum } from "@/shared/constants/routes";
import { GameType } from "@/shared/types/room";
import { DEFAULT_WEREWOLF_CONFIG } from "../config/werewolf-config";
import {
  applyWerewolfAction,
  createSeededRng,
  createWerewolfMatch,
  deriveExecutionerTarget,
  deriveWerewolfRoles,
  evaluateWerewolfWin,
  getRoleFaction,
  isPackRole,
  resolveDayVote,
  skipCurrentPhase,
} from "../utils/werewolf-rules";
import {
  WerewolfActionType,
  WerewolfFaction,
  WerewolfPhase,
  WerewolfRole,
  WerewolfSeerResult,
  WerewolfRealtimeEventType,
  type WerewolfMatchState,
  type WerewolfPlayerInput,
  type WerewolfPlayerState,
  type WerewolfPublicState,
  type WerewolfRealtimeEvent,
  type WerewolfSyncState,
} from "../types";
import {
  MAX_CHAT_MESSAGES,
  canSendChat,
  normalizeChatText,
  type WerewolfChatMessage,
} from "../utils/werewolf-chat";

export interface WerewolfRoomPlayer {
  id: string;
  name: string;
  avatarUrl: string;
  avatarSeed: string;
  avatarStyle: AvatarStyle;
  /** Test bot (G-3/G-4): from presence `isBot`, else the `bot_` id prefix. */
  isBot: boolean;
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
    winnerPlayerId: state.winnerPlayerId,
    winReason: state.winReason,
    logs: state.logs.slice(-20),
    pendingHunterShot: state.pendingHunterShot,
  };
}

/** Slim wire form of the public state (P1-b): the roster (name/avatarUrl) rides once in GAME_START, so STATE_SYNC carries only the per-player live fields. */
function toSyncState(state: WerewolfMatchState): WerewolfSyncState {
  return {
    phase: state.phase,
    round: state.round,
    players: state.players.map((player) => ({
      id: player.id,
      isAlive: player.isAlive,
      votedTargetId: player.votedTargetId,
    })),
    lastNightEliminatedId: state.lastNightEliminatedId,
    lastDayEliminatedId: state.lastDayEliminatedId,
    winnerFaction: state.winnerFaction,
    winnerPlayerId: state.winnerPlayerId,
    winReason: state.winReason,
    logs: state.logs.slice(-20),
    pendingHunterShot: state.pendingHunterShot,
  };
}

type WerewolfRosterEntry = { name: string; avatarUrl: string };

/** Rebuild the full public state from a slim sync + the roster cached from GAME_START. Unknown ids fall back to a placeholder (a client that missed the roster). */
function mergeSyncState(
  syncState: WerewolfSyncState,
  roster: Map<string, WerewolfRosterEntry>,
): WerewolfPublicState {
  return {
    phase: syncState.phase as WerewolfPhase,
    round: syncState.round,
    players: syncState.players.map((slim) => {
      const entry = roster.get(slim.id);
      return {
        id: slim.id,
        name: entry?.name ?? "Player",
        avatarUrl: entry?.avatarUrl ?? "/logo.png",
        isAlive: slim.isAlive,
        votedTargetId: slim.votedTargetId,
      };
    }),
    lastNightEliminatedId: syncState.lastNightEliminatedId,
    lastDayEliminatedId: syncState.lastDayEliminatedId,
    winnerFaction:
      syncState.winnerFaction as WerewolfPublicState["winnerFaction"],
    winnerPlayerId: syncState.winnerPlayerId ?? null,
    winReason: syncState.winReason as WerewolfPublicState["winReason"],
    logs: syncState.logs as unknown as WerewolfPublicState["logs"],
    pendingHunterShot: syncState.pendingHunterShot
      ? {
          hunterId: syncState.pendingHunterShot.hunterId,
          resumePhase: syncState.pendingHunterShot.resumePhase as WerewolfPhase,
          resumeRound: syncState.pendingHunterShot.resumeRound,
        }
      : null,
  };
}

function timeoutForPhase(
  phase: WerewolfPhase,
  nightSeconds: number,
  daySeconds: number,
): number | null {
  if (
    phase === WerewolfPhase.NIGHT_DOCTOR ||
    phase === WerewolfPhase.NIGHT_GUARDIAN ||
    phase === WerewolfPhase.NIGHT_WEREWOLF ||
    phase === WerewolfPhase.NIGHT_WOLF_SEER ||
    phase === WerewolfPhase.NIGHT_SEER ||
    phase === WerewolfPhase.NIGHT_WITCH ||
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
  if (state.phase === WerewolfPhase.NIGHT_GUARDIAN) {
    return !state.players.some(
      (player) => player.isAlive && player.role === WerewolfRole.GUARDIAN,
    );
  }
  if (state.phase === WerewolfPhase.NIGHT_WEREWOLF) {
    return !state.players.some(
      (player) =>
        player.isAlive &&
        (isPackRole(player.role) || player.role === WerewolfRole.DREAM_WOLF),
    );
  }
  if (state.phase === WerewolfPhase.NIGHT_WOLF_SEER) {
    return !state.players.some(
      (player) => player.isAlive && player.role === WerewolfRole.WOLF_SEER,
    );
  }
  if (state.phase === WerewolfPhase.NIGHT_SEER) {
    return !state.players.some(
      (player) => player.isAlive && player.role === WerewolfRole.SEER,
    );
  }
  if (state.phase === WerewolfPhase.NIGHT_WITCH) {
    return !state.players.some(
      (player) => player.isAlive && player.role === WerewolfRole.WITCH,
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
        isBot: peer.isBot ?? peer.id.startsWith("bot_"),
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
  nightActionTimeoutSeconds?: number;
  dayVoteTimeoutSeconds?: number;
  /** Dev-mode flag (§8.5): true only in a development build. Default off. */
  allowBots?: boolean;
}

export function useWerewolfRoom({
  roomCode,
  allowBots: allowBotsOption,
}: {
  roomCode: string;
  /**
   * Test-room flag from the host's tab (`?test=1`, §8.5). Default off.
   * The server room config may also carry it; either source enables it.
   */
  allowBots?: boolean;
}) {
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
  const [lastWolfSeerResult, setLastWolfSeerResult] =
    useState<WerewolfFaction | null>(null);
  /** The wolf victim revealed to the local Witch this round (if any). */
  const [witchReveal, setWitchReveal] = useState<{
    victimId: string;
    round: number;
  } | null>(null);
  // Potion use for the local player. The host reads the authoritative flags
  // from hostState, but a non-host Witch only learns her own use locally:
  // the public state deliberately carries no potion flags (they would
  // identify the Witch). The engine stays the authority and rejects a
  // second use with WITCH_POTION_USED.
  const [witchPotionsUsed, setWitchPotionsUsed] = useState({
    heal: false,
    poison: false,
  });
  const [lastErrorCode, setLastErrorCode] = useState<string | null>(null);
  // Player turned by the pack (Kitten Wolf revenge), learned from the
  // host's WEREWOLF_CONVERTED broadcast; null until one lands.
  const [convertedPlayerId, setConvertedPlayerId] = useState<string | null>(
    null,
  );
  // P1 (g): latency of the last channel.send ack (ms), for the live baseline.
  const [lastBroadcastAckMs, setLastBroadcastAckMs] = useState(0);
  const [roomConfig, setRoomConfig] = useState<WerewolfRoomConfig | null>(null);
  const [roomErrorCode, setRoomErrorCode] = useState<
    "roomNotFound" | "roomNotWerewolf" | "roomUnverified" | null
  >(null);
  // Discussion chat (werewolf-chat-plan.md): memory-only, last 50 messages.
  const [chatMessages, setChatMessages] = useState<WerewolfChatMessage[]>([]);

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
  const handleRealtimeEventRef = useRef<(event: WerewolfRealtimeEvent) => void>(
    () => {},
  );
  const markPlayerOutRef = useRef<(playerId: string) => void>(() => {});
  const broadcastHostStateRef = useRef<() => void>(() => {});
  // P1 (e): host-side monotonic seq + last applied seq on clients.
  const hostSeqRef = useRef(0);
  const lastAppliedSeqRef = useRef(0);
  // P1 (f): host-clock offset (ms) applied to the countdown.
  const clockOffsetRef = useRef(0);
  // P1 (b): roster cache (id -> name/avatarUrl) from GAME_START.
  const rosterRef = useRef<Map<string, WerewolfRosterEntry>>(new Map());
  // P1 (c): trailing debounce timer for vote-phase syncs.
  const syncDebounceRef = useRef<NodeJS.Timeout | null>(null);
  // P1 (g): ack-latency stats for channel.send (last/avg in ref).
  const broadcastLatencyRef = useRef({ lastMs: 0, avgMs: 0, count: 0 });
  const handlePhaseTimeoutRef = useRef<() => void>(() => {});
  const witchRevealRef = useRef<{
    victimId: string;
    round: number;
  } | null>(null);
  const maybeSendWitchRevealRef = useRef<
    (prevPhase: WerewolfPhase, next: WerewolfMatchState) => void
  >(() => {});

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

  const targetPlayerCount = DEFAULT_WEREWOLF_CONFIG.maxPlayers;

  const allowBots = allowBotsOption === true || roomConfig?.allowBots === true;
  const allowBotsRef = useRef(allowBots);
  useEffect(() => {
    allowBotsRef.current = allowBots;
  }, [allowBots]);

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
          isBot: peer.isBot ?? peer.id.startsWith("bot_"),
          joinedAt: peer.joinedAt,
        };
      })
      .sort((a, b) => a.joinedAt - b.joinedAt);
  }, [peers]);

  // G-4: host is the earliest NON-bot joiner — bots never host, and
  // migration goes to the next human, never to a bot.
  const firstHuman = players.find((player) => !player.isBot);
  const isHost = firstHuman !== undefined && firstHuman.id === clientId;
  const isHostRef = useRef(isHost);
  useEffect(() => {
    isHostRef.current = isHost;
  }, [isHost]);

  const isGameStarted = deal !== null;

  const sendEvent = useCallback(
    async (event: WerewolfRealtimeEvent) => {
      if (isConfigured && channelRef.current) {
        try {
          // P1 (g): measure the ack latency (channel uses ack: true).
          const startedAt = Date.now();
          await channelRef.current.send({
            type: "broadcast",
            event: "game_event",
            payload: event,
          });
          const ackMs = Date.now() - startedAt;
          const prev = broadcastLatencyRef.current;
          const count = prev.count + 1;
          broadcastLatencyRef.current = {
            lastMs: ackMs,
            avgMs: (prev.avgMs * prev.count + ackMs) / count,
            count,
          };
          setLastBroadcastAckMs(ackMs);
        } catch {
          // Broadcast failures are non-fatal; the next state sync recovers.
        }
      }
    },
    [isConfigured],
  );

  // P1 (e/f): send one slim STATE_SYNC with a monotonic seq + host clock.
  const sendStateSyncNow = useCallback(
    (deadline: number | null) => {
      const state = hostStateRef.current;
      if (!state) return;
      hostSeqRef.current += 1;
      void sendEvent({
        type: WerewolfRealtimeEventType.WEREWOLF_STATE_SYNC,
        payload: {
          state: toSyncState(state),
          phaseDeadline: deadline,
          timestamp: Date.now(),
          seq: hostSeqRef.current,
          serverTime: Date.now(),
        },
      });
    },
    [sendEvent],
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
    // P1 (c): during vote phases many actions land in a burst — coalesce
    // the syncs with a trailing 200 ms debounce. Outside vote phases a
    // single sync is expected, so send immediately (and drop any pending
    // debounced sync — the immediate one carries the newest state).
    if (
      state.phase === WerewolfPhase.NIGHT_WEREWOLF ||
      state.phase === WerewolfPhase.DAY_VOTE
    ) {
      if (syncDebounceRef.current) {
        clearTimeout(syncDebounceRef.current);
      }
      syncDebounceRef.current = setTimeout(() => {
        syncDebounceRef.current = null;
        sendStateSyncNow(phaseDeadlineRef.current);
      }, 200);
      return;
    }
    if (syncDebounceRef.current) {
      clearTimeout(syncDebounceRef.current);
      syncDebounceRef.current = null;
    }
    sendStateSyncNow(deadline);
  }, [sendStateSyncNow]);

  useEffect(() => {
    broadcastHostStateRef.current = broadcastHostState;
  }, [broadcastHostState]);

  // When the host's engine turns a player (Kitten Wolf revenge), tell
  // the room once per conversion: the converted client and the pack's
  // clients fold it into their local view, everyone else ignores it.
  // Same trust model as the Witch reveal.
  const convertedSentRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!isHost || !hostState) return;
    for (const playerId of hostState.convertedPlayerIds) {
      if (convertedSentRef.current.has(playerId)) continue;
      convertedSentRef.current.add(playerId);
      void sendEvent({
        type: WerewolfRealtimeEventType.WEREWOLF_CONVERTED,
        payload: { playerId, timestamp: Date.now() },
      });
    }
  }, [isHost, hostState, sendEvent]);

  // The host tells the Witch who the wolves attacked, right after the wolf
  // vote finalizes and before her NIGHT_WITCH phase starts (plan D-1,
  // option A). Only the Witch's client acts on the reveal; see the
  // trust-model note on WEREWOLF_PRIVATE_REVEAL in the werewolf types.
  const maybeSendWitchReveal = useCallback(
    (prevPhase: WerewolfPhase, next: WerewolfMatchState) => {
      if (prevPhase !== WerewolfPhase.NIGHT_WEREWOLF) return;
      const victimId = next.nightKillTargetId;
      if (!victimId) return;
      const witch = next.players.find(
        (player) => player.isAlive && player.role === WerewolfRole.WITCH,
      );
      if (!witch) return;
      const last = witchRevealRef.current;
      if (last && last.round === next.round && last.victimId === victimId) {
        return;
      }
      witchRevealRef.current = { victimId, round: next.round };
      // Broadcasts have self:false, so a host who is the Witch never
      // receives her own reveal — set it locally.
      if (witch.id === clientIdRef.current) {
        setWitchReveal({ victimId, round: next.round });
      }
      void sendEvent({
        type: WerewolfRealtimeEventType.WEREWOLF_PRIVATE_REVEAL,
        payload: { forPlayerId: witch.id, victimId, timestamp: Date.now() },
      });
    },
    [sendEvent],
  );

  useEffect(() => {
    maybeSendWitchRevealRef.current = maybeSendWitchReveal;
  }, [maybeSendWitchReveal]);

  const handlePhaseTimeout = useCallback(() => {
    const state = hostStateRef.current;
    if (!state || state.phase === WerewolfPhase.GAME_OVER) return;
    const res = skipCurrentPhase(state);
    if (!res.ok) return;
    hostStateRef.current = res.state;
    setHostState(res.state);
    maybeSendWitchRevealRef.current(state.phase, res.state);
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
    maybeSendWitchRevealRef.current(state.phase, next);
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
    const ownIndex = publicState.players.findIndex(
      (player) => player.id === clientId,
    );
    const ownRole = ownIndex >= 0 ? derivedRoles[ownIndex] : null;
    const localKnowsPack =
      ownRole !== null &&
      (isPackRole(ownRole) || ownRole === WerewolfRole.MINION);
    const mergedPlayers: WerewolfPlayerState[] = publicState.players.map(
      (pub, index) => {
        const role = derivedRoles[index];
        const isLocal = pub.id === clientId;
        // The local Executioner re-derives its target from the deal seed
        // (it is never broadcast). If that target died any way other than
        // the day lynch, the Executioner has silently become the Fool.
        const execTargetId =
          isLocal && role === WerewolfRole.EXECUTIONER
            ? deriveExecutionerTarget(deal.playerIds, derivedRoles, deal.seed)
            : null;
        const targetDiedUnlynched =
          execTargetId !== null &&
          publicState.players.find((p) => p.id === execTargetId)?.isAlive ===
            false &&
          publicState.lastDayEliminatedId !== execTargetId;
        const effectiveRole = targetDiedUnlynched ? WerewolfRole.FOOL : role;
        // A player turned by the pack is a wolf from the conversion
        // on — but only their own client and the pack's clients are
        // told; everyone else keeps seeing a Villager.
        const shownRole =
          convertedPlayerId !== null &&
          pub.id === convertedPlayerId &&
          (isLocal || localKnowsPack)
            ? WerewolfRole.WEREWOLF
            : effectiveRole;
        return {
          id: pub.id,
          name: pub.name,
          avatarUrl: pub.avatarUrl,
          role: shownRole,
          faction: getRoleFaction(shownRole),
          isAlive: pub.isAlive,
          isBot: false,
          lastProtectedRound: null,
          votedTargetId: pub.votedTargetId,
          lastInspectedPlayerId: null,
          lastInspectedResult: null,
          witchHealUsed: isLocal ? witchPotionsUsed.heal : false,
          witchPoisonUsed: isLocal ? witchPotionsUsed.poison : false,
          guardianHits: 0,
          executionerTargetId: execTargetId,
          lastScryPlayerId: null,
          lastScryFaction: null,
        };
      },
    );
    return {
      phase: publicState.phase,
      round: publicState.round,
      players: mergedPlayers,
      nightSavedPlayerId: null,
      nightGuardianTargetId: null,
      nightKillTargetId: null,
      nightSecondKillTargetId: null,
      cubRevengeArmed: false,
      kittenConvertArmed: false,
      convertedPlayerIds: [],
      nightPoisonTargetId: null,
      nightWolfVotes: {},
      pendingHunterShot: publicState.pendingHunterShot,
      lastNightEliminatedId: publicState.lastNightEliminatedId,
      lastDayEliminatedId: publicState.lastDayEliminatedId,
      winnerFaction: publicState.winnerFaction,
      winnerPlayerId: publicState.winnerPlayerId,
      winReason: publicState.winReason,
      logs: publicState.logs,
    };
  }, [
    isHost,
    hostState,
    publicState,
    deal,
    derivedRoles,
    witchPotionsUsed,
    convertedPlayerId,
  ]);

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

  // The private reveal is only valid for the round it was sent in: a
  // missing victim next round (wolves tied) must not show last round's.
  const witchVictimId =
    witchReveal && matchState && witchReveal.round === matchState.round
      ? witchReveal.victimId
      : null;

  // Host migration: the new host rebuilds the authoritative state from the
  // last public state it received. Night targets are lost in the handover
  // (they are never broadcast), so a pending night kill/save may be skipped.
  useEffect(() => {
    if (isHost && !hostStateRef.current && deal && lastMergedStateRef.current) {
      const rebuilt = lastMergedStateRef.current;
      hostStateRef.current = rebuilt;
      setHostState(rebuilt);
      // P1 (e): continue the seq from the highest value seen, so a
      // migrated host never re-sends a seq clients already applied.
      hostSeqRef.current = Math.max(
        hostSeqRef.current,
        lastAppliedSeqRef.current,
      );
      // P1 (b): rebuild the roster cache from the merged state, so the
      // new host can answer REQUEST_SYNC with a full GAME_START roster.
      rosterRef.current = new Map(
        rebuilt.players.map((player) => [
          player.id,
          { name: player.name, avatarUrl: player.avatarUrl },
        ]),
      );
      broadcastHostStateRef.current();
    }
  }, [isHost, deal]);

  useEffect(() => {
    if (phaseDeadline === null) {
      setTimeLeft(null);
      return;
    }
    // P1 (f): apply the host-clock offset measured on the last STATE_SYNC,
    // so the countdown matches the host's even when the clocks differ.
    const update = () =>
      setTimeLeft(
        Math.max(
          0,
          Math.ceil(
            (phaseDeadline - Date.now() - clockOffsetRef.current) / 1000,
          ),
        ),
      );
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
    // G-1: a bot in the room and the test flag off → refuse to deal.
    // Last line of defence: even if a bot somehow joined a normal room,
    // the game cannot start with it in.
    const hasBot = ordered.some(
      (peer) =>
        peer.isBot === true ||
        peer.id.startsWith("bot_") ||
        (peer.name ?? "").startsWith("[BOT]"),
    );
    if (hasBot && !allowBotsRef.current) {
      setLastErrorCode("BOTS_NOT_ALLOWED");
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
    setLastWolfSeerResult(null);
    setWitchReveal(null);
    setWitchPotionsUsed({ heal: false, poison: false });
    witchRevealRef.current = null;
    setLastErrorCode(null);
    // P1 (b): cache the roster — STATE_SYNC no longer carries names/avatars.
    rosterRef.current = new Map(
      inputs.map((input) => [
        input.id,
        { name: input.name, avatarUrl: input.avatarUrl },
      ]),
    );
    // P1 (e): a new game restarts the seq.
    hostSeqRef.current = 0;
    broadcastHostStateRef.current();
    void sendEvent({
      type: WerewolfRealtimeEventType.WEREWOLF_GAME_START,
      payload: {
        seed,
        playerIds,
        roster: inputs.map((input) => ({
          id: input.id,
          name: input.name,
          avatarUrl: input.avatarUrl,
        })),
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
      // from the shared seed, so no private message is needed. A Lycan
      // reads as a werewolf; a Minion reads as a villager (engine mirror).
      if (actionType === WerewolfActionType.INSPECT && targetId) {
        const target = state.players.find((player) => player.id === targetId);
        if (target) {
          setLastSeerResult(
            isPackRole(target.role) || target.role === WerewolfRole.LYCAN
              ? WerewolfSeerResult.WEREWOLF
              : WerewolfSeerResult.VILLAGER,
          );
        }
      }
      // Same local-derivation trick for the Wolf Seer: she learns the
      // target's faction from the deterministic deal, no private message.
      if (actionType === WerewolfActionType.WOLF_SCRY && targetId) {
        const target = state.players.find((player) => player.id === targetId);
        if (target) {
          setLastWolfSeerResult(getRoleFaction(target.role));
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
        const me = res.state.players.find((player) => player.id === local.id);
        if (me) {
          setWitchPotionsUsed({
            heal: me.witchHealUsed,
            poison: me.witchPoisonUsed,
          });
        }
        maybeSendWitchRevealRef.current(host.phase, res.state);
        broadcastHostStateRef.current();
        return true;
      }
      // Optimistic: the host's authoritative check still rejects a second
      // use with WITCH_POTION_USED.
      if (actionType === WerewolfActionType.WITCH_HEAL) {
        setWitchPotionsUsed((prev) => ({ ...prev, heal: true }));
      } else if (actionType === WerewolfActionType.WITCH_POISON) {
        setWitchPotionsUsed((prev) => ({ ...prev, poison: true }));
      }
      void sendEvent({
        type: WerewolfRealtimeEventType.WEREWOLF_ACTION,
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

  const sendChatMessage = useCallback(
    (rawText: string): boolean => {
      const text = normalizeChatText(rawText);
      if (!text) return false;
      const state = matchStateRef.current;
      const local = state?.players.find(
        (player) => player.id === clientIdRef.current,
      );
      const isBot = clientIdRef.current.startsWith("bot_");
      if (
        !canSendChat({
          isGameStarted: dealRef.current !== null,
          phase: state?.phase ?? null,
          isAlive: local?.isAlive ?? false,
          isBot,
        })
      ) {
        return false;
      }
      const message: WerewolfChatMessage = {
        id: `${clientIdRef.current}-${Date.now()}`,
        senderId: clientIdRef.current,
        senderName:
          players.find((player) => player.id === clientIdRef.current)?.name ??
          profileRef.current?.name ??
          "Player",
        text,
        timestamp: Date.now(),
      };
      // The channel sets broadcast self: false, so the sender never
      // receives its own message back — append it locally.
      setChatMessages((prev) => [...prev, message].slice(-MAX_CHAT_MESSAGES));
      void sendEvent({
        type: WerewolfRealtimeEventType.WEREWOLF_CHAT,
        payload: {
          senderId: message.senderId,
          senderName: message.senderName,
          text: message.text,
          timestamp: message.timestamp,
        },
      });
      return true;
    },
    [sendEvent, players],
  );

  const leaveMatch = useCallback(() => {
    const state = matchStateRef.current;
    if (!state) return;
    const local = state.players.find(
      (player) => player.id === clientIdRef.current,
    );
    if (!local || !local.isAlive) return;
    void sendEvent({
      type: WerewolfRealtimeEventType.WEREWOLF_PLAYER_LEFT,
      payload: { playerId: clientIdRef.current, timestamp: Date.now() },
    });
    if (isHostRef.current) {
      markPlayerOutRef.current(clientIdRef.current);
    }
  }, [sendEvent]);

  const handleRealtimeEvent = useCallback(
    (event: WerewolfRealtimeEvent) => {
      switch (event.type) {
        case WerewolfRealtimeEventType.WEREWOLF_GAME_START: {
          // The host already holds the authoritative state; everyone else
          // derives the same match from the shared seed.
          if (isHostRef.current && hostStateRef.current) break;
          const { seed, playerIds, roster } = event.payload;
          const inputs = buildRoster(
            playerIds,
            peersRef.current,
            profileRef.current,
          );
          const created = createWerewolfMatch(inputs, createSeededRng(seed));
          if (!created.ok) break;
          dealRef.current = { seed, playerIds };
          setDeal({ seed, playerIds });
          // P1 (b): prefer the roster the host sent; fall back to the
          // locally rebuilt one (an older host without roster support).
          rosterRef.current = new Map(
            (roster ?? inputs).map((entry) => [
              entry.id,
              { name: entry.name, avatarUrl: entry.avatarUrl },
            ]),
          );
          // P1 (e): a new deal restarts the seq.
          lastAppliedSeqRef.current = 0;
          setPublicState(toPublicState(created.state));
          setPhaseDeadline(Date.now() + timeoutsRef.current.night * 1000);
          setLastSeerResult(null);
          setLastWolfSeerResult(null);
          setWitchReveal(null);
          setConvertedPlayerId(null);
          setWitchPotionsUsed({ heal: false, poison: false });
          setLastErrorCode(null);
          break;
        }
        case WerewolfRealtimeEventType.WEREWOLF_ACTION: {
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
          maybeSendWitchRevealRef.current(state.phase, res.state);
          broadcastHostStateRef.current();
          break;
        }
        case WerewolfRealtimeEventType.WEREWOLF_STATE_SYNC: {
          if (isHostRef.current && hostStateRef.current) break;
          // P1 (e): ignore delayed/duplicate syncs; a sync without a seq
          // (older host) is still accepted.
          const seq = event.payload.seq;
          if (typeof seq === "number") {
            if (seq <= lastAppliedSeqRef.current) break;
            lastAppliedSeqRef.current = seq;
          }
          // P1 (f): measure the host-clock offset for the countdown.
          if (typeof event.payload.serverTime === "number") {
            clockOffsetRef.current = event.payload.serverTime - Date.now();
          }
          // P1 (b): merge the slim sync with the cached roster.
          setPublicState(
            mergeSyncState(event.payload.state, rosterRef.current),
          );
          setPhaseDeadline(event.payload.phaseDeadline);
          break;
        }
        case WerewolfRealtimeEventType.WEREWOLF_REQUEST_SYNC: {
          if (!isHostRef.current) break;
          const currentDeal = dealRef.current;
          const state = hostStateRef.current;
          // P1 (d): a requester that already holds the deal only needs the
          // state — skip re-sending GAME_START for the common case.
          if (currentDeal && event.payload.hasDeal !== true) {
            const rosterEntries =
              rosterRef.current.size > 0
                ? [...rosterRef.current.entries()].map(([id, entry]) => ({
                    id,
                    name: entry.name,
                    avatarUrl: entry.avatarUrl,
                  }))
                : (state?.players ?? []).map((player) => ({
                    id: player.id,
                    name: player.name,
                    avatarUrl: player.avatarUrl,
                  }));
            void sendEvent({
              type: WerewolfRealtimeEventType.WEREWOLF_GAME_START,
              payload: {
                seed: currentDeal.seed,
                playerIds: currentDeal.playerIds,
                roster: rosterEntries,
                startedBy: clientIdRef.current,
                timestamp: Date.now(),
              },
            });
          }
          if (state) {
            // P1 (c/e): reply through the shared sender so the seq stays
            // monotonic and the sync carries the host clock.
            sendStateSyncNow(phaseDeadlineRef.current);
          }
          break;
        }
        case WerewolfRealtimeEventType.WEREWOLF_PLAYER_LEFT: {
          if (!isHostRef.current) break;
          markPlayerOutRef.current(event.payload.playerId);
          break;
        }
        case WerewolfRealtimeEventType.WEREWOLF_PRIVATE_REVEAL: {
          // Only the Witch this reveal is for acts on it; every other
          // client ignores it (trust-model note on the event in room.ts).
          if (event.payload.forPlayerId !== clientIdRef.current) break;
          const current = matchStateRef.current;
          if (!current) break;
          setWitchReveal({
            victimId: event.payload.victimId,
            round: current.round,
          });
          break;
        }
        case WerewolfRealtimeEventType.WEREWOLF_CONVERTED: {
          setConvertedPlayerId(event.payload.playerId);
          break;
        }
        case WerewolfRealtimeEventType.WEREWOLF_CHAT: {
          const { senderId, senderName, text, timestamp } = event.payload;
          if (typeof text !== "string" || text.trim().length === 0) break;
          const message: WerewolfChatMessage = {
            id: `${senderId}-${timestamp}-${Math.random().toString(36).slice(2, 7)}`,
            senderId,
            senderName: senderName || "Player",
            text: text.slice(0, 200),
            timestamp,
          };
          setChatMessages((prev) =>
            [...prev, message].slice(-MAX_CHAT_MESSAGES),
          );
          break;
        }
        default:
          break;
      }
    },
    [sendEvent, sendStateSyncNow],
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
          handleRealtimeEventRef.current?.(payload as WerewolfRealtimeEvent);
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
                type: WerewolfRealtimeEventType.WEREWOLF_REQUEST_SYNC,
                payload: {
                  from: clientId,
                  timestamp: Date.now(),
                  hasDeal: dealRef.current !== null,
                },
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
      // P1 (c): drop any vote-phase sync still waiting in the debounce.
      if (syncDebounceRef.current) {
        clearTimeout(syncDebounceRef.current);
        syncDebounceRef.current = null;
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
    allowBots,
    isChannelReady,
    isSupabaseConfigured: isConfigured,
    isGameStarted,
    targetPlayerCount,
    matchState,
    localPlayer,
    chatMessages,
    sendChatMessage,
    lastSeerResult,
    lastWolfSeerResult,
    witchVictimId,
    lastErrorCode,
    lastBroadcastAckMs,
    roomErrorCode,
    timeLeft,
    startGame,
    submitAction,
    finalizeDayVote,
    leaveMatch,
  };
}
