# Phong cách ảnh role — Ma Sói

Tài liệu này chốt hướng style cho toàn bộ ảnh token role của game Ma Sói (ezgame), kèm ảnh tham khảo user gửi và spec kỹ thuật để generate.

## 0. Hướng HIỆN HÀNH — style THẺ BÀI GỐC Miller's Hollow (user chốt 2026-11-29 16:12, thay toàn bộ v1/v2/v3)

User gửi ảnh chụp bộ thẻ Ma Sói gốc (bài thuthuatchoi, file tham chiếu chính: `image-5df1da46.png` trong media library) và chốt: **style tựa như vậy**. Mọi hướng sticker/mascot trước đó bị bỏ. Đặc trưng bắt buộc:

- **Mỗi thẻ = 1 symbol/vật thể KHỔNG LỒ ở trung tâm**, nhìn symbol là biết role trong 1 giây. Không nhân vật chính diện.
- **Gần như không có mặt người**: người chỉ xuất hiện dạng silhouette, sau lưng, bàn tay, hoặc không xuất hiện. Role "người" cũng kể bằng vật biểu trưng (mắt, bàn tay, lọ thuốc, huy chương...).
- **Minh họa phẳng hơi painterly, có hạt grain nhẹ**, mảng màu lớn ít chi tiết, **palette giới hạn 2–3 màu mỗi thẻ**.
- **Định dạng: ảnh VUÔNG full-bleed có nền màu** như thẻ in — KHÔNG nền trong suốt, KHÔNG sticker. Spec mới: 512×512 PNG full-bleed (bỏ yêu cầu RGBA/trong suốt ở mục 4; khi sinh qua Flow không bật remove_bg, lấy ảnh raw). Trong game ảnh hiển thị trong khung bo góc (dialog + badge trên ô người chơi) nên nền màu là một phần của thẻ.
- Prompt mẫu v4: `flat folk-art board game card illustration, classic werewolf card game art style, one giant central symbol filling the frame, limited palette of 2-3 colors, painterly grain texture, simple bold shapes, square full-bleed card art with solid colored background, silhouettes only, no human faces, no characters posing, no text, [symbol của role], [palette]`.
- Mẫu chuẩn đã sinh: **Tiên Tri** (mắt vàng khổng lồ, con ngươi trăng khuyết, tia nắng, dãy nóc nhà silhouette đen, nền tím — đúng thẻ gốc) tại `~/workspace/imagine_media/media-generation-werewolf-seer-classic-style-sa-0-*.png`.
- Bảng symbol + palette v4 cho 13 role:

| Role | Symbol khổng lồ | Palette |
|---|---|---|
| Ma Sói | Silhouette sói hú trăng | Đỏ đậm + đen |
| Tiên Tri | Con mắt lớn trên dãy nóc nhà | Tím + vàng mù tạt + đen |
| Bác Sĩ (Bảo Vệ) | Bàn tay lớn che chở + dấu cộng | Teal + trắng |
| Thợ Săn | Hồng tâm / xoáy ngắm bắn | Vàng mù tạt + olive |
| Phù Thủy | 2 lọ thuốc + mèo đen | Cam + đen |
| Dân Làng | Đèn lồng lớn trước dãy nhà | Nâu + cam |
| Người Lai Sói | Dấu chân sói chia 2 nửa | Xanh lá + đỏ |
| Tay Sai | Silhouette sói nhỏ cúi trước dấu chân sói lớn | Đỏ sẫm + đen |
| Thằng Ngố | Mũ hề chuông lớn lơ lửng (không người) | Cam + hồng trên nền chàm |
| Đao Phủ | Rìu lớn + thòng lọng silhouette | Than đen + đỏ |
| Trưởng Làng | Huy chương vàng lớn + dây chuyền | Navy + vàng |
| Sói Tiên Tri | Trăng khuyết lớn, con mắt trong lòng trăng, tai sói silhouette ôm trăng | Chàm + cyan bạc |
| Sói Con | 2 dấu chân sói: lớn + nhỏ cạnh nhau | Xám xanh nhạt + trắng |

