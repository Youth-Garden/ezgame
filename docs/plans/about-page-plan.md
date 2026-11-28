# About Page Plan

## Goal

Add a static About page (`/about`) to ezgame that explains what EzGame is, lists the games, and tells visitors how to play — reusing the existing lobby content, catalog and shared components, with full en/vi/ja i18n. Motivation: there is currently no page that says what EzGame is; new visitors land on the game grid with only a one-line subtitle.

## Current state (verified 2026-11-28, read-only audit)

### No About page exists

- `src/app/` has only `/` (lobby), `/play/<game>/[code]/` (9 games), `/api/rooms/`, plus `error.tsx` / `not-found.tsx`. No `/about` route.
- Search for "about" in `src/` returns only noise (the word list in `english-words.json`, a chess-test comment "about to promote"). No `about` keys exist in `src/messages/{en,vi,ja}.json`.
- `RouteEnum` (`src/shared/constants/routes.ts`): `HOME = "/"`, 9 `*_PLAY` routes, `ApiRouteEnum`, `formatUrl`, `getGamePlayRoute`, `getAbsoluteUrl`. No ABOUT entry.

### Content that already exists (the page reuses it, does not invent it)

- README.md: "realtime web game battle platform", Next.js 16 (App Router) + React 19 + TypeScript + Bun + Supabase Realtime + Tailwind CSS v4, Feature-Sliced Design, "Zero Configuration / No-Auth" — no account, no password, open the web and play instantly. Play modes: Pass & Play (Local Mode), 2 tabs on one machine (BroadcastChannel, no Supabase needed), 2 machines via Supabase + public link (Cloudflare tunnel / Vercel).
- Lobby subtitle (`lobby.subtitle`): "No registration needed. Create a room or enter a code to play with friends instantly." Lobby feature pills: Real-time / WebSocket Sync, No Login Required / Instant Join, 1-Click Share / Fast Invite Link.
- Games catalog (`GAME_CATALOG_CONFIGS` in `src/features/lobby/constants/lobby-config.ts`): 9 games — Caro (15x15 Gomoku), Bida (8-Ball, beta), Xiangqi (Chinese chess), Chess (8x8), Animal Chess (7x9), Werewolf (6-12P, beta), Word Duel (Vocab 1v1), Word Grid (5x5 Clash), Vocab Blitz (Speed Quiz) — each with `iconSrc` (`/games/*.png`), gradient, badge, players and description via the `games` i18n section.
- Per-game docs (`docs/games/*.md`): animal-chess, bida, caro, chess, werewolf, word-games, xiangqi. The About page does not link to these (they are developer-oriented); it only summarizes.
- Footer tagline (`lobby.footer`): "EzGame • Minimalist Realtime Online Battle Platform".

### Shared UI + conventions the page reuses

- App Router page pattern: `src/app/page.tsx` is a one-line re-export of a feature page (`LobbyPage`); play pages live under `src/features/<game>/pages/`. For a static content page the simplest fit is a server component directly at `src/app/about/page.tsx` — it has no state, no realtime, no game logic, so no feature slice is needed.
- `PageTransition` (`variant="scale"`) + `max-w-5xl mx-auto` container + `font-sans` + `bg-background text-foreground` — the lobby's shell.
- `Card variant="solid"` (`rounded-2xl`) for content sections; shared `<Button>` for CTAs (project rule: every interactive button uses it).
- i18n: next-intl, `useTranslations` (client) / `getTranslations` from `next-intl/server` (server components; `layout.tsx` already uses `getLocale` / `getMessages`). New top-level `about` section in `src/messages/{en,vi,ja}.json`. The `nav` section's 11 keys are in-game actions (backToLobby, inviteFriends, copyRoomCode…), not site navigation — nothing to reuse there. `app.name` / `app.tagline` are reusable for the hero.
- Metadata: root `layout.tsx` sets site-wide metadata (title "EzGame - Casual Game Realtime Platform (No-Auth)", description, keywords, manifest, icons `/logo.svg`). No page currently exports its own `metadata` — the About page would be the first, using the standard Next.js `export const metadata` pattern.
- Fonts: Be Vietnam Pro (sans) + JetBrains Mono, already global.

