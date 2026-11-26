export enum PlayerRole {
  HOST = "HOST",
  GUEST = "GUEST",
  SPECTATOR = "SPECTATOR",
  // Backward compatibility aliases for Caro / legacy references
  // eslint-disable-next-line @typescript-eslint/no-duplicate-enum-values
  X = "HOST",
  // eslint-disable-next-line @typescript-eslint/no-duplicate-enum-values
  O = "GUEST",
}

export enum GameWinner {
  HOST = "HOST",
  GUEST = "GUEST",
  DRAW = "DRAW",
  // Backward compatibility aliases
  // eslint-disable-next-line @typescript-eslint/no-duplicate-enum-values
  X = "HOST",
  // eslint-disable-next-line @typescript-eslint/no-duplicate-enum-values
  O = "GUEST",
}

export enum RoomStatus {
  WAITING = "WAITING",
  PLAYING = "PLAYING",
  FINISHED = "FINISHED",
}

export enum GameType {
  CARO = "caro",
  TICTACTOE = "tictactoe",
  BIDA = "bida",
  XIANGQI = "xiangqi",
  CHESS = "chess",
  ANIMAL_CHESS = "animal-chess",
  WEREWOLF = "werewolf",
  WORD_DUEL = "word-duel",
  WORD_GRID = "word-grid",
  VOCAB_BLITZ = "vocab-blitz",
}

export const GAME_BOARD_MAX_WIDTH: Record<GameType, string> = {
  [GameType.CARO]: "max-w-[540px]",
  [GameType.XIANGQI]: "max-w-[540px]",
  [GameType.CHESS]: "max-w-[540px]",
  [GameType.ANIMAL_CHESS]: "max-w-[560px]",
  [GameType.WEREWOLF]: "max-w-[640px]",
  [GameType.BIDA]: "max-w-[720px]",
  [GameType.TICTACTOE]: "max-w-[420px]",
  [GameType.WORD_DUEL]: "max-w-[540px]",
  [GameType.WORD_GRID]: "max-w-[540px]",
  [GameType.VOCAB_BLITZ]: "max-w-[540px]",
};

export interface RoomData {
  id: string;
  code: string;
  gameType: GameType;
  status: RoomStatus;
  createdAt: string;
}

export interface PlayerPresence {
  id: string;
  role: PlayerRole;
  joinedAt: number;
  name?: string;
  avatarSeed?: string;
  avatarStyle?: string;
}

export enum RealtimeEventType {
  GAME_START = "GAME_START",
  GAME_MOVE = "GAME_MOVE",
  GAME_RESET = "GAME_RESET",
  REMATCH_REQUEST = "REMATCH_REQUEST",
  REMATCH_ACCEPT = "REMATCH_ACCEPT",
  PLAYER_SURRENDER = "PLAYER_SURRENDER",
  BIDA_SHOT = "BIDA_SHOT",
  BIDA_STATE_SYNC = "BIDA_STATE_SYNC",
  REQUEST_ROOM_SYNC = "REQUEST_ROOM_SYNC",
  RESPONSE_CARO_SYNC = "RESPONSE_CARO_SYNC",
  RESPONSE_BIDA_SYNC = "RESPONSE_BIDA_SYNC",
  RESPONSE_CHESS_SYNC = "RESPONSE_CHESS_SYNC",
  RESPONSE_ANIMAL_CHESS_SYNC = "RESPONSE_ANIMAL_CHESS_SYNC",
  RESPONSE_WORD_DUEL_SYNC = "RESPONSE_WORD_DUEL_SYNC",
  RESPONSE_WORD_GRID_SYNC = "RESPONSE_WORD_GRID_SYNC",
  GAME_TIMEOUT_PASS_TURN = "GAME_TIMEOUT_PASS_TURN",
  GAME_TIMEOUT_DEFEAT = "GAME_TIMEOUT_DEFEAT",
  CHESS_MOVE = "CHESS_MOVE",
  ANIMAL_CHESS_MOVE = "ANIMAL_CHESS_MOVE",
  WEREWOLF_GAME_START = "WEREWOLF_GAME_START",
  WEREWOLF_ACTION = "WEREWOLF_ACTION",
  WEREWOLF_STATE_SYNC = "WEREWOLF_STATE_SYNC",
  WEREWOLF_REQUEST_SYNC = "WEREWOLF_REQUEST_SYNC",
  WEREWOLF_PLAYER_LEFT = "WEREWOLF_PLAYER_LEFT",
}

