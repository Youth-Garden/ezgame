# EzGame Design System Specification

## 1. Design Principles

EzGame targets a **Modern Gaming Canvas** aesthetic: minimal, focused on instant gameplay experience, sharp interface, high contrast, and seamless support for both **Dark Mode (default)** and **Light Mode**.

- **Flat and Minimalist**: High legibility, restrained borders, soft backdrop blur, and clean geometry.
- **Zero-Layout-Shift**: Toolbars and status bars allocate fixed heights (e.g. `h-8` for action bars) so dynamically appearing controls never push layout elements.
- **Strict Button Variant Usage**: Direct class overriding on `<Button>` is strictly prohibited. All styles must be selected via `variant` and `size` props.
- **No hardcoded color values** in component JSX. Every component must use the Semantic Design Tokens defined below.

---

## 2. Semantic Design Token System

The application uses CSS Custom Properties mapped to Tailwind tokens. Always reference tokens, never hardcode hex or HSL values directly in components.

### A. Surfaces and Backgrounds

| Semantic Class  | CSS Variable   | Light Mode            | Dark Mode             | Purpose                                                |
| --------------- | -------------- | --------------------- | --------------------- | ------------------------------------------------------ |
| `bg-background` | `--background` | `hsl(0 0% 100%)`      | `hsl(240 10% 3.9%)`   | Overall page background (Layout Canvas)                |
| `bg-card`       | `--card`       | `hsl(0 0% 100%)`      | `hsl(240 10% 6%)`     | Game card, Scoreboard, Board, Dialog surfaces          |
| `bg-popover`    | `--popover`    | `#ffffff`             | `#18181d`             | Floating Modal, Dialog, Dropdown menu                  |
| `bg-muted`      | `--muted`      | `hsl(240 4.8% 95.9%)` | `hsl(240 3.7% 15.9%)` | Pill indicators, Badges, secondary buttons, tab tracks |
| `bg-secondary`  | `--secondary`  | `hsl(240 4.8% 95.9%)` | `hsl(240 3.7% 15.9%)` | Hover state, secondary tab containers                  |

### B. Typography and Foreground Colors

| Semantic Class          | CSS Variable         | Light Mode               | Dark Mode                | Purpose                                           |
| ----------------------- | -------------------- | ------------------------ | ------------------------ | ------------------------------------------------- |
| `text-foreground`       | `--foreground`       | `hsl(240 10% 3.9%)`      | `hsl(0 0% 98%)`          | Main headings H1/H2, Player names (High Contrast) |
| `text-muted-foreground` | `--muted-foreground` | `#475569`                | `#94a3b8`                | Secondary metadata, footer, small annotations     |
| `text-primary`          | `--primary`          | `hsl(221.2 83.2% 53.3%)` | `hsl(217.2 91.2% 59.8%)` | Primary interaction, Player X, Highlights         |
| `text-destructive`      | `--destructive`      | `hsl(0 84.2% 60.2%)`     | `hsl(0 62.8% 30.6%)`     | Surrender button, error alerts, Player O          |

---

## 3. Button Component Standards

All instances of `<Button>` must use standard variants. Never override classes manually.

### Supported Variants

| Variant       | Purpose                                                                 |
| ------------- | ----------------------------------------------------------------------- |
| `default`     | High-emphasis primary action (e.g. "Create Room", "Start Game")         |
| `secondary`   | Neutral action button (e.g. view toggle, audio switch)                  |
| `outline`     | Bordered action with transparent background (e.g. "Back to Lobby")      |
| `ghost`       | Transparent action button for navigation headers                        |
| `subtle`      | Low-contrast background for pending states                              |
| `destructive` | Irreversible or loss-inducing actions (e.g. "Surrender", "Leave Match") |

### Supported Sizes

| Size      | Dimensions                   | Usage                             |
| --------- | ---------------------------- | --------------------------------- |
| `default` | `h-9 px-4 py-2`              | Standard actions                  |
| `sm`      | `h-8 px-3`                   | Compact controls                  |
| `lg`      | `h-10 px-5`                  | Hero actions                      |
| `icon`    | `h-9 w-9`                    | Icon-only buttons                 |
| `icon-sm` | `h-8 w-8`                    | Small icon buttons in action bars |
| `cell`    | Fills its parent, no minimum | Board cells and letter keys only  |

On touch screens (`pointer: coarse`) every size except `cell` is at least 44x44px. `Switch` keeps its drawn size and gets a 44px hit area.

---

## 4. Play Page Shell

`GameStage` is the shell of the seven two-player pages. Billiards and Werewolf keep their own layouts and share only `RoomHeader`.

