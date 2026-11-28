import {
  WerewolfActionPayload,
  WerewolfActionType,
  WerewolfFaction,
  WerewolfMatchState,
  WerewolfPhase,
  WerewolfPlayerInput,
  WerewolfPlayerState,
  WerewolfRole,
  WerewolfRoundLog,
  WerewolfRuleResult,
  WerewolfSeerResult,
  WerewolfWinReason,
} from "@/features/werewolf/types";

const MIN_PLAYERS = 4;

export function getRoleFaction(role: WerewolfRole): WerewolfFaction {
  if (role === WerewolfRole.WEREWOLF || role === WerewolfRole.MINION) {
    return WerewolfFaction.WEREWOLF;
  }
  return WerewolfFaction.VILLAGE;
}

export function buildRoleDeck(playerCount: number): WerewolfRole[] {
  const safeCount = Math.max(MIN_PLAYERS, playerCount);
  const werewolfCount = safeCount >= 10 ? 3 : safeCount >= 7 ? 2 : 1;
  const roles: WerewolfRole[] = [];

  for (let index = 0; index < werewolfCount; index += 1) {
    roles.push(WerewolfRole.WEREWOLF);
  }

  roles.push(WerewolfRole.SEER);
  roles.push(WerewolfRole.DOCTOR);

  if (safeCount >= 6) {
    roles.push(WerewolfRole.HUNTER);
  }
  if (safeCount >= 7) {
    roles.push(WerewolfRole.WITCH);
  }
  if (safeCount >= 8) {
    roles.push(WerewolfRole.LYCAN);
  }
  if (safeCount >= 9) {
    roles.push(WerewolfRole.MINION);
  }
  if (safeCount >= 12) {
    roles.push(WerewolfRole.HUNTER);
  }

  while (roles.length < safeCount) {
    roles.push(WerewolfRole.VILLAGER);
  }

  return roles;
}

function shuffleRoles(
  roles: WerewolfRole[],
  rng: () => number,
): WerewolfRole[] {
  const copy = [...roles];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    const current = copy[index];
    copy[index] = copy[swapIndex];
    copy[swapIndex] = current;
  }
  return copy;
}

/** Deterministic RNG (mulberry32) so every client derives the same role deal from a shared seed. */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The role deck for a player count, shuffled with a seeded RNG. Every client with the same seed and count derives the same deal, so roles are never sent over the wire. */
export function deriveWerewolfRoles(
  playerCount: number,
  seed: number,
): WerewolfRole[] {
  return shuffleRoles(buildRoleDeck(playerCount), createSeededRng(seed));
}

/** Advance past the current phase when its actor is missing or out of time: applies SKIP for the living actor, or advances directly when the role is gone. Used by the host for phase timeouts and when a player leaves mid-phase. */
export function skipCurrentPhase(
  state: WerewolfMatchState,
): WerewolfRuleResult {
  if (state.phase === WerewolfPhase.NIGHT_DOCTOR) {
    const doctor = state.players.find(
      (player) => player.isAlive && player.role === WerewolfRole.DOCTOR,
    );
    if (!doctor) {
      return { ok: true, state: advanceAfterNightDoctor(state) };
    }
    const result = applyWerewolfAction(state, {
      actionType: WerewolfActionType.SKIP,
      actorId: doctor.id,
    });
    // SKIP never carries Seer data; drop it to keep the plain result type.
    return { ok: result.ok, state: result.state, errorCode: result.errorCode };
  }
  if (state.phase === WerewolfPhase.NIGHT_WEREWOLF) {
    return { ok: true, state: finalizeWolfVotes(state) };
  }
  if (state.phase === WerewolfPhase.NIGHT_SEER) {
    const seer = state.players.find(
      (player) => player.isAlive && player.role === WerewolfRole.SEER,
    );
    if (!seer) {
      return { ok: true, state: advanceAfterNightSeer(state) };
    }
    const result = applyWerewolfAction(state, {
      actionType: WerewolfActionType.SKIP,
      actorId: seer.id,
    });
    // SKIP never carries Seer data; drop it to keep the plain result type.
    return { ok: result.ok, state: result.state, errorCode: result.errorCode };
  }
  if (state.phase === WerewolfPhase.NIGHT_WITCH) {
    const witch = state.players.find(
      (player) => player.isAlive && player.role === WerewolfRole.WITCH,
    );
    if (!witch) {
      return { ok: true, state: resolveDawn(state) };
    }
    const result = applyWerewolfAction(state, {
      actionType: WerewolfActionType.SKIP,
      actorId: witch.id,
    });
    return { ok: result.ok, state: result.state, errorCode: result.errorCode };
  }
  if (state.phase === WerewolfPhase.DAY_DAWN) {
    return { ok: true, state: advanceDawn(state) };
  }
  if (state.phase === WerewolfPhase.HUNTER_SHOT) {
    return { ok: true, state: resumeAfterHunterShot(state, null) };
  }
  if (state.phase === WerewolfPhase.DAY_VOTE) {
    return resolveDayVote(state);
  }
  return { ok: false, errorCode: "INVALID_PHASE", state };
}

