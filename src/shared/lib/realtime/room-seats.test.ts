import { describe, expect, test } from "bun:test";
import { PlayerRole, type PlayerPresence } from "@/shared/types/room";
import { computeRoomSeats, findSeatedOpponent } from "./room-seats";

function peer(
  id: string,
  role: PlayerRole,
  joinedAt: number,
  changes: Partial<PlayerPresence> = {},
): PlayerPresence {
  return { id, role, joinedAt, ...changes };
}

function permutations<TItem>(items: TItem[]): TItem[][] {
  if (items.length <= 1) return [items];
  return items.flatMap((item, index) =>
    permutations([...items.slice(0, index), ...items.slice(index + 1)]).map(
      (rest) => [item, ...rest],
    ),
  );
}

function rolesOf(peers: PlayerPresence[]): Record<string, PlayerRole> {
  return Object.fromEntries(computeRoomSeats(peers).roles);
}

describe("computeRoomSeats", () => {
  test("one player keeps the role they asked for", () => {
    expect(rolesOf([peer("a", PlayerRole.GUEST, 1)])).toEqual({
      a: PlayerRole.GUEST,
    });
  });

  test("both ask for the same role: the first keeps it, in any list order (FND-AC-26)", () => {
    const peers = [
      peer("client_b", PlayerRole.HOST, 100),
      peer("client_a", PlayerRole.HOST, 200),
    ];
    permutations(peers).forEach((order) => {
      expect(rolesOf(order)).toEqual({
        client_b: PlayerRole.HOST,
        client_a: PlayerRole.GUEST,
      });
    });
  });

  test("same join time: the smaller client ID is first (FND-AC-26)", () => {
    const peers = [
      peer("client_z", PlayerRole.GUEST, 100),
      peer("client_a", PlayerRole.GUEST, 100),
    ];
    permutations(peers).forEach((order) => {
      expect(rolesOf(order)).toEqual({
        client_a: PlayerRole.GUEST,
        client_z: PlayerRole.HOST,
      });
    });
  });

  test.each(["client_0", "client_m", "client_zzz"])(
    "a third visitor with ID %p is a spectator and both seats stay (FND-AC-27)",
    (visitorId) => {
      const peers = [
        peer("client_h", PlayerRole.HOST, 100),
        peer("client_p", PlayerRole.GUEST, 200),
        peer(visitorId, PlayerRole.HOST, 300),
      ];
      permutations(peers).forEach((order) => {
        const seats = computeRoomSeats(order);
        expect(Object.fromEntries(seats.roles)).toEqual({
          client_h: PlayerRole.HOST,
          client_p: PlayerRole.GUEST,
          [visitorId]: PlayerRole.SPECTATOR,
        });
        expect(seats.seatedIds).toEqual(["client_h", "client_p"]);
      });
    },
  );

  test("a visitor with ?role=SPECTATOR never takes a seat, even alone", () => {
    expect(rolesOf([peer("a", PlayerRole.SPECTATOR, 1)])).toEqual({
      a: PlayerRole.SPECTATOR,
    });
    expect(
      rolesOf([
        peer("a", PlayerRole.SPECTATOR, 1),
        peer("b", PlayerRole.GUEST, 2),
        peer("c", PlayerRole.GUEST, 3),
      ]),
    ).toEqual({
      a: PlayerRole.SPECTATOR,
      b: PlayerRole.GUEST,
      c: PlayerRole.HOST,
    });
  });

  test("before a match, a seat that opens goes to the next visitor at once", () => {
    expect(
      rolesOf([
        peer("a", PlayerRole.HOST, 100, { opponentId: "b" }),
        peer("c", PlayerRole.HOST, 300),
      ]),
    ).toEqual({ a: PlayerRole.HOST, c: PlayerRole.GUEST });
  });

  test("during a match an earlier visitor does not take a seat", () => {
    const peers = [
      peer("early", PlayerRole.HOST, 50),
      peer("a", PlayerRole.HOST, 100, { inMatch: true, opponentId: "b" }),
      peer("b", PlayerRole.GUEST, 200, { inMatch: true, opponentId: "a" }),
    ];
    permutations(peers).forEach((order) => {
      expect(rolesOf(order)).toEqual({
        early: PlayerRole.SPECTATOR,
        a: PlayerRole.HOST,
        b: PlayerRole.GUEST,
      });
    });
  });

  describe("a player reloads during a match while a visitor waits (FND-AC-28)", () => {
    const stayingPlayer = peer("a", PlayerRole.HOST, 100, {
      inMatch: true,
      opponentId: "b",
    });
    const visitor = peer("c", PlayerRole.GUEST, 300);

    test("while the player is away the seat is held, not given to the visitor", () => {
      const seats = computeRoomSeats([visitor, stayingPlayer]);
      expect(Object.fromEntries(seats.roles)).toEqual({
        a: PlayerRole.HOST,
        c: PlayerRole.SPECTATOR,
      });
      expect(seats.seatedIds).toEqual(["a"]);
    });

    test("the player returns later than the visitor joined and gets the seat back", () => {
      const returned = peer("b", PlayerRole.GUEST, 900);
      permutations([visitor, stayingPlayer, returned]).forEach((order) => {
        expect(rolesOf(order)).toEqual({
          a: PlayerRole.HOST,
          b: PlayerRole.GUEST,
          c: PlayerRole.SPECTATOR,
        });
      });
    });

    test("the returning player gets the other role even when asking for the same one", () => {
      const returned = peer("b", PlayerRole.HOST, 900);
      expect(rolesOf([visitor, stayingPlayer, returned])).toEqual({
        a: PlayerRole.HOST,
        b: PlayerRole.GUEST,
        c: PlayerRole.SPECTATOR,
      });
    });

    test("once the match is over the held seat is released", () => {
      const afterMatch = { ...stayingPlayer, inMatch: false };
      expect(rolesOf([visitor, afterMatch])).toEqual({
        a: PlayerRole.HOST,
        c: PlayerRole.GUEST,
      });
    });
  });

  test("two entries with one ID count once, as the earlier one", () => {
    expect(
      rolesOf([
        peer("a", PlayerRole.HOST, 500),
        peer("a", PlayerRole.HOST, 100),
        peer("b", PlayerRole.HOST, 200),
      ]),
    ).toEqual({ a: PlayerRole.HOST, b: PlayerRole.GUEST });
  });

  test("an empty room has no seats", () => {
    expect(computeRoomSeats([]).seatedIds).toEqual([]);
  });
});

describe("findSeatedOpponent", () => {
  const peers = [
    peer("a", PlayerRole.HOST, 100),
    peer("b", PlayerRole.GUEST, 200),
    peer("c", PlayerRole.GUEST, 300),
  ];
  const seats = computeRoomSeats(peers);

  test("a seated player's opponent is the other seated player", () => {
    expect(findSeatedOpponent(peers, seats, "a")?.id).toBe("b");
    expect(findSeatedOpponent(peers, seats, "b")?.id).toBe("a");
  });

  test("a spectator has no opponent, and is nobody's opponent", () => {
    expect(findSeatedOpponent(peers, seats, "c")).toBeNull();
  });

  test("a player alone has no opponent", () => {
    const alone = [peer("a", PlayerRole.HOST, 100)];
    expect(findSeatedOpponent(alone, computeRoomSeats(alone), "a")).toBeNull();
  });
});
