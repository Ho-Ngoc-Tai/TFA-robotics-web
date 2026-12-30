# Hướng Dẫn Deploy Miễn Phí (MongoDB Atlas + Render + Vercel)

## Bước 1: Tạo Database MongoDB Atlas (Miễn phí 512MB)
1. Vào [mongodb.com/atlas](https://www.mongodb.com/atlas) → tạo tài khoản → chọn gói **Free (M0)**, Region **Singapore**.
2. Tạo Database User (lưu lại username/password) và ở mục **Network Access** chọn **Allow Access from Anywhere (`0.0.0.0/0`)** để Render kết nối được.
3. Bấm **Connect → Drivers** → copy chuỗi kết nối (thêm tên DB `/tfa_robotics` trước dấu `?`):
   ```
   mongodb+srv://<USER>:<PASS>@cluster0.xxxxx.mongodb.net/tfa_robotics?retryWrites=true&w=majority
   ```
4. *(Tùy chọn)* Nạp dữ liệu mẫu lên Atlas ngay từ máy bạn (chạy 1 lần):
   ```powershell
   cd d:\tfa-robotics-app
   $env:MONGODB_URI="<CHUOI_ATLAS_CUA_BAN>"; pnpm db:seed
   ```

## Bước 2: Deploy Backend API lên Render (Miễn phí)
1. Push code lên GitHub/GitLab.
2. Vào [render.com](https://render.com) → bấm **New + → Blueprint** → chọn repo của bạn (Render tự đọc file `render.yaml`).
3. Điền 2 biến môi trường được hỏi:
   * `MONGODB_URI`: Dán chuỗi Atlas ở Bước 1.
   * `CORS_ORIGIN`: Để tạm `https://tfa-robotics.vercel.app` (sau khi có link Vercel thật ở Bước 3 thì cập nhật lại đúng link).
4. Chờ 2–3 phút build xong, copy URL Backend (VD: `https://tfa-robotics-api.onrender.com`). Test thử `https://<URL_RENDER>/api/v1/health` hiện `{"status":"ok","database":"connected"}` là thành công!

## Bước 3: Deploy Frontend Web lên Vercel (Miễn phí)
1. Mở file `apps/web/vercel.json`, thay `https://tfa-robotics-api.onrender.com` bằng đúng URL Render ở Bước 2 (nếu tên service khác) rồi `git push`.
2. Vào [vercel.com](https://vercel.com) → **Add New Project** → chọn repo của bạn:
   * **Root Directory:** chọn `apps/web`
   * **Framework Preset:** `Vite`
   * **Install Command:** `pnpm install`
   * **Build Command:** `pnpm --filter @tfa/shared build && pnpm --filter @tfa/web build`
   * **Output Directory:** `dist`
3. Bấm **Deploy** → xong trong 1 phút! Mở link Vercel trên điện thoại hoặc máy tính là dùng được ngay.

> **Lưu ý gói Free của Render:** Sau 15 phút không có người truy cập, Render Free sẽ ngủ đông nên lần đầu mở lại mất ~30 giây để thức dậy. Khi nào chạy thật cho nhiều giáo viên chỉ cần nâng gói Starter ($7/tháng) hoặc chuyển sang VPS riêng.