function appendLog(
  logs: WerewolfRoundLog[],
  round: number,
  phase: WerewolfPhase,
  messageKey: string,
  actorId: string | null = null,
  targetId: string | null = null,
): WerewolfRoundLog[] {
  return [
    ...logs,
    {
      round,
      phase,
      messageKey,
      actorId,
      targetId,
    },
  ];
}

export function evaluateWerewolfWin(players: WerewolfPlayerState[]): {
  winnerFaction: WerewolfFaction | null;
  winReason: WerewolfWinReason | null;
} {
  const alivePlayers = players.filter((player) => player.isAlive);
  // The Minion counts as a wolf for parity: 1 wolf + 1 minion vs 1 villager
  // is a wolf win, the same as 2 wolves. The Lycan counts as a non-wolf.
  const aliveWerewolves = alivePlayers.filter(
    (player) =>
      player.role === WerewolfRole.WEREWOLF ||
      player.role === WerewolfRole.MINION,
  ).length;
  const aliveNonWerewolves = alivePlayers.length - aliveWerewolves;

  if (aliveWerewolves === 0) {
    return {
      winnerFaction: WerewolfFaction.VILLAGE,
      winReason: WerewolfWinReason.ALL_WEREWOLVES_ELIMINATED,
    };
  }

  if (aliveWerewolves >= aliveNonWerewolves) {
    return {
      winnerFaction: WerewolfFaction.WEREWOLF,
      winReason: WerewolfWinReason.WEREWOLVES_DOMINATE,
    };
  }

  return {
    winnerFaction: null,
    winReason: null,
  };
}

function resetVotes(players: WerewolfPlayerState[]): WerewolfPlayerState[] {
  return players.map((player) => ({
    ...player,
    votedTargetId: null,
  }));
}

export function createWerewolfMatch(
  inputs: WerewolfPlayerInput[],
  rng: () => number = Math.random,
): WerewolfRuleResult {
  if (inputs.length < MIN_PLAYERS) {
    return {
      ok: false,
      errorCode: "MIN_PLAYERS_REQUIRED",
      state: {
        phase: WerewolfPhase.LOBBY,
        round: 0,
        players: [],
        nightSavedPlayerId: null,
        nightKillTargetId: null,
        nightPoisonTargetId: null,
        nightWolfVotes: {},
        pendingHunterShot: null,
        lastNightEliminatedId: null,
        lastDayEliminatedId: null,
        winnerFaction: null,
        winReason: null,
        logs: [],
      },
    };
  }

  const assignedRoles = shuffleRoles(buildRoleDeck(inputs.length), rng);
  const players: WerewolfPlayerState[] = inputs.map((input, index) => {
    const role = assignedRoles[index];
    return {
      id: input.id,
      name: input.name,
      avatarUrl: input.avatarUrl,
      role,
      faction: getRoleFaction(role),
      isAlive: true,
      isBot: Boolean(input.isBot),
      lastProtectedRound: null,
      votedTargetId: null,
      lastInspectedPlayerId: null,
      lastInspectedResult: null,
      witchHealUsed: false,
      witchPoisonUsed: false,
    };
  });

  const initialLogs = appendLog(
    [],
    1,
    WerewolfPhase.NIGHT_DOCTOR,
    "werewolf.log.nightStart",
  );

  return {
    ok: true,
    state: {
      phase: WerewolfPhase.NIGHT_DOCTOR,
      round: 1,
      players,
      nightSavedPlayerId: null,
      nightKillTargetId: null,
      nightPoisonTargetId: null,
      nightWolfVotes: {},
      pendingHunterShot: null,
      lastNightEliminatedId: null,
      lastDayEliminatedId: null,
      winnerFaction: null,
      winReason: null,
      logs: initialLogs,
    },
  };
}

