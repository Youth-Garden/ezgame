"use client";

import { useCallback, useState } from "react";
import {
  WerewolfActionType,
  WerewolfFaction,
  WerewolfMatchState,
  WerewolfPhase,
  WerewolfPlayerInput,
  WerewolfPlayerState,
  WerewolfRole,
  WerewolfSeerResult,
} from "@/features/werewolf/types";
import {
  applyWerewolfAction,
  createWerewolfMatch,
  isPackRole,
  resolveDayVote,
} from "@/features/werewolf/utils/werewolf-rules";

export interface UseWerewolfGameOptions {
  localPlayerId: string;
  initialPlayers?: WerewolfPlayerInput[];
}

function buildDefaultLobby(localPlayerId: string): WerewolfPlayerInput[] {
  return [
    {
      id: localPlayerId,
      name: "Player 1",
      avatarUrl: "/logo.png",
      isBot: false,
    },
    {
      id: "bot-2",
      name: "Bot 2",
      avatarUrl: "/logo.png",
      isBot: true,
    },
    {
      id: "bot-3",
      name: "Bot 3",
      avatarUrl: "/logo.png",
      isBot: true,
    },
    {
      id: "bot-4",
      name: "Bot 4",
      avatarUrl: "/logo.png",
      isBot: true,
    },
    {
      id: "bot-5",
      name: "Bot 5",
      avatarUrl: "/logo.png",
      isBot: true,
    },
    {
      id: "bot-6",
      name: "Bot 6",
      avatarUrl: "/logo.png",
      isBot: true,
    },
  ];
}

function runBotTurnIfNeeded(
  state: WerewolfMatchState,
  localPlayerId: string,
): { nextState: WerewolfMatchState; seerResult: WerewolfSeerResult | null } {
  let workingState = state;
  let seerResult: WerewolfSeerResult | null = null;
  let guardCounter = 0;

  while (workingState.phase !== WerewolfPhase.GAME_OVER && guardCounter < 20) {
    guardCounter += 1;
    const alivePlayers = workingState.players.filter(
      (player) => player.isAlive,
    );

    if (workingState.phase === WerewolfPhase.NIGHT_DOCTOR) {
      const doctor = alivePlayers.find(
        (player) => player.role === WerewolfRole.DOCTOR,
      );
      if (!doctor || doctor.id === localPlayerId || !doctor.isBot) {
        break;
      }
      const candidates = alivePlayers.filter(
        (player) =>
          !(
            doctor.lastProtectedRound === workingState.round - 1 &&
            player.id === workingState.nightSavedPlayerId
          ),
      );
      const chosen = candidates[0] ?? alivePlayers[0];
      const step = applyWerewolfAction(workingState, {
        actionType: WerewolfActionType.PROTECT,
        actorId: doctor.id,
        targetId: chosen?.id ?? null,
      });
      if (!step.ok) {
        break;
      }
      workingState = step.state;
      continue;
    }

    if (workingState.phase === WerewolfPhase.NIGHT_GUARDIAN) {
      const guardian = alivePlayers.find(
        (player) => player.role === WerewolfRole.GUARDIAN,
      );
      if (!guardian || guardian.id === localPlayerId || !guardian.isBot) {
        break;
      }
      const chosen =
        alivePlayers.find((player) => player.id !== guardian.id) ?? guardian;
      const step = applyWerewolfAction(workingState, {
        actionType: WerewolfActionType.PROTECT,
        actorId: guardian.id,
        targetId: chosen?.id ?? null,
      });
      if (!step.ok) {
        break;
      }
      workingState = step.state;
      continue;
    }

    if (workingState.phase === WerewolfPhase.NIGHT_WEREWOLF) {
      const wolf = alivePlayers.find(
        (player) => player.role === WerewolfRole.WEREWOLF,
      );
      if (!wolf || wolf.id === localPlayerId || !wolf.isBot) {
        break;
      }
      const prey =
        alivePlayers.find(
          (player) =>
            !isPackRole(player.role) && player.role !== WerewolfRole.DREAM_WOLF,
        ) ?? alivePlayers[0];
      const step = applyWerewolfAction(workingState, {
        actionType: WerewolfActionType.KILL_VOTE,
        actorId: wolf.id,
        targetId: prey?.id ?? null,
      });
      if (!step.ok) {
        break;
      }
      workingState = step.state;
      continue;
    }

    if (workingState.phase === WerewolfPhase.NIGHT_SEER) {
      const seer = alivePlayers.find(
        (player) => player.role === WerewolfRole.SEER,
      );
      if (!seer || seer.id === localPlayerId || !seer.isBot) {
        break;
      }
      const suspect =
        alivePlayers.find(
          (player) =>
            player.id !== seer.id && player.lastInspectedPlayerId === null,
        ) ?? alivePlayers.find((player) => player.id !== seer.id);
      const step = applyWerewolfAction(workingState, {
        actionType: WerewolfActionType.INSPECT,
        actorId: seer.id,
        targetId: suspect?.id ?? null,
      });
      if (!step.ok) {
        break;
      }
      workingState = step.state;
      if (
        step.data === WerewolfSeerResult.WEREWOLF ||
        step.data === WerewolfSeerResult.VILLAGER
      ) {
        seerResult = step.data;
      }
      continue;
    }

    if (workingState.phase === WerewolfPhase.DAY_VOTE) {
      const botVoters = alivePlayers.filter(
        (player) =>
          player.isBot && player.id !== localPlayerId && !player.votedTargetId,
      );
      if (botVoters.length === 0) {
        break;
      }
      for (const voter of botVoters) {
        const target =
          alivePlayers.find(
            (player) =>
              player.id !== voter.id &&
              (voter.faction === WerewolfFaction.WEREWOLF
                ? player.role !== WerewolfRole.WEREWOLF
                : player.id !== workingState.lastNightEliminatedId),
          ) ?? alivePlayers.find((player) => player.id !== voter.id);
        if (target) {
          const voteStep = applyWerewolfAction(workingState, {
            actionType: WerewolfActionType.ELIMINATE_VOTE,
            actorId: voter.id,
            targetId: target.id,
          });
          if (voteStep.ok) {
            workingState = voteStep.state;
          }
        }
      }
      break;
    }

    break;
  }

  return { nextState: workingState, seerResult };
}

