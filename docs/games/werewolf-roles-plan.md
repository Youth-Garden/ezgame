# Plan bộ role Ma Sói — roster đầy đủ theo phe (bản nháp chờ duyệt)

> Soạn 2026-11-29 từ research: rulebook chính thức *The Werewolves of Miller's Hollow: The Pact* (Asmodee),
> Ultimate Werewolf / One Night Ultimate Werewolf, Wolvesville wiki, Town of Salem wiki.
> Mục tiêu: thay cảm giác "phân role thô sơ" bằng roster có phe Dân / phe Sói / hỗ trợ / phe thứ 3 rõ ràng,
> nhưng chỉ chọn role chạy được trong bản online **không quản trò** (server tự chạy phase) của ezgame.

## 1. Hiện trạng ezgame

- 8 role: Werewolf, Minion (phe Sói); Seer, Doctor, Witch, Hunter, Villager, Lycan (phe Dân).
- Chỉ có 2 phe trong code (`WerewolfFaction` = VILLAGE / WEREWOLF), thắng thua theo `winnerFaction` — **chưa có khái niệm thắng một mình (solo win)**.
- Phase đêm hiện tại: `NIGHT_DOCTOR -> NIGHT_WEREWOLF -> NIGHT_SEER -> NIGHT_WITCH -> DAY_DAWN -> DAY_VOTE -> HUNTER_SHOT -> GAME_OVER`.
- Deck hiện tại: 6–12 người, chia vai theo `werewolf-rules` (đã có test khóa).

## 2. Nguyên tắc chọn role cho bản online không quản trò

1. Role phải có hành động rõ ràng theo lượt để server tự chạy. **Loại** các role cần phán đoán tự do của quản trò:
   Little Girl (nhìn trộm ngoài đời), Ghost (viết chữ gợi ý), Actor (mượn quyền do quản trò chọn), Gypsy (hỏi tự do),
   các role làm câm người khác (Spellcaster, Blackmailer).
2. Role "kề ghế" (Fox, Bear Tamer) **dùng được** vì bàn ezgame có thứ tự ghế cố định.
3. Phe thứ 3: tối đa **1 role mỗi ván**, không xuất hiện ở ván 6–7 người; Serial Killer chỉ ở ván 11–12 người.
4. Tỉ lệ sói theo consensus cộng đồng: khoảng **1 sói / 4 người chơi** (6 người: 1; 7–10: 2; 11–14: 3).
5. Thêm role theo từng đợt nhỏ, mỗi đợt kèm chiến lược bot + test (bot dispatcher hiện tại phải biết chơi role mới).

## 3. Roster đề xuất theo phe

### 3.1 Phe Dân (VILLAGE) — thắng khi loại hết Sói (và kẻ giết người solo nếu có)

| Role | Khả năng | Đợt |
| --- | --- | --- |
| Dân Làng (Villager) | Không có quyền, chỉ vote ban ngày | Đã có |
| Tiên Tri (Seer) | Mỗi đêm soi 1 người: có phải Sói không | Đã có |
| Bác Sĩ (Doctor) | Mỗi đêm bảo vệ 1 người (không trùng người đêm trước) | Đã có |
| Hộ Vệ (Guardian) | Role riêng (trước đây gộp nhầm với Bác Sĩ): chặn đòn thay cho mục tiêu và tự chịu đòn — chi tiết + biến thể ở mục 9.3 | B |
| Phù Thủy (Witch) | 1 bình cứu + 1 bình độc cho cả ván, được thấy nạn nhân của Sói trước | Đã có |
| Thợ Săn (Hunter) | Khi chết được bắn 1 người | Đã có |
| Người Sói Lai (Lycan) | Dân nhưng bị Tiên Tri soi ra là Sói | Đã có |
| Trưởng Làng (Mayor) | Bị động: phiếu vote ban ngày tính gấp đôi | A |
| Cupid | Chỉ đêm 1: ghép 2 người thành Tình Nhân (xem mục 4) | B |
| Cáo (Fox) | Mỗi đêm chọn 1 người, biết trong 3 người kề ghế người đó có Sói không; nếu không có thì mất quyền vĩnh viễn | C |
| Tiên Tri Tập Sự (Apprentice Seer) | Khi Tiên Tri chết, lên thay làm Tiên Tri | C |

### 3.2 Phe Sói (WEREWOLF) — thắng khi số Sói sống >= số người còn lại

