import { describe, expect, test } from "bun:test";
import {
  WerewolfPhase,
  WerewolfRole,
  WerewolfSeerResult,
  WerewolfActionType,
} from "../types";
import {
  getCoordinatedWolfTarget,
  setCoordinatedWolfTarget,
} from "./bot-coordination";
import {
  decideBotActions,
  decideDayVote,
  decideDoctorProtect,
  decideHunterShot,
  decideSeerInspect,
  decideWitchHeal,
  decideWitchPoison,
  decideWolfKillVote,
  randomBotDelayMs,
  type BotDecisionInput,
  type BotPublicPlayer,
} from "./bot-decisions";
import {
  createBotSupabaseClient,
  getSupabaseClient,
} from "../../../shared/lib/supabase";

function players(ids: string[]): BotPublicPlayer[] {
  return ids.map((id) => ({ id, isAlive: true, votedTargetId: null }));
}

function input(overrides: Partial<BotDecisionInput>): BotDecisionInput {
  return {
    botId: "bot_1",
    role: WerewolfRole.VILLAGER,
    phase: WerewolfPhase.DAY_VOTE,
    players: players(["bot_1", "p2", "p3", "p4"]),
    packPlayerIds: [],
    inspected: new Map(),
    witchVictimId: null,
    witchHealUsed: false,
    witchPoisonUsed: false,
    lastProtectedPlayerId: null,
    ...overrides,
  };
}

/** Deterministic random: returns the given values in order, then repeats. */
function fixedRandom(...values: number[]): () => number {
  let index = 0;
  return () => values[index++ % values.length];
}

describe("Witch bot — never heals blind (§8.3)", () => {
  test("no reveal, potion left → no heal", () => {
    const result = decideWitchHeal(
      input({ role: WerewolfRole.WITCH, witchVictimId: null }),
    );
    expect(result).toBeNull();
  });

  test("no reveal → dispatcher sends SKIP, never WITCH_HEAL", () => {
    const actions = decideBotActions(
      input({
        role: WerewolfRole.WITCH,
        phase: WerewolfPhase.NIGHT_WITCH,
        witchVictimId: null,
        random: fixedRandom(0.5),
      }),
    );
    expect(actions).toEqual([
      { actionType: WerewolfActionType.SKIP, targetId: null },
    ]);
  });

  test("heal then SKIP: a potion use does not end the Witch's turn", () => {
    const actions = decideBotActions(
      input({
        role: WerewolfRole.WITCH,
        phase: WerewolfPhase.NIGHT_WITCH,
        witchVictimId: "bot_1",
        random: fixedRandom(0.5),
      }),
    );
    expect(actions).toEqual([
      { actionType: WerewolfActionType.WITCH_HEAL, targetId: "bot_1" },
      { actionType: WerewolfActionType.SKIP, targetId: null },
    ]);
  });

  test("victim is the Witch herself → always heals", () => {
    const result = decideWitchHeal(
      input({
        role: WerewolfRole.WITCH,
        witchVictimId: "bot_1",
        random: fixedRandom(0.99),
      }),
    );
    expect(result).toBe("bot_1");
  });

  test("other victim → heals below 70%, not at/above", () => {
    const heal = decideWitchHeal(
      input({
        role: WerewolfRole.WITCH,
        witchVictimId: "p2",
        random: fixedRandom(0.69),
      }),
    );
    expect(heal).toBe("p2");
    const noHeal = decideWitchHeal(
      input({
        role: WerewolfRole.WITCH,
        witchVictimId: "p2",
        random: fixedRandom(0.7),
      }),
    );
    expect(noHeal).toBeNull();
  });

  test("spent heal potion → no heal even with a reveal", () => {
    const result = decideWitchHeal(
      input({
        role: WerewolfRole.WITCH,
        witchVictimId: "p2",
        witchHealUsed: true,
      }),
    );
    expect(result).toBeNull();
  });

  test("poison fires below 15% only, never on self", () => {
    const poison = decideWitchPoison(
      input({ role: WerewolfRole.WITCH, random: fixedRandom(0.14, 0.5) }),
    );
    expect(poison).not.toBeNull();
    expect(poison).not.toBe("bot_1");
    const none = decideWitchPoison(
      input({ role: WerewolfRole.WITCH, random: fixedRandom(0.15) }),
    );
    expect(none).toBeNull();
  });
});

describe("Doctor bot", () => {
  test("never protects the player protected last night", () => {
    for (let roll = 0; roll < 10; roll += 1) {
      const target = decideDoctorProtect(
        input({
          role: WerewolfRole.DOCTOR,
          phase: WerewolfPhase.NIGHT_DOCTOR,
          lastProtectedPlayerId: "p2",
          random: fixedRandom(roll / 10),
        }),
      );
      expect(target).not.toBe("p2");
    }
  });
});