- **One DOM tree, two CSS arrangements.** Stack is the default. Side applies to landscape screens at most 500px high and at least 524px wide (the `side` Tailwind variant in `globals.css`). The width limit keeps an upright phone in Stack while its keyboard is open. Never branch on the layout in React: rotation would remount the board.
- **Fixed heights in px.** Header 56px, action row 44px (hidden on phones and in Side), scoreboard slot 72px. Side puts the board on the left and a 240 to 360px rail with header, scoreboard and tray on the right.
- **Board size.** `.game-board-box` computes `--board-cell` from the space the shell has, the `BoardGrid` of the game (`columns`, `rows`, `frame`) and `GAME_BOARD_MAX_WIDTH`, the only table of maximum widths. Boards fill the box and never set their own width from the viewport.
- **Viewport.** Use `dvh`, never `vh` or `min-h-screen`, on play pages. The body applies the safe-area insets once; do not add them again inside a page.
- **Short screens.** When the content cannot fit, the shell scrolls vertically. It never scrolls sideways.

---

## 5. Dialog Convention

### A. Naming Standard

- Always use the **`Dialog`** suffix (e.g., `ConfirmDialog`, `ResultDialog`, `RoomSelectionDialog`, `BidaSpinDialog`, `MatchStartVsDialog`).
- Never use the word `Modal` in file or component names.
- File naming format: `[feature]-dialog.tsx` (e.g., `room-selection-dialog.tsx`, `bida-spin-dialog.tsx`).

### B. Mandatory Shared Dialog Component Reuse

- Never write a custom `<div>` element or free-floating overlay per dialog.
- All dialogs must use the shared component at `@/shared/components/ui/dialog`:
  - `<Dialog open={isOpen} onOpenChange={...}>`
  - `<DialogContent showCloseButton={true|false}>`
  - `<DialogHeader>`
  - `<DialogTitle>`
  - `<DialogDescription>`

Dialogs and sheets are limited to the `dvh` height and scroll inside, so every action stays reachable on a 360px high screen.

### C. Portal Stack Display Mechanism

All Modals, Dialogs, and Action Sheets must be invoked via the Portal Stack (`@/shared/components/portal`):

- Do not maintain local `useState(isOpen)` inside pages or deeply nested components.
- Components must implement `PortalProps<TData>` (`isOpen`, `onDismiss`, `data`).
- Modal mounting takes place in the singleton `<PortalRenderer />` declared at the root layout (`src/app/layout.tsx`).
- Body scroll locking is automatically managed by the portal system.

```tsx
export function MyCustomDialog({
  isOpen,
  onDismiss,
  data,
}: PortalProps<MyCustomDialogData>) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onDismiss?.()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Title</DialogTitle>
          <DialogDescription>Description</DialogDescription>
        </DialogHeader>
        {/* Dialog body */}
      </DialogContent>
    </Dialog>
  );
}
```

Parent components trigger via the `usePortal` hook:

```tsx
const [presentDialog] = usePortal<MyCustomDialogData>(MyCustomDialog);
// Trigger:
presentDialog({ ...data });
```

---

## 6. Zero-Border UI & Tactile 3D Gaming Pieces Standards

- **Zero-Border UI**: Cards, Dialogs, Action bars, and Buttons avoid harsh structural borders; depth is created by soft gradients, backdrop-blur, and drop shadows.
- **Tactile 3D Gaming Pieces & Boards**:
  - Turn-based board pieces (Xiangqi, Animal Chess tokens) feature physical depth: multi-layer vertical gradients, solid edge extrusion (`shadow-[0_4px_0_#...]`), circular inset grooves, and tactile drop-shadows.
  - Gaming boards feature a hand-carved beveled wooden outer frame with recessed grid bevels (`shadow-[inset_0_3px_6px_...]`) to evoke physical presence.
  - Interactive states include natural lift on hover (`-translate-y-1 hover:scale-105`) and tactile press-down on click (`active:translate-y-0.5 active:scale-95`).

---

## 7. Shared Board Textures & Thematic Material Standards

All board games sharing organic or traditional materials must adhere to centralized assets and seamless projection rules:

### A. Shared Wood Texture (`/textures/wood-birch.png`)

- **Central Location**: `@/public/textures/wood-birch.png` (512x512 PNG, seamless wood grain).
- **Games Utilizing**: Caro (`CaroBoard`), Xiangqi (`XiangqiBoard`), Animal Chess (`AnimalChessBoard`).
- **Rendering Rules**:
  - Board faces and recessed playing areas must strictly use `backgroundSize: "cover"` and `backgroundPosition: "center"` to prevent tiling seams, grid cuts, or visible joint artifacts.
  - Outer raised frames apply a subtle 3D highlight (`inset_0_2px_4px_rgba(255,255,255,0.7)`) and bottom lip shadow (`inset_0_-2px_4px_rgba(150,90,40,0.2)`) to ensure the board feels physically carved and continuous from top to bottom.

### B. Thematic Foliage & Terrain Accents (Animal Chess)

- **Foliage Clusters**: Dispersed organic leaf clusters (`leaf-cluster-1.png`, `leaf-cluster-2.png`, `leaf-cluster-3.png`) placed strategically around corners, river crossings, and inner trims instead of rigid fence borders.
- **Terrain Tiles**: Standard 512x512 transparent PNG assets (`terrain-grass.png`, `terrain-river.png`, `terrain-stone.png`, `terrain-den-blue.png`, `terrain-den-red.png`, `terrain-trap.png`).