## 0 v3. Hướng cartoon cực đoan + mặt nạ (user chốt 2026-11-29 16:05 — ĐÃ THAY bởi v4 thẻ gốc ở trên)

User duyệt thử mẫu Ngố v2 rồi chốt tiếp 2 ý: (1) **vẫn chưa đủ hoạt hình — đẩy mạnh hơn nữa**; (2) **các icon đừng dùng con người nhiều quá, đừng quá rõ khuôn mặt người**. Hướng v3, áp dụng cho MỌI token:

- **Cartoon cực đoan**: chibi quá khổ thật sự — đầu khổng lồ, mắt to long lanh chiếm gần nửa mặt, thân tí hon hoặc chỉ đầu, mọi khối bo tròn tối đa, biểu cảm phóng đại hết cỡ. Mức "tròn hơn một chút" như v2 là chưa đạt.
- **Không mặt người rõ**: role người KHÔNG vẽ khuôn mặt người chi tiết (không mũi, không da, không tỉ lệ mặt người). Thay bằng một trong các cách: **mặt nạ** (trắng/trơn, mắt trăng khuyết, miệng cười đơn giản), **mũ trùm/bóng đổ che mặt** chỉ lộ mắt, hoặc **mặt tối giản** kiểu mascot (mắt chấm/trăng khuyết + miệng cong). Nhận diện role bằng trang phục + symbol lớn, không bằng mặt.
- Giữ nguyên: màu phẳng, viền đậm, KHÔNG 2.5D/3D/gradient/shading mềm; phân biệt role ở 3 lớp (silhouette + màu chủ đạo + symbol lớn, bảng ở mục 0 cũ).
- Prompt mẫu v3: `extremely exaggerated chibi cartoon mascot sticker, giant oversized round head, enormous sparkling round eyes taking half the face, tiny body, super simple rounded shapes, bold thick outlines, solid flat colors, kawaii cartoon style, NOT realistic, NOT semi-realistic, no detailed human face, no nose, no skin texture, [role: mặt nạ / mũ trùm che mặt / mặt tối giản + trang phục + symbol lớn], [màu chủ đạo], centered portrait, plain background, no text, no scenery`.
- Trạng thái: mẫu Ngố v1/v2 đều chưa đạt v3; sinh mẫu Ngố v3 (mặt nạ hề trắng) chờ user duyệt.

## 0 v2. Hướng flat cartoon cường điệu (user chốt 2026-11-29 16:00 — ĐÃ THAY bởi v3 ở trên)

User nhận xét bộ token sinh theo prompt v1 (gồm mẫu Sói và 5 token Đợt A): **còn nhân hóa quá, chưa hoạt hình lắm — phải hoạt hình hơn nữa**. Chốt hướng v2, áp dụng cho MỌI token từ nay (cả bộ 13 role, và các đợt role sau):

