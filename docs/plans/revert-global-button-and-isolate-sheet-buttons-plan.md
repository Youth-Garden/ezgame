# Plan: Revert Global Button Secondary and Apply Isolated Subdued Variant in MobileRoomActionsSheet

## 1. Problem & User Request

- User observed:
  "ủa sao nó đổi luôn các button variant bên ngoài thành secondary vậy nhỉ, chỉ những cái bên trong dialog setting ở mobile thôi"
  "khôi phục lại như cũ đi và chỉ đổi đúng nơi"
- In the screenshots:
  - Header buttons on Desktop & Mobile (Search, Language, Theme, Profile trigger, Room Header copy button, Back button, 3-dots button) became grey pills because `Button`'s global `variantStyles.secondary` was changed from `bg-control-bg` (pure white `#ffffff`) to `bg-secondary` (grey pill).
  - The user wants ALL external header buttons to stay pure clean white (`bg-control-bg`) as they were originally!
  - ONLY the setting items inside `MobileRoomActionsSheet` (Rules & Guide, Full Screen) should have the subtle grey pill background (`variant="subtle"` or matching Toggle Sound's `bg-secondary`), WITHOUT affecting any other buttons in the header or throughout the app!

## 2. Technical Architecture & Precise Changes

1. **Restore `src/shared/components/ui/button.tsx` to original state**:
   - Revert `secondary` back to:
     ```tsx
     secondary:
       "bg-control-bg text-foreground hover:bg-control-bg-hover shadow-none border-none rounded-full",
     ```
   - Notice: `subtle` variant in `Button` ALREADY has:
     ```tsx
     subtle:
       "bg-muted text-foreground hover:bg-secondary shadow-none border-none rounded-full",
     ```
     `variant="subtle"` is specifically designed for muted/pill controls inside cards!

2. **In `src/shared/components/mobile-room-actions-sheet.tsx`**:
   - Change the action items inside `MobileRoomActionsSheet` to use `variant="subtle"`:
     - Rules & Guide button:
       ```tsx
       <Button
         variant="subtle"
         size="default"
         className="w-full justify-between h-11 px-4 rounded-xl text-xs font-semibold"
         onClick={onOpenRules}
       >
       ```
     - Full Screen button:
       ```tsx
       <Button
         variant="subtle"
         size="default"
         className="w-full justify-between h-11 px-4 rounded-xl text-xs font-semibold"
         onClick={handleFullscreenToggle}
       >
       ```
     - Toggle Sound row:
       ```tsx
       <div className="flex items-center justify-between h-11 px-4 rounded-xl bg-muted text-foreground text-xs font-semibold select-none">
       ```
     - Invite Friends button:
       Stays `variant="default"` (Primary Blue) as verified.
   - Room Code button in Header of sheet:
     Can use `variant="subtle"` or `variant="secondary"`.

3. **Verify Header**:
   - Because `Button`'s `variantStyles.secondary` is restored to `bg-control-bg`, the Lobby Header buttons (Search, Language, Theme, Profile) and Room Header buttons (Back, Room Code, 3-dots) immediately return to their original crisp white appearance on light mode!

## 3. Files to Modify

1. `src/shared/components/ui/button.tsx`: Revert `variantStyles.secondary` back to `bg-control-bg text-foreground hover:bg-control-bg-hover shadow-none border-none rounded-full`.
2. `src/shared/components/mobile-room-actions-sheet.tsx`: Update Rules & Guide and Full Screen buttons to `variant="subtle"`, matching the Toggle Sound container.

## 4. Design System & Constraints

- Keep standard `<Button>` variants only.
- Do not make git commits or pushes.

## 5. Instructions for Builder Agent

1. Call `aki__akidevrule_context` first.
2. In `src/shared/components/ui/button.tsx`: Revert `secondary` back to `bg-control-bg`.
3. In `src/shared/components/mobile-room-actions-sheet.tsx`: Use `variant="subtle"` on Rules & Guide and Full Screen buttons.
4. Verify tests and build.
