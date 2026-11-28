/**
 * Host-side bot manager (Werewolf bots, test-only — plan §8.4/§8.5).
 *
 * The host adds bots one at a time from the floating test panel (dev only), up to
 * targetPlayerCount; each bot fills one empty slot and counts toward
 * minPlayers for Start (bots are presence entries like anyone else).
 * Roles are never chosen: every bot gets its role from the same seeded
 * deal as the humans.
 *
 * Guards: addBot only runs when `allowBots` is true AND the caller is the
 * host (G-2 — no bot control exists outside dev mode); every BotClient
 * is stopped on unmount, so bots die with the host tab (G-5).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { BotClient, type BotLogEntry } from "./bot-client";
import { createBotClientId, createBotDisplayName } from "./bot-names";

export interface ManagedBot {
  clientId: string;
  name: string;
}

export interface UseWerewolfBotsOptions {
  roomCode: string;
  /** Dev-mode flag: true only in a development build (§8.5). */
  allowBots: boolean;
  isHost: boolean;
  /** Current roster size (humans + bots already present). */
  playerCount: number;
  /** Slots to fill (room config playerCount, default 8). */
  targetPlayerCount: number;
  /** Display names already in the room, for distinct bot names. */
  rosterNames: string[];
  /** Supabase channel ready (bots join the same channel). */
  isChannelReady: boolean;
}

export function useWerewolfBots({
  roomCode,
  allowBots,
  isHost,
  playerCount,
  targetPlayerCount,
  rosterNames,
  isChannelReady,
}: UseWerewolfBotsOptions) {
  const clientsRef = useRef(new Map<string, BotClient>());
  const [bots, setBots] = useState<ManagedBot[]>([]);
  const [botLog, setBotLog] = useState<BotLogEntry[]>([]);

  const rosterNamesRef = useRef(rosterNames);
  useEffect(() => {
    rosterNamesRef.current = rosterNames;
  }, [rosterNames]);

  const appendLog = useCallback((entry: BotLogEntry) => {
    setBotLog((prev) => [...prev.slice(-199), entry]);
  }, []);

  const canAddBot =
    allowBots && isHost && isChannelReady && playerCount < targetPlayerCount;
  const canRemoveBot = allowBots && isHost && bots.length > 0;

  const addBot = useCallback((): boolean => {
    if (!allowBots || !isHost || !isChannelReady) return false;
    if (playerCount >= targetPlayerCount) return false;
    const takenNames = [
      ...rosterNamesRef.current,
      ...[...clientsRef.current.values()].map((client) => client.name),
    ];
    const name = createBotDisplayName(takenNames);
    const clientId = createBotClientId();
    const client = new BotClient({
      roomCode,
      clientId,
      name,
      onLog: appendLog,
    });
    clientsRef.current.set(clientId, client);
    client.start();
    setBots((prev) => [...prev, { clientId, name }]);
    return true;
  }, [
    allowBots,
    isHost,
    isChannelReady,
    playerCount,
    targetPlayerCount,
    roomCode,
    appendLog,
  ]);

  const removeBot = useCallback((clientId: string): boolean => {
    const client = clientsRef.current.get(clientId);
    if (!client) return false;
    client.stop();
    clientsRef.current.delete(clientId);
    setBots((prev) => prev.filter((bot) => bot.clientId !== clientId));
    return true;
  }, []);

  const removeLastBot = useCallback((): boolean => {
    const last = [...clientsRef.current.keys()].pop();
    if (!last) return false;
    return removeBot(last);
  }, [removeBot]);

  // G-5: bots run in the host tab — unmounting it removes every bot
  // (presence `leave` fires when the bot channels are removed).
  useEffect(() => {
    const clients = clientsRef.current;
    return () => {
      clients.forEach((client) => client.stop());
      clients.clear();
    };
  }, []);

  return {
    bots,
    botLog,
    canAddBot,
    canRemoveBot,
    addBot,
    removeBot,
    removeLastBot,
  };
}
