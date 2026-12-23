# Túi Mù 3D — Task Memory

> File ghi nhớ các thay đổi đã hoàn thành để khi mở **New Chat** hoặc sau khi **compact** có thể nắm bắt ngay trạng thái dự án mà không cần đọc lại toàn bộ lịch sử/codebase.
>
> **Quy tắc bắt buộc:**
> 1. Sau khi hoàn thành bất kỳ thay đổi code / cấu hình nào, **BẮT BUỘC** cập nhật tóm tắt những gì vừa làm vào file `.gemini/MEMORY.md` này (và cập nhật `.ai-memory/INDEX.md` khi có mốc lớn).
> 2. Khi cuộc trò chuyện vừa **compact** hoặc mở **New Chat**, **BẮT BUỘC** đọc lại `.gemini/MEMORY.md` và `.ai-memory/INDEX.md` đầu tiên.
> 3. **Khi viết code / sửa lỗi / thêm tính năng:** **BẮT BUỘC** sử dụng bộ kỹ năng của plugin **Superpowers**.
> 4. **Khi thiết kế / restyle / nâng cấp giao diện (UI/UX):** **BẮT BUỘC** sử dụng skill **`design-taste-frontend`**.
> 5. **Quy tắc đặt tên & tách thư mục code (BẮT BUỘC):**
>    - Đặt tên biến / `const` / hàm / file rõ ràng, có nghĩa.
>    - Chức năng nào lưu vào folder riêng của chức năng đó; mỗi thao tác route/CRUD tách thành 1 file riêng (`register-account.ts`, `login-account.ts`, `get-current-user.ts`, `get-game-state.ts`, `open-blind-bag.ts`, `claim-daily-checkin.ts`).

