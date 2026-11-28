# Werewolf Chat Plan

## Mục tiêu

Thêm khung chat thảo luận trong game Ma Sói (một ván cần thảo luận ban ngày để suy luận + bỏ phiếu). Chat chỉ là kênh thảo luận của người chơi còn sống, không lộ role, không lưu DB.

## Thiết kế

### Vị trí UI

- Chat nằm DƯỚI board trong cùng cột của play page (`max-w-[640px]` khi đã bắt đầu), dạng card thu gọn/mở được (tiêu đề "Thảo luận" + số tin chưa đọc khi đang thu gọn). Danh sách tin nhắn cuộn trong khung (`max-h-56`), ô nhập + nút Gửi ở dưới.
- Trên mobile chat chảy theo luồng dưới board, không phủ lên board hay nút hành động. Không dùng overlay/floating cho chat (panel test nổi là dev-only, không liên quan).

### Vận chuyển

- Event mới `WEREWOLF_CHAT` trên channel Supabase `room-<CODE>` hiện có (broadcast `game_event`, giống `WEREWOLF_ACTION`). Payload chỉ có `{ senderId, senderName, text, timestamp }` — KHÔNG có role/faction.
- Channel đặt `broadcast: { self: false }` nên người gửi tự thêm tin của mình vào danh sách local ngay khi gửi (optimistic), các client khác nhận qua broadcast.
- Tin nhắn chỉ giữ trong bộ nhớ mỗi client, tối đa 50 tin gần nhất (`slice(-50)`), không lưu DB, vào lại phòng sau không thấy lịch sử cũ.
- Giới hạn: trim, tối đa 200 ký tự, tin rỗng không gửi.

### Luật chat (chốt)

- **Ban ngày mới chat:** chỉ mở ở `DAY_DAWN` + `DAY_VOTE` (thảo luận trước khi bỏ phiếu) và `GAME_OVER` (role đã lộ hết, chat thoải mái). Ban đêm (`NIGHT_DOCTOR` / `NIGHT_WEREWOLF` / `NIGHT_SEER` / `NIGHT_WITCH`) + `HUNTER_SHOT` + `LOBBY`: ô nhập bị khóa, hiện ghi chú "ban đêm không chat".
- **Không chat sói riêng ban đêm (non-goal):** sói đã phối hợp qua vote đêm; làm chat riêng phe Sói sau nếu cần, không làm trong pass này.
- **Người đã chết: chỉ đọc, không gửi.** Người chết vẫn đọc được chat ban ngày (họ vẫn xem ván đấu) nhưng ô nhập bị khóa — tránh người chết mớm thông tin cho người sống. `sendChatMessage` từ chối khi `localPlayer` đã chết.
- **Khán giả (vào muộn, không có `localPlayer`): chỉ đọc, không gửi.**
- **Bot: không chat.** Bot không có UI; `sendChatMessage` từ chối id `bot_*` để chắc chắn.
- **Không lộ role:** payload và UI chỉ hiện tên người gửi (tên vốn đã công khai trên board), không hiện role/faction/badge gì thêm.

### i18n

- Key mới `werewolf.chat.*` đủ en/vi/ja: `title`, `placeholder`, `send`, `empty`, `nightNote`, `deadNote`, `spectatorNote`.

## Implement

1. `src/shared/types/room.ts`: thêm `WEREWOLF_CHAT = "WEREWOLF_CHAT"` vào `RealtimeEventType` + variant `RealtimeEvent` với payload `{ senderId, senderName, text, timestamp }`.
2. `src/features/werewolf/utils/werewolf-chat.ts` (mới): type `WerewolfChatMessage`, hằng `MAX_CHAT_MESSAGES = 50`, `MAX_CHAT_LENGTH = 200`, hàm thuần `isChatOpenPhase(phase)` (DAY_DAWN / DAY_VOTE / GAME_OVER) và `canSendChat({ isGameStarted, phase, isAlive, isSpectator, isBot })` để test được.
3. `src/features/werewolf/utils/werewolf-chat.test.ts` (mới): test `canSendChat` — ban ngày + còn sống gửi được; ban đêm / đã chết / khán giả / bot đều không gửi được.
4. `src/features/werewolf/hooks/use-werewolf-room.ts`: thêm state `chatMessages`, case `WEREWOLF_CHAT` trong `handleRealtimeEvent` (append + cắt 50), `sendChatMessage(text): boolean` (gating bằng `canSendChat`, optimistic append local + `sendEvent`), export qua return. Tên người gửi lấy từ `players` (presence) hoặc profile, fallback `"Player"`.
5. `src/features/werewolf/components/werewolf-chat.tsx` (mới): card thu gọn/mở, danh sách tin (auto-scroll xuống cuối khi có tin mới, tin của mình căn phải/tô khác), ô nhập dùng shared `Input` + nút Gửi dùng shared `Button`, hiện ghi chú khóa chat khi không gửi được. Không import gì từ bot.
6. `src/features/werewolf/pages/werewolf-play-page.tsx`: gắn `<WerewolfChat>` dưới cụm nút Vai / Ván mới (1 khối, chỉ khi `isGameStarted && matchState`).
7. `src/messages/{en,vi,ja}.json`: thêm 7 key `werewolf.chat.*`.

## Acceptance

- `bun node_modules/typescript/bin/tsc --noEmit`: 0 lỗi.
- Prettier sạch trên file mới/sửa.
- `bun test` file chat mới: pass (ban ngày gửi được; ban đêm / chết / khán giả / bot không gửi được).
- Payload chat không chứa role/faction (kiểm tra bằng đọc code `sendChatMessage` + type event).
- Chat không che board trên mobile (~390px): nằm dưới board trong luồng trang.
- Chưa test live 2 người thật: cần mở 2 tab/phòng thật, chat ban ngày qua lại + kiểm tra người chết không gửi được.

## Non-goals

- Chat riêng phe Sói ban đêm; chat người chết với nhau; lưu lịch sử chat; kiểm duyệt/lọc từ; badge số tin chưa đọc ngoài con số trên header panel khi thu gọn.
