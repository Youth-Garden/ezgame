import { describe, expect, test } from "bun:test";
import {
  WerewolfActionType,
  WerewolfFaction,
  WerewolfMatchState,
  WerewolfPhase,
  WerewolfPlayerInput,
  WerewolfPlayerState,
  WerewolfRole,
  WerewolfSeerResult,
  WerewolfWinReason,
} from "@/features/werewolf/types";
import {
  applyWerewolfAction,
  buildRoleDeck,
  createSeededRng,
  createWerewolfMatch,
  deriveWerewolfRoles,
  evaluateWerewolfWin,
  getRoleFaction,
  resolveDayVote,
  skipCurrentPhase,
} from "@/features/werewolf/utils/werewolf-rules";

function makeInputs(count: number): WerewolfPlayerInput[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `player-${index + 1}`,
    name: `Player ${index + 1}`,
    avatarUrl: "/logo.png",
    isBot: index > 0,
  }));
}

function makeDeterministicPlayers(
  roles: WerewolfRole[],
): WerewolfPlayerState[] {
  return roles.map((role, index) => ({
    id: `u-${index + 1}`,
    name: `User ${index + 1}`,
    avatarUrl: "/logo.png",
    role,
    faction:
      role === WerewolfRole.WEREWOLF
        ? WerewolfFaction.WEREWOLF
        : WerewolfFaction.VILLAGE,
    isAlive: true,
    isBot: false,
    lastProtectedRound: null,
    votedTargetId: null,
    lastInspectedPlayerId: null,
    lastInspectedResult: null,
    witchHealUsed: false,
    witchPoisonUsed: false,
  }));
}

function makeState(
  roles: WerewolfRole[],
  phase: WerewolfPhase,
  round = 1,
): WerewolfMatchState {
  return {
    phase,
    round,
    players: makeDeterministicPlayers(roles),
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
  };
}

