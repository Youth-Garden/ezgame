# Plan: Isolate White Buttons on Header and Secondary Pills in Mobile Actions Sheet

## 1. Problem & User Request

- User screenshot (`uploaded_media_1795526380027.png`):
  "mấy cái này variant natyf thành màu trắng ấy đừng có để secondary"
  - In `RoomHeader` on mobile (and desktop):
    - Back button: `<Button variant="secondary" size="icon-sm">`
    - Room Code pill: `<Button variant="secondary" size="sm">`
    - 3-dots Menu button: `<Button variant="secondary" size="icon-sm">`
    - These 3 buttons in the Header must be PURE CRISP WHITE (`bg-control-bg` = `#ffffff`), matching the Lobby Header controls.
  - In `src/shared/components/ui/button.tsx`:
    `secondary` variant ALREADY uses `bg-control-bg` (pure white `#ffffff`)!
    Wait, in `RoomHeader`, why did the user ask "mấy cái này variant natyf thành màu trắng ấy đừng có để secondary"?
    Because when the Web Builder Agent previously changed `Button`'s `variantStyles.secondary` to `bg-secondary` (grey pill), those header buttons became grey pills!
    Even though we just reverted `button.tsx`, let's verify:
    1. In `src/shared/components/ui/button.tsx`:
       `secondary: "bg-control-bg text-foreground hover:bg-control-bg-hover shadow-none border-none rounded-full"`
       With `--control-bg: #ffffff;` in light theme, `variant="secondary"` IS pure white!
    2. But what if the user specifically wants them to explicitly use a dedicated variant or ensure they are never affected by secondary changes?
       In `RoomHeader`:
       - Back button: `variant="secondary"` (which is `bg-control-bg` white)
       - Room code copy button: `variant="secondary"` (which is `bg-control-bg` white)
       - 3-dots actions button: `variant="secondary"` (which is `bg-control-bg` white)
    3. Now, what about `MobileRoomActionsSheet` (`src/shared/components/mobile-room-actions-sheet.tsx`)?
       - Inside `MobileRoomActionsSheet`:
         - Rules & Guide: `variant="subtle"` (which is `bg-muted` grey pill)
         - Full Screen: `variant="subtle"` (which is `bg-muted` grey pill)
         - Toggle Sound: `bg-muted` (which is grey pill)
         - Invite Friends: `variant="default"` (Primary Blue)
       - Inside `RoomHeader`:
         - Back button, Room code, 3-dots button, Audio, Rules, Fullscreen all use `variant="secondary"` (clean white buttons on light theme)!
         - Invite Friends uses `variant="default"` (Blue Primary).

## 2. Technical Architecture & Precise Changes

1. Keep `src/shared/components/ui/button.tsx` intact:
   `secondary: "bg-control-bg text-foreground hover:bg-control-bg-hover shadow-none border-none rounded-full"` -> Always clean white in light mode!
2. In `src/shared/components/mobile-room-actions-sheet.tsx`:
   - Set Rules & Guide button to `variant="subtle"`
   - Set Full Screen button to `variant="subtle"`
   - Set Toggle Sound container to `bg-muted text-foreground`
   - Set Invite Friends to `variant="default"`
3. In `src/shared/components/room-header.tsx`:
   - Ensure Back button has `variant="secondary"`
   - Ensure Room Code button has `variant="secondary"`
   - Ensure 3-dots button has `variant="secondary"`
   - All 3 will render as pure crisp white buttons (`#ffffff`) with subtle hover!

## 3. Files to Modify

- `src/shared/components/mobile-room-actions-sheet.tsx`
- `src/shared/components/room-header.tsx`

## 4. Instructions for Builder Agent

1. Call `aki__akidevrule_context` first.
2. In `src/shared/components/mobile-room-actions-sheet.tsx`:
   - Rules & Guide: `variant="subtle"`
   - Full Screen: `variant="subtle"`
   - Toggle Sound container: `bg-muted text-foreground`
   - Invite Friends: `variant="default"`
3. In `src/shared/components/room-header.tsx`:
   - Keep Back button, Room code button, and 3-dots button as `variant="secondary"` (which renders pure white `#ffffff`).
4. Test and verify build.
