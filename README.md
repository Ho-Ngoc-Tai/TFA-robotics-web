# TFA Robotics — Hệ Thống Quản Lý Giáo Viên, Lớp Học & Phụ Huynh

## Kiến trúc Monorepo (Modular Monolith)
- `apps/api`: NestJS + **MongoDB (Mongoose)** — chia module độc lập trong `src/modules/` (`auth`, `branches`, `users`, `schools`, `sessions`, `operations`, `payroll`, `audit`, `health`).
- `apps/web`: React + Vite PWA (1 font tiếng Việt chuẩn `Be Vietnam Pro`, tách chunk độc lập theo 3 vai trò `Admin` / `Teacher` / `Parent`).
- `packages/shared`: Types & hằng số dùng chung.

## Chạy Local & Kết nối MongoDB Compass
1. Bật MongoDB 7 (port `27018`):
   ```bash
   pnpm docker:up
   ```
2. Mở **MongoDB Compass** và kết nối tới:
   ```
   mongodb://localhost:27018/tfa_robotics
   ```
3. Nạp dữ liệu mẫu (chi nhánh, cấu hình lương/phạt, 3 tài khoản):
   ```bash
   pnpm db:seed
   ```
4. Chạy API & Web:
   ```bash
   pnpm dev:api
   pnpm dev:web
   ```
5. Tài khoản mẫu:
   - **Admin:** `0900000001` / `Admin@123`
   - **GV Lead:** `0900000002` / `Teacher@123`
   - **Phụ huynh:** `0900000003` / `Parent@123`