function hasAliveRole(
  players: WerewolfPlayerState[],
  role: WerewolfRole,
): boolean {
  return players.some((player) => player.isAlive && player.role === role);
}

function advanceAfterNightDoctor(
  state: WerewolfMatchState,
): WerewolfMatchState {
  if (hasAliveRole(state.players, WerewolfRole.WEREWOLF)) {
    return {
      ...state,
      phase: WerewolfPhase.NIGHT_WEREWOLF,
      logs: appendLog(
        state.logs,
        state.round,
        WerewolfPhase.NIGHT_WEREWOLF,
        "werewolf.log.werewolfTurn",
      ),
    };
  }
  return resolveDawn(state);
}

function advanceAfterNightWerewolf(
  state: WerewolfMatchState,
): WerewolfMatchState {
  if (hasAliveRole(state.players, WerewolfRole.SEER)) {
    return {
      ...state,
      phase: WerewolfPhase.NIGHT_SEER,
      logs: appendLog(
        state.logs,
        state.round,
        WerewolfPhase.NIGHT_SEER,
        "werewolf.log.seerTurn",
      ),
    };
  }
  return advanceAfterNightSeer(state);
}

/** The Witch acts last in the night: she reacts to the wolves' pick. */
function advanceAfterNightSeer(state: WerewolfMatchState): WerewolfMatchState {
  if (hasAliveRole(state.players, WerewolfRole.WITCH)) {
    return {
      ...state,
      phase: WerewolfPhase.NIGHT_WITCH,
      logs: appendLog(
        state.logs,
        state.round,
        WerewolfPhase.NIGHT_WITCH,
        "werewolf.log.witchTurn",
      ),
    };
  }
  return resolveDawn(state);
}

function resolveDawn(state: WerewolfMatchState): WerewolfMatchState {
  const eliminatedIds: string[] = [];
  let logs = state.logs;

  const updatedPlayers = state.players.map((player) => {
    const isWolfVictim =
      state.nightKillTargetId &&
      player.id === state.nightKillTargetId &&
      player.id !== state.nightSavedPlayerId;
    // Poison bypasses the Doctor's save (and a Witch heal).
    const isPoisonVictim =
      state.nightPoisonTargetId && player.id === state.nightPoisonTargetId;
    if (player.isAlive && (isWolfVictim || isPoisonVictim)) {
      eliminatedIds.push(player.id);
      return {
        ...player,
        isAlive: false,
      };
    }
    return player;
  });

  const wolfVictimId =
    eliminatedIds.find((id) => id === state.nightKillTargetId) ?? null;
  const poisonVictimId =
    eliminatedIds.find((id) => id === state.nightPoisonTargetId) ?? null;
  const eliminatedId = wolfVictimId ?? poisonVictimId;

  if (wolfVictimId) {
    logs = appendLog(
      logs,
      state.round,
      WerewolfPhase.DAY_DAWN,
      "werewolf.log.nightEliminated",
      null,
      wolfVictimId,
    );
  }
  if (poisonVictimId && poisonVictimId !== wolfVictimId) {
    logs = appendLog(
      logs,
      state.round,
      WerewolfPhase.DAY_DAWN,
      "werewolf.log.nightEliminated",
      null,
      poisonVictimId,
    );
  }
  if (!eliminatedId) {
    logs = appendLog(
      logs,
      state.round,
      WerewolfPhase.DAY_DAWN,
      "werewolf.log.nightSafe",
      null,
      state.nightSavedPlayerId,
    );
  }

  // If two Hunters die in one night (wolf victim + poison victim at 12
  // players), only the first gets a shot: the engine holds a single
  // pendingHunterShot. The wolf victim's Hunter shoots first.
  const eliminatedHunter =
    updatedPlayers.find(
      (player) =>
        player.id === wolfVictimId && player.role === WerewolfRole.HUNTER,
    ) ??
    updatedPlayers.find(
      (player) =>
        player.id === poisonVictimId && player.role === WerewolfRole.HUNTER,
    );
  if (eliminatedHunter) {
    // The Hunter shoots before the win check runs — the shot can flip the outcome.
    return {
      ...state,
      phase: WerewolfPhase.HUNTER_SHOT,
      players: updatedPlayers,
      lastNightEliminatedId: eliminatedId,
      pendingHunterShot: {
        hunterId: eliminatedHunter.id,
        resumePhase: WerewolfPhase.DAY_DAWN,
        resumeRound: state.round,
      },
      logs,
    };
  }

  const winStatus = evaluateWerewolfWin(updatedPlayers);
  if (winStatus.winnerFaction) {
    return {
      ...state,
      phase: WerewolfPhase.GAME_OVER,
      players: updatedPlayers,
      lastNightEliminatedId: eliminatedId,
      winnerFaction: winStatus.winnerFaction,
      winReason: winStatus.winReason,
      logs,
    };
  }

  return {
    ...state,
    phase: WerewolfPhase.DAY_DAWN,
    players: updatedPlayers,
    lastNightEliminatedId: eliminatedId,
    logs,
  };
}