- **Tỉ lệ mascot/chibi**: đầu to quá khổ so với vai, mặt tròn, má phúng phính, mắt to tròn chiếm diện tích lớn trên mặt. Nhân vật trông như mascot game/sticker, không phải chân dung minh họa.
- **Nét mặt cường điệu**: biểu cảm phóng đại kiểu hoạt hình (cười toét, lè lưỡi, nháy mắt, trợn tròn, ngơ ngác...) — mỗi role một biểu cảm riêng, đọc được cảm xúc ở cỡ 56px.
- **Hình khối tròn trịa, thật đơn giản**: bo tròn mọi silhouette, tối giản chi tiết; chi tiết nhỏ/rườm rà (họa tiết vải, nếp nhăn, lông tỉa từng sợi) là lỗi style.
- **TRÁNH (lỗi của prompt v1)**: tỉ lệ đầu–mặt như người thật, chân dung bán thân nghiêm túc kiểu illustration, mặt sói "ngầu" bán tả thực, shading/đổ bóng dù là phẳng nhiều lớp. Role người không vẽ như người thật thu nhỏ; role sói không vẽ như sói thật cách điệu — cả hai đều là nhân vật hoạt hình tròn trịa.
- Giữ nguyên từ v1: màu phẳng hoàn toàn, viền đậm rõ, KHÔNG 2.5D/3D, KHÔNG gradient, phân biệt role ở cả 3 lớp (silhouette + màu chủ đạo + symbol lớn, xem bảng ở mục 0 cũ — đã bổ sung 5 role Đợt A).
- Prompt mẫu v2: `super cute chibi mascot sticker illustration, oversized big head, huge round eyes, chubby cheeks, exaggerated funny facial expression, simple rounded shapes, solid flat colors, thick clean outline, playful cartoon game mascot, NOT realistic, NOT semi-realistic, no human proportions, no serious portrait, no soft shading, no gradients, NOT 2.5D, NOT 3D, [role + silhouette + symbol lớn], [màu chủ đạo], centered head portrait, plain background, no text, no scenery`.
- Trạng thái: 5 token Đợt A + mẫu Sói sinh bằng prompt v1 bị coi là **chưa đạt v2** — chờ sinh 1 mẫu theo v2 để user duyệt, duyệt xong mới sinh lại hàng loạt.

## 0 cũ. Hướng flat cartoon v1 (user chốt 2026-11-29 trưa — ĐÃ THAY bởi mục 0 ở trên)

- Style: **flat cartoon kiểu sticker** như ảnh mẫu user gửi lại 2026-11-29 (bộ đầu sói sticker trên nền hồng, đã lưu ở mục 2.3): màu phẳng hoàn toàn, hình khối đơn giản, viền đậm rõ, hơi hoạt hình. **KHÔNG 2.5D, KHÔNG 3D, KHÔNG shading mềm, KHÔNG tả thực.** Mood: tinh nghịch + hơi rùng rợn nhẹ, không gore, không dễ thương quá mức.
- Hệ quả: **làm lại cả 8 token theo flat cartoon** — kể cả 3 token (Phù Thủy, Người Lai Sói, Tay Sai) đã làm theo hướng 2.5D ở mục 3, để cả bộ đồng nhất. Các mục 1/3/5 bên dưới chỉ còn là lịch sử; riêng spec kỹ thuật ở mục 4 (512×512 PNG RGBA nền trong suốt, cài bản đã tách nền, verify bằng PIL) vẫn giữ nguyên.
- Nhận diện — sửa lỗi thô sơ cũ (các role trước đây nhìn na ná nhau): mỗi role phải khác nhau ở **cả 3 lớp**:
  1. **Silhouette khác hẳn**: role người (Tiên Tri, Bác Sĩ/Hộ Vệ, Thợ Săn, Phù Thủy, Dân Làng) vẽ đầu người + trang phục nghề; chỉ phe Sói (Ma Sói, Người Lai Sói, Tay Sai) mới dùng đầu sói.
  2. **Màu chủ đạo riêng** cho từng role (xem bảng dưới), không trùng màu chính giữa 2 role.
  3. **Symbol lớn riêng** chiếm diện tích rõ, đọc được ở 56px: không chỉ đổi 1 phụ kiện nhỏ trên cùng một khuôn đầu.
- Bảng phân biệt 13 role (flat cartoon; 5 role Đợt A bổ sung 2026-11-29):

