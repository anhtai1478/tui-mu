# QA Issues & Fixes — Túi Mù 3D

## Đã phát hiện & đã vá
| ID | Vấn đề | Nguyên nhân | Cách vá | Trạng thái |
| --- | --- | --- | --- | --- |
| `BUG-01` | Tab **Tủ Đồ** chỉ hiện hình tròn màu có chữ `"3D"` thay vì ảnh thú bông thật | Chưa tạo thumbnail 3D từ model Three.js | Tạo `frontend/src/features/blindbox/charmThumbnails.js` render offscreen 1 lần, cache PNG dataURL, mẫu chưa mở hiện bóng mờ silhouette `?` | **ĐÃ VÁ** |
| `BUG-02` | Express crash khi khởi động (`PathError: Missing parameter name at index 6: /api/*`) | Express 5 (`5.3.0`) bỏ cú pháp wildcard `/api/*` trong `app.use` | Đổi thành `app.use('/api', ...)` trong `backend/src/app.js` | **ĐÃ VÁ** |
| `BUG-03` | Xé túi xong không nổi bật vật phẩm vừa xé ra (chỉ hiện chữ & cảm giác cất thẳng vào kho) | Camera giữ xa (`z=5.4`), thiếu ảnh 3D trong card kết quả & thiếu popup Reveal | Thêm Popup Reveal `#revealModal` + ảnh 3D `#resultVisual` + zoom mượt camera về `(0, 1.45, 3.65)` & scale charm `1.12x` + `requestAnimationFrame(handleResize)` khi chuyển tab | **ĐÃ VÁ** |
| `BUG-04` | Chưa có Trang Chủ & Backend API tách riêng | Bản đầu chỉ gọi Supabase trực tiếp từ frontend | Thêm Trang Chủ (`features/home/`) có form Đăng ký/Đăng nhập trực tiếp + dựng Backend API (`backend/src/`) hỗ trợ Supabase & Local JSON fallback | **ĐÃ VÁ** |

## Checklist kiểm thử trước khi Release
- [ ] `npm test` (Vitest + Supertest) pass toàn bộ
- [ ] `npm run build` sinh sạch `frontend/dist/index.html`
- [ ] `npx cap sync android` đồng bộ `android/app/src/main/assets/public/index.html`
- [ ] Kiểm tra trực quan trên trình duyệt (Desktop & Mobile) bằng `dog-test`