function advanceDawn(state: WerewolfMatchState): WerewolfMatchState {
  return {
    ...state,
    phase: WerewolfPhase.DAY_VOTE,
    players: resetVotes(state.players),
    logs: appendLog(
      state.logs,
      state.round,
      WerewolfPhase.DAY_VOTE,
      "werewolf.log.dayVoteStart",
    ),
  };
}

function resumeAfterHunterShot(
  state: WerewolfMatchState,
  shotTargetId: string | null,
): WerewolfMatchState {
  const pending = state.pendingHunterShot;
  if (!pending) return state;
  let players = state.players;
  let logs = state.logs;
  if (shotTargetId) {
    players = players.map((player) =>
      player.id === shotTargetId ? { ...player, isAlive: false } : player,
    );
    logs = appendLog(
      logs,
      state.round,
      WerewolfPhase.HUNTER_SHOT,
      "werewolf.log.hunterShot",
      pending.hunterId,
      shotTargetId,
    );
  }
  const winStatus = evaluateWerewolfWin(players);
  if (winStatus.winnerFaction) {
    return {
      ...state,
      phase: WerewolfPhase.GAME_OVER,
      players,
      pendingHunterShot: null,
      winnerFaction: winStatus.winnerFaction,
      winReason: winStatus.winReason,
      logs,
    };
  }
  const shotTarget = shotTargetId
    ? players.find((player) => player.id === shotTargetId)
    : undefined;
  if (shotTarget?.role === WerewolfRole.HUNTER) {
    // A shot Hunter gets a shot of their own before the game resumes.
    return {
      ...state,
      phase: WerewolfPhase.HUNTER_SHOT,
      players,
      pendingHunterShot: {
        hunterId: shotTarget.id,
        resumePhase: pending.resumePhase,
        resumeRound: pending.resumeRound,
      },
      logs,
    };
  }
  if (pending.resumePhase === WerewolfPhase.DAY_DAWN) {
    return {
      ...state,
      phase: WerewolfPhase.DAY_DAWN,
      players,
      pendingHunterShot: null,
      logs,
    };
  }
  return {
    ...state,
    phase: pending.resumePhase,
    round: pending.resumeRound,
    players: resetVotes(players),
    nightSavedPlayerId: null,
    nightKillTargetId: null,
    nightPoisonTargetId: null,
    pendingHunterShot: null,
    logs: appendLog(
      logs,
      pending.resumeRound,
      pending.resumePhase,
      "werewolf.log.nightStart",
    ),
  };
}

