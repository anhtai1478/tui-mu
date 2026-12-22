# Project Memory — Túi Mù 3D

- **Updated:** 2026-12-23 _(Đã nâng cấp toàn bộ sang React 19 + TypeScript + Tailwind v4 + Prisma ORM v6 + Express 5 + Zod + Vitest/Supertest theo chuẩn `Autopulse-OS`)_
- **Stack:** React 19 + TypeScript + Tailwind v4 + Lucide + Three.js 0.172 + Vite 6 (`frontend/`) | Express 5 + TypeScript (`tsx`) + Zod + Prisma 6.19.3 + Supabase (`backend/`) | Vitest + Supertest | Vercel Serverless (`api/index.ts`) | Capacitor 7 Android APK (`android/`)
- **Commands:** start `npm start` · typecheck `npm run typecheck` · test `npm test` · build `npm run build` · android sync `npm run cap:sync` · prisma `npm --prefix backend run prisma:generate`

## Điểm Nóng Cần Nhớ Ngay (Top Context)

1. **100% TypeScript (0 file JS cũ trong `frontend/src/`, `backend/src/`, `api/`):** Toàn bộ codebase đã được type-safe hóa và chuyển sang React 19 + Tailwind CSS v4 + Prisma multi-file schema.
2. **Backend (`backend/src/`):** Chia từng route đơn lẻ dùng Zod validation (`routes/auth/`, `routes/game/`), có `backend/prisma/models/` ánh xạ 3 bảng PostgreSQL (`profiles`, `user_inventory`, `open_history`), hỗ trợ Supabase Cloud & Local JSON DB fallback.
3. **Frontend (`frontend/src/`):** Giữ `<OpenBagPage>` mount khi chuyển tab để bảo toàn WebGL context; thumbnail 3D thật ở Trang Chủ, Tủ Đồ & Popup Reveal vật phẩm.

## Mục Lục Chi Tiết

- `ARCHITECTURE.md` — Cấu trúc monorepo React/TS/Prisma, luồng Auth/Token, schema DB, Build/Deploy
- `API_MAP.md` — Bản đồ toàn bộ REST endpoints, payload Zod, status codes
- `QA_ISSUES.md` — Nhật ký lỗi đã vá & checklist kiểm thử
- `QNA_DECISIONS.md` — Nhật ký quyết định người dùng đã chốt

## Quy Tắc Cho New Chat

Đọc `.gemini/MEMORY.md` + file này trước tiên. **Không quét lại toàn bộ project** trừ khi có thay đổi lớn.
