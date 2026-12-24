"use client";

import { useState, useCallback, useRef } from "react";
import { useTranslations } from "next-intl";
import { PlayerRole, GameWinner, RealtimeEventType } from "@/shared/types/room";
import {
  WordChainEntry,
  WordValidationStatus,
  WordDuelRealtimeEventType,
  type WordDuelRealtimeEvent,
} from "../types";
import {
  validateCandidateWord,
  calculateWordScore,
  getRandomStarterWord,
} from "../utils/word-duel-rules";
import { sounds } from "@/shared/lib/sound-effects";

interface UseWordDuelGameProps {
  myRole: PlayerRole;
  sendEvent: (event: WordDuelRealtimeEvent) => Promise<void>;
  onShowResultDialog: (winner: GameWinner) => void;
}

export function useWordDuelGame({
  myRole,
  sendEvent,
  onShowResultDialog,
}: UseWordDuelGameProps) {
  const t = useTranslations("game");
  const isHost =
    (myRole as PlayerRole) === PlayerRole.HOST ||
    (myRole as PlayerRole) === PlayerRole.HOST;
  const [currentWord, setCurrentWord] = useState<string>("");
  const [targetLetter, setTargetLetter] = useState<string>("");
  const [chainHistory, setChainHistory] = useState<WordChainEntry[]>([]);
  const [usedWords, setUsedWords] = useState<Set<string>>(() => new Set());
  const [currentTurn, setCurrentTurn] = useState<
    PlayerRole.HOST | PlayerRole.GUEST
  >(PlayerRole.HOST);
  const [lives, setLives] = useState<
    Record<PlayerRole.HOST | PlayerRole.GUEST, number>
  >({
    [PlayerRole.HOST]: 3,
    [PlayerRole.GUEST]: 3,
  });
  const [scores, setScores] = useState<
    Record<PlayerRole.HOST | PlayerRole.GUEST, number>
  >({
    [PlayerRole.HOST]: 0,
    [PlayerRole.GUEST]: 0,
  });
  const [winner, setWinner] = useState<GameWinner | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const livesRef = useRef(lives);
  livesRef.current = lives;

  const currentTurnRef = useRef(currentTurn);
  currentTurnRef.current = currentTurn;

  const currentWordRef = useRef(currentWord);
  currentWordRef.current = currentWord;

  const chainHistoryRef = useRef(chainHistory);
  chainHistoryRef.current = chainHistory;

  const usedWordsRef = useRef(usedWords);
  usedWordsRef.current = usedWords;

  const scoresRef = useRef(scores);
  scoresRef.current = scores;

  // Initialize or reset game state with a starter word
  const initGameWithStarterWord = useCallback((customStarter?: string) => {
    const initialWord = (customStarter || getRandomStarterWord()).toLowerCase();
    const initialTarget = initialWord[initialWord.length - 1];
    setCurrentWord(initialWord);
    setTargetLetter(initialTarget);
    setChainHistory([
      {
        id: `starter-${Date.now()}`,
        word: initialWord,
        player: PlayerRole.HOST,
        timestamp: Date.now(),
        scoreGained: 0,
      },
    ]);
    setUsedWords(new Set([initialWord]));
    setCurrentTurn(PlayerRole.HOST);
    setLives({ [PlayerRole.HOST]: 3, [PlayerRole.GUEST]: 3 });
    setScores({ [PlayerRole.HOST]: 0, [PlayerRole.GUEST]: 0 });
    setWinner(null);
    setErrorMessage(null);
    return initialWord;
  }, []);

  // Handle local player submitting a word
  const submitWord = useCallback(
    async (candidate: string, remainingSeconds: number = 10) => {
      if (winner || currentTurn !== myRole || !targetLetter) return;

      const validation = validateCandidateWord({
        candidateWord: candidate,
        expectedStartLetter: targetLetter,
        usedWords,
      });

      if (validation.status !== WordValidationStatus.VALID) {
        sounds.play("forbidden");
        switch (validation.status) {
          case WordValidationStatus.TOO_SHORT:
            setErrorMessage(t("wordTooShort"));
            break;
          case WordValidationStatus.INVALID_START_LETTER:
            setErrorMessage(
              t("wordInvalidStart", { letter: targetLetter.toUpperCase() }),
            );
            break;
          case WordValidationStatus.ALREADY_USED:
            setErrorMessage(t("wordAlreadyUsed"));
            break;
          case WordValidationStatus.NOT_IN_DICTIONARY:
            setErrorMessage(t("wordNotInDictionary"));
            break;
        }
        return;
      }

      setErrorMessage(null);
      sounds.play("place");

      const word = validation.cleanWord;
      const score = calculateWordScore(word.length, remainingSeconds);
      const nextTarget = word[word.length - 1];
      const nextTurn =
        currentTurn === PlayerRole.HOST ? PlayerRole.GUEST : PlayerRole.HOST;

      const newEntry: WordChainEntry = {
        id: `${Date.now()}-${myRole}`,
        word,
        player: myRole,
        timestamp: Date.now(),
        scoreGained: score,
      };

      setCurrentWord(word);
      setTargetLetter(nextTarget);
      setChainHistory((prev) => [...prev, newEntry]);
      setUsedWords((prev) => new Set([...prev, word]));
      setScores((prev) => ({ ...prev, [myRole]: prev[myRole] + score }));
      setCurrentTurn(nextTurn);

      // Broadcast move over WebSocket
      await sendEvent({
        type: WordDuelRealtimeEventType.GAME_MOVE,
        payload: {
          row: 0,
          col: 0,
          word,
          nextTarget,
          score,
          player: myRole,
          nextTurn,
          timestamp: Date.now(),
        },
      });
    },
    [winner, currentTurn, myRole, targetLetter, usedWords, sendEvent],
  );

  // Handle timeout (losing a life)
  const handleTurnTimeout = useCallback(async () => {
    if (winner) return;
    const activePlayer = currentTurnRef.current;
    const updatedLives = {
      ...livesRef.current,
      [activePlayer]: Math.max(0, livesRef.current[activePlayer] - 1),
    };

    setLives(updatedLives);
    sounds.play("check");

    if (updatedLives[activePlayer] <= 0) {
      const matchWinner =
        activePlayer === PlayerRole.HOST ? GameWinner.GUEST : GameWinner.HOST;
      setWinner(matchWinner);
      onShowResultDialog(matchWinner);
      return;
    }

    // Switch turn to opponent
    const nextTurn =
      activePlayer === PlayerRole.HOST ? PlayerRole.GUEST : PlayerRole.HOST;
    setCurrentTurn(nextTurn);
  }, [winner, onShowResultDialog]);

  // Handle incoming remote events
  const handleRealtimeEvent = useCallback(
    (event: WordDuelRealtimeEvent) => {
      // Game start event broadcasted by Host
      if (event.type === RealtimeEventType.GAME_START) {
        const payloadStarter = (event.payload as { starterWord?: string })
          ?.starterWord;
        initGameWithStarterWord(payloadStarter);
        return;
      }

      // Room sync request from Guest when joining or reconnecting
      if (event.type === RealtimeEventType.REQUEST_ROOM_SYNC) {
        if (
          isHost &&
          (chainHistoryRef.current.length > 0 || currentWordRef.current)
        ) {
          sendEvent({
            type: WordDuelRealtimeEventType.RESPONSE_WORD_DUEL_SYNC,
            payload: {
              currentWord: currentWordRef.current,
              targetLetter: currentWordRef.current.slice(-1),
              chainHistory: chainHistoryRef.current,
              usedWords: Array.from(usedWordsRef.current),
              currentTurn: currentTurnRef.current,
              lives: livesRef.current,
              scores: scoresRef.current,
              timestamp: Date.now(),
            },
          }).catch(() => {});
        }
        return;
      }

      // Guest receives full match state sync from Host
      if (event.type === WordDuelRealtimeEventType.RESPONSE_WORD_DUEL_SYNC) {
        const payload = event.payload;

        setCurrentWord(payload.currentWord);
        setTargetLetter(payload.targetLetter);
        setChainHistory(payload.chainHistory);
        setUsedWords(new Set(payload.usedWords));
        setCurrentTurn(payload.currentTurn);
        setLives(payload.lives);
        setScores(payload.scores);
        return;
      }

      if (event.type === WordDuelRealtimeEventType.GAME_MOVE) {
        const payload = event.payload;

        const newEntry: WordChainEntry = {
          id: `${Date.now()}-${payload.player}`,
          word: payload.word,
          player: payload.player,
          timestamp: Date.now(),
          scoreGained: payload.score,
        };

        setCurrentWord(payload.word);
        setTargetLetter(payload.nextTarget);
        setChainHistory((prev) => [...prev, newEntry]);
        setUsedWords((prev) => new Set([...prev, payload.word]));
        setScores((prev) => ({
          ...prev,
          [payload.player]: prev[payload.player] + payload.score,
        }));
        setCurrentTurn(payload.nextTurn);
        sounds.play("place");
      }
    },
    [isHost, sendEvent],
  );

  return {
    currentWord,
    targetLetter,
    chainHistory,
    currentTurn,
    lives,
    scores,
    winner,
    errorMessage,
    submitWord,
    handleTurnTimeout,
    handleRealtimeEvent,
    initGameWithStarterWord,
  };
}