| Role | Khả năng | Đợt |
| --- | --- | --- |
| Ma Sói (Werewolf) | Mỗi đêm cùng bầy vote cắn 1 người | Đã có |
| Tay Sai (Minion) | Biết cả bầy Sói, bầy không biết nó; tính là Sói khi xét thắng thua, không tham gia vote cắn | Đã có |
| Sói Tiên Tri (Wolf Seer) | Sau lượt cắn, mỗi đêm soi phe của 1 người (chỉ mình nó biết) | A |
| Sói Con (Wolf Cub) | Bị động: khi nó chết, đêm sau bầy được cắn 2 người | A |
| Sói Cha (Cursed Wolf-Father) | 1 lần/ván: thay vì chết, nạn nhân bị lây thành Ma Sói và giữ nguyên quyền cũ | D (cân nhắc) |
| Sói Đầu Đàn (Alpha Wolf) | Bị động: khi bầy hòa phiếu cắn, phiếu của Đầu Đàn quyết định nạn nhân (phá hòa cho bầy) | B |
| Sói Pháp Sư (Sorcerer) | Hỗ trợ bầy: mỗi đêm soi 1 người, chỉ biết có phải Tiên Tri hay không; không tham gia vote cắn | B |
| Sói Ác Mộng (Nightmare Wolf) | Mỗi đêm chọn 1 người: người đó bị khóa quyền trong đêm đó (mất lượt hành động) | C |
| Sói Vệ Binh (Guardian Wolf) | Mỗi đêm bảo vệ 1 đồng đội Sói khỏi bị giết ban đêm (chỉ có tác dụng khi có Serial Killer / phát súng đêm) | C |
| Sói Lớn (Big Bad Wolf) | Khi chưa có Sói nào chết, mỗi đêm nó được cắn thêm 1 nạn nhân riêng ngoài nạn nhân của bầy | C (chỉ deck lớn) |

### 3.3 Phe thứ 3 (solo) — thắng một mình, không theo phe nào

| Role | Điều kiện thắng | Đợt |
| --- | --- | --- |
| Thằng Ngố (Fool/Jester) | **Bị dân treo cổ ở vote ban ngày là thắng một mình, ván kết thúc ngay** (kiểu Wolvesville). Không có hành động đêm. Rủi ro bị phá game nên chỉ cho vào deck >= 8 người, tối đa 1 | A |
| Đao Phủ (Executioner) | Được giao 1 mục tiêu là người phe Dân: thắng một mình nếu mục tiêu bị treo cổ. Nếu mục tiêu chết ban đêm, Đao Phủ **hóa thành Thằng Ngố** (patch của Town of Salem, tránh role bị phế giữa ván) | A |
| Kẻ Giết Người Hàng Loạt (Serial Killer) | Mỗi đêm tự giết 1 người, miễn nhiễm đòn cắn của Sói; thắng khi là kẻ giết người cuối cùng còn sống. Chỉ deck 11–12 người | C |
| Thiên Sứ (Angel) | Biến thể Ngố có deadline: thắng nếu bị loại ngay vòng vote đầu tiên (hoặc đêm đầu), sau đó trở thành Dân thường | D |
| Đứa Trẻ Hoang (Wild Child) | Đêm 1 chọn 1 thần tượng; thần tượng chết thì nó **hóa thành Ma Sói** vĩnh viễn | D |
| Giáo Chủ (Cult/Sect Leader) | Mỗi đêm thu nạp 1 người; thắng khi mọi người sống đều là giáo đồ và Sói đã chết; Giáo Chủ chết thì cả phái chết theo. Snowball mạnh, rủi ro cao | D (cân nhắc kỹ) |
| Người Thổi Sáo (Piper) | Mỗi đêm mê hoặc 2 người; thắng một mình khi mọi người sống còn lại đều đã bị mê | D |

## 4. Cơ chế Tình Nhân (Cupid, đợt B)

