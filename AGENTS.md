# Project Rules & Architectural Guidelines for EzGame

## 1. Enum Definition Rules (Mandatory)

- **All states, roles, game types, or events that have a finite and specific set of values** (e.g., `status`, `role`, `gameType`, `eventType`, `winner`, etc.) **MUST BE DEFINED USING `enum`**:
  - **In Prisma Schema (`prisma/schema.prisma`)**: Must declare `enum RoomStatus`, `enum GameType`, etc. and use them as data types for the respective fields instead of `String`.
  - **In TypeScript (`types.ts`)**: Must use TypeScript `enum` syntax (e.g., `export enum RoomStatus`, `export enum PlayerRole`, `export enum GameType`, `export enum RealtimeEventType`, `export enum CaroPlayer`, `export enum GameWinner`).
  - **Absolutely DO NOT** use raw strings (`string`) or loose string unions (`"WAITING" | "PLAYING"`) for fields that have a defined set of values.
  - **Consistent Usage**: Always import and use the enum values directly (e.g., `RoomStatus.WAITING`, `PlayerRole.X`, `RealtimeEventType.GAME_MOVE`) in logic, API routes, and components; do not hardcode raw strings.

## 2. Portal & Modal/Dialog Convention (Adapted from Lumen)

- **Portal & Floating UI**: When creating Modals, Dialogs, Sheets, or Popovers that render over the main layout, you **MUST** use the Portal Stack system located at `@/shared/components/portal` (`usePortal` or `usePortalWithoutBackdrop`).
- **Do not embed overlays deep in the DOM tree**: Absolutely do not embed modals deep inside child components or manage `useState(isOpen)` locally within the page.
- **Dialog Component Standards**: Every Dialog/Modal must implement the `PortalProps<T>` interface (`isOpen`, `onDismiss`, `data`). The parent component only needs to call `const [presentModal] = usePortal(MyDialog)` and pass data via `presentModal(data)`.
- **Dialog Header Strict Rule**: Absolutely NEVER place floating icons with circular/badge background wrappers at the top center of Dialog headers (e.g. no floating circle share/info icon above title). Dialog headers must be clean, structured, and title-focused.
- `<PortalRenderer />` is mounted exactly once at the Root Layout (`src/app/layout.tsx`).

## 3. Module Architecture & Directory Convention (`app/` vs `features/`)

- **Module Separation (Feature-Sliced Design)**: Features must be separated into independent modules (`features/`) based on business functionality (e.g., the `vocabulary` module only handles vocabulary list displays, while the `study` module only handles interactive learning flows). Absolutely do not group code with different business logic into a single module.
- **Directory Structure inside Modules (`features/[module]/`)**:
  - `components/`: ONLY contains UI Components (React).
  - `pages/`: Contains complete page interfaces with the `-page.tsx` suffix.
  - `hooks/`: Contains custom React hooks.
  - `types/`: Contains data type definitions (Interfaces, Types, Enums) specifically for the UI/State of that module (Types for API/DB should be placed in `services/`).
  - `utils/`: Contains utility functions and pure logic (no React code or hooks).
- **Minimal files in `app/`**: `page.tsx` files inside `src/app/` must be absolutely minimal. They MUST NOT contain UI layouts, complex JSX tags, or React hooks. They MUST ONLY import the Page component from `features/[module]/pages/` and export it directly (e.g., `export default CaroPlayPage;`).
- **Pages Naming**: Page files in `features/[module]/pages/` must have the `-page.tsx` suffix (e.g., `caro-play-page.tsx`, `lobby-page.tsx`). The component inside must have the `Page` suffix (e.g., `CaroPlayPage`, `LobbyPage`).
- **Navigation via RouteEnum**: All internal programmatic navigation MUST use `RouteEnum` and the `formatUrl` function from `@/shared/constants/routes`. DO NOT hardcode raw URL strings (like `router.push('/play/caro/...')`).
- **Route Parameters**: In Client Components, always use `useParams()` and `useSearchParams()` from `next/navigation` to extract URL parameters instead of passing props from server pages.

## 4. File & Component Naming Convention