export function useWerewolfGame({
  localPlayerId,
  initialPlayers,
}: UseWerewolfGameOptions) {
  const [matchState, setMatchState] = useState<WerewolfMatchState>(() => {
    const roster = initialPlayers ?? buildDefaultLobby(localPlayerId);
    const created = createWerewolfMatch(roster);
    const botProcessed = runBotTurnIfNeeded(created.state, localPlayerId);
    return botProcessed.nextState;
  });
  const [lastErrorCode, setLastErrorCode] = useState<string | null>(null);
  const [lastSeerResult, setLastSeerResult] =
    useState<WerewolfSeerResult | null>(null);

  const localPlayer: WerewolfPlayerState | undefined = matchState.players.find(
    (player) => player.id === localPlayerId,
  );

  const startNewMatch = useCallback(
    (customPlayers?: WerewolfPlayerInput[]) => {
      const roster =
        customPlayers ?? initialPlayers ?? buildDefaultLobby(localPlayerId);
      const created = createWerewolfMatch(roster);
      if (!created.ok) {
        setLastErrorCode(created.errorCode ?? "INVALID_MATCH");
        return;
      }
      const botProcessed = runBotTurnIfNeeded(created.state, localPlayerId);
      setMatchState(botProcessed.nextState);
      setLastErrorCode(null);
      setLastSeerResult(botProcessed.seerResult);
    },
    [initialPlayers, localPlayerId],
  );

  const submitAction = useCallback(
    (actionType: WerewolfActionType, targetId?: string | null) => {
      const step = applyWerewolfAction(matchState, {
        actionType,
        actorId: localPlayerId,
        targetId: targetId ?? null,
      });

      if (!step.ok) {
        setLastErrorCode(step.errorCode ?? "ACTION_FAILED");
        return false;
      }

      if (
        step.data === WerewolfSeerResult.WEREWOLF ||
        step.data === WerewolfSeerResult.VILLAGER
      ) {
        setLastSeerResult(step.data);
      }

      const botProcessed = runBotTurnIfNeeded(step.state, localPlayerId);
      if (botProcessed.seerResult) {
        setLastSeerResult(botProcessed.seerResult);
      }

      setMatchState(botProcessed.nextState);
      setLastErrorCode(null);
      return true;
    },
    [localPlayerId, matchState],
  );

  const finalizeDayVote = useCallback(() => {
    const resolved = resolveDayVote(matchState);
    if (!resolved.ok) {
      setLastErrorCode(resolved.errorCode ?? "VOTE_RESOLUTION_FAILED");
      return false;
    }

    const botProcessed = runBotTurnIfNeeded(resolved.state, localPlayerId);
    if (botProcessed.seerResult) {
      setLastSeerResult(botProcessed.seerResult);
    }

    setMatchState(botProcessed.nextState);
    setLastErrorCode(null);
    return true;
  }, [localPlayerId, matchState]);

  return {
    matchState,
    localPlayer,
    lastErrorCode,
    lastSeerResult,
    startNewMatch,
    submitAction,
    finalizeDayVote,
  };
}