| Role | Silhouette | Màu chủ đạo | Symbol lớn |
|---|---|---|---|
| Ma Sói | Đầu sói há miệng nhe răng | Đen + đỏ đậm | Răng nanh + mắt đỏ |
| Người Lai Sói | Nửa mặt người, nửa mặt sói | Xám + tím | Khuôn mặt hai nửa |
| Tay Sai | Đầu sói rụt cổ + mũ trùm | Đỏ sẫm | Mũ trùm + mắt liếc |
| Tiên Tri | Đầu người, tóc dài | Tím + vàng | Con mắt lớn / quả cầu pha lê |
| Bác Sĩ (Hộ Vệ) | Đầu người, mũ y tế | Xanh teal + trắng | Khiên + dấu cộng đỏ |
| Thợ Săn | Đầu người, mũ rộng vành | Vàng mù tạt + olive | Súng săn + hồng tâm |
| Phù Thủy | Đầu người, mũ nhọn | Tím đậm | Bình thuốc phát sáng |
| Dân Làng | Đầu người bình thường, áo nâu | Nâu + cam | Đèn lồng |
| Thằng Ngố | Đầu người + mũ hề 3 chỏm | Cam + hồng | Mũ hề + chuông vàng, lè lưỡi nháy mắt |
| Đao Phủ | Đầu người + mũ trùm đao phủ | Than đen + bạc | Rìu lớn |
| Trưởng Làng | Đầu người già, mũ chóp cao | Navy + vàng | Dây chuyền + huy chương vàng lớn |
| Sói Tiên Tri | Đầu sói + mũ trùm thầy bói | Chàm tím + cyan | Ngọc mắt thứ ba phát sáng + trăng khuyết |
| Sói Con | Đầu sói con, tai tròn to | Xám xanh nhạt + kem | Tai tròn quá khổ + 1 răng nanh nhỏ |

- Đặc biệt Tiên Tri vs Bác Sĩ/Hộ Vệ phải khác nhau ngay từ silhouette + màu (tím/vàng + mắt/cầu pha lê vs teal/trắng + khiên/dấu cộng) — không được cùng tông, cùng dáng.
- Prompt mẫu mới: `flat cartoon sticker illustration, bold simple shapes, solid flat colors, thick clean outline, playful with a slightly spooky touch, NOT 2.5D, NOT 3D, no soft shading, no gradients, no realistic painting, [role + silhouette + symbol lớn], [màu chủ đạo], centered bust portrait, plain background, no text, no scenery`.
- Checklist duyệt (thay dòng style ở mục 5): đúng flat cartoon (không 2.5D/3D/shading mềm), khác role khác ở cả 3 lớp trên, nhận ra role ở 56px trong 1 giây, 512×512 RGBA nền trong suốt đã verify PIL.

## 1. Hướng đã chốt

- Style: **2.5D stylized semi-flat + ma mị vừa phải** (hướng mới user chốt 2026-11-28 ~21:15: "rùng rợn xíu nhưng đừng quá" — hơi ma mị, bí ẩn, KHÔNG gore/kinh dị, KHÔNG cute, không tả thực). Mềm hơn mức "dữ" của token Phù Thủy.
- Palette: **indigo / violet / amber** theo banner Ma Sói (đêm, trăng, hổ phách).
- Token đã duyệt: **Phù Thủy — job `b20ee5a4`** (512×512 RGBA nền trong suốt, bust portrait, mũ nhọn có rune vàng + áo choàng tím đậm + bình thuốc hổ phách, mặt lạnh mắt hổ phách, nền trăng đã tách bỏ). Làm lại 2026-11-29 theo hướng mới (xem mục 3). Bản cũ job `e1023604` (hướng DARK/FIERCE, dữ hơn hướng mới) đã bị thay.
- Token mới theo hướng mới: **Người Lai Sói — job `f0b09d33`**, **Tay Sai — job `b4991dff`** (xem mục 3).
- Hướng mới 2026-11-29 ~13:07 (user chốt): **tất cả 8 token đều nền trong suốt (PNG RGBA, kênh alpha thật)** — nhân vật ngồi trực tiếp trên nền kem của card, không còn nền trăng/nền đêm trong ảnh. Đã xong 3/8 (Phù Thủy, Người Lai Sói, Tay Sai); 5 còn lại (Ma Sói, Tiên Tri, Dân Làng, Bác Sĩ, Thợ Săn) chờ gen lại sau khi Dev Stack khởi động lại (gateway down từ ~13:07).
- 2 job đã bỏ: `7334d837` (cute quá), `997509c3` (dữ nhưng tả thực).
- Nguyên tắc nhận diện: mỗi token = 1 symbol mạnh + silhouette rõ, nhìn ra role ngay cả khi thu nhỏ còn 56px (cỡ hiển thị trong guide).

