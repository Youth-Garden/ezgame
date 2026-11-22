"use client";

import { useState, useCallback } from "react";
import { PlayerRole, GameWinner, RealtimeEventType, type RealtimeEvent } from "@/shared/types/room";
import { VOCAB_QUESTION_BANK, VocabQuestion } from "../data/vocab-questions";
import { sounds } from "@/shared/lib/sound-effects";

interface UseVocabBlitzGameProps {
  myRole: PlayerRole;
  sendEvent: (event: RealtimeEvent) => Promise<void>;
  onShowResultDialog: (winner: GameWinner) => void;
}

export function useVocabBlitzGame({
  myRole,
  sendEvent,
  onShowResultDialog,
}: UseVocabBlitzGameProps) {
  const [roundIndex, setRoundIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);
  const [scores, setScores] = useState<Record<PlayerRole.X | PlayerRole.O, number>>({
    [PlayerRole.X]: 0,
    [PlayerRole.O]: 0,
  });
  const [winner, setWinner] = useState<GameWinner | null>(null);

  const currentRole = myRole === PlayerRole.O ? PlayerRole.O : PlayerRole.X;
  const currentQuestion: VocabQuestion =
    VOCAB_QUESTION_BANK[roundIndex % VOCAB_QUESTION_BANK.length];

  const handleSelectOption = useCallback(
    async (optionIndex: number, remainingSeconds: number = 8) => {
      if (selectedOption !== null || isAnswerRevealed || winner) return;

      setSelectedOption(optionIndex);
      const isCorrect = optionIndex === currentQuestion.correctIndex;
      const points = isCorrect ? Math.max(10, remainingSeconds * 10) : 0;

      if (isCorrect) {
        sounds.play("place");
      } else {
        sounds.play("forbidden");
      }

      setScores((prev) => ({
        ...prev,
        [currentRole]: prev[currentRole] + points,
      }));

      await sendEvent({
        type: RealtimeEventType.GAME_MOVE,
        payload: {
          row: 0,
          col: 0,
          round: roundIndex,
          player: currentRole,
          points,
          timestamp: Date.now(),
        },
      });

      // Show answer briefly then advance round
      setIsAnswerRevealed(true);
      setTimeout(() => {
        if (roundIndex + 1 >= 8) {
          const finalScoreX = scores[PlayerRole.X] + (currentRole === PlayerRole.X ? points : 0);
          const finalScoreO = scores[PlayerRole.O] + (currentRole === PlayerRole.O ? points : 0);
          const matchWinner =
            finalScoreX > finalScoreO
              ? GameWinner.X
              : finalScoreX < finalScoreO
              ? GameWinner.O
              : GameWinner.DRAW;
          setWinner(matchWinner);
          onShowResultDialog(matchWinner);
        } else {
          setRoundIndex((r) => r + 1);
          setSelectedOption(null);
          setIsAnswerRevealed(false);
        }
      }, 1500);
    },
    [selectedOption, isAnswerRevealed, winner, currentQuestion, currentRole, roundIndex, scores, sendEvent, onShowResultDialog]
  );

  const handleRealtimeEvent = useCallback((event: RealtimeEvent) => {
    if (event.type === RealtimeEventType.GAME_MOVE) {
      const payload = event.payload as unknown as {
        player: PlayerRole.X | PlayerRole.O;
        points: number;
      };
      setScores((prev) => ({
        ...prev,
        [payload.player]: prev[payload.player] + payload.points,
      }));
    }
  }, []);

  return {
    roundIndex,
    totalRounds: 8,
    currentQuestion,
    selectedOption,
    isAnswerRevealed,
    scores,
    winner,
    handleSelectOption,
    handleRealtimeEvent,
  };
}
