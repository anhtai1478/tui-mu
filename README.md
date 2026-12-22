# Túi Mù 3D — Blind Box Thú Bông Mini

Dự án **Xé Túi Mù 3D** xây dựng trên stack hiện đại giống **`Autopulse-OS`**:
- **Frontend (`frontend/`):** **React 19 + TypeScript + Tailwind CSS v4 + Lucide React + Three.js + Vite 6**
- **Backend (`backend/`):** **Express 5 + TypeScript (`tsx`) + Zod + Prisma ORM v6 + Supabase** (tự fallback **Local JSON DB** khi chưa điền key Supabase) + **Vitest & Supertest**
- **Deploy & Mobile:** **Vercel Serverless (`api/index.ts`)** + **Capacitor 7 Android APK (`android/`)**

## 1. Chạy dự án trên máy (Local)

```bash
npm run install:all
npm start
```
*(hoặc bấm đúp `start-tuimu.bat`)*

- **Frontend Web:** `http://localhost:5173`
- **Backend API:** `http://localhost:3001` (`http://localhost:3001/api/health`)

## 2. Lệnh kiểm tra & phát triển

```bash
npm run typecheck                        # Kiểm tra TypeScript cả Backend & Frontend
npm test                                 # Chạy Vitest + Supertest Backend API
npm run build                            # tsc --noEmit && vite build -> frontend/dist
npm run cap:sync                         # Build & đồng bộ Android Capacitor
npm --prefix backend run prisma:generate # Sinh Prisma Client từ multi-file schema
```

## 3. Kết nối Supabase Cloud

1. Chạy [`backend/supabase/schema.sql`](./backend/supabase/schema.sql) trong **Supabase SQL Editor**.
2. Tạo `backend/.env` từ [`backend/.env.example`](./backend/.env.example), điền `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (và `DATABASE_URL` / `DIRECT_URL` nếu dùng Prisma pull/studio).
3. Khởi động lại `npm start`.

## 4. Deploy Vercel & Xuất APK Android

- **Vercel:** import repo từ GitHub, [`vercel.json`](./vercel.json) tự build `frontend/dist` và chạy `api/index.ts`.
- **Android APK:** cấu hình `VITE_API_URL` trong GitHub Secrets → push lên GitHub → tải `app-debug.apk` ở tab **Actions → Build Android APK**.