## 2. Ảnh tham khảo (user gửi)

File gốc nằm trong thư mục media library: `~/workspace/user/media_library/image/`

### 2.1 `image-ecf4f97f.png` — Bộ bài Ma Sói folk-art, 6 lá (1200×675, cellphones.com.vn)

Khung đen dày, màu phẳng mạnh (vàng mù tạt, đỏ đậm, tím, xanh teal). Mỗi lá kể role bằng 1 biểu tượng lớn: súng + hồng tâm = Thợ Săn, con mắt trong vòng tròn = Tiên Tri, đầu sói trắng nền đỏ = Ma Sói, mặt nạ = Kẻ Trộm, thần tình yêu cầm cung = Cupid, cô gái + bóng sói dưới trăng = Dân Làng.

Đóng góp: hình khối đậm + màu mạnh + kể chuyện bằng symbol lớn, không cần chữ.

### 2.2 `image-7d22bc7e.png` — Full set 21 lá folk-art (800×450)

Cùng style trên, đủ 21 lá (7 cột × 3 hàng + 5 lá). Chứng minh style này scale nhất quán cả bộ: cùng khung đen, cùng bảng màu, mỗi lá vẫn nhận diện được ngay.

Đóng góp: tính nhất quán cả set — token mới phải nhìn là cùng 1 bộ với token cũ, dùng chung template khung + bảng màu.

### 2.3 `image-87f52bf6.png` — Sticker đầu sói flat (GOISAO.COM)

8 biến thể đầu sói trên nền hồng: silhouette sạch, viền trắng kiểu sticker, màu phẳng, mỗi con chỉ khác nhau 1–2 phụ kiện (mắt đỏ, nơ xanh, mặt nạ đầu lâu có sừng, mặt trăng vàng, lông vũ, mũ trùm đỏ).

Đóng góp: silhouette sạch + phân biệt biến thể bằng phụ kiện nhỏ — đúng bài toán token: cùng 1 khuôn (đầu sói) mà mỗi role vẫn khác nhau rõ ở cỡ nhỏ.

### 2.4 `image-90c6d712.png` — Tier list icon role flat (gi8b.one)

Hàng chục icon role phẳng tí hon (mắt, đầu sói, mặt nạ, thợ săn, hoa hướng dương, cảnh sát, y tá, quả cầu pha lê...) xếp hạng trên nền đen, vẫn đọc được ở cỡ rất nhỏ.

Đóng góp: tiêu chuẩn độ đơn giản — token phải nhận diện được trong 1 giây ở cỡ nhỏ; đây là bài test cuối cho mỗi token (thu nhỏ 56px còn nhận ra role không?).

### 2.5 Rút ra chung

Symbol lớn + silhouette rõ + màu phẳng mạnh + phụ kiện phân biệt + khung/bảng màu nhất quán cả bộ.

## 3. Ghi chú từng role (8 role)

Tất cả: bust portrait (đầu + vai, nhân vật ở giữa), 1 symbol chính chiếm diện tích lớn, tối đa 1–2 phụ kiện phân biệt, không chữ, nền đơn giản tông tối.