- Đêm 1 Cupid chọn 2 người (có thể gồm chính mình). Hai người biết nhau.
- Một người chết thì người kia chết theo vì đau buồn (chết dây chuyền, kể cả bị treo cổ / bị bắn bởi Thợ Săn).
- Nếu 2 người **cùng phe**: thắng thua theo phe đó như bình thường.
- Nếu **khác phe** (1 Dân + 1 Sói): hai người trở thành **phe riêng**, chỉ thắng khi là 2 người cuối cùng còn sống (theo đúng rulebook Miller's Hollow).
- Chỉ đưa Cupid vào deck từ 9 người trở lên (cặp hỗn hợp quá mạnh ở ván nhỏ).

## 5. Thứ tự đêm đề xuất (map vào phase engine hiện tại)

Đêm 1 có thêm phase gộp `NIGHT_FIRST` đặt trước tất cả: Cupid ghép đôi (+ Wild Child chọn thần tượng nếu đợt D làm).

`NIGHT_FIRST (đêm 1) -> NIGHT_DOCTOR -> NIGHT_WEREWOLF (cắn; Sói Tiên Tri soi ngay trong cùng phase) -> NIGHT_SEER (Tiên Tri soi; Cáo kiểm tra kề ghế trong cùng phase) -> NIGHT_WITCH -> NIGHT_SERIAL_KILLER (nếu có) -> DAY_DAWN -> DAY_VOTE -> HUNTER_SHOT -> GAME_OVER`

Phase bị bỏ qua tự động khi role tương ứng không có trong deck hoặc đã chết (đúng cơ chế skip phase Phù Thủy hiện tại).

## 6. Deck chuẩn theo số người (đề xuất)

| Người | Sói | Dân có quyền | Phe 3 | Dân thường | Tổng |
| --- | --- | --- | --- | --- | --- |
| 6 | Sói x1 | Tiên Tri, Bác Sĩ | — | 3 | 6 |
| 7 | Sói x2 | Tiên Tri, Bác Sĩ | — | 3 | 7 |
| 8 | Sói x2 | Tiên Tri, Bác Sĩ, Thợ Săn, Phù Thủy | — | 2 | 8 |
| 9 | Sói x2 | Tiên Tri, Bác Sĩ, Thợ Săn, Phù Thủy | Ngố x1 | 2 | 9 |
| 10 | Sói x2 + Tay Sai | Tiên Tri, Bác Sĩ, Thợ Săn, Phù Thủy | — | 3 | 10 |
| 11 | Sói x3 | Tiên Tri, Bác Sĩ, Thợ Săn, Phù Thủy | Ngố x1 | 3 | 11 |
| 12 | Sói x3 | Tiên Tri, Bác Sĩ, Thợ Săn, Phù Thủy | Đao Phủ x1 | 4 | 12 |
| 13 | Sói x3 + Sói Tiên Tri | Tiên Tri, Bác Sĩ, Thợ Săn, Phù Thủy, Tay Sai | Ngố x1 | 3 | 13 |
| 14 | Sói x3 + Sói Tiên Tri | Tiên Tri, Bác Sĩ, Thợ Săn, Phù Thủy, Tay Sai, Cupid | Ngố x1 | 3 | 14 |
| 15 | Sói x4 + Sói Tiên Tri | Tiên Tri, Bác Sĩ, Thợ Săn, Phù Thủy, Tay Sai, Cáo | Đao Phủ x1 | 3 | 15 |
| 16 | Sói x4 + Sói Đầu Đàn | Tiên Tri, Bác Sĩ, Thợ Săn, Phù Thủy, Tay Sai, Cupid | Serial Killer x1 | 4 | 16 |

Số người tối đa của phòng nâng từ 12 lên **16** (user chốt 2026-11-29). Deck 13–16 ở bảng trên là deck đích khi các role đợt A–C đã có;
trong lúc chờ role mới, `buildRoleDeck` bản hiện tại đã mở sẵn cho 13–16 người bằng role sẵn có
(4 Sói từ 13 người; từ 13/14/15/16 người lần lượt thêm Phù Thủy 2, Bác Sĩ 2, Lycan 2, Tay Sai 2).

Biến thể (chủ phòng chọn khi tạo phòng, đợt C): 12 người thay 1 Dân thường bằng Serial Killer; từ 9 người thay 1 Dân thường bằng Lycan hoặc Cupid.

## 7. Thay đổi kỹ thuật kéo theo

- **Solo win**: thêm `winnerPlayerId` / kiểu thắng solo cạnh `winnerFaction` (Ngố, Đao Phủ, SK, Giáo Chủ, cặp Tình Nhân hỗn hợp).
- **Phase mới**: `NIGHT_FIRST`, `NIGHT_SERIAL_KILLER`. Action type mới: `LINK_LOVERS`, `WOLF_SCRY`, `SERIAL_KILL` (và `CHOOSE_IDOL` nếu làm Wild Child).
- **Chết dây chuyền** cho Tình Nhân trong mọi đường chết (cắn, độc, treo cổ, phát súng Thợ Săn).
- **Bot**: mỗi role mới cần chiến lược trong bot dispatcher (Ngố bot phải diễn như Sói để bị treo; Đao Phủ bot phải xúi vote mục tiêu...) + test tương ứng.
- **i18n**: đủ 3 file en/vi/ja cho từng role mới; **art**: mỗi role mới cần token flat cartoon theo bảng màu/symbol ở `werewolf-role-art-style.md` mục 0 (bổ sung khi chốt roster).
- Deck hiện tại 6–12 trong `werewolf-rules` sẽ thay bằng bảng mục 6 khi triển khai đợt A (test deck phải cập nhật theo).

## 8. Lộ trình

- **Đợt A** (không cần phase mới, chỉ thêm solo win): Thằng Ngố, Đao Phủ, Trưởng Làng, Sói Tiên Tri, Sói Con.
- **Đợt B**: Cupid + Tình Nhân + phase `NIGHT_FIRST`.
- **Đợt C**: Serial Killer (11–12 người), Cáo, Tiên Tri Tập Sự, deck biến thể cho chủ phòng.
- **Đợt D** (cân nhắc sau khi A–C ổn): Sói Cha, Wild Child, Thiên Sứ, Giáo Chủ, Người Thổi Sáo.

## Nguồn

- Asmodee, *The Werewolves of Miller's Hollow: The Pact* rulebook (thứ tự đêm chính thức, Tình Nhân hỗn hợp, Sói Trắng, Sói Cha, Big Bad Wolf).
- Wolvesville wiki: Fool (thắng khi bị treo, kết thúc ván), Sect Leader (giới hạn 5 giáo đồ).
- Town of Salem wiki: Jester (thắng khi bị treo + ám 1 người vote Guilty), Executioner (mục tiêu chết đêm -> hóa Jester).
- One Night Ultimate Werewolf / Daybreak: thứ tự gọi đêm, Tanner (thắng khi bị loại).
- Consensus cộng đồng về tỉ lệ: ~1 Sói / 4 người chơi; thêm role đặc biệt từng cái một theo thứ tự Tiên Tri -> Bác Sĩ -> Thợ Săn -> Phù Thủy -> Cupid.
## 9. Bổ sung research đợt 2 (2026-11-29, user yêu cầu thêm role Sói + Hộ Vệ)

Nguồn đợt 2: Ultimate Werewolf (gồm bản Extreme, Wolfpack, Urban Legends), One Night Ultimate Werewolf: Daybreak, Wolvesville wiki, Town of Salem 1/2 wiki, guide Ma Sói Việt (thuthuatchoi, rubikonline).

### 9.1 "Sói mông" = Sói Ngủ Mơ (Dream Wolf) — ĐÃ XÁC MINH

Tên Việt trong các guide: "Sói ngủ mơ / Sói mộng mơ / Sói mơ mộng", tiếng Anh: Dream Wolf. Có 2 biến thể đã xuất bản:

- Daybreak (ván 1 đêm): không bao giờ thức, chỉ giơ ngón cái cho bầy biết mặt; bầy biết nó, nó không biết bầy, không tham gia cắn.
- Ultimate Werewolf (nhiều đêm — hợp bản ezgame): ngủ suốt cho đến khi có 1 Sói khác chết, từ đó "thay thế" và thức cắn cùng bầy. **Chọn biến thể này.**

### 9.2 Role Sói mới (chưa có trong mục 3.2)

| Role | Khả năng | Độ khó code | Đợt gợi ý |
| --- | --- | --- | --- |
| Sói Ngủ Mơ (Dream Wolf) | Bầy biết nó, nó không biết bầy và không vote cắn; khi 1 Sói khác chết thì kích hoạt, cắn cùng bầy như Sói thường | Thấp (1 cờ kích hoạt) | B |
| Sói Mèo Con (Kitten Wolf) | Cắn cùng bầy; khi nó chết, đêm sau bầy được biến 1 Dân thường thành Sói thường thay cho lượt cắn (bị chặn bởi bảo vệ, chỉ trúng Dân thường) | Trung bình (dùng chung cơ chế lây của Sói Cha) | C |
| Sói Triệu Hồi (Wolf Summoner) | Cắn cùng bầy; 1 lần/ván khi nó chết, 1 đồng đội Sói đã chết được hồi sinh thành Sói thường | Trung bình | C (deck lớn) |
| Sói Ma (Ghost Wolf) | Sau khi chết vẫn giữ 1 phiếu vote ban ngày bí mật (chỉ phe Sói thấy) chừng nào còn Sói sống; vẫn chat được kênh Sói | Trung bình | C (12–16 người) |
| Sói Gắn Kết (Dire Wolf) | Đêm 1 bí mật chọn 1 "bạn đồng hành"; người đó bị loại thì nó chết theo (liên kết một chiều) | Thấp (dùng cơ chế chết dây chuyền của Tình Nhân) | B |
| Sói Phục Kích (Ambusher) | Không cắn cùng bầy; mỗi đêm rình trước nhà 1 người, giết 1 người phe Dân bất kỳ tới thăm người đó trong đêm — nhưng mọi người tới thăm đều biết tên nó | Trung bình | C |
| Sói Mù (Blind Werewolf) | Mỗi đêm soi 1 người nhưng chỉ biết hào quang (Tốt / Xấu / Không rõ), không biết role chính xác; không vote cắn trừ khi bỏ soi vĩnh viễn | Thấp (bản yếu của Sói Tiên Tri) | B (ván nhỏ 6–9) |
| Sói Ăn Chay (Fruit Brute) | Cắn cùng bầy; nếu thành Sói cuối cùng còn sống thì mất khả năng cắn, chỉ còn thắng bằng vote ban ngày | Thấp | C |
| Sói Đánh Tráo (Wolf Trickster) | 1 lần/ván: đánh dấu 1 người vào ban ngày; khi người đó chết không phải do bầy cắn, nó đánh cắp danh tính — người chết bị công bố là Sói Đánh Tráo, còn nó hiện ra là role của nạn nhân | Trung bình–Cao | D |
| Sói Ghi Chép (Wolf Scribe) | Cắn cùng bầy; sửa được cáo phó: role / cách chết công bố cho làng là giả, chỉ bầy thấy role thật | Trung bình | D |

Đã rà thêm Wolffluencer (cướp phiếu vote của dân) — trùng ý tưởng với Sói Ma, chỉ chọn 1 trong 2. Kẻ Dệt Mộng (Dreamweaver, Town of Salem 2) độ khó cao, để cân nhắc rất sau.

### 9.3 Hộ Vệ (Guardian) — tách thành role riêng, KHÔNG gộp với Bác Sĩ

Mục 3.1 trước đây ghi "Bác Sĩ / Hộ Vệ" chung 1 hàng — research đợt này chốt: **Hộ Vệ là role riêng**, cơ chế khác Bác Sĩ (Bác Sĩ chữa cho nạn nhân, Hộ Vệ chặn đòn và tự chịu thay). 3 biến thể đã xuất bản:

- Ultimate Werewolf Bodyguard: bảo vệ 1 người/đêm, người đó không thể chết đêm đó; không được trùng mục tiêu 2 đêm liền, không tự bảo vệ; Hộ Vệ không bị thương. → Quá giống Bác Sĩ hiện tại, KHÔNG chọn.
- Town of Salem Bodyguard: mục tiêu bị tấn công thì Hộ Vệ **chết thay và giết luôn kẻ tấn công**; có 1 áo giáp tự vệ dùng 1 lần.
- Wolvesville Bodyguard: đòn đánh vào mục tiêu chuyển sang Hộ Vệ; **chịu được đòn đầu, chết ở đòn thứ 2**.

**Đề xuất: làm Hộ Vệ theo Wolvesville (chịu 2 đòn) hoặc Town of Salem (chết thay + giết kẻ tấn công)** — khác hẳn Bác Sĩ; xếp Đợt B, thay 1 slot Dân thường ở deck 10 người trở lên.

### 9.4 Phe thứ 3 bổ sung (cân nhắc Đợt D)

| Role | Khả năng | Ghi chú |
| --- | --- | --- |
| Bloody Mary | Chết mới kích hoạt: từ đó mỗi đêm giết 1 người thuộc phe đã giết mình | Cần chốt phe thắng trước khi code |
| Chupacabra | Mỗi đêm chọn 1 người: là Sói thì chết, không phải thì không sao; hết Sói thì giết bất kỳ ai; thắng solo khi là kẻ cuối cùng | Độ khó thấp–trung bình |

### 9.5 Top 5 ưu tiên theo research đợt 2

1. **Sói Ngủ Mơ** — đúng role user hỏi, rẻ nhất, tạo bất đối xứng thông tin mới (Sói không biết bầy).
2. **Hộ Vệ** (bản Wolvesville / Town of Salem) — phe Dân hiện chỉ có 1 role bảo vệ là Bác Sĩ; bản hy sinh này khác hẳn.
3. **Sói Mèo Con** — dùng lại cơ chế lây của Sói Cha nhưng kích hoạt khi chết, tạo thế "có nên treo con Sói đã lộ không".
4. **Sói Ma** — giải quyết cảnh Sói chết sớm phải ngồi xem ở ván 12–16 người.
5. **Sói Phục Kích** — role duy nhất đánh vào thói quen chọn mục tiêu ban đêm của phe Dân.

Chờ user duyệt mục 9 rồi mới xếp đợt triển khai, sinh token art và code.

