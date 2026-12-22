# Q&A & Decisions — Túi Mù 3D

| Ngày | Quyết định đã chốt | Ghi chú |
| --- | --- | --- |
| 2026-12-23 | Cài **Taste Skill** (`design-taste-frontend`, `taste-copywriting`) global & plugin **Superpowers** | Dùng xuyên suốt khi thiết kế và code |
| 2026-12-23 | Chủ đề: **Charm / Blind Box thú bông mini** (trend xé túi mù TikTok) | 12 mẫu Series 01 (Thường 60%, Hiếm 27%, Siêu Hiếm 10%, Secret 3%) |
| 2026-12-23 | Thư viện 3D: **Three.js (`mrdoob/three.js`)** | Tự dựng túi mù + 12 thú bông charm 3D bằng code |
| 2026-12-23 | Chạy đồng thời **Web + Android APK** | Dùng Vite + Capacitor 7 (`android/`) + GitHub Actions build APK |
| 2026-12-23 | Backend **Supabase** qua **REST API server riêng** | Fallback Local JSON DB khi chưa điền key `.env` để test ngay |
| 2026-12-23 | Chia file/folder theo từng chức năng | Gom JS + CSS theo feature; mỗi route/CRUD 1 file riêng |
| 2026-12-23 | Bắt chước kiến trúc & công nghệ **`Autopulse-OS`** | Monorepo `frontend/` + `backend/` + `api/index.ts` + `vercel.json` + `.gemini/MEMORY.md` + `.gemini/skills/dog-test` + `.ai-memory/` + Zod + Vitest/Supertest |
| 2026-12-23 | Chuyển toàn bộ sang **React 19 + TypeScript + Tailwind v4 + Prisma ORM v6** | Thay thế JS thuần bằng stack hiện đại giống hệt `Autopulse-OS` (`npm run typecheck` PASS cả FE & BE) |