### Entry points

- Lobby footer (`lobby-page.tsx` line ~291): a minimal one-line centered footer (`tLobby("footer")`). Adding an "About" link next to it is the smallest change and is visible on every lobby visit.
- Lobby header (inline in `LobbyPage`, sticky): logo + search + language + theme + profile. Crowded on mobile — a header text link would need the mobile profile dropdown or a compact treatment; deferred (see Step 4).

## Options considered

### (a) Static server-component page at `/about` (recommended)

- Pros: simplest; SEO-friendly (real route + per-page metadata); almost no client JS; reuses shared components and catalog; i18n via server `getTranslations`.
- Cons: one more route to maintain (trivial); needs the copy written in 3 locales.
- Effort: low. Risk: low.

### (b) About as a dialog from the lobby

- Pros: no new route; reuses the portal dialog infra (rules dialog, PWA dialog).
- Cons: long content in a dialog is a poor reading experience (dialogs are for transient UI); no SEO; no shareable URL; the dialog system is heavier than a static page.
- Effort: low-medium. Risk: low, but the wrong shape for the content. Not recommended.

### (c) About section on the lobby page itself

- Pros: no new route; content lives where visitors already are.
- Cons: bloats the landing page (scroll, layout, SEO dilution); mixes the game grid with marketing copy; every lobby visit pays for content most visitors skip.
- Effort: low. Risk: low, but dilutes the lobby. Not recommended.

### (d) Link out to README / docs

- Pros: zero code.
- Cons: not user-facing (docs are English, developer-oriented, no i18n, no design); no in-app About at all.
- Effort: none. Risk: none, but does not deliver the ask. Not recommended.

## Recommendation

Option (a) static server-component page at `/about`, with the lobby footer link as the entry point.

Reasoning: the content is static text + a game list, which is exactly what a server component does best; it gives a shareable URL and SEO; it reuses the catalog and i18n keys that already exist (single source of truth for game names/descriptions); and it touches the lobby in exactly one place (one footer link).

## Step 0 — Content decisions (before touching code)