/** Tally the wolves' votes and advance: majority target wins, a tie (or no votes) means no kill. */
function finalizeWolfVotes(state: WerewolfMatchState): WerewolfMatchState {
  const votes = state.nightWolfVotes ?? {};
  const counts = new Map<string, number>();
  for (const targetId of Object.values(votes)) {
    if (targetId) {
      counts.set(targetId, (counts.get(targetId) ?? 0) + 1);
    }
  }
  let targetId: string | null = null;
  let best = 0;
  let tie = false;
  for (const [candidateId, count] of counts.entries()) {
    if (count > best) {
      best = count;
      targetId = candidateId;
      tie = false;
    } else if (count === best && count > 0) {
      tie = true;
    }
  }
  if (tie) targetId = null;
  const logs = targetId
    ? appendLog(
        state.logs,
        state.round,
        WerewolfPhase.NIGHT_WEREWOLF,
        "werewolf.log.werewolfTargeted",
        null,
        targetId,
      )
    : state.logs;
  return advanceAfterNightWerewolf({
    ...state,
    nightWolfVotes: {},
    nightKillTargetId: targetId,
    logs,
  });
}

function tallyDayVotes(players: WerewolfPlayerState[]): string | null {
  const voteCounts = new Map<string, number>();

  for (const player of players) {
    if (!player.isAlive || !player.votedTargetId) {
      continue;
    }
    const currentCount = voteCounts.get(player.votedTargetId) ?? 0;
    voteCounts.set(player.votedTargetId, currentCount + 1);
  }

  let topTargetId: string | null = null;
  let highestVotes = 0;
  let hasTie = false;

  for (const [targetId, count] of voteCounts.entries()) {
    if (count > highestVotes) {
      highestVotes = count;
      topTargetId = targetId;
      hasTie = false;
    } else if (count === highestVotes && count > 0) {
      hasTie = true;
    }
  }

  if (hasTie || highestVotes === 0) {
    return null;
  }

  return topTargetId;
}

export function resolveDayVote(state: WerewolfMatchState): WerewolfRuleResult {
  if (state.phase !== WerewolfPhase.DAY_VOTE) {
    return {
      ok: false,
      errorCode: "INVALID_PHASE",
      state,
    };
  }

  const eliminatedId = tallyDayVotes(state.players);
  let logs = state.logs;

  const playersAfterVote = state.players.map((player) => {
    if (eliminatedId && player.id === eliminatedId) {
      return {
        ...player,
        isAlive: false,
      };
    }
    return {
      ...player,
      votedTargetId: null,
    };
  });

  if (eliminatedId) {
    logs = appendLog(
      logs,
      state.round,
      WerewolfPhase.DAY_VOTE,
      "werewolf.log.dayEliminated",
      null,
      eliminatedId,
    );
  } else {
    logs = appendLog(
      logs,
      state.round,
      WerewolfPhase.DAY_VOTE,
      "werewolf.log.dayTieNoElimination",
    );
  }

  const nextRound = state.round + 1;
  const nextPhase = hasAliveRole(playersAfterVote, WerewolfRole.DOCTOR)
    ? WerewolfPhase.NIGHT_DOCTOR
    : WerewolfPhase.NIGHT_WEREWOLF;

  const eliminatedPlayer = eliminatedId
    ? playersAfterVote.find((player) => player.id === eliminatedId)
    : undefined;
  if (eliminatedPlayer?.role === WerewolfRole.HUNTER) {
    return {
      ok: true,
      state: {
        ...state,
        phase: WerewolfPhase.HUNTER_SHOT,
        players: playersAfterVote,
        lastDayEliminatedId: eliminatedId,
        pendingHunterShot: {
          hunterId: eliminatedPlayer.id,
          resumePhase: nextPhase,
          resumeRound: nextRound,
        },
        logs,
      },
    };
  }

  const winStatus = evaluateWerewolfWin(playersAfterVote);
  if (winStatus.winnerFaction) {
    return {
      ok: true,
      state: {
        ...state,
        phase: WerewolfPhase.GAME_OVER,
        players: playersAfterVote,
        lastDayEliminatedId: eliminatedId,
        winnerFaction: winStatus.winnerFaction,
        winReason: winStatus.winReason,
        logs,
      },
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      phase: nextPhase,
      round: nextRound,
      players: playersAfterVote,
      nightSavedPlayerId: null,
      nightKillTargetId: null,
      nightPoisonTargetId: null,
      lastDayEliminatedId: eliminatedId,
      logs: appendLog(logs, nextRound, nextPhase, "werewolf.log.nightStart"),
    },
  };
}