- **Casing**:
  - File names must strictly use **`kebab-case.tsx`** or **`kebab-case.ts`** (e.g., `caro-board.tsx`, `use-room-realtime.ts`, `sound-effects.ts`).
  - Components, Interfaces, Types, and Enums must strictly use **`PascalCase`** (e.g., `CaroBoard`, `PlayerRole`, `RealtimeEvent`).
- **Descriptive Names**: Absolutely DO NOT use single-letter variable or parameter names (like `q`, `m`, `n`, `p`, `e`). Always use explicit names (like `event`, `player`, `index`, `result`, `error`).

## 5. Frontend Components & Hook Convention

- **Component Line Count Limit**: Components in `features/[module]/components/` and page files must not exceed **300 lines**. If they do, you must split them into sub-components or extract logic into custom hooks.
- **Component Sub-folder Organization**: Related components should be grouped into contextual sub-folders inside `features/[module]/components/` rather than kept flat.
- **Mandatory Shared Components Usage**: Always use centralized shared components from `@/shared/components/` (such as `<Button>`, `<Badge>`, `<Dialog>`, `<Icons>`, `<SpreadPing>`, etc.) instead of writing raw HTML tags (e.g. raw `<button>`, custom badge divs) or inventing one-off mock components. Every interactive button MUST use the shared `<Button>` component.
- **Icon and SVG Standardization Rule**:
  - ALL custom SVG icons used across games, navigation, dialogs, or actions MUST NOT be written inline directly inside feature components.
  - They MUST be placed in `@/shared/icons/svgs/` (e.g., `caro-icons.tsx`, `chess-icons.tsx`, `social-icons.tsx`).
  - They MUST be re-exported through `@/shared/icons/svgs/index.ts`.
  - They MUST be registered into `iconRegistry` in `@/shared/icons/registry.ts`.
  - In feature components, ALWAYS render icons uniformly via `<Icons name="..." />`.
  - NEVER import `lucide-react` or another icon library outside `@/shared/icons/`. Register the icon there first.
  - Custom icons share the grid and stroke of the base set. Keep the licence notice of the base set.
- **Strictly No Re-styling / Overriding Button (MUST USE VARIANT)**: Absolutely DO NOT manually re-style or override classes (`bg-*`, `border-*`, `rounded-*`, `shadow-*`, padding, etc.) on the `<Button>` component. The `Button` component already has standard `variant`s (`default`, `secondary`, `outline`, `ghost`, `subtle`, `destructive`) and `size`s (`default`, `sm`, `lg`, `icon`, `icon-sm`). You MUST ONLY use the `variant` and `size` props; do not pass custom override classes that break the design system.
- **Respect User Code**: Absolutely DO NOT automatically modify, interfere with, or re-style components/files that the user is currently opening or manually adjusting.
- **No Buttons Inside Links**: Absolutely DO NOT nest a `<button>` tag inside a `<Link>` or vice versa to avoid hydration errors and focus ring issues.
- **TypeScript `any`**: Absolutely DO NOT use the `any` type. You must define specific types or use `unknown` when flexibility is needed.
- **Hook Naming**: Hook filenames must follow the `use-[feature].ts` format (e.g., `use-room-realtime.ts`). Do not add redundant suffixes like `Query` or `Mutation`.

## 6. Package Management Rules (Bun)

- Use **Bun** (`bun`, `bun.lock`, `bun install`, `bun add`, `bun run dev`, `bun run build`) as the primary package manager and runtime.

## 7. Multi-Agent Delegation Protocol (Architect ➔ Builder Agent)

- **Role Separation**:
  - **Architect / Planner (Orca, Antigravity, Claude)**: Focuses on codebase investigation, requirement parsing, and architecture design. Writes comprehensive execution plans into `docs/plans/[feature]-plan.md` instead of manually coding large multi-file changes.
  - **Builder Agent (Gemini Web, Claude.ai, ChatGPT via AkiMCP)**: Executes mechanical coding tasks directly on disk via AkiMCP tools (`aki__edit_file`, `aki__write_file`).
