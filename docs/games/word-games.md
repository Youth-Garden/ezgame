# Word Games (Word Duel, Word Grid Clash, Vocab Blitz) Technical Specification

## 1. Word Duel (Nối Từ Tiếng Anh)

- **Engine**: Trie-based English Dictionary validation with over 50,000 words (`src/shared/lib/word-trie.ts`).
- **Core Rules**:
  - Minimum word length: 4 letters.
  - Connector Rule: The starting letter of player B's word must match the final letter of player A's word.
  - No Repetition: Words can only be used once per entire match.
  - Lives & Turn Timer: Each player starts with 3 lives. Failure to provide a valid word within 15 seconds costs 1 life.
  - Victory: The last player with remaining lives wins.

---

## 2. Word Grid Clash (Chiếm Ô Chữ 5x5)

- **Board Grid**: 5x5 random letter grid generated with English vowel/consonant distribution.
- **Path Selection**: Players swipe or click contiguous letters in any of the 8 directions (orthogonal + diagonal).
- **Minimum Word Length**: 3 letters.
- **Territory Claiming**: Successfully submitting a valid dictionary word paints the selected tiles in the player's team color.
- **Win Condition**: After maximum turns or when all tiles are claimed, the player with the highest territory score wins.

---

## 3. Vocab Blitz (Từ Vựng Tốc Độ)

- **Format**: 8-round competitive multiple-choice vocabulary quiz.
- **Timer**: 10 seconds per round.
- **Scoring**: Points awarded for correct answers scaled by response speed.
- **Realtime Sync**: Questions and round transitions synchronized across host and guest via `GAME_MOVE` events.
