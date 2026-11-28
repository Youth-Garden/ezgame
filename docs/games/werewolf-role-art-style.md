# Phong cách ảnh role — Ma Sói

Tài liệu này chốt hướng style cho toàn bộ ảnh token role của game Ma Sói (ezgame), kèm ảnh tham khảo user gửi và spec kỹ thuật để generate.

## 1. Hướng đã chốt

- Style: **2.5D stylized semi-flat + DARK/FIERCE**. Không cute, không tả thực (realistic painting).
- Palette: **indigo / violet / amber** theo banner Ma Sói (đêm, trăng, hổ phách).
- Token đã duyệt: **Phù Thủy — job `e1023604`** (512×512, bust portrait, mũ nhọn + áo choàng tối + bình thuốc hổ phách, mặt lạnh mắt sắc, nền trăng).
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
- **Phù Thủy** (phe Làng): ĐÃ DUYỆT — job `e1023604`. Mũ nhọn, áo choàng tối, bình thuốc hổ phách, mặt lạnh mắt sắc, nền trăng indigo/violet. Symbol: bình thuốc.
- **Dân Làng** (phe Làng): người dân thường áo nâu, vẻ lo lắng bình dị, bóng sói phía sau dưới trăng (như lá folk-art). Symbol: người + bóng sói.
- **Người Lai Sói** (phe Sói — Tiên Tri soi ra là Sói): nửa người nửa sói: mặt người với mắt sói / bóng sói đè lên nửa mặt, tông tím đỏ, cảm giác lưỡng diện, không rõ là người hay sói. Symbol: khuôn mặt hai nửa.
- **Tay Sai** (phe Sói): kẻ hầu cận của sói: áo trùm tối, mắt lén lút, tay che giấu hoặc dâng vật gì đó, tông đỏ sẫm/tím. Symbol: áo trùm + ánh mắt.

## 4. Spec kỹ thuật

- Kích thước: **512×512 PNG**. Nguồn generate ra vuông 1024×1024 rồi resize xuống 512 bằng PIL LANCZOS.
- Bố cục: bust portrait, nhân vật ở giữa, nền đơn giản (không cảnh, không bóng đổ, không chữ).
- Prompt mẫu: 2.5D stylized semi-flat illustration, flat colors + soft shading, dark fierce mood, [role + symbol chính], indigo/violet/amber palette, centered bust portrait, no text, no realistic painting, not cute.
- Job gửi lên: `remove_bg: false` (pipeline mới không tách nền; bỏ qua BiRefNet).
- File dùng để cài: `_gemini_raw.png` (ảnh raw trước khi qua banner node), KHÔNG dùng `_banner.png`.
- CẢNH BÁO — banner node ép preset: banner node trong workflow đang fix cứng preset `youtube_thumbnail` 1280×720 trong config, thắng cả width/height job gửi lên (`banner_node.py`: `self.config.get('width') or initial.get('width')`). Hậu quả: file `_banner.png` ra landscape 1280×720, bị cắt (token Witch bị cắt chóp mũ + nửa bình thuốc). Cần sửa preset của banner node (hoặc truyền `workflow_data` đè config) TRƯỚC khi làm Lycan/Minion, nếu không vẫn phải đi đường vòng qua file raw.
- Quy trình generate: Studio Flow → Gemini (POST `/api/workflow/execute`, gateway port 8000, UI 5173). Làm từng token một để duyệt style theo thứ tự: Phù Thủy (xong, đã duyệt) → Người Lai Sói → Tay Sai → vẽ lại 5 token cũ (Ma Sói, Tiên Tri, Bác Sĩ, Thợ Săn, Dân Làng) theo cùng style nếu user muốn đồng bộ.
- Vị trí file: `D:\learn\ezgame\public\games\werewolf\<role>.png` (werewolf, seer, villager, doctor, hunter, witch, lycan, minion). Hiện trạng: `witch.png` là bản mới đã duyệt; 5 file cũ vẫn style cute, chờ vẽ lại; `lycan.png` / `minion.png` chưa có (guide và role dialog sẽ lỗi ảnh ở 2 role này cho tới khi có file).

## 5. Checklist duyệt mỗi token

- [ ] Đúng style 2.5D semi-flat: không cute, không tả thực
- [ ] Đúng palette indigo/violet/amber, mood dữ/dark
- [ ] Bust portrait, nhân vật giữa khung, 512×512
- [ ] 1 symbol chính rõ, nhận ra role khi thu nhỏ còn 56px
- [ ] Không chữ, mặt/tay không lỗi, không vật thể thừa
- [ ] Job record ghi `remove_bg: false`, đủ 5 node success

---

Nguồn ảnh tham khảo: ảnh do user gửi (xem mục 2, file trong `~/workspace/user/media_library/image/`). Không dùng ảnh tham khảo trực tiếp làm asset game (vấn đề bản quyền) — chỉ dùng làm định hướng style cho ảnh generate.