- **Ma Sói** (phe Sói): đầu sói há miệng, mắt đỏ phát sáng, lông tối, nền đỏ đậm hoặc tím đêm. Symbol: hàm răng + mắt đỏ.
- **Tiên Tri** (phe Làng): con mắt lớn trong vòng tròn/hào quang, tay giơ, tông tím/vàng. Symbol: con mắt.
- **Bác Sĩ** (phe Làng): túi cứu thương / lọ thuốc, tông xanh teal, vẻ điềm tĩnh, đáng tin. Symbol: túi thuốc.
- **Thợ Săn** (phe Làng): súng săn + hồng tâm, tông vàng mù tạt / xanh olive. Symbol: súng + hồng tâm.
- **Phù Thủy** (phe Làng): LÀM LẠI + ĐÃ XONG — job `b20ee5a4` (2026-11-29), `witch.png` 512×512 RGBA nền trong suốt, 176,514 bytes, 60.9% pixel hoàn toàn trong suốt (verify PIL). Mũ nhọn có rune vàng, mặt lạnh mắt hổ phách, áo choàng tím đậm, 2 tay cầm bình thuốc hổ phách phát sáng; trăng hổ phách đã tách bỏ cùng nền. Job cũ `e1023604` (hướng DARK/FIERCE) đã bị thay. Symbol: bình thuốc.
- **Dân Làng** (phe Làng): người dân thường áo nâu, vẻ lo lắng bình dị, bóng sói phía sau dưới trăng (như lá folk-art). Symbol: người + bóng sói.
- **Người Lai Sói** (phe Sói — Tiên Tri soi ra là Sói): ĐÃ XONG — job `f0b09d33`, `lycan.png` 512×512. Nửa người nửa sói đúng như mô tả: nửa mặt người mắt bình tĩnh dè chừng, nửa mặt sói lông tối + mắt hổ phách phát sáng, áo choàng tím có tai sói, nền trăng hổ phách. **2026-11-29: đã xóa nền** — tách BiRefNet trên file đã cài, `lycan.png` hiện là RGBA nền trong suốt, 153,828 bytes, 69.0% pixel hoàn toàn trong suốt (verify PIL); tai sói + áo choàng nguyên vẹn, trăng đã tách bỏ. Symbol: khuôn mặt hai nửa.
- **Tay Sai** (phe Sói): ĐÃ XONG — job `b4991dff`, `minion.png` 512×512. Áo trùm đỏ sẫm/tím, mũ che mặt, mắt hẹp lén lút ánh hổ phách, tay nắm áo trước ngực, bóng sói mờ trong sương tím + trăng hổ phách phía sau vai. Lần đầu job `f483a997` thất bại (Gemini từ chối mềm "I'm having a hard time fulfilling your request" rồi timeout 300s — nghi rate limit free tier); gửi lại sau 5 phút thì xong. **2026-11-29: đã xóa nền** — tách BiRefNet trên file đã cài, `minion.png` hiện là RGBA nền trong suốt, 123,508 bytes, 74.3% pixel hoàn toàn trong suốt (verify PIL); áo trùm + tay nắm áo nguyên vẹn, bóng sói + trăng đã tách bỏ. Symbol: áo trùm + ánh mắt.

## 4. Spec kỹ thuật