- Draft the English copy from the sources in "Current state" (README + lobby subtitle + catalog). Keep it short: hero one-liner, ~3 sentences for "what is EzGame", 3 steps for "how to play", one line per game (reuse the `games` descriptions), a short tech list.
- Open questions for the user (decide before Step 3, since they change the copy): (1) What should the page say about who makes EzGame — personal project? Any name/handle, contact or social links? (2) Should the games overview link anywhere (lobby, or each game's room dialog) or be display-only? (3) Is a short FAQ wanted (e.g. "Do I need an account?", "Can I play with friends far away?") or is the how-to-play section enough?
- Record the agreed copy (English) in the plan review; translations follow the English exactly (no new claims in vi/ja).

## Step 1 — Route + page skeleton

- Add `ABOUT = "/about"` to `RouteEnum` in `src/shared/constants/routes.ts` (same pattern as HOME; no `[code]` param).
- New `src/app/about/page.tsx`: async server component; `export const metadata = { title: "About — EzGame", description: "…" }` (description from the agreed copy); renders `PageTransition variant="scale"` + `main` (`max-w-5xl mx-auto px-3 sm:px-6 py-6`) + a back-to-lobby link (`nav.backToLobby`, `RouteEnum.HOME`).
- No feature slice, no client component, no state. No PWA/manifest change.

## Step 2 — Content sections (all from existing sources)

- Hero: logo (`/logo.svg`) + `app.name` + `app.tagline` + one-line pitch (from the agreed copy).
- What is EzGame: no-auth / no registration, instant play, realtime (lobby subtitle + the three lobby feature pills).
- Games overview: the 9 games from `GAME_CATALOG_CONFIGS` (map over it; reuse each game's `iconSrc`, title/badge/description/players via the `games` i18n keys) — display cards on the `Card` surface, same visual language as `GameCard` but without the room dialog; one CTA "Browse games" (`Button`, links to `RouteEnum.HOME`).
- How to play: 3 numbered steps — pick a game → create a room or enter a code → share the invite link (README play modes in one line: same screen, two tabs, or two machines via Supabase).
- Built with: short stack list (Next.js 16, React 19, TypeScript, Bun, Supabase Realtime, Tailwind CSS v4) from README; no deep dive, no version badges.
- Keep every section short; no per-game rules on this page (rules live in the rules dialogs and `docs/games/*.md`).

## Step 3 — i18n

- New top-level `about` section in `src/messages/en.json`, `vi.json`, `ja.json` (~20-30 keys: title, subtitle, hero pitch, section headings, what-is paragraphs, how-to steps, tech labels, CTA). Translate from the agreed English copy; keep key parity across the three files (the repo pattern is equal key counts per section — verify with a key-count check).
- Reuse existing keys where they already exist (`app.name`, `app.tagline`, `games.*`, `nav.backToLobby`) instead of duplicating strings.

## Step 4 — Entry point

- Lobby footer (`src/features/lobby/pages/lobby-page.tsx`, ~line 291): add an "About" link next to `tLobby("footer")` (new `about.link` key or a short key; link to `RouteEnum.ABOUT`). Keep the footer one centered line on mobile — the link must not wrap the footer into two lines on a 390px viewport.
- Header link: NOT in this plan (header is crowded on mobile; revisit only if the user asks).

## Step 5 — Verification

- `bunx tsc --noEmit` and `bun run build` clean; `bun run lint` if the project has it.
- Visual check desktop + mobile (~390px): hero, sections, game cards, footer link; no layout shift on mount; no console errors.
- Link check: lobby footer → `/about` → back-to-lobby → `/`; all 9 game cards render with the right icon/title/description.
- i18n check: switch en/vi/ja — every About string translated, no missing-key fallback text; key counts equal across the three locale files.
- Read back every edited file and confirm the diff matches this plan.

## Non-goals

- No blog, changelog, news or team-bios pages (no such content exists).
- No per-game rules on the About page (rules live in the rules dialogs and `docs/games/*.md`).
- No contact form, feedback form, analytics, or CMS.
- No design-system changes, no new dependencies, no PWA/manifest changes.
- No lobby redesign (one footer link only); no header changes.
- No git commit or push.

## Risks

- Content decisions are the main risk: the copy about who makes EzGame and whether to include contact/social links can only be decided by the user. Mitigation: Step 0 asks before Step 3 (translations), so no rework in 3 locales.
- i18n key parity: a key missing in one locale shows fallback text. Mitigation: key-count check across en/vi/ja in Step 5 (same check the repo uses for other sections).
- Footer crowding on mobile: the footer is one centered line; adding a link could wrap it. Mitigation: short link label, verify at 390px in Step 5.
- Games overview duplicating catalog data: if the About page hard-codes game names it drifts from the lobby. Mitigation: map over `GAME_CATALOG_CONFIGS` and reuse the `games` i18n keys (Step 2).

## Verification

- Read back every edited file and confirm the diff matches this plan.
- The assistant cannot run the build or tests on the user machine; the user runs `bun run build` and `bunx tsc --noEmit` after the change (or the acting agent runs them if it has run access).
- Update `docs/codegraph.md` only if it has a routes/pages table that lists `src/app/` routes (check; if it does, add the `/about` row in the same change set — fe-workflow doc-sync rule).
- This plan is written for user review first and is NOT dispatched for implementation automatically (no changes without user review when planning a new page).