describe("Seer bot", () => {
  test("never inspects self or an already-inspected player", () => {
    const result = decideSeerInspect(
      input({
        role: WerewolfRole.SEER,
        phase: WerewolfPhase.NIGHT_SEER,
        inspected: new Map([
          ["p2", WerewolfSeerResult.VILLAGER],
          ["p3", WerewolfSeerResult.VILLAGER],
        ]),
        random: fixedRandom(0, 0.5, 0.99),
      }),
    );
    expect(result).toBe("p4");
  });

  test("everyone inspected → no target", () => {
    const result = decideSeerInspect(
      input({
        role: WerewolfRole.SEER,
        phase: WerewolfPhase.NIGHT_SEER,
        inspected: new Map([
          ["p2", WerewolfSeerResult.VILLAGER],
          ["p3", WerewolfSeerResult.VILLAGER],
          ["p4", WerewolfSeerResult.VILLAGER],
        ]),
      }),
    );
    expect(result).toBeNull();
  });
});

describe("Wolf bots — consensus (§8.3)", () => {
  test("follows the pack's agreed target (host-tab coordination)", () => {
    const result = decideWolfKillVote(
      input({
        role: WerewolfRole.WEREWOLF,
        phase: WerewolfPhase.NIGHT_WEREWOLF,
        packPlayerIds: ["bot_1", "wolf_2"],
        packVoteTargetId: "p3",
        random: fixedRandom(0.99),
      }),
    );
    expect(result).toBe("p3");
  });

  test("ignores an agreed target that is dead or a pack member", () => {
    const state = players(["bot_1", "wolf_2", "p3", "p4"]);
    state[2].isAlive = false;
    const result = decideWolfKillVote(
      input({
        role: WerewolfRole.WEREWOLF,
        phase: WerewolfPhase.NIGHT_WEREWOLF,
        players: state,
        packPlayerIds: ["bot_1", "wolf_2"],
        packVoteTargetId: "p3",
        random: fixedRandom(0),
      }),
    );
    expect(result).toBe("p4");
  });

  test("never votes a pack member", () => {
    for (let roll = 0; roll < 20; roll += 1) {
      const result = decideWolfKillVote(
        input({
          role: WerewolfRole.WEREWOLF,
          phase: WerewolfPhase.NIGHT_WEREWOLF,
          packPlayerIds: ["bot_1", "p3"],
          random: fixedRandom(roll / 20),
        }),
      );
      expect(result).not.toBe("p3");
      expect(result).not.toBe("bot_1");
    }
  });
});

describe("Day vote — weighted, never the pack (§8.3)", () => {
  test("never votes a pack member across the whole random range", () => {
    for (let roll = 0; roll < 100; roll += 1) {
      const result = decideDayVote(
        input({
          role: WerewolfRole.WEREWOLF,
          packPlayerIds: ["bot_1", "p2"],
          random: fixedRandom(0.5, roll / 100),
        }),
      );
      expect(result).not.toBe("p2");
      expect(result).not.toBe("bot_1");
    }
  });

  test("abstains 10% of the time", () => {
    const result = decideDayVote(input({ random: fixedRandom(0.05, 0.5) }));
    expect(result).toBeNull();
  });

  test("a player inspected as WEREWOLF outweighs the room", () => {
    // p3 inspected as wolf (×3) vs p4 plurality (×2): weights are
    // p2=1, p3=3, p4=2 (total 6); a roll of 0.3 lands inside p3's range.
    const state = players(["bot_1", "p2", "p3", "p4"]);
    state[1].votedTargetId = "p4";
    state[2].votedTargetId = "p4";
    const result = decideDayVote(
      input({
        role: WerewolfRole.SEER,
        players: state,
        inspected: new Map([["p3", WerewolfSeerResult.WEREWOLF]]),
        random: fixedRandom(0.5, 0.3),
      }),
    );
    expect(result).toBe("p3");
  });
});

describe("Minion bot (§8.3)", () => {
  test("no night action, does not vote on the night kill", () => {
    const actions = decideBotActions(
      input({ role: WerewolfRole.MINION, phase: WerewolfPhase.NIGHT_WEREWOLF }),
    );
    expect(actions).toEqual([]);
  });

  test("day vote defends the pack — never votes a pack member", () => {
    for (let roll = 0; roll < 20; roll += 1) {
      const result = decideDayVote(
        input({
          role: WerewolfRole.MINION,
          packPlayerIds: ["bot_1", "p2"],
          random: fixedRandom(0.5, roll / 20),
        }),
      );
      expect(result).not.toBe("p2");
    }
  });
});