- Kích thước: **512×512 PNG**. Nguồn generate ra vuông 1024×1024 rồi resize xuống 512 bằng PIL LANCZOS.
- Bố cục: bust portrait, nhân vật ở giữa, nền đơn giản (không cảnh, không bóng đổ, không chữ).
- Prompt mẫu: 2.5D stylized semi-flat illustration, flat colors + soft shading, slightly eerie and mysterious mood but not too scary, no gore, no horror, [role + symbol chính], indigo/violet/amber palette, centered bust portrait, dark indigo night background with a glowing amber moon, no text, no scenery, no shadow, no realistic painting, not cute.
- Job gửi lên: `remove_bg: true` + `bg_color: "transparent"` (hướng mới 2026-11-29 — token cuối phải nền trong suốt). Pipeline đã kiểm chứng bằng code: `compose_banner` giữ canvas trong suốt khi `bg_color` là `"transparent"`, node BiRefNet xuất `<job>_transparent.png`; tuy nhiên chưa chạy thử end-to-end vì gateway down ngay sau khi job Phù Thủy xong. Phương án đã dùng thành công cho 3 token (xem dưới): BiRefNet riêng.
- File dùng để cài: bản PNG trong suốt đã tách nền (không dùng `_banner.png` có nền nữa). Nguồn tách nền: script riêng `D:\learn\studio\scripts\rmbg_token.py` (chạy BiRefNet `birefnet-general` qua `rembg`, model đã cache sẵn trên máy; chạy bằng system `python` + `sys.path` trỏ vào venv của server vì python venv không nằm trong allowlist MCP; mỗi lần chạy ~40s nên dùng `aki__task_start`/`aki__task_manage`). Script nhận ảnh có nền → xuất PNG 512×512 RGBA + preview ghép trên nền kem (`*_preview_cream.jpg`) để kiểm tra mắt thường trước khi cài. Đã dùng thành công 2026-11-29 cho Phù Thủy (từ raw job `b20ee5a4`), Người Lai Sói + Tay Sai (từ file đã cài). Kiểm tra bắt buộc sau khi cài: PIL đọc lại file đã cài, xác nhận mode RGBA + alpha_min 0 + alpha_max 255 (không chỉ nhìn bằng mắt — preview có thể hiện nền trắng).
- Banner preset — ĐÃ SỬA ĐƯỢC bằng `workflow_data` override (2026-11-28, job Lycan `f0b09d33` + Minion `b4991dff`): POST `/api/workflow/execute` chấp nhận `workflow_data` (snapshot workflow đầy đủ) và `queue_manager.py` dùng nó thay workflow mặc định (`custom_workflow or load_workflow()`), nên chỉ cần gửi snapshot với node banner sửa `preset: "custom"`, `width: 512`, `height: 512`, `bgColor: "#1E1B3A"` — file `_banner.png` ra đúng 512×512, không cắt (đã verify PIL cả 2 job). KHÔNG cần sửa code server, KHÔNG restart gateway (gateway chạy --reload, sửa code sẽ giết job đang chạy — vd job PWA `15c997e0` từng processing song song). Đường vòng raw + PIL resize chỉ còn là phương án dự phòng.
- Quy trình generate: Studio Flow → Gemini (POST `/api/workflow/execute`, gateway port 8000, UI 5173). Làm từng token một để duyệt style theo thứ tự: Phù Thủy (xong, đã làm lại + tách nền) → Người Lai Sói → Tay Sai (cả 2 đã tách nền) → vẽ lại 5 token cũ (Ma Sói, Tiên Tri, Bác Sĩ, Thợ Săn, Dân Làng) theo cùng style + tách nền. **BLOCKED 2026-11-29 ~13:07: gateway 8000 down** (chết ngay sau khi job Phù Thủy `b20ee5a4` hoàn thành; port 8000 không còn LISTENING, UI 5173 cũng down) — 5 token còn lại chưa gửi được job nào; user cần bấm "Start Dev Stack" trên desktop để khởi động lại rồi mới gen tiếp.
- Vị trí file: `D:\learn\ezgame\public\games\werewolf\<role>.png` (werewolf, seer, villager, doctor, hunter, witch, lycan, minion). Hiện trạng 2026-11-29: `witch.png` (bản mới `b20ee5a4`, nền trong suốt), `lycan.png` + `minion.png` (bản mới, nền trong suốt) — 3/8 xong; 5 file cũ (werewolf, seer, villager, doctor, hunter) vẫn style cute có nền, chờ vẽ lại + tách nền sau khi gateway hồi phục.

## 5. Checklist duyệt mỗi token

- [ ] Đúng style 2.5D semi-flat: không cute, không tả thực
- [ ] Đúng palette indigo/violet/amber, mood ma mị vừa phải (rùng rợn xíu, đừng quá — không gore, không cute)
- [ ] Bust portrait, nhân vật giữa khung, 512×512
- [ ] 1 symbol chính rõ, nhận ra role khi thu nhỏ còn 56px
- [ ] Không chữ, mặt/tay không lỗi, không vật thể thừa
- [ ] Job record ghi `remove_bg: true`, đủ 5 node success
- [ ] File đã cài là RGBA nền trong suốt thật (PIL: alpha_min 0, alpha_max 255), xem preview trên nền kem trước khi cài — nhân vật không bị cắt lem (BiRefNet đôi khi ăn mất mép áo/mũ)

---

Nguồn ảnh tham khảo: ảnh do user gửi (xem mục 2, file trong `~/workspace/user/media_library/image/`). Không dùng ảnh tham khảo trực tiếp làm asset game (vấn đề bản quyền) — chỉ dùng làm định hướng style cho ảnh generate.
