export enum PlayerRole {
  HOST = "HOST",
  GUEST = "GUEST",
  SPECTATOR = "SPECTATOR",
}

export enum GameWinner {
  HOST = "HOST",
  GUEST = "GUEST",
  DRAW = "DRAW",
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
  /** Test bot (Werewolf bots, test-only): set by the bot's presence track. */
  isBot?: boolean;
  /** Random per page load, never stored: tells two pages with one ID apart. */
  connectionId?: string;
  inMatch?: boolean;
  /** The seated opponent this client plays against; holds a seat on reload. */
  opponentId?: string;
}

export enum RealtimeEventType {
  GAME_START = "GAME_START",
  GAME_RESET = "GAME_RESET",
  REMATCH_REQUEST = "REMATCH_REQUEST",
  REMATCH_ACCEPT = "REMATCH_ACCEPT",
  PLAYER_SURRENDER = "PLAYER_SURRENDER",
  REQUEST_ROOM_SYNC = "REQUEST_ROOM_SYNC",
  GAME_TIMEOUT_PASS_TURN = "GAME_TIMEOUT_PASS_TURN",
  GAME_TIMEOUT_DEFEAT = "GAME_TIMEOUT_DEFEAT",
}

/** Structural minimum for an event travelling over the room broadcast channel. Each feature defines its own event union (see features/<game>/types) and the shared hooks are generic over it. */
export interface RealtimeEventLike {
  type: string;
  payload: unknown;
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
        nextTurn: PlayerRole.HOST | PlayerRole.GUEST;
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
      type: RealtimeEventType.GAME_RESET;
      payload: {
        startingPlayer: PlayerRole.HOST | PlayerRole.GUEST;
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
    };