describe("Hunter bot", () => {
  test("shoots a player inspected as WEREWOLF first", () => {
    const result = decideHunterShot(
      input({
        role: WerewolfRole.HUNTER,
        phase: WerewolfPhase.HUNTER_SHOT,
        inspected: new Map([["p4", WerewolfSeerResult.WEREWOLF]]),
        random: fixedRandom(0.99),
      }),
    );
    expect(result).toBe("p4");
  });

  test("a dead Hunter who is not the pending shooter does not act", () => {
    const state = players(["bot_1", "p2", "p3", "p4"]);
    state[0].isAlive = false;
    const actions = decideBotActions(
      input({
        role: WerewolfRole.HUNTER,
        phase: WerewolfPhase.HUNTER_SHOT,
        players: state,
        pendingHunterId: "p2",
      }),
    );
    expect(actions).toEqual([]);
  });
});

describe("dispatcher", () => {
  test("passive roles take no night action", () => {
    expect(
      decideBotActions(
        input({
          role: WerewolfRole.VILLAGER,
          phase: WerewolfPhase.NIGHT_DOCTOR,
        }),
      ),
    ).toEqual([]);
    expect(
      decideBotActions(
        input({ role: WerewolfRole.LYCAN, phase: WerewolfPhase.NIGHT_SEER }),
      ),
    ).toEqual([]);
  });

  test("a dead bot takes no action", () => {
    const state = players(["bot_1", "p2", "p3", "p4"]);
    state[0].isAlive = false;
    expect(decideBotActions(input({ players: state }))).toEqual([]);
  });
});

describe("wolf coordination registry", () => {
  test("first pick is shared, next round replaces it", () => {
    expect(getCoordinatedWolfTarget("ROOM1", 1)).toBeNull();
    setCoordinatedWolfTarget("ROOM1", 1, "p3");
    expect(getCoordinatedWolfTarget("ROOM1", 1)).toBe("p3");
    setCoordinatedWolfTarget("ROOM1", 2, "p4");
    expect(getCoordinatedWolfTarget("ROOM1", 2)).toBe("p4");
    expect(getCoordinatedWolfTarget("ROOM1", 1)).toBeNull();
  });
});

describe("Tier A bot roles", () => {
  test("fool bot votes for itself most days", () => {
    const target = decideDayVote(
      input({
        role: WerewolfRole.FOOL,
        phase: WerewolfPhase.DAY_VOTE,
        random: fixedRandom(0.5),
      }),
    );
    expect(target).toBe("bot_1");
  });

  test("executioner bot always pushes its target", () => {
    const target = decideDayVote(
      input({
        role: WerewolfRole.EXECUTIONER,
        phase: WerewolfPhase.DAY_VOTE,
        executionerTargetId: "p3",
        random: fixedRandom(0.99),
      }),
    );
    expect(target).toBe("p3");
  });

  test("wolf seer bot scries a non-pack player in its phase", () => {
    const actions = decideBotActions(
      input({
        role: WerewolfRole.WOLF_SEER,
        phase: WerewolfPhase.NIGHT_WOLF_SEER,
        packPlayerIds: ["bot_1", "p2"],
        random: fixedRandom(0),
      }),
    );
    expect(actions).toHaveLength(1);
    expect(actions[0].actionType).toBe(WerewolfActionType.WOLF_SCRY);
    expect(actions[0].targetId).toBe("p3");
  });

  test("wolf cub bot joins the pack kill vote", () => {
    const actions = decideBotActions(
      input({
        role: WerewolfRole.WOLF_CUB,
        phase: WerewolfPhase.NIGHT_WEREWOLF,
        packPlayerIds: ["bot_1", "p2"],
        random: fixedRandom(0),
      }),
    );
    expect(actions).toHaveLength(1);
    expect(actions[0].actionType).toBe(WerewolfActionType.KILL_VOTE);
    expect(actions[0].targetId).toBe("p3");
  });
});

describe("bot timing (§8.3)", () => {
  test("random delay stays within 0.5–2 s", () => {
    for (let roll = 0; roll <= 20; roll += 1) {
      const delay = randomBotDelayMs(() => roll / 20);
      expect(delay).toBeGreaterThanOrEqual(500);
      expect(delay).toBeLessThanOrEqual(2000);
    }
  });
});

describe("bot presence — one Supabase client per bot (§8.7)", () => {
  test("each bot gets a fresh client, never the shared singleton", () => {
    // Regression: bots used to share getSupabaseClient(), and realtime-js
    // reuses channel objects by topic per client — so a bot's presence key
    // was ignored and it never appeared in the waiting-room roster.
    const a = createBotSupabaseClient();
    const b = createBotSupabaseClient();
    expect(a).not.toBe(getSupabaseClient());
    expect(b).not.toBe(getSupabaseClient());
    expect(a).not.toBe(b);
  });
});