export type RealtimeEvent =
  | {
      type: RealtimeEventType.GAME_START;
      payload: {
        startedBy: PlayerRole;
        timestamp: number;
        starterWord?: string;
        questions?: unknown[];
      };
    }
  | {
      type: RealtimeEventType.GAME_TIMEOUT_PASS_TURN;
      payload: {
        player: PlayerRole;
        nextTurn: PlayerRole.X | PlayerRole.O;
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.GAME_TIMEOUT_DEFEAT;
      payload: {
        loser: PlayerRole;
        winner: GameWinner;
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.REQUEST_ROOM_SYNC;
      payload: {
        from: PlayerRole;
        clientId: string;
      };
    }
  | {
      type: RealtimeEventType.RESPONSE_CARO_SYNC;
      payload: {
        board: (string | null)[][];
        currentTurn: string;
        lastMove: [number, number] | null;
        winner: string | null;
        winningLine: [number, number][] | null;
        moveCount: number;
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.RESPONSE_BIDA_SYNC;
      payload: {
        balls: Array<{
          id: number;
          x: number;
          y: number;
          isPocketed: boolean;
        }>;
        currentTurn: PlayerRole.X | PlayerRole.O;
        assignedGroups?: {
          [PlayerRole.X]: string | null;
          [PlayerRole.O]: string | null;
        };
        winner?: PlayerRole | null;
        foulMessage?: string | null;
        isBallInHand?: boolean;
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.CHESS_MOVE;
      payload: {
        from: string;
        to: string;
        promotion?: string;
        fen: string;
        player: PlayerRole.X | PlayerRole.O;
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.ANIMAL_CHESS_MOVE;
      payload: {
        fromRow: number;
        fromCol: number;
        toRow: number;
        toCol: number;
        player: PlayerRole.X | PlayerRole.O;
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.RESPONSE_ANIMAL_CHESS_SYNC;
      payload: {
        board: Array<Array<{ type: string; color: string } | null>>;
        currentTurn: PlayerRole.X | PlayerRole.O;
        winner: GameWinner | null;
        lastMove: { from: [number, number]; to: [number, number] } | null;
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.RESPONSE_WORD_DUEL_SYNC;
      payload: {
        currentWord: string;
        targetLetter: string;
        chainHistory: Array<{
          id: string;
          word: string;
          player: PlayerRole.X | PlayerRole.O;
          timestamp: number;
          scoreGained: number;
        }>;
        usedWords: string[];
        currentTurn: PlayerRole.X | PlayerRole.O;
        lives: Record<PlayerRole.X | PlayerRole.O, number>;
        scores: Record<PlayerRole.X | PlayerRole.O, number>;
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.RESPONSE_WORD_GRID_SYNC;
      payload: {
        grid: Array<
          Array<{
            row: number;
            col: number;
            letter: string;
            owner: PlayerRole.X | PlayerRole.O | null;
          }>
        >;
        currentTurn: PlayerRole.X | PlayerRole.O;
        scores: Record<PlayerRole.X | PlayerRole.O, number>;
        claimedWords: string[];
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.RESPONSE_CHESS_SYNC;
      payload: {
        fen: string;
        currentTurn: PlayerRole.X | PlayerRole.O;
        winner: GameWinner | null;
        lastMove: { from: string; to: string } | null;
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.GAME_MOVE;
      payload: {
        row: number;
        col: number;
        player: PlayerRole.X | PlayerRole.O;
        timestamp: number;
        fromRow?: number;
        fromCol?: number;
        word?: string;
        nextTarget?: string;
        score?: number;
        points?: number;
        round?: number;
        path?: Array<{ row: number; col: number }>;
        nextTurn?: PlayerRole;
      };
    }
  | {
      type: RealtimeEventType.GAME_RESET;
      payload: {
        startingPlayer: PlayerRole.X | PlayerRole.O;
      };
    }
  | {
      type: RealtimeEventType.REMATCH_REQUEST;
      payload: {
        from: PlayerRole;
      };
    }
  | {
      type: RealtimeEventType.REMATCH_ACCEPT;
      payload: {
        acceptedBy: PlayerRole;
      };
    }
  | {
      type: RealtimeEventType.PLAYER_SURRENDER;
      payload: {
        player: PlayerRole;
      };
    }
  | {
      type: RealtimeEventType.BIDA_SHOT;
      payload: {
        player: PlayerRole.X | PlayerRole.O;
        cueAngle: number;
        power: number;
        cueBallX: number;
        cueBallY: number;
        englishX?: number;
        englishY?: number;
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.BIDA_STATE_SYNC;
      payload: {
        balls: Array<{
          id: number;
          x: number;
          y: number;
          isPocketed: boolean;
        }>;
        currentTurn: PlayerRole.X | PlayerRole.O;
        assignedGroups?: {
          [PlayerRole.X]: string | null;
          [PlayerRole.O]: string | null;
        };
        winner?: PlayerRole | null;
        foulMessage?: string | null;
        isBallInHand?: boolean;
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.WEREWOLF_GAME_START;
      payload: {
        seed: number;
        playerIds: string[];
        startedBy: string;
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.WEREWOLF_ACTION;
      payload: {
        actorId: string;
        actionType: string;
        targetId?: string | null;
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.WEREWOLF_STATE_SYNC;
      payload: {
        state: {
          phase: string;
          round: number;
          players: Array<{
            id: string;
            name: string;
            avatarUrl: string;
            isAlive: boolean;
            votedTargetId: string | null;
          }>;
          lastNightEliminatedId: string | null;
          lastDayEliminatedId: string | null;
          winnerFaction: string | null;
          winReason: string | null;
          logs: Array<{
            round: number;
            phase: string;
            messageKey: string;
            actorId: string | null;
            targetId: string | null;
          }>;
        };
        phaseDeadline: number | null;
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.WEREWOLF_REQUEST_SYNC;
      payload: {
        from: string;
        timestamp: number;
      };
    }
  | {
      type: RealtimeEventType.WEREWOLF_PLAYER_LEFT;
      payload: {
        playerId: string;
        timestamp: number;
      };
    };