## 1. Kiến trúc & Công nghệ (chuẩn 100% theo `Autopulse-OS`)
- **Monorepo:** `frontend/` + `backend/` + `api/index.ts` (Vercel Serverless) + `android/` (Capacitor APK).
- **Frontend (`frontend/`):** **React 19 + TypeScript + Tailwind CSS v4 (`@tailwindcss/vite`) + Lucide React + Three.js (`three` + `@types/three`) + Vite 6** (`htmlFolderPlugin()`: `html/index.html` → `dist/index.html`, `base: './'`, proxy `/api` → `http://127.0.0.1:3001`, manualChunks `vendor-react`, `vendor-three`, `vendor-icons`).
- **Backend (`backend/`):** **Express 5 + TypeScript (`tsx`) + Zod + Prisma ORM v6 (multi-file schema `backend/prisma/models/`) + Supabase (`@supabase/supabase-js`)** kèm fallback **Local JSON DB** (`backend/data/db.json`, hash `scrypt`, ký HMAC-SHA256) + **Vitest + Supertest**.
- **Deploy & Mobile:**
  - **GitHub:** `https://github.com/anhtai1478/tui-mu` (nhánh `main`).
  - **Supabase Cloud:** project `tui-mu` (`guxiawahhyfzzjygfcwh`, `https://guxiawahhyfzzjygfcwh.supabase.co`) — đã chạy migration `init_tui_mu_schema` (5 bảng + RLS bảo mật `TO authenticated` + trigger `handle_new_user` `role = 2, coins = 500`) và `seed_catalog_54_cards` (đủ 54 thẻ bài kèm `image_url`). File `backend/.env` (gitignored) đã cấu hình `sb_publishable` / `sb_secret` — Backend đã chạy ở chế độ **`storage: supabase`**.
  - **Vercel Production:** **`https://tui-mu.vercel.app`** (`anh-a82a/tui-mu`, project ID `prj_TillUaiAvcN2r1lkZgyrJzLlIU3i`), đã nạp đủ 4 biến môi trường Supabase (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`) và xác minh live `/api/health` → `storageMode: "supabase"`. `api/index.ts` cache `createApp()` từ `../backend/src/app.js` + `vercel.json` build `frontend/dist`.
  - **Android APK:** `capacitor.config.json` trỏ `webDir: "frontend/dist"` + `.github/workflows/build-apk.yml` (đã bỏ `android-actions/setup-android@v3` để dùng Android SDK cài sẵn trên `ubuntu-latest`, trỏ `VITE_API_URL` mặc định về `https://tui-mu.vercel.app`). Đã thay toàn bộ **Android launcher icons (`ic_launcher`, `ic_launcher_round`, `ic_launcher_foreground`, nền `#F8F5EE`), splash screens và Web favicon (`favicon.png`, `icon-512.png`)** theo chuẩn **Taste Skill 2.6** (túi mù đỏ đất terracotta `#D94E34` góc rách lộ thẻ vàng foil `#C98F1A` trên nền giấy ấm `#F8F5EE`).
  - **Khởi động nhanh Windows:** `start-tuimu.bat` hoặc `npm start`.

## 2. Trạng thái tính năng đã hoàn thành (100% TypeScript)
- **Redesign UX/UI theo Taste Skill 2.6 (`sampler` + `objects` + `taste-copywriting`):**
  - Font **`Familjen Grotesk`** (tiêu đề `.ts-title`, brand `.ts-brand`) kết hợp **`Be Vietnam Pro`** (dấu tiếng Việt sắc nét), nền giấy ấm `#FAF7F2`, mực `#181614`, đường kẻ mảnh `#E6DDD1`, nút `.ts-button` mượt có `prefers-reduced-motion`.
  - Gộp Header & Menu thành **1 thanh phẳng Editorial** duy nhất (`App.tsx`), tab đang chọn dùng gạch chân mực sắc nét.
  - **`HomePage.tsx`** theo layout **`sampler` Fan**: **quạt 5 thẻ anime gốc tương tác** (`.ts-fan` — Conan, Naruto, Luffy, Doraemon, Tanjiro) xòe từ 1 tâm; bấm thẻ hoặc danh sách trái để dựng thẳng, bấm lại / bấm **"Mở hộp ngay"** nhảy thẳng vào sân khấu 3D hộp đó!
  - **`ShopPage.tsx`**: lọc nhanh `Tất cả / Hộp thẻ / Túi mù`, sân khấu trưng bày lấy màu nhạt từ chính hộp/túi, nút `.ts-button` rõ ràng; đồng bộ tiêu đề `.ts-title` trên `CollectionPage.tsx` và `HistoryPage.tsx`.
  - Đã thêm `.taste-skill/` vào `.gitignore`.
- **Shop Túi (`frontend/src/features/shop/ShopPage.tsx` + `POST /api/game/buy-bag`):** 11 loại hộp/túi mù với giá & tỷ lệ rơi riêng (`Doraemon`, `Dragon Ball`, `Demon Slayer`, `Conan`, `Naruto`, `One Piece`, `Hộp Baby Three · BB3`, `Túi Thường`, `Túi Cao Cấp Hiếm+`, `Túi Hoàng Kim Secret 20%`, `Túi Thẻ Bài Booster Pack`). 7 hộp Blind Box (`packaging: 'box'`) hiển thị mockup hộp vuông nắp rời theo màu & nhãn `bag.badge`.
- **3 Bộ sưu tập Mô hình Anime Chibi Nendoroid 3D — Đợt 1 (`animeModels.ts`, 18 nhân vật):**
  - **Conan** (`bag-conan`, `260 xu`, `preferSeries: 'Conan'`): `Edogawa Conan`, `Mouri Ran` (sừng tóc nhọn), `Suzuki Sonoko`, `Haibara Ai`, `Kudo Shinichi`, `Siêu Trộm Kaito Kid` (**Secret** — mũ trụ trắng, kính monocle, áo choàng + 6 sao xoay).
  - **Naruto** (`bag-naruto`, `260 xu`, `preferSeries: 'Naruto'`): `Uzumaki Naruto` (băng trán + râu mèo), `Uchiha Sasuke` (Sharingan), `Haruno Sakura`, `Hatake Kakashi` (khẩu trang + băng trán che 1 mắt), `Uchiha Itachi` (áo choàng mây đỏ Akatsuki + Sharingan), `Naruto Cửu Vĩ Vàng` (**Secret** — tai cáo Chakra + 6 cầu Đạo Ngọc).
  - **One Piece** (`bag-onepiece`, `280 xu`, `preferSeries: 'One Piece'`): `Monkey D. Luffy` (mũ rơm + sẹo), `Roronoa Zoro` (sẹo mắt trái + 3 khuyên tai + đai bụng), `Nami`, `Tony Tony Chopper` (mũ chữ X + sừng + mũi xanh), `Vinsmoke Sanji` (tóc che mắt + lông mày xoắn), `Luffy Gear 5` (**Secret** — tóc mây trắng + dải mây quấn vai + mắt đỏ).
- **3 Bộ sưu tập Mô hình Anime Chibi Nendoroid 3D — Đợt 2 (`animeModelsExtra.ts`, 18 nhân vật):**
  - **Doraemon** (`bag-doraemon`, `250 xu`, `preferSeries: 'Doraemon'`): `Doraemon` (mũi đỏ, 6 râu, chuông vàng, túi 4D, chong chóng tre), `Nobita` (kính tròn), `Shizuka` (2 chùm pigtails), `Jaian`, `Suneo` (tóc 3 chỏm nhọn), `Dorami Hoàng Kim` (**Secret** — nơ đỏ + 6 sao xoay).
  - **Dragon Ball** (`bag-dragonball`, `280 xu`, `preferSeries: 'Dragon Ball'`): `Son Goku`, `Vegeta` (giáp Saiyan), `Piccolo` (da xanh, khăn xếp & áo choàng), `Son Gohan`, `Frieza` (đầu tím pha lê + đuôi dài), `Goku Siêu Xayda` (**Secret** — tóc vàng phát sáng + 7 viên Ngọc Rồng xoay quanh).
  - **Demon Slayer** (`bag-demonslayer`, `280 xu`, `preferSeries: 'Demon Slayer'`): `Tanjiro` (vết bớt lửa + khuyên tai Hanafuda + haori caro), `Nezuko` (ống tre xanh ngậm miệng + nơ hồng), `Zenitsu`, `Inosuke` (đầu lợn rừng mắt xanh + nanh), `Tomioka Giyu` (haori 2 nửa), `Viêm Trụ Rengoku` (**Secret** — tóc lửa + 6 ngọn lửa xoay quanh).
  - Mặt vẽ anime Nendoroid 512×512 dán trên mặt cầu cong không méo UV; hộp vuông `bagModel.ts` đổi chủ đề tự động theo `design.id`; thumbnail `240px` `pixelRatio: 1.5` mượt cho 54 mẫu.
  - **Tổng cộng mặc định: 54 thẻ bài (`kind: 'card'`) & 11 loại hộp/túi**.
  - **Chuyển toàn bộ sang Thẻ Bài Sưu Tầm 3D ảnh gốc Anime:**
    - Đã tải sẵn **36 ảnh chân dung nhân vật anime gốc** từ AniList GraphQL API vào `frontend/public/cards/` (tải tức thì, không CORS, chạy offline trên Web & APK Android). Đã sửa chính xác `Dorami` (Doraemon 1979) và `Kurama` (Naruto Shippuden).
    - `charmModels.ts` (`drawCardFrameAndLabels`, `buildCollectibleCardModel`): thẻ TCG 3D `512×720` ánh kim `MeshPhysicalMaterial` (`clearcoat: 0.85`), khung ảnh lớn `object-fit: cover` căn đầu, viền/nhãn `C / R / SSR / SR` và vòng sao 3D xoay quanh cho `epic`/`secret`.
    - Component mới `frontend/src/features/blindbox/TradingCard.tsx` dùng đồng bộ trên `HomePage`, `CollectionPage`, `RevealModal`; `HistoryPage` & `AdminItemsTab` hiện ảnh thẻ thật và thêm ô nhập `imageUrl` khi Admin tạo/sửa thẻ.
    - `localDbService.ts` tự động đồng bộ `kind: 'card'` và `imageUrl` cho mọi mẫu mặc định trong `db.json` cũ mà không mất dữ liệu user.
  - **Tủ đồ (`CollectionPage.tsx`)**: chip lọc theo **Series** (`Doraemon`, `Dragon Ball`, `Demon Slayer`, `Conan`, `Naruto`, `One Piece`, `Baby Three`, `Series 01`) kết hợp lọc độ hiếm.
- **Trang Trí Thẻ Bài (`frontend/src/features/decorate/`):**
  - `DecoratePage.tsx`, `DecorateSticker.tsx`, `decorateTypes.ts` — tab **Trang Trí** mới trên thanh điều hướng.
  - 4 nền bảng (`Bảng Ghim Gỗ`, `Kệ Gỗ Ấm`, `Tường Kem Pastel`, `Tủ Kính Đêm`), 5 khung bọc thẻ (`Gốc`, `Washi Tape`, `Polaroid`, `Hoàng Kim`, `Top-Loader`), **8 sticker SVG vector** (`star`, `heart`, `crown`, `sparkle`, `bow`, `sakura`, `tape`, `vip`).
  - Kéo thả mượt bằng **Pointer Events** (tương thích cả chuột & cảm ứng Android), xoay `-15° / +15°`, phóng to / thu nhỏ (`0.7x..1.45x`), đưa lên trên cùng, nút **Tự sắp xếp đẹp**, lưu tự động vào `localStorage` theo từng tài khoản (`tuimu_decorate_v1_${userId}`).
- **Dòng Baby Three (BB3):**
  - Hộp vuông 3D nắp rời (`buildBlindBoxCube` trong `frontend/src/features/blindbox/bagModel.ts`) với texture `BABY THREE · BB3` + viền niêm phong + tai kéo; nắp bay mở khi kéo tay xé (`stripBaseX` / `stripBaseY` trong `stage3d.ts`).
  - 6 mô hình charm Baby Three (`buildBabyThreeModel` trong `frontend/src/features/blindbox/charmModels.ts`): `bb3-strawberry` (**Baby Three Dâu Tây**), `bb3-bunny-macaron` (**Baby Three Thỏ Macaron**), `bb3-dino-mint` (**Baby Three Khủng Long Mint**), `bb3-peach-puff` (**Baby Three Đào Tiên**), `bb3-cat-angel` (**Baby Three Mèo Thiên Thần** — cánh lông vũ 3 lớp + hào quang vàng), `bb3-rainbow-secret` (**Baby Three Secret Hoàng Kim** — vương miện đính ngọc + mắt sao + 6 sao xoay).
  - **Nâng cấp đồ họa 3D Studio (đợt mới):** `RoomEnvironment` + `PMREMGenerator` + đèn 3 điểm trong `stage3d.ts` và `charmThumbnails.ts` (thumbnail `280px` `pixelRatio: 2`); chất liệu lông bông **`MeshPhysicalMaterial` (`sheen` + `bumpMap` dùng chung `getPlushBumpTexture`)** cho cả 6 bé Baby Three & 12 thú bông Series 01; **mặt vinyl Baby Three vẽ nét 512×512** (mắt boba/anime gradient, lông mi vểnh, 3 đốm sáng trắng, má hồng airbrush + họa tiết má, miệng `:3`) dán lên mặt cầu cong không méo UV; viền **18 cục bông xù** quanh mặt + **nơ ruy-băng satin trước cổ**; mắt Series 01 siêu bóng `clearcoat: 1.0` có 2 catchlight.
  - Tổng cộng **18 vật phẩm mặc định** (`12` Series 01 + `6` Baby Three); `localDbService.ts` tự động bổ sung 6 mẫu BB3 vào `db.json` cũ mà không mất dữ liệu user.
  - `rollFromItems` (backend) và `rollLocalItem` (frontend guest) hỗ trợ lọc theo `preferSeries: 'Baby Three'`.
- **Xé Túi Mù 3D Full-Page (`frontend/src/features/blindbox/OpenBagPage.tsx`):** Sân khấu 3D rộng full màn hình (`h-[calc(100dvh-180px)]`). Ban đầu chạm/bấm vào túi/hộp để **bật 2 bàn tay xé (`HandTearOverlay.tsx`)** ngay trên miệng túi/nắp hộp 3D kèm đường rách phát sáng; thanh dock dưới chọn nhanh 5 loại hộp/túi (hiện số lượng đang có trong kho), vào Shop Túi hoặc Xé nhanh.
- **Phân quyền Admin (`frontend/src/features/admin/` + `backend/src/routes/admin/`):**
  - Chuẩn role dạng số: **`role = 0` là Admin (toàn quyền)**, **`role = 2` là User mặc định** (Prisma `Int @default(2)`). `localDbService.ts` và `supabaseService.ts` có `normalizeRole` tự chuyển `'admin'` cũ → `0` và `'user'` → `2`.
  - Tài khoản Admin mặc định trong Local DB: `admin@tuimu.local` / `admin123` (`role: 0`, `9999 xu`).
  - **Đã xóa** nút `Mở Bảng Quản Trị Admin` khỏi `HomePage.tsx` và các nút `Đăng nhập nhanh Admin` khỏi `HomePage.tsx` & `AuthModal.tsx` — khi đăng nhập bằng tài khoản `role = 0`, tab **Quản Trị** tự xuất hiện trên thanh điều hướng.
  - Tab **Quản Trị** (`AdminPage.tsx`): Thêm/Sửa/Xóa **Thẻ bài / Vật phẩm** (`AdminItemsTab.tsx`), **cộng/đặt xu (có ô ghi chú) & đổi quyền `0 / 2`** người chơi (`AdminUsersTab.tsx`), **Lịch sử nạp xu / Audit Log** (`AdminTransactionsTab.tsx` + `GET /api/admin/transactions` + bảng Supabase `public.coin_transactions` — xem rõ Admin nào nạp/chỉnh xu cho User nào, số dư trước → sau, ghi chú), chỉnh **giá túi, thưởng điểm danh & tỷ lệ rơi 4 bậc** (`AdminSettingsTab.tsx`).
- **Tủ Đồ (`frontend/src/features/collection/CollectionPage.tsx`):** Ảnh 3D thật cho mẫu đã mở (gấu bông + thẻ bài), bóng mờ silhouette `?` cho mẫu chưa mở, lọc theo độ hiếm, bấm vào xoay 360°.
- **Lịch Sử (`frontend/src/features/history/HistoryPage.tsx`):** 50 lần xé gần nhất.
- **Prisma Multi-file Schema (`backend/prisma/`):** `schema.prisma` + `models/profiles/profile.prisma` (có `role`), `models/inventory/user-inventory.prisma`, `models/history/open-history.prisma`, `models/catalog/catalog-item.prisma`, `models/settings/game-settings.prisma`.

## 3. Lệnh chính & Kiểm thử (`dog-test`)
- `npm start` / `npm run dev` — chạy song song Backend (`:3001`) + Frontend (`:5173`)
- `npm run typecheck` — kiểm tra TypeScript cả Backend & Frontend
- `npm test` — Vitest + Supertest (`backend/src/__tests__/api.test.ts`)
- `npm run build` — `tsc --noEmit && vite build` → `frontend/dist`
- `npm run cap:sync` — build & sync Android
- `npm --prefix backend run prisma:generate` — sinh Prisma Client