- **Zero-Copy Automatic Dispatch**:
  - Whenever you (Orca) create or finish an architectural plan in `docs/plans/[name]-plan.md`, YOU MUST automatically execute the dispatch via Studio Flow Gateway:
    ```bash
    curl.exe -s -X POST http://127.0.0.1:8000/api/agent/dispatch -H "Content-Type: application/json" -d "{\"plan_path\": \"docs/plans/[name]-plan.md\"}"
    ```
  - Or use the system CLI command if the gateway service is offline:
    ```bash
    dispatch_to_agent "docs/plans/[name]-plan.md"
    ```
  - This automatically routes the implementation plan directly to the active Web Builder Agent (Gemini, Claude) via Chrome CDP (`localhost:9222`) and AkiMCP without manual copy-pasting.
- **Rules Inheritance**: The Builder Agent inherits all rules from `AGENTS.md` through AkiMCP's rule gatekeeper, ensuring generated code strictly follows `<Button>` component variants, file naming, and enum standards.
- Absolutely do not create or commit `package-lock.json` or `yarn.lock`.

## 7. Import Rules & Code Quality

- When editing or writing code, always automatically remove unused imports and organize/sort imports neatly.
- **Comments: only when non-obvious**: Do NOT add comments that restate what the code obviously says — no per-field / per-line explanations (e.g. `/** Host badge. */` above `host: string;`). Comment only what is extremely important and non-obvious: why something is done a certain way, gotchas, invariants, non-obvious behavior. Otherwise write no comment at all.
- **Lint / Typecheck Policy**: DO NOT automatically run lint (`eslint`, `bun run lint`) or typecheck on every chat turn or minor edit. ONLY run `bun run lint` / `bunx tsc --noEmit` when explicitly requested by the user, or after major refactoring / editing a large number of files.

## 8. Strict Git Safety Rules

- **STRICT RULE FOR GIT COMMIT AND PUSH**: Absolutely NEVER execute `git commit` or `git push` automatically. Every `git commit` or `git push` action MUST be explicitly requested by the user in the CURRENT prompt.

## 9. Architectural Index & Skills (CodeGraph)

- **CodeGraph Quick Lookup**: Before diving into deep file searches, consult `docs/codegraph.md` for the component, hook, and rule matrix.
- **Workflow Skills in `.agents/skills/`**:
  - `fe-workflow`: Zero-layout-shift guidelines, dimension lockouts (`h-8`, `h-5`), reusable visual piece units (`XiangqiPieceComponent`, `CaroPieceMark`, `BidaBallItem`), surface no-border rules.
  - `be-game-workflow`: Module structure, enum rules, realtime broadcast flow (`useGameRoom`, `useRoomRealtime`), unit test requirements (`*.test.ts`).
- **Storage Conventions**: Never add custom prefixes (`ezgame_`). Use `player_profile`, `locale`, `theme`, `client_id`, `role_${roomCode}`.

## 10. Documentation Standards & Plan Specifications

- **English Language Requirement**: All documentation, technical specifications, architecture records, roadmap files, and plans MUST be written entirely in English.
- **Strictly No Decorative Emojis or Icons**: Absolutely DO NOT use decorative emojis (such as 🚀, 💡, 🦁, 🌾, 🃏, 🗺️, 📊, 🎯, 📌, ✅, ❌, etc.) in any documentation, plans, code comments, or architectural records. Keep documentation completely professional, clean, and plain-text standard.
- **Mandatory Plan Documentation**: Whenever planning a new feature, game mode, or major architectural refactor, an explicit plan document MUST be created under `docs/plans/` (e.g. `docs/plans/[feature]-plan.md`) following the `ba-workflow` specification before beginning code execution.
- **Mandatory Code & Documentation Synchronization**: Whenever modifying frontend logic, UI components, game rules, movement algorithms, or realtime protocols, the corresponding technical documents (e.g., in `docs/games/[game].md`, `docs/design-system.md`, `docs/architecture.md`, `docs/srs.md`) MUST be updated immediately in the same prompt to reflect the latest state.
- **Mandatory Technical Document Suite**:
  - `docs/architecture.md`: System topology, layered boundaries, FSD module communication, ADRs.
  - `docs/roadmap.md`: Game release stages, delivery phases, dependency order.
  - `docs/srs.md`: Software Requirements Specification, system actors, game engine requirements, realtime protocols.
  - `docs/design-system.md`: Component tokens, typography, surfaces, dialog standards, button variants.
  - `docs/api.md`: REST API contracts, request/response schemas, error status codes.
  - `docs/database.md`: Database schema, Prisma models, indexing strategy, migrations.
  - `docs/deployment.md`: Environment setup, production runtime, Docker containerization.
  - `docs/ci-cd.md`: Automated linting, typechecking, build pipelines, verification flow.
  - `docs/contributing.md`: Contribution guide, PR conventions, branch naming.
  - `docs/coding-standards.md`: Code quality, imports, naming rules, line limits.
  - `docs/testing.md`: Unit test strategy, engine validation, execution commands.
  - `docs/security.md`: Authentication boundaries, input sanitization, realtime authorization.

