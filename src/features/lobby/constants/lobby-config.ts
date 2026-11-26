import { GameType } from "@/shared/types/room";

export interface GameCatalogConfig {
  id: GameType;
  titleKey: string;
  badgeKey: string;
  descriptionKey: string;
  playersKey: string;
  isAvailable: boolean;
  tagKey: string;
  iconSrc: string;
  gradient: string;
  defaultPlayingCount: number;
  isBeta?: boolean;
}

export const GAME_CATALOG_CONFIGS: readonly GameCatalogConfig[] = [
  {
    id: GameType.CARO,
    titleKey: "caro.title",
    badgeKey: "caro.badge",
    descriptionKey: "caro.description",
    playersKey: "caro.players",
    isAvailable: true,
    tagKey: "caro.tag",
    iconSrc: "/games/caro.png",
    gradient: "bg-gradient-to-b from-[#2B6CFF] to-[#00B4FF]",
    defaultPlayingCount: 2048,
  },
  {
    id: GameType.BIDA,
    titleKey: "bida.title",
    badgeKey: "bida.badge",
    descriptionKey: "bida.description",
    playersKey: "bida.players",
    isAvailable: true,
    tagKey: "bida.tag",
    iconSrc: "/games/bida.png",
    gradient: "bg-gradient-to-b from-[#7B3FF2] via-[#C03CF0] to-[#FF4D4D]",
    defaultPlayingCount: 1850,
    isBeta: true,
  },
  {
    id: GameType.XIANGQI,
    titleKey: "xiangqi.title",
    badgeKey: "xiangqi.badge",
    descriptionKey: "xiangqi.description",
    playersKey: "xiangqi.players",
    isAvailable: true,
    tagKey: "xiangqi.tag",
    iconSrc: "/games/xiangqi.png",
    gradient: "bg-gradient-to-b from-[#C2410C] via-[#EA580C] to-[#F59E0B]",
    defaultPlayingCount: 1420,
  },
  {
    id: GameType.CHESS,
    titleKey: "chess.title",
    badgeKey: "chess.badge",
    descriptionKey: "chess.description",
    playersKey: "chess.players",
    isAvailable: true,
    tagKey: "chess.tag",
    iconSrc: "/games/chess.png",
    gradient: "bg-gradient-to-b from-[#1E293B] via-[#334155] to-[#475569]",
    defaultPlayingCount: 2540,
  },
  {
    id: GameType.ANIMAL_CHESS,
    titleKey: "animalChess.title",
    badgeKey: "animalChess.badge",
    descriptionKey: "animalChess.description",
    playersKey: "animalChess.players",
    isAvailable: true,
    tagKey: "animalChess.tag",
    iconSrc: "/games/animal-chess.png",
    gradient: "bg-gradient-to-b from-[#065F46] via-[#047857] to-[#10B981]",
    defaultPlayingCount: 1680,
  },
  {
    id: GameType.WEREWOLF,
    titleKey: "werewolf.title",
    badgeKey: "werewolf.badge",
    descriptionKey: "werewolf.description",
    playersKey: "werewolf.players",
    isAvailable: true,
    tagKey: "werewolf.tag",
    iconSrc: "/games/werewolf.png",
    gradient: "bg-gradient-to-b from-[#312E81] via-[#7C3AED] to-[#F59E0B]",
    defaultPlayingCount: 3100,
    isBeta: true,
  },
  {
    id: GameType.WORD_DUEL,
    titleKey: "wordDuel.title",
    badgeKey: "wordDuel.badge",
    descriptionKey: "wordDuel.description",
    playersKey: "wordDuel.players",
    isAvailable: true,
    tagKey: "wordDuel.tag",
    iconSrc: "/games/word-duel.png",
    gradient: "bg-gradient-to-b from-[#1e3a8a] to-[#2563eb]",
    defaultPlayingCount: 2310,
    isBeta: true,
  },
  {
    id: GameType.WORD_GRID,
    titleKey: "wordGrid.title",
    badgeKey: "wordGrid.badge",
    descriptionKey: "wordGrid.description",
    playersKey: "wordGrid.players",
    isAvailable: true,
    tagKey: "wordGrid.tag",
    iconSrc: "/games/word-grid.png",
    gradient: "bg-gradient-to-b from-[#0f766e] to-[#0d9488]",
    defaultPlayingCount: 1450,
    isBeta: true,
  },
  {
    id: GameType.VOCAB_BLITZ,
    titleKey: "vocabBlitz.title",
    badgeKey: "vocabBlitz.badge",
    descriptionKey: "vocabBlitz.description",
    playersKey: "vocabBlitz.players",
    isAvailable: true,
    tagKey: "vocabBlitz.tag",
    iconSrc: "/games/vocab-blitz.png",
    gradient: "bg-gradient-to-b from-[#7c2d12] to-[#ea580c]",
    defaultPlayingCount: 1890,
    isBeta: true,
  },
] as const;

export interface LanguageOption {
  code: "vi" | "en" | "ja";
  label: string;
  flagIcon: "flag-vn" | "flag-us" | "flag-jp";
}

export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  { code: "vi", label: "Tiếng Việt", flagIcon: "flag-vn" },
  { code: "en", label: "English", flagIcon: "flag-us" },
  { code: "ja", label: "日本語", flagIcon: "flag-jp" },
] as const;