export function applyWerewolfAction(
  state: WerewolfMatchState,
  payload: WerewolfActionPayload,
): WerewolfRuleResult<WerewolfSeerResult | undefined> {
  if (state.phase === WerewolfPhase.HUNTER_SHOT) {
    // The Hunter is already dead here, so this branch runs before the alive check.
    const pending = state.pendingHunterShot;
    if (!pending || payload.actorId !== pending.hunterId) {
      return { ok: false, errorCode: "INVALID_ACTOR", state };
    }
    if (payload.actionType === WerewolfActionType.SKIP || !payload.targetId) {
      return { ok: true, state: resumeAfterHunterShot(state, null) };
    }
    if (payload.actionType !== WerewolfActionType.HUNTER_SHOT) {
      return { ok: false, errorCode: "INVALID_VOTE_ACTION", state };
    }
    const target = state.players.find(
      (player) => player.id === payload.targetId && player.isAlive,
    );
    if (!target) {
      return { ok: false, errorCode: "INVALID_TARGET", state };
    }
    return { ok: true, state: resumeAfterHunterShot(state, target.id) };
  }

  const actor = state.players.find((player) => player.id === payload.actorId);
  if (!actor || !actor.isAlive) {
    return {
      ok: false,
      errorCode: "INVALID_ACTOR",
      state,
    };
  }

  if (state.phase === WerewolfPhase.NIGHT_DOCTOR) {
    if (actor.role !== WerewolfRole.DOCTOR) {
      return { ok: false, errorCode: "ROLE_MISMATCH", state };
    }
    if (payload.actionType === WerewolfActionType.SKIP || !payload.targetId) {
      const nextState = advanceAfterNightDoctor({
        ...state,
        nightSavedPlayerId: null,
      });
      return { ok: true, state: nextState };
    }
    if (
      actor.lastProtectedRound === state.round - 1 &&
      payload.targetId === state.nightSavedPlayerId
    ) {
      return { ok: false, errorCode: "CONSECUTIVE_PROTECT_FORBIDDEN", state };
    }
    const target = state.players.find(
      (player) => player.id === payload.targetId && player.isAlive,
    );
    if (!target) {
      return { ok: false, errorCode: "INVALID_TARGET", state };
    }

    const updatedPlayers = state.players.map((player) =>
      player.id === actor.id
        ? { ...player, lastProtectedRound: state.round }
        : player,
    );

    const nextState = advanceAfterNightDoctor({
      ...state,
      players: updatedPlayers,
      nightSavedPlayerId: target.id,
      logs: appendLog(
        state.logs,
        state.round,
        WerewolfPhase.NIGHT_DOCTOR,
        "werewolf.log.doctorProtected",
        actor.id,
        target.id,
      ),
    });

    return { ok: true, state: nextState };
  }

  if (state.phase === WerewolfPhase.NIGHT_WEREWOLF) {
    if (actor.role !== WerewolfRole.WEREWOLF) {
      return { ok: false, errorCode: "ROLE_MISMATCH", state };
    }
    const aliveWolves = state.players.filter(
      (player) => player.isAlive && player.role === WerewolfRole.WEREWOLF,
    );
    const votes: Record<string, string | null> = {
      ...(state.nightWolfVotes ?? {}),
    };
    if (payload.actionType === WerewolfActionType.SKIP || !payload.targetId) {
      votes[actor.id] = null;
    } else {
      const target = state.players.find(
        (player) =>
          player.id === payload.targetId &&
          player.isAlive &&
          player.role !== WerewolfRole.WEREWOLF,
      );
      if (!target) {
        return { ok: false, errorCode: "INVALID_TARGET", state };
      }
      votes[actor.id] = target.id;
    }
    const votedCount = aliveWolves.filter((wolf) => wolf.id in votes).length;
    if (votedCount < aliveWolves.length) {
      return { ok: true, state: { ...state, nightWolfVotes: votes } };
    }
    return {
      ok: true,
      state: finalizeWolfVotes({ ...state, nightWolfVotes: votes }),
    };
  }

  if (state.phase === WerewolfPhase.NIGHT_SEER) {
    if (actor.role !== WerewolfRole.SEER) {
      return { ok: false, errorCode: "ROLE_MISMATCH", state };
    }
    if (payload.actionType === WerewolfActionType.SKIP || !payload.targetId) {
      return { ok: true, state: advanceAfterNightSeer(state) };
    }
    const target = state.players.find(
      (player) =>
        player.id === payload.targetId &&
        player.isAlive &&
        player.id !== actor.id,
    );
    if (!target) {
      return { ok: false, errorCode: "INVALID_TARGET", state };
    }

    // A Lycan reads as a werewolf to the Seer; a Minion reads as a villager.
    const inspectionResult =
      target.role === WerewolfRole.WEREWOLF ||
      target.role === WerewolfRole.LYCAN
        ? WerewolfSeerResult.WEREWOLF
        : WerewolfSeerResult.VILLAGER;

    const updatedPlayers = state.players.map((player) =>
      player.id === actor.id
        ? {
            ...player,
            lastInspectedPlayerId: target.id,
            lastInspectedResult: inspectionResult,
          }
        : player,
    );

    const nextState = advanceAfterNightSeer({
      ...state,
      players: updatedPlayers,
      logs: appendLog(
        state.logs,
        state.round,
        WerewolfPhase.NIGHT_SEER,
        "werewolf.log.seerInspected",
        actor.id,
        target.id,
      ),
    });

    return { ok: true, state: nextState, data: inspectionResult };
  }

  if (state.phase === WerewolfPhase.NIGHT_WITCH) {
    if (actor.role !== WerewolfRole.WITCH) {
      return { ok: false, errorCode: "ROLE_MISMATCH", state };
    }
    if (payload.actionType === WerewolfActionType.SKIP || !payload.targetId) {
      return { ok: true, state: resolveDawn(state) };
    }
    if (
      payload.actionType !== WerewolfActionType.WITCH_HEAL &&
      payload.actionType !== WerewolfActionType.WITCH_POISON
    ) {
      return { ok: false, errorCode: "INVALID_VOTE_ACTION", state };
    }
    const target = state.players.find(
      (player) => player.id === payload.targetId && player.isAlive,
    );
    if (!target) {
      return { ok: false, errorCode: "INVALID_TARGET", state };
    }
    if (payload.actionType === WerewolfActionType.WITCH_HEAL) {
      if (actor.witchHealUsed) {
        return { ok: false, errorCode: "WITCH_POTION_USED", state };
      }
      const updatedPlayers = state.players.map((player) =>
        player.id === actor.id ? { ...player, witchHealUsed: true } : player,
      );
      // Healing stays in NIGHT_WITCH: the Witch may still poison this night.
      return {
        ok: true,
        state: {
          ...state,
          players: updatedPlayers,
          nightSavedPlayerId: target.id,
          logs: appendLog(
            state.logs,
            state.round,
            WerewolfPhase.NIGHT_WITCH,
            "werewolf.log.witchHealed",
            actor.id,
            target.id,
          ),
        },
      };
    }
    if (actor.witchPoisonUsed) {
      return { ok: false, errorCode: "WITCH_POTION_USED", state };
    }
    const updatedPlayers = state.players.map((player) =>
      player.id === actor.id ? { ...player, witchPoisonUsed: true } : player,
    );
    // Poisoning stays in NIGHT_WITCH: the Witch may still heal this night;
    // SKIP (or the phase timeout) ends her turn and resolves the dawn.
    return {
      ok: true,
      state: {
        ...state,
        players: updatedPlayers,
        nightPoisonTargetId: target.id,
        logs: appendLog(
          state.logs,
          state.round,
          WerewolfPhase.NIGHT_WITCH,
          "werewolf.log.witchPoisoned",
          actor.id,
          target.id,
        ),
      },
    };
  }

  if (state.phase === WerewolfPhase.DAY_VOTE) {
    if (
      payload.actionType !== WerewolfActionType.ELIMINATE_VOTE ||
      !payload.targetId
    ) {
      return { ok: false, errorCode: "INVALID_VOTE_ACTION", state };
    }
    const target = state.players.find(
      (player) => player.id === payload.targetId && player.isAlive,
    );
    if (!target) {
      return { ok: false, errorCode: "INVALID_TARGET", state };
    }

    const updatedPlayers = state.players.map((player) =>
      player.id === actor.id ? { ...player, votedTargetId: target.id } : player,
    );

    return {
      ok: true,
      state: {
        ...state,
        players: updatedPlayers,
      },
    };
  }

  return { ok: false, errorCode: "INVALID_PHASE", state };
}
