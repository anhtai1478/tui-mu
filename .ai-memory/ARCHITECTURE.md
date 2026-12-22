# Architecture — Túi Mù 3D (TypeScript Stack)

## 1. Cấu trúc Monorepo
```text
├── api/index.ts                      # Vercel Serverless entry (cache createApp())
├── backend/
│   ├── package.json                  # express, cors, dotenv, zod, @prisma/client, @supabase/supabase-js, tsx, typescript, prisma, vitest, supertest
│   ├── tsconfig.json                 # NodeNext + strict
│   ├── prisma/
│   │   ├── schema.prisma             # generator client + datasource postgresql
│   │   └── models/
│   │       ├── profiles/profile.prisma
│   │       ├── inventory/user-inventory.prisma
│   │       └── history/open-history.prisma
│   ├── supabase/schema.sql           # DDL + RLS + trigger 500 xu
│   └── src/
│       ├── types.ts                  # Shared backend types & Express Request augmentation
│       ├── env.ts                    # Load backend/.env & root .env
│       ├── db.ts                     # Storage provider (Supabase Cloud / Local JSON DB)
│       ├── app.ts                    # Express createApp(database)
│       ├── index.ts                  # HTTP server local cổng 3001
│       ├── data/catalog.ts           # 12 mẫu charm, tỷ lệ rơi, rollCharm()
│       ├── middleware/auth.ts        # Bearer token middleware
│       ├── services/                 # supabaseService.ts, localDbService.ts
│       ├── routes/
│       │   ├── auth/                 # register-account.ts, login-account.ts, get-current-user.ts, index.ts
│       │   └── game/                 # get-game-state.ts, open-blind-bag.ts, claim-daily-checkin.ts, index.ts
│       └── __tests__/api.test.ts     # Vitest + Supertest integration tests
├── frontend/
│   ├── package.json                  # react 19, react-dom 19, lucide-react, three, tailwindcss v4, @tailwindcss/vite, typescript, vite
│   ├── tsconfig.json                 # Bundler + react-jsx + strict
│   ├── vite.config.ts                # htmlFolderPlugin + react() + tailwindcss() + manualChunks
│   ├── html/index.html               # React root SPA entry
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── index.css                 # @import "tailwindcss" + @theme tokens
│       ├── vite-env.d.ts
│       ├── types/index.ts
│       ├── shared/                   # config.ts, apiClient.ts, sound.ts
│       ├── context/                  # ToastContext.tsx, GameContext.tsx
│       └── features/
│           ├── home/HomePage.tsx
│           ├── auth/AuthModal.tsx
│           ├── blindbox/             # catalog.ts, bagModel.ts, charmModels.ts, charmThumbnails.ts, stage3d.ts, TearSlider.tsx, RevealModal.tsx, OpenBagPage.tsx
│           ├── collection/CollectionPage.tsx
│           └── history/HistoryPage.tsx
├── android/                          # Capacitor 7 Android project
├── capacitor.config.json             # webDir: "frontend/dist"
├── vercel.json                       # outputDirectory: "frontend/dist" + api/index.ts
└── start-tuimu.bat                   # Chạy nhanh Backend + Frontend trên Windows
```

## 2. Lưu ý kỹ thuật quan trọng
- Backend dùng `"moduleResolution": "NodeNext"` nên mọi import tương đối giữa file `.ts` sử dụng đuôi `.js` để tương thích cả `tsc` lẫn `tsx`.
- Frontend giữ `<OpenBagPage>` được mount (ẩn bằng CSS `hidden` khi ở tab khác) để tránh tạo/hủy WebGL context liên tục.
- Prisma multi-file schema đặt trong `backend/prisma/models/` (`"prisma": { "schema": "prisma" }` trong `backend/package.json`).