describe("werewolf-rules", () => {
  test("builds the phase-1 role deck for every player count 6-12", () => {
    // Exact multisets from plan section 3.4: Witch joins at 7, Lycan at 8,
    // Minion at 9; wolf counts (1/2/3) and Hunter thresholds (1 at 6+,
    // 2nd at 12) are unchanged.
    const expected: Record<number, Partial<Record<WerewolfRole, number>>> = {
      6: {
        [WerewolfRole.WEREWOLF]: 1,
        [WerewolfRole.SEER]: 1,
        [WerewolfRole.DOCTOR]: 1,
        [WerewolfRole.HUNTER]: 1,
        [WerewolfRole.VILLAGER]: 2,
      },
      7: {
        [WerewolfRole.WEREWOLF]: 2,
        [WerewolfRole.SEER]: 1,
        [WerewolfRole.DOCTOR]: 1,
        [WerewolfRole.HUNTER]: 1,
        [WerewolfRole.WITCH]: 1,
        [WerewolfRole.VILLAGER]: 1,
      },
      8: {
        [WerewolfRole.WEREWOLF]: 2,
        [WerewolfRole.SEER]: 1,
        [WerewolfRole.DOCTOR]: 1,
        [WerewolfRole.HUNTER]: 1,
        [WerewolfRole.WITCH]: 1,
        [WerewolfRole.LYCAN]: 1,
        [WerewolfRole.VILLAGER]: 1,
      },
      9: {
        [WerewolfRole.WEREWOLF]: 2,
        [WerewolfRole.SEER]: 1,
        [WerewolfRole.DOCTOR]: 1,
        [WerewolfRole.HUNTER]: 1,
        [WerewolfRole.WITCH]: 1,
        [WerewolfRole.LYCAN]: 1,
        [WerewolfRole.MINION]: 1,
        [WerewolfRole.VILLAGER]: 1,
      },
      10: {
        [WerewolfRole.WEREWOLF]: 3,
        [WerewolfRole.SEER]: 1,
        [WerewolfRole.DOCTOR]: 1,
        [WerewolfRole.HUNTER]: 1,
        [WerewolfRole.WITCH]: 1,
        [WerewolfRole.LYCAN]: 1,
        [WerewolfRole.MINION]: 1,
        [WerewolfRole.VILLAGER]: 1,
      },
      11: {
        [WerewolfRole.WEREWOLF]: 3,
        [WerewolfRole.SEER]: 1,
        [WerewolfRole.DOCTOR]: 1,
        [WerewolfRole.HUNTER]: 1,
        [WerewolfRole.WITCH]: 1,
        [WerewolfRole.LYCAN]: 1,
        [WerewolfRole.MINION]: 1,
        [WerewolfRole.VILLAGER]: 2,
      },
      12: {
        [WerewolfRole.WEREWOLF]: 3,
        [WerewolfRole.SEER]: 1,
        [WerewolfRole.DOCTOR]: 1,
        [WerewolfRole.HUNTER]: 2,
        [WerewolfRole.WITCH]: 1,
        [WerewolfRole.LYCAN]: 1,
        [WerewolfRole.MINION]: 1,
        [WerewolfRole.VILLAGER]: 2,
      },
    };
    for (const [count, counts] of Object.entries(expected)) {
      const deck = buildRoleDeck(Number(count));
      expect(deck).toHaveLength(Number(count));
      for (const [role, count] of Object.entries(counts)) {
        expect(deck.filter((deckRole) => deckRole === role)).toHaveLength(
          count,
        );
      }
    }
    const fourDeck = buildRoleDeck(4);
    expect(fourDeck).toHaveLength(4);
    expect(
      fourDeck.filter((role) => role === WerewolfRole.WEREWOLF),
    ).toHaveLength(1);
  });

  test("rejects match creation below minimum players", () => {
    const result = createWerewolfMatch(makeInputs(3));
    expect(result.ok).toBe(false);
    expect(result.errorCode).toBe("MIN_PLAYERS_REQUIRED");
  });

  test("doctor protection saves werewolf target at dawn", () => {
    const baseState = makeState(
      [
        WerewolfRole.DOCTOR,
        WerewolfRole.WEREWOLF,
        WerewolfRole.SEER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.NIGHT_DOCTOR,
    );

    const afterDoctor = applyWerewolfAction(baseState, {
      actionType: WerewolfActionType.PROTECT,
      actorId: "u-1",
      targetId: "u-4",
    });
    expect(afterDoctor.ok).toBe(true);
    expect(afterDoctor.state.phase).toBe(WerewolfPhase.NIGHT_WEREWOLF);

    const afterWolf = applyWerewolfAction(afterDoctor.state, {
      actionType: WerewolfActionType.KILL_VOTE,
      actorId: "u-2",
      targetId: "u-4",
    });
    expect(afterWolf.ok).toBe(true);
    expect(afterWolf.state.phase).toBe(WerewolfPhase.NIGHT_SEER);

    const afterSeer = applyWerewolfAction(afterWolf.state, {
      actionType: WerewolfActionType.INSPECT,
      actorId: "u-3",
      targetId: "u-2",
    });
    expect(afterSeer.ok).toBe(true);
    expect(afterSeer.data).toBe(WerewolfSeerResult.WEREWOLF);
    expect(afterSeer.state.phase).toBe(WerewolfPhase.DAY_DAWN);
    expect(afterSeer.state.lastNightEliminatedId).toBeNull();
    expect(
      afterSeer.state.players.find((player) => player.id === "u-4")?.isAlive,
    ).toBe(true);

    const dawn = skipCurrentPhase(afterSeer.state);
    expect(dawn.ok).toBe(true);
    expect(dawn.state.phase).toBe(WerewolfPhase.DAY_VOTE);
  });

  test("eliminates unprotected target at dawn and resolves day vote", () => {
    const state = makeState(
      [
        WerewolfRole.WEREWOLF,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.NIGHT_WEREWOLF,
    );

    const dawnResult = applyWerewolfAction(state, {
      actionType: WerewolfActionType.KILL_VOTE,
      actorId: "u-1",
      targetId: "u-2",
    });
    expect(dawnResult.ok).toBe(true);
    expect(dawnResult.state.lastNightEliminatedId).toBe("u-2");
    expect(dawnResult.state.phase).toBe(WerewolfPhase.DAY_DAWN);

    const dawn = skipCurrentPhase(dawnResult.state);
    expect(dawn.state.phase).toBe(WerewolfPhase.DAY_VOTE);

    const v1 = applyWerewolfAction(dawn.state, {
      actionType: WerewolfActionType.ELIMINATE_VOTE,
      actorId: "u-3",
      targetId: "u-1",
    });
    const v2 = applyWerewolfAction(v1.state, {
      actionType: WerewolfActionType.ELIMINATE_VOTE,
      actorId: "u-4",
      targetId: "u-1",
    });

    const dayResolution = resolveDayVote(v2.state);
    expect(dayResolution.ok).toBe(true);
    expect(dayResolution.state.phase).toBe(WerewolfPhase.GAME_OVER);
    expect(dayResolution.state.winnerFaction).toBe(WerewolfFaction.VILLAGE);
    expect(dayResolution.state.winReason).toBe(
      WerewolfWinReason.ALL_WEREWOLVES_ELIMINATED,
    );
  });

  test("detects werewolf dominance win condition", () => {
    const players = makeDeterministicPlayers([
      WerewolfRole.WEREWOLF,
      WerewolfRole.VILLAGER,
    ]);
    const outcome = evaluateWerewolfWin(players);
    expect(outcome.winnerFaction).toBe(WerewolfFaction.WEREWOLF);
    expect(outcome.winReason).toBe(WerewolfWinReason.WEREWOLVES_DOMINATE);
  });

  test("dawn reveals the night kill before the day vote", () => {
    const state = makeState(
      [
        WerewolfRole.WEREWOLF,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.NIGHT_WEREWOLF,
    );
    const kill = applyWerewolfAction(state, {
      actionType: WerewolfActionType.KILL_VOTE,
      actorId: "u-1",
      targetId: "u-2",
    });
    expect(kill.state.phase).toBe(WerewolfPhase.DAY_DAWN);
    expect(kill.state.lastNightEliminatedId).toBe("u-2");
    const dawn = skipCurrentPhase(kill.state);
    expect(dawn.state.phase).toBe(WerewolfPhase.DAY_VOTE);
  });

  test("two wolves agreeing on a target kill at dawn", () => {
    const state = makeState(
      [
        WerewolfRole.WEREWOLF,
        WerewolfRole.WEREWOLF,
        WerewolfRole.SEER,
        WerewolfRole.DOCTOR,
        WerewolfRole.HUNTER,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.NIGHT_WEREWOLF,
    );
    const first = applyWerewolfAction(state, {
      actionType: WerewolfActionType.KILL_VOTE,
      actorId: "u-1",
      targetId: "u-6",
    });
    expect(first.ok).toBe(true);
    expect(first.state.phase).toBe(WerewolfPhase.NIGHT_WEREWOLF);
    const second = applyWerewolfAction(first.state, {
      actionType: WerewolfActionType.KILL_VOTE,
      actorId: "u-2",
      targetId: "u-6",
    });
    expect(second.ok).toBe(true);
    expect(second.state.phase).toBe(WerewolfPhase.NIGHT_SEER);
    expect(second.state.nightKillTargetId).toBe("u-6");
  });

  test("two wolves splitting votes means no kill", () => {
    const state = makeState(
      [
        WerewolfRole.WEREWOLF,
        WerewolfRole.WEREWOLF,
        WerewolfRole.SEER,
        WerewolfRole.DOCTOR,
        WerewolfRole.HUNTER,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.NIGHT_WEREWOLF,
    );
    const first = applyWerewolfAction(state, {
      actionType: WerewolfActionType.KILL_VOTE,
      actorId: "u-1",
      targetId: "u-6",
    });
    expect(first.state.phase).toBe(WerewolfPhase.NIGHT_WEREWOLF);
    const second = applyWerewolfAction(first.state, {
      actionType: WerewolfActionType.KILL_VOTE,
      actorId: "u-2",
      targetId: "u-7",
    });
    expect(second.ok).toBe(true);
    expect(second.state.phase).toBe(WerewolfPhase.NIGHT_SEER);
    expect(second.state.nightKillTargetId).toBeNull();
  });

  test("one wolf voting while the other abstains still kills", () => {
    const state = makeState(
      [
        WerewolfRole.WEREWOLF,
        WerewolfRole.WEREWOLF,
        WerewolfRole.SEER,
        WerewolfRole.DOCTOR,
        WerewolfRole.HUNTER,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.NIGHT_WEREWOLF,
    );
    const first = applyWerewolfAction(state, {
      actionType: WerewolfActionType.KILL_VOTE,
      actorId: "u-1",
      targetId: "u-6",
    });
    expect(first.state.phase).toBe(WerewolfPhase.NIGHT_WEREWOLF);
    const second = applyWerewolfAction(first.state, {
      actionType: WerewolfActionType.SKIP,
      actorId: "u-2",
    });
    expect(second.ok).toBe(true);
    expect(second.state.phase).toBe(WerewolfPhase.NIGHT_SEER);
    expect(second.state.nightKillTargetId).toBe("u-6");
  });

  test("hunter shot at night can kill the last wolf and win the game", () => {
    const state = makeState(
      [
        WerewolfRole.WEREWOLF,
        WerewolfRole.HUNTER,
        WerewolfRole.SEER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.NIGHT_WEREWOLF,
    );
    const wolfVote = applyWerewolfAction(state, {
      actionType: WerewolfActionType.KILL_VOTE,
      actorId: "u-1",
      targetId: "u-2",
    });
    expect(wolfVote.ok).toBe(true);
    expect(wolfVote.state.phase).toBe(WerewolfPhase.NIGHT_SEER);
    const seerSkip = applyWerewolfAction(wolfVote.state, {
      actionType: WerewolfActionType.SKIP,
      actorId: "u-3",
    });
    expect(seerSkip.state.phase).toBe(WerewolfPhase.HUNTER_SHOT);
    expect(seerSkip.state.pendingHunterShot?.hunterId).toBe("u-2");
    const shot = applyWerewolfAction(seerSkip.state, {
      actionType: WerewolfActionType.HUNTER_SHOT,
      actorId: "u-2",
      targetId: "u-1",
    });
    expect(shot.ok).toBe(true);
    expect(shot.state.phase).toBe(WerewolfPhase.GAME_OVER);
    expect(shot.state.winnerFaction).toBe(WerewolfFaction.VILLAGE);
    expect(
      shot.state.players.find((player) => player.id === "u-1")?.isAlive,
    ).toBe(false);
  });

  test("hunter voted out by day shoots before the next night", () => {
    const state = makeState(
      [
        WerewolfRole.WEREWOLF,
        WerewolfRole.HUNTER,
        WerewolfRole.SEER,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.DAY_VOTE,
    );
    const v1 = applyWerewolfAction(state, {
      actionType: WerewolfActionType.ELIMINATE_VOTE,
      actorId: "u-3",
      targetId: "u-2",
    });
    const v2 = applyWerewolfAction(v1.state, {
      actionType: WerewolfActionType.ELIMINATE_VOTE,
      actorId: "u-4",
      targetId: "u-2",
    });
    const v3 = applyWerewolfAction(v2.state, {
      actionType: WerewolfActionType.ELIMINATE_VOTE,
      actorId: "u-5",
      targetId: "u-2",
    });
    const dayResolution = resolveDayVote(v3.state);
    expect(dayResolution.ok).toBe(true);
    expect(dayResolution.state.phase).toBe(WerewolfPhase.HUNTER_SHOT);
    expect(dayResolution.state.pendingHunterShot?.hunterId).toBe("u-2");
    const shot = applyWerewolfAction(dayResolution.state, {
      actionType: WerewolfActionType.HUNTER_SHOT,
      actorId: "u-2",
      targetId: "u-4",
    });
    expect(shot.ok).toBe(true);
    expect(shot.state.phase).toBe(WerewolfPhase.NIGHT_WEREWOLF);
    expect(shot.state.round).toBe(2);
    expect(
      shot.state.players.find((player) => player.id === "u-4")?.isAlive,
    ).toBe(false);
    expect(shot.state.winnerFaction).toBeNull();
  });

  test("a shot hunter gets a shot of their own", () => {
    const state = makeState(
      [
        WerewolfRole.WEREWOLF,
        WerewolfRole.HUNTER,
        WerewolfRole.HUNTER,
        WerewolfRole.SEER,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.NIGHT_WEREWOLF,
    );
    const wolfVote = applyWerewolfAction(state, {
      actionType: WerewolfActionType.KILL_VOTE,
      actorId: "u-1",
      targetId: "u-2",
    });
    expect(wolfVote.state.phase).toBe(WerewolfPhase.NIGHT_SEER);
    const seerSkip = applyWerewolfAction(wolfVote.state, {
      actionType: WerewolfActionType.SKIP,
      actorId: "u-4",
    });
    expect(seerSkip.state.phase).toBe(WerewolfPhase.HUNTER_SHOT);
    expect(seerSkip.state.pendingHunterShot?.hunterId).toBe("u-2");
    const firstShot = applyWerewolfAction(seerSkip.state, {
      actionType: WerewolfActionType.HUNTER_SHOT,
      actorId: "u-2",
      targetId: "u-3",
    });
    expect(firstShot.ok).toBe(true);
    expect(firstShot.state.phase).toBe(WerewolfPhase.HUNTER_SHOT);
    expect(firstShot.state.pendingHunterShot?.hunterId).toBe("u-3");
    const secondShot = applyWerewolfAction(firstShot.state, {
      actionType: WerewolfActionType.HUNTER_SHOT,
      actorId: "u-3",
      targetId: "u-1",
    });
    expect(secondShot.ok).toBe(true);
    expect(secondShot.state.phase).toBe(WerewolfPhase.GAME_OVER);
    expect(secondShot.state.winnerFaction).toBe(WerewolfFaction.VILLAGE);
  });

  test("a tied day vote eliminates nobody and starts the next night", () => {
    const state = makeState(
      [
        WerewolfRole.WEREWOLF,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.DAY_VOTE,
    );
    const v1 = applyWerewolfAction(state, {
      actionType: WerewolfActionType.ELIMINATE_VOTE,
      actorId: "u-2",
      targetId: "u-1",
    });
    const v2 = applyWerewolfAction(v1.state, {
      actionType: WerewolfActionType.ELIMINATE_VOTE,
      actorId: "u-3",
      targetId: "u-4",
    });
    const v3 = applyWerewolfAction(v2.state, {
      actionType: WerewolfActionType.ELIMINATE_VOTE,
      actorId: "u-4",
      targetId: "u-3",
    });
    const resolution = resolveDayVote(v3.state);
    expect(resolution.ok).toBe(true);
    expect(resolution.state.lastDayEliminatedId).toBeNull();
    expect(resolution.state.phase).toBe(WerewolfPhase.NIGHT_WEREWOLF);
    expect(resolution.state.round).toBe(2);
  });

  test("seer inspecting a villager learns they are not a wolf", () => {
    const state = makeState(
      [
        WerewolfRole.DOCTOR,
        WerewolfRole.WEREWOLF,
        WerewolfRole.SEER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.NIGHT_SEER,
    );
    const result = applyWerewolfAction(state, {
      actionType: WerewolfActionType.INSPECT,
      actorId: "u-3",
      targetId: "u-4",
    });
    expect(result.ok).toBe(true);
    expect(result.data).toBe(WerewolfSeerResult.VILLAGER);
  });

  test("rejects actions from the wrong role or phase", () => {
    const state = makeState(
      [
        WerewolfRole.DOCTOR,
        WerewolfRole.WEREWOLF,
        WerewolfRole.SEER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.NIGHT_DOCTOR,
    );
    const wrongRole = applyWerewolfAction(state, {
      actionType: WerewolfActionType.PROTECT,
      actorId: "u-2",
      targetId: "u-4",
    });
    expect(wrongRole.ok).toBe(false);
    expect(wrongRole.errorCode).toBe("ROLE_MISMATCH");
    const dawnState = makeState(
      [
        WerewolfRole.DOCTOR,
        WerewolfRole.WEREWOLF,
        WerewolfRole.SEER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.DAY_DAWN,
    );
    const wrongPhase = applyWerewolfAction(dawnState, {
      actionType: WerewolfActionType.ELIMINATE_VOTE,
      actorId: "u-1",
      targetId: "u-2",
    });
    expect(wrongPhase.ok).toBe(false);
    expect(wrongPhase.errorCode).toBe("INVALID_PHASE");
    const badTarget = applyWerewolfAction(state, {
      actionType: WerewolfActionType.PROTECT,
      actorId: "u-1",
      targetId: "u-99",
    });
    expect(badTarget.ok).toBe(false);
    expect(badTarget.errorCode).toBe("INVALID_TARGET");
  });

  test("the seeded deal is deterministic across clients", () => {
    const first = deriveWerewolfRoles(7, 12345);
    const second = deriveWerewolfRoles(7, 12345);
    expect(first).toEqual(second);
    expect(deriveWerewolfRoles(7, 999)).not.toEqual(first);
    const matchA = createWerewolfMatch(makeInputs(7), createSeededRng(12345));
    const matchB = createWerewolfMatch(makeInputs(7), createSeededRng(12345));
    expect(matchA.ok).toBe(true);
    expect(matchB.ok).toBe(true);
    expect(matchA.state.players.map((player) => player.role)).toEqual(
      matchB.state.players.map((player) => player.role),
    );
  });

  test("witch heal saves the wolves' victim at dawn", () => {
    const state = makeState(
      [
        WerewolfRole.WITCH,
        WerewolfRole.WEREWOLF,
        WerewolfRole.SEER,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.NIGHT_WEREWOLF,
    );
    const afterWolf = applyWerewolfAction(state, {
      actionType: WerewolfActionType.KILL_VOTE,
      actorId: "u-2",
      targetId: "u-4",
    });
    expect(afterWolf.ok).toBe(true);
    expect(afterWolf.state.phase).toBe(WerewolfPhase.NIGHT_SEER);
    const afterSeer = applyWerewolfAction(afterWolf.state, {
      actionType: WerewolfActionType.SKIP,
      actorId: "u-3",
    });
    expect(afterSeer.ok).toBe(true);
    expect(afterSeer.state.phase).toBe(WerewolfPhase.NIGHT_WITCH);
    const heal = applyWerewolfAction(afterSeer.state, {
      actionType: WerewolfActionType.WITCH_HEAL,
      actorId: "u-1",
      targetId: "u-4",
    });
    expect(heal.ok).toBe(true);
    // Healing stays in NIGHT_WITCH: the Witch may still poison this night.
    expect(heal.state.phase).toBe(WerewolfPhase.NIGHT_WITCH);
    expect(heal.state.nightSavedPlayerId).toBe("u-4");
    const dawn = applyWerewolfAction(heal.state, {
      actionType: WerewolfActionType.SKIP,
      actorId: "u-1",
    });
    expect(dawn.ok).toBe(true);
    expect(dawn.state.phase).toBe(WerewolfPhase.DAY_DAWN);
    expect(dawn.state.lastNightEliminatedId).toBeNull();
    expect(
      dawn.state.players.find((player) => player.id === "u-4")?.isAlive,
    ).toBe(true);
  });

  test("witch poison kills anyone, even a doctor-protected player", () => {
    const state = makeState(
      [
        WerewolfRole.DOCTOR,
        WerewolfRole.WEREWOLF,
        WerewolfRole.SEER,
        WerewolfRole.WITCH,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.NIGHT_DOCTOR,
    );
    const afterDoctor = applyWerewolfAction(state, {
      actionType: WerewolfActionType.PROTECT,
      actorId: "u-1",
      targetId: "u-5",
    });
    expect(afterDoctor.ok).toBe(true);
    const afterWolf = applyWerewolfAction(afterDoctor.state, {
      actionType: WerewolfActionType.KILL_VOTE,
      actorId: "u-2",
      targetId: "u-5",
    });
    expect(afterWolf.ok).toBe(true);
    const afterSeer = applyWerewolfAction(afterWolf.state, {
      actionType: WerewolfActionType.SKIP,
      actorId: "u-3",
    });
    expect(afterSeer.state.phase).toBe(WerewolfPhase.NIGHT_WITCH);
    const poison = applyWerewolfAction(afterSeer.state, {
      actionType: WerewolfActionType.WITCH_POISON,
      actorId: "u-4",
      targetId: "u-5",
    });
    expect(poison.ok).toBe(true);
    expect(poison.state.phase).toBe(WerewolfPhase.NIGHT_WITCH);
    const dawn = applyWerewolfAction(poison.state, {
      actionType: WerewolfActionType.SKIP,
      actorId: "u-4",
    });
    expect(dawn.state.phase).toBe(WerewolfPhase.DAY_DAWN);
    expect(dawn.state.lastNightEliminatedId).toBe("u-5");
    expect(
      dawn.state.players.find((player) => player.id === "u-5")?.isAlive,
    ).toBe(false);
  });

  test("witch can heal and poison in the same night, but never twice", () => {
    const state = makeState(
      [
        WerewolfRole.WITCH,
        WerewolfRole.WEREWOLF,
        WerewolfRole.SEER,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.NIGHT_WEREWOLF,
    );
    const afterWolf = applyWerewolfAction(state, {
      actionType: WerewolfActionType.KILL_VOTE,
      actorId: "u-2",
      targetId: "u-4",
    });
    const afterSeer = applyWerewolfAction(afterWolf.state, {
      actionType: WerewolfActionType.SKIP,
      actorId: "u-3",
    });
    expect(afterSeer.state.phase).toBe(WerewolfPhase.NIGHT_WITCH);
    const heal = applyWerewolfAction(afterSeer.state, {
      actionType: WerewolfActionType.WITCH_HEAL,
      actorId: "u-1",
      targetId: "u-4",
    });
    expect(heal.ok).toBe(true);
    const secondHeal = applyWerewolfAction(heal.state, {
      actionType: WerewolfActionType.WITCH_HEAL,
      actorId: "u-1",
      targetId: "u-5",
    });
    expect(secondHeal.ok).toBe(false);
    expect(secondHeal.errorCode).toBe("WITCH_POTION_USED");
    const poison = applyWerewolfAction(heal.state, {
      actionType: WerewolfActionType.WITCH_POISON,
      actorId: "u-1",
      targetId: "u-5",
    });
    expect(poison.ok).toBe(true);
    const secondPoison = applyWerewolfAction(poison.state, {
      actionType: WerewolfActionType.WITCH_POISON,
      actorId: "u-1",
      targetId: "u-6",
    });
    expect(secondPoison.ok).toBe(false);
    expect(secondPoison.errorCode).toBe("WITCH_POTION_USED");
    const dawn = applyWerewolfAction(poison.state, {
      actionType: WerewolfActionType.SKIP,
      actorId: "u-1",
    });
    expect(dawn.state.lastNightEliminatedId).toBe("u-5");
    expect(
      dawn.state.players.find((player) => player.id === "u-4")?.isAlive,
    ).toBe(true);
    expect(
      dawn.state.players.find((player) => player.id === "u-5")?.isAlive,
    ).toBe(false);
  });

  test("witch phase is skipped when the witch is dead", () => {
    const alive = makeState(
      [
        WerewolfRole.WITCH,
        WerewolfRole.WEREWOLF,
        WerewolfRole.SEER,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
      ],
      WerewolfPhase.NIGHT_WITCH,
    );
    const deadWitch: WerewolfMatchState = {
      ...alive,
      nightKillTargetId: "u-4",
      players: alive.players.map((player) =>
        player.id === "u-1" ? { ...player, isAlive: false } : player,
      ),
    };
    const skipped = skipCurrentPhase(deadWitch);
    expect(skipped.ok).toBe(true);
    expect(skipped.state.phase).toBe(WerewolfPhase.DAY_DAWN);
    expect(skipped.state.lastNightEliminatedId).toBe("u-4");
    // A living Witch timing out just skips her action, same as SKIP.
    const timedOut = skipCurrentPhase({
      ...alive,
      nightKillTargetId: "u-4",
    });
    expect(timedOut.ok).toBe(true);
    expect(timedOut.state.phase).toBe(WerewolfPhase.DAY_DAWN);
    expect(timedOut.state.lastNightEliminatedId).toBe("u-4");
  });

  test("seer inspecting a lycan learns they are a werewolf", () => {
    const state = makeState(
      [
        WerewolfRole.DOCTOR,
        WerewolfRole.WEREWOLF,
        WerewolfRole.SEER,
        WerewolfRole.LYCAN,
      ],
      WerewolfPhase.NIGHT_SEER,
    );
    const result = applyWerewolfAction(state, {
      actionType: WerewolfActionType.INSPECT,
      actorId: "u-3",
      targetId: "u-4",
    });
    expect(result.ok).toBe(true);
    expect(result.data).toBe(WerewolfSeerResult.WEREWOLF);
  });

  test("seer inspecting a minion learns they are a villager", () => {
    const state = makeState(
      [
        WerewolfRole.DOCTOR,
        WerewolfRole.WEREWOLF,
        WerewolfRole.SEER,
        WerewolfRole.MINION,
      ],
      WerewolfPhase.NIGHT_SEER,
    );
    const result = applyWerewolfAction(state, {
      actionType: WerewolfActionType.INSPECT,
      actorId: "u-3",
      targetId: "u-4",
    });
    expect(result.ok).toBe(true);
    expect(result.data).toBe(WerewolfSeerResult.VILLAGER);
  });

  test("minion counts as a werewolf for parity", () => {
    expect(getRoleFaction(WerewolfRole.MINION)).toBe(WerewolfFaction.WEREWOLF);
    expect(getRoleFaction(WerewolfRole.LYCAN)).toBe(WerewolfFaction.VILLAGE);
    expect(getRoleFaction(WerewolfRole.WITCH)).toBe(WerewolfFaction.VILLAGE);
    const parity = evaluateWerewolfWin(
      makeDeterministicPlayers([
        WerewolfRole.WEREWOLF,
        WerewolfRole.MINION,
        WerewolfRole.VILLAGER,
      ]),
    );
    expect(parity.winnerFaction).toBe(WerewolfFaction.WEREWOLF);
    expect(parity.winReason).toBe(WerewolfWinReason.WEREWOLVES_DOMINATE);
    const notYet = evaluateWerewolfWin(
      makeDeterministicPlayers([
        WerewolfRole.WEREWOLF,
        WerewolfRole.MINION,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
        WerewolfRole.VILLAGER,
      ]),
    );
    expect(notYet.winnerFaction).toBeNull();
  });
});