## 11. Internationalization & Localization Policy (Strict Single Language Rule)

- **Strict Single Language Policy**: Every UI label, game title, role badge, scoreboard tag, and dialog message must only be rendered in the specific active language.
- **Never Mix Languages with Parentheses**: Absolutely DO NOT create dual-language compound strings with parentheses such as `"Animal Chess (Cờ Thú)"`, `"Xiangqi (Chinese Chess)"`, `"Red (先)"`, `"Black (後)"`, or emoji markers like `"Blue (🦁)"`.
- **Localization Keys**: All titles and role indicators must be registered under their respective keys in `messages/{en,vi,ja}.json` and accessed via `useTranslations` (e.g. `tGames("animalChess.title")`, `t("red")`, `t("blue")`).

## 12. Scoreboard & Room Interface Conventions

- **Shared Scoreboard Base Contract**: All game scoreboards must inherit from `BaseGameScoreboardProps<TTurn, TWinner>` located in `@/shared/types/scoreboard.ts`.
- **Shared Opponent Profile**: All game headers and scoreboards must type `opponentProfile` using `OpponentProfile` from `@/shared/types/scoreboard.ts` (`{ name: string; avatarUrl: string; role: PlayerRole; }`). Do not redefine inline opponent profile types in feature modules.

## 13. Thematic Game Board Decoration & Modern UI Standards (Mandatory)

- **Zero Cheap/Gaudy AI Gradients**: Absolutely DO NOT use oversaturated, artificial multi-color radial or linear gradients (`from-pink-500 via-purple-500 to-indigo-500` or aggressive backdrop glows) that cheapen the interface.
- **Thematic Organic Tactility**: Game boards must evoke their authentic thematic world through subtle, high-contrast material tokens:
  - **Animal Chess**: Lush jungle canopy environment, stepping stones across natural river water, camouflaged foliage traps, and ancient stone shrine dens.
  - **Xiangqi**: Dignified imperial antique wood (rosewood/walnut), crisp traditional river line calligraphy, and clean laser-etched brass/ink lines.
  - **Chess**: Minimalist studio elegance with matte birch and basalt marble contrast.
  - **Billiards**: Physics-accurate worsted wool cloth, mahogany cushion rails, and inlaid mother-of-pearl diamond sights.
- **Asset Directory Structure**: All standalone decorative board assets must reside in `@/public/board-themes/[game]/` or `@/shared/icons/svgs/` for reusable vectors.
- **Non-blocking Layering**: All decorative board layers MUST use `pointer-events-none` and strict CSS/WebGL z-indexes so they never block user interaction, drag-and-drop, or click triggers on board pieces.
- **Piece Contrast Guarantee**: Background decorations must maintain high contrast with playable game pieces. Ground textures and decorative foliage must use muted opacity and desaturated palettes so piece visibility and game readability are never compromised.

---

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Strict Prohibition on Opening Browser for Testing (Mandatory)

- ABSOLUTELY DO NOT OPEN THE BROWSER (do not use browser_subagent, puppeteer, or any browser automation) to verify UI or features. Pages/features require user login which the agent cannot perform.
- All correctness checks must be done via reading and understanding code, logic analysis, running `tsc --noEmit`, running `eslint`, or testing code directly in the terminal. Absolutely do not open the browser yourself.
