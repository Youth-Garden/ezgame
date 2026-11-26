# Feature Plan: Interactive Multi-Platform PWA Installation Guide (iOS, Android, Desktop)

## 1. Overview and Problem Statement

The current PWA Installation Guide modal (`PwaInstallDialog`) is generic and overly basic:

1. It only presents 3 text steps tailored to Safari/iOS without device auto-detection or switching.
2. It lacks visual iconography and device mockups for each step (e.g. Safari Share icon, Chrome install icon, 3-dots menu).
3. The footer button confusingly says "Save Changes" (`t("save")`) instead of a clear call-to-action like "Got It" or "Close".
4. Users on Android (Chrome), iOS (Safari/Chrome), and Desktop (Chrome/Edge/Mac) have fundamentally different installation flows.

This plan details the upgrade to a rich, tabbed, device-aware PWA Installation Guide with visual UI mockups for iOS, Android, and Desktop.

---

## 2. Resource & UI Specifications

### 2.1 Tabbed Platform Selection

Provide an interactive tab selector at the top of the dialog (`Tabs` / `TabsList`):

- **iOS (iPhone / iPad - Safari)**
- **Android (Chrome / Samsung Internet)**
- **Desktop (Chrome / Edge / Windows / Mac)**

### 2.2 Device Auto-Detection

The dialog automatically activates the user's detected operating system by default (`isIos ? "ios" : isAndroid ? "android" : "desktop"`), while still allowing manual switching to view other platforms.

### 2.3 Visual Step Design for Each Platform

#### Tab 1: iOS (Safari)

- **Step 1**: Tap the **Share** button on the bottom navigation bar.
  - _Visual Component_: Stylized iOS Share action sheet icon box (`square with arrow pointing up`).
- **Step 2**: Scroll down and select **"Add to Home Screen"** (`Thêm vào Màn hình chính`).
  - _Visual Component_: Stylized iOS menu row with a square `+` icon and text label.
- **Step 3**: Tap **"Add"** at the top right to complete. Enjoy full-screen gaming with zero address bar.
  - _Visual Component_: Native iOS app icon preview on home screen.

#### Tab 2: Android (Chrome / Samsung Internet)

- **Step 1**: Tap the **Three Dots Menu** (`⋮`) at the top right corner of Chrome.
  - _Visual Component_: Chrome menu trigger with highlighted dropdown indicator.
- **Step 2**: Tap **"Install app"** or **"Add to Home Screen"** (`Cài đặt ứng dụng` / `Thêm vào MH chính`).
  - _Visual Component_: Chrome install button mockup with download/screen icon.
- **Step 3**: Confirm prompt **"Install"**. The app will be added directly to your app drawer and home screen.
  - _Visual Component_: Fast launch badge.

#### Tab 3: Desktop (Chrome / Edge)

- **Step 1**: Look at the right side of the browser URL / address bar.
- **Step 2**: Click the **Install Icon** (`Computer monitor with down arrow` or `+` install button).
  - _Visual Component_: Browser omnibox address bar mockup highlighting the install badge.
- **Step 3**: Click **"Install"** in the popup to run EzGame as a standalone desktop window.

### 2.4 Button & Typography Standards

- Footer button must say **"Got It" / "Đã hiểu" / "了解"** (`tCommon("gotIt")` or `t("pwaGotIt")`), NOT "Save Changes".
- Button must strictly use `<Button variant="default" size="default">` without custom style overrides.
- Icons must strictly use central `<Icons name="..." />` or inline styled SVG container cards.

---

## 3. Target Files to Modify

1. **`src/shared/components/pwa-install-dialog.tsx`**:
   - Refactor into a tabbed guide using `@/shared/components/ui/tabs`.
   - Implement platform-specific step arrays with rich visual preview cards.
   - Replace `t("save")` with appropriate dismissal action label.
   - Keep file strictly under **300 lines of code**.

2. **`src/messages/{en,vi,ja}.json`**:
   - Add localized keys under `profile.pwa`:
     - `pwaTabIos`, `pwaTabAndroid`, `pwaTabDesktop`
     - `pwaIosStep1`, `pwaIosStep2`, `pwaIosStep3`
     - `pwaAndroidStep1`, `pwaAndroidStep2`, `pwaAndroidStep3`
     - `pwaDesktopStep1`, `pwaDesktopStep2`, `pwaDesktopStep3`
     - `pwaGotIt`

---

## 4. Step-by-Step Implementation Instructions for Builder Agent

### Step 1: Pre-Execution Rule Context Receipt

Call `aki__akidevrule_context` to confirm current project rules before modifying files:

```bash
aki__akidevrule_context
```

### Step 2: Update Translation Dictionaries (`src/messages/*.json`)

Add all necessary translation keys for the 3 platforms in English, Vietnamese, and Japanese. Ensure single-language rule (no parentheses or mixed words).

### Step 3: Implement Enhanced `PwaInstallDialog` Component

In `src/shared/components/pwa-install-dialog.tsx`:

- Import `Tabs, TabsList, TabsTrigger, TabsContent` from `@/shared/components/ui/tabs`.
- Auto-detect initial tab from `usePwaInstall` or `window.navigator.userAgent`.
- For each tab, render visual step cards featuring step numbers, clear descriptive instructions, and realistic browser UI indicator tags (Share icon, Chrome 3-dots, Omnibox install badge).
- Update dialog footer button to `<Button variant="default" onClick={onDismiss}>{t("pwaGotIt")}</Button>`.
- Check line count: must be <= 300 lines.

### Step 4: Verification and Quality Gate

Run tests to guarantee zero syntax or compilation regressions:

```bash
bun test
```
