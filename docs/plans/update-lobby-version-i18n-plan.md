# Plan Cập Nhật i18n Version Footer trong Ezgame

Mục tiêu: Bổ sung key `version` vào namespace `lobby` trong 3 file ngôn ngữ (vi, en, ja).

## Target Files:

- `src/messages/vi.json`
- `src/messages/en.json`
- `src/messages/ja.json`

## Yêu cầu chi tiết:

1. Trong file `src/messages/vi.json`:
   - Thêm key `"version": "v1.0.0-stable"` vào object `"lobby"`.
2. Trong file `src/messages/en.json`:
   - Thêm key `"version": "v1.0.0-stable"` vào object `"lobby"`.
3. Trong file `src/messages/ja.json`:
   - Thêm key `"version": "v1.0.0-stable"` vào object `"lobby"`.
4. Sau khi hoàn thành:
   - Dùng `aki__move_file` di chuyển file plan này vào `docs/plans/archive/update-lobby-version-i18n-plan.md`.
