"use client";

import { useState, useCallback, useMemo } from "react";
import { PlayerRole, GameWinner, RealtimeEventType } from "@/shared/types/room";
import {
  WordGridCell,
  WordGridRealtimeEventType,
  type WordGridRealtimeEvent,
} from "../types";
import {
  generateRandomWordGrid,
  evaluateGridWord,
  isAdjacentCell,
} from "../utils/word-grid-rules";
import { sounds } from "@/shared/lib/sound-effects";

interface UseWordGridGameProps {
  myRole: PlayerRole;
  sendEvent: (event: WordGridRealtimeEvent) => Promise<void>;
  onShowResultDialog: (winner: GameWinner) => void;
}

export function useWordGridGame({
  myRole,
  sendEvent,
  onShowResultDialog,
}: UseWordGridGameProps) {
  const [grid, setGrid] = useState<WordGridCell[][]>(() =>
    generateRandomWordGrid(5),
  );
  const [selectedPath, setSelectedPath] = useState<
    Array<{ row: number; col: number }>
  >([]);
  const [claimedWords, setClaimedWords] = useState<Set<string>>(
    () => new Set(),
  );
  const [scores, setScores] = useState<
    Record<PlayerRole.HOST | PlayerRole.GUEST, number>
  >({
    [PlayerRole.HOST]: 0,
    [PlayerRole.GUEST]: 0,
  });
  const [currentTurn, setCurrentTurn] = useState<
    PlayerRole.HOST | PlayerRole.GUEST
  >(PlayerRole.HOST);
  const [winner, setWinner] = useState<GameWinner | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const claimedCount = useMemo(() => {
    let countX = 0;
    let countO = 0;
    grid.forEach((row) =>
      row.forEach((cell) => {
        if (cell.owner === PlayerRole.HOST) countX++;
        if (cell.owner === PlayerRole.GUEST) countO++;
      }),
    );
    return { [PlayerRole.HOST]: countX, [PlayerRole.GUEST]: countO };
  }, [grid]);

  const handleSelectCell = useCallback(
    (row: number, col: number) => {
      if (winner || currentTurn !== myRole) return;

      setSelectedPath((prev) => {
        const existingIdx = prev.findIndex(
          (p) => p.row === row && p.col === col,
        );
        if (existingIdx !== -1) {
          // Truncate path back to that selection
          return prev.slice(0, existingIdx + 1);
        }

        if (prev.length > 0) {
          const last = prev[prev.length - 1];
          if (!isAdjacentCell(last.row, last.col, row, col)) {
            sounds.play("forbidden");
            setErrorMsg("Tiles must be adjacent!");
            return prev;
          }
        }

        setErrorMsg(null);
        sounds.play("place");
        return [...prev, { row, col }];
      });
    },
    [winner, currentTurn, myRole],
  );

  const clearSelection = useCallback(() => {
    setSelectedPath([]);
    setErrorMsg(null);
  }, []);

  const submitPath = useCallback(async () => {
    if (winner || currentTurn !== myRole || selectedPath.length < 3) return;

    const currentRole =
      myRole === PlayerRole.GUEST ? PlayerRole.GUEST : PlayerRole.HOST;
    const nextTurn =
      currentRole === PlayerRole.HOST ? PlayerRole.GUEST : PlayerRole.HOST;

    const gridCopy = grid.map((r) => r.map((c) => ({ ...c })));
    const evaluation = evaluateGridWord(
      gridCopy,
      selectedPath,
      currentRole,
      claimedWords,
      3,
    );

    if (!evaluation.isValid) {
      sounds.play("forbidden");
      setErrorMsg("Word not in dictionary or already claimed!");
      return;
    }

    sounds.play("place");
    setGrid(gridCopy);
    setClaimedWords((prev) => new Set([...prev, evaluation.word]));
    setScores((prev) => ({
      ...prev,
      [currentRole]: prev[currentRole] + evaluation.points,
    }));
    setSelectedPath([]);
    setCurrentTurn(nextTurn);

    await sendEvent({
      type: WordGridRealtimeEventType.GAME_MOVE,
      payload: {
        row: selectedPath[0]?.row ?? 0,
        col: selectedPath[0]?.col ?? 0,
        path: selectedPath,
        word: evaluation.word,
        points: evaluation.points,
        player: currentRole,
        nextTurn,
        timestamp: Date.now(),
      },
    });
  }, [
    winner,
    currentTurn,
    myRole,
    selectedPath,
    grid,
    claimedWords,
    sendEvent,
  ]);

  const handleRealtimeEvent = useCallback(
    (event: WordGridRealtimeEvent) => {
      if (event.type === RealtimeEventType.REQUEST_ROOM_SYNC) {
        // If Host or player with moves, broadcast current board state so guest is synchronized
        if (myRole === PlayerRole.HOST) {
          sendEvent({
            type: WordGridRealtimeEventType.RESPONSE_WORD_GRID_SYNC,
            payload: {
              grid,
              currentTurn,
              scores,
              claimedWords: Array.from(claimedWords),
              timestamp: Date.now(),
            },
          }).catch(() => {});
        }
      } else if (
        event.type === WordGridRealtimeEventType.RESPONSE_WORD_GRID_SYNC
      ) {
        const payload = event.payload;
        setGrid(payload.grid as WordGridCell[][]);
        setCurrentTurn(payload.currentTurn);
        setScores(payload.scores);
        setClaimedWords(new Set(payload.claimedWords));
      } else if (event.type === RealtimeEventType.GAME_TIMEOUT_PASS_TURN) {
        const payload = event.payload;
        setCurrentTurn(payload.nextTurn);
        setSelectedPath([]);
        setErrorMsg(null);
        sounds.play("forbidden");
      } else if (event.type === WordGridRealtimeEventType.GAME_MOVE) {
        const payload = event.payload as unknown as {
          path: Array<{ row: number; col: number }>;
          word: string;
          points: number;
          player: PlayerRole.HOST | PlayerRole.GUEST;
          nextTurn: PlayerRole.HOST | PlayerRole.GUEST;
        };

        setGrid((prev) => {
          const next = prev.map((r) => r.map((c) => ({ ...c })));
          payload.path.forEach(({ row, col }) => {
            next[row][col].owner = payload.player;
          });
          return next;
        });

        setClaimedWords((prev) => new Set([...prev, payload.word]));
        setScores((prev) => ({
          ...prev,
          [payload.player]: prev[payload.player] + payload.points,
        }));
        setCurrentTurn(payload.nextTurn);
        sounds.play("place");
      }
    },
    [myRole, sendEvent, grid, currentTurn, scores, claimedWords],
  );

  const passTurnOnTimeout = useCallback(async () => {
    if (winner || currentTurn !== myRole) return;
    const nextTurn =
      myRole === PlayerRole.HOST ? PlayerRole.GUEST : PlayerRole.HOST;
    setCurrentTurn(nextTurn);
    setSelectedPath([]);
    setErrorMsg(null);
    sounds.play("forbidden");

    await sendEvent({
      type: RealtimeEventType.GAME_TIMEOUT_PASS_TURN,
      payload: {
        player: myRole,
        nextTurn,
        timestamp: Date.now(),
      },
    });
  }, [winner, currentTurn, myRole, sendEvent]);

  return {
    grid,
    selectedPath,
    claimedWords,
    scores,
    claimedCount,
    currentTurn,
    winner,
    errorMsg,
    handleSelectCell,
    clearSelection,
    submitPath,
    passTurnOnTimeout,
    handleRealtimeEvent,
  };
}
