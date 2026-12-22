---
name: dog-test
description: Bắt buộc chạy kiểm tra code, test tự động, mở trình duyệt kiểm tra thực tế và chụp ảnh màn hình gửi người dùng duyệt trước khi deploy/push. Dùng sau khi hoàn thành bất kỳ thay đổi code nào.
---

# Quy trình kiểm tra `dog-test` trước khi Deploy

Mỗi khi hoàn thành việc sửa/thêm code và chuẩn bị deploy (`git push` / build APK), **BẮT BUỘC** thực hiện đủ các bước sau theo đúng thứ tự:

## Bước 0: Xác định đúng yêu cầu & chức năng vừa sửa
1. Xem lại **yêu cầu gần nhất của người dùng** kết hợp `git status` / `git diff` (nếu có repo git).
2. Liệt kê rõ các màn hình, tab, nút bấm, form, API hoặc animation 3D vừa thay đổi.

## Bước 1: Kiểm tra Build & Test tự động
1. Nếu có sửa **backend**: chạy `npm test` (Vitest + Supertest) và đảm bảo tất cả test **PASS**.
2. Nếu có sửa **frontend**: chạy `npm run build` (`npm --prefix frontend run build`) và đảm bảo `exit code 0`, sinh ra `frontend/dist/index.html`.
3. Nếu cần đồng bộ Android: chạy `npx cap sync android`.
4. Nếu có lỗi ở bước này → **tự sửa code** và chạy lại cho đến khi pass hoàn toàn.

## Bước 2: Chạy Dev Server & Mở Trình Duyệt Test Thực Tế
1. Chạy `npm start` (mở cả Backend API `:3001` và Frontend `:5173`).
2. Kiểm tra qua `browser` subagent (nếu Chrome remote debugging đang bật) hoặc mở trình duyệt kiểm tra trực tiếp đúng tính năng vừa sửa:
   - Không vỡ bố cục CSS trên Desktop & Mobile.
   - Không có lỗi Console / WebGL / Network bất thường.
   - Thao tác đúng luồng (Đăng ký/Đăng nhập, Xé túi, Popup Reveal vật phẩm 3D, Tủ Đồ, Lịch Sử).

## Bước 3: Báo cáo & Chờ Duyệt
1. Gửi tóm tắt kết quả test (và ảnh chụp màn hình nếu có) cho người dùng xem.
2. **TUYỆT ĐỐI KHÔNG** tự ý `git push` / deploy khi người dùng chưa xác nhận **"OK"**.

