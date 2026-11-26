import type { ComponentType, SVGProps } from "react";
import * as LucideIcons from "lucide-react";
import {
  FlagVnIcon,
  FlagUsIcon,
  FlagJpIcon,
  EzGameLogo,
  VictoryIcon3D,
  DefeatIcon3D,
  DrawIcon3D,
  LeaveMatchIcon3D,
  ArrowDownIcon,
  MessengerIcon,
  TelegramIcon,
  WhatsAppIcon,
  CaroXIcon,
  CaroOIcon,
  ChessPawnIcon,
  ChessKnightIcon,
  ChessBishopIcon,
  ChessRookIcon,
  ChessQueenIcon,
  ChessKingIcon,
  AnimalChessGrassTuft0,
  AnimalChessGrassTuft1,
  AnimalChessGrassTuft2,
  AnimalChessPebbles0,
  AnimalChessPebbles1,
  AnimalChessPebbles2,
} from "./svgs";

export type IconComponent = ComponentType<
  SVGProps<SVGSVGElement> & { size?: number | string }
>;

export const iconRegistry: Record<string, IconComponent> = {
  // Custom Arrows
  "arrow-down": ArrowDownIcon,
  "chevron-down": ArrowDownIcon,

  // Brand Logo
  logo: EzGameLogo,
  ezgame: EzGameLogo,

  // 3D Game Result Illustrations
  "victory-3d": VictoryIcon3D,
  "defeat-3d": DefeatIcon3D,
  "draw-3d": DrawIcon3D,
  "leave-match-3d": LeaveMatchIcon3D,

  // Custom SVG flags
  "flag-vn": FlagVnIcon,
  "flag-us": FlagUsIcon,
  "flag-jp": FlagJpIcon,

  // Social & Messaging Brands
  messenger: MessengerIcon,
  telegram: TelegramIcon,
  whatsapp: WhatsAppIcon,

  // Caro Piece Vectors
  "caro-x": CaroXIcon,
  "caro-o": CaroOIcon,

  // Chess Piece Vectors
  "chess-pawn": ChessPawnIcon as unknown as IconComponent,
  "chess-knight": ChessKnightIcon as unknown as IconComponent,
  "chess-bishop": ChessBishopIcon as unknown as IconComponent,
  "chess-rook": ChessRookIcon as unknown as IconComponent,
  "chess-queen": ChessQueenIcon as unknown as IconComponent,
  "chess-king": ChessKingIcon as unknown as IconComponent,

  // Animal Chess Board Terrain Vectors
  "animal-grass-0": AnimalChessGrassTuft0 as unknown as IconComponent,
  "animal-grass-1": AnimalChessGrassTuft1 as unknown as IconComponent,
  "animal-grass-2": AnimalChessGrassTuft2 as unknown as IconComponent,
  "animal-pebbles-0": AnimalChessPebbles0 as unknown as IconComponent,
  "animal-pebbles-1": AnimalChessPebbles1 as unknown as IconComponent,
  "animal-pebbles-2": AnimalChessPebbles2 as unknown as IconComponent,

  // Common semantic aliases
  search: LucideIcons.Search,
  close: LucideIcons.X,
  plus: LucideIcons.Plus,
  check: LucideIcons.Check,
  languages: LucideIcons.Languages,
  sun: LucideIcons.Sun,
  moon: LucideIcons.Moon,
  gamepad: LucideIcons.Gamepad2,
  zap: LucideIcons.Zap,
  users: LucideIcons.Users,
  "arrow-right": LucideIcons.ArrowRight,
  "arrow-left": LucideIcons.ArrowLeft,
  "arrow-left-right": LucideIcons.ArrowLeftRight,
  trophy: LucideIcons.Trophy,
  sparkles: LucideIcons.Sparkles,
  "alert-circle": LucideIcons.AlertCircle,
  "shield-alert": LucideIcons.ShieldAlert,
  flag: LucideIcons.Flag,
  volume2: LucideIcons.Volume2,
  volumex: LucideIcons.VolumeX,
  rotateccw: LucideIcons.RotateCcw,
  loader: LucideIcons.Loader2,
  home: LucideIcons.Home,
  copy: LucideIcons.Copy,
  minus: LucideIcons.MinusCircle,
  frown: LucideIcons.Frown,
  dices: LucideIcons.Dices,
  refresh: LucideIcons.RefreshCw,
  user: LucideIcons.User,
  edit: LucideIcons.Pencil,
  download: LucideIcons.Download,
  settings: LucideIcons.SlidersHorizontal,
  timer: LucideIcons.Timer,
  grid: LucideIcons.Grid,
  maximize: LucideIcons.Maximize,
  minimize: LucideIcons.Minimize,
  info: LucideIcons.Info,
  "help-circle": LucideIcons.HelpCircle,
  book: LucideIcons.BookOpen,
  share: LucideIcons.Share2,
  "qr-code": LucideIcons.QrCode,
  send: LucideIcons.Send,
  message: LucideIcons.MessageCircle,
  keyboard: LucideIcons.Keyboard,
  delete: LucideIcons.Delete,
};
