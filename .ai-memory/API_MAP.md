# API Map — Túi Mù 3D

Tất cả endpoint đặt dưới prefix `/api`. Xác thực dùng header `Authorization: Bearer <token>`.

## Health
| Method | Path | Auth | Mô tả |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Trả `{ ok: true, storageMode: "supabase" \| "local-json", service: "tui-mu-3d-api" }` |

## Auth (`backend/src/routes/auth/`)
| Method | Path | File | Auth | Validation (Zod) | Status |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | `register-account.js` | Public | `email` (email), `password` (min 6), `displayName` (optional, max 40) | `201` / `400` / `409` |
| `POST` | `/api/auth/login` | `login-account.js` | Public | `email` (email), `password` (min 1) | `200` / `400` / `401` |
| `GET` | `/api/auth/me` | `get-current-user.js` | Bearer | — | `200` / `401` |

## Game (`backend/src/routes/game/`)
| Method | Path | File | Auth | Mô tả | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/game/state` | `get-game-state.ts` | Bearer | Lấy `user`, `profile`, `inventory`, `bagInventory`, `history`, `storageMode` | `200` / `401` |
| `POST` | `/api/game/buy-bag` | `buy-blind-bag.ts` | Bearer | Mua số lượng túi (`bagTypeId`, `quantity: 1..20`) vào kho `bagInventory` | `200` / `400` / `401` |
| `POST` | `/api/game/open` | `open-blind-bag.ts` | Bearer | Mở túi theo `bagTypeId` (ưu tiên trừ 1 túi trong kho, không có mới trừ xu) | `200` / `400` / `401` |
| `POST` | `/api/game/checkin` | `claim-daily-checkin.js` | Bearer | Điểm danh mỗi ngày cộng `+300` xu (1 lần/ngày) | `200` / `401` |

## Catalog (`backend/src/routes/catalog/`)
| Method | Path | File | Auth | Mô tả | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/catalog` | `get-catalog.ts` | Public | Lấy danh sách vật phẩm (`items`: gấu bông & thẻ bài) và `settings` (giá túi, thưởng điểm danh, tỷ lệ) | `200` |

## Admin (`backend/src/routes/admin/` — Yêu cầu `role: 'admin'`)
| Method | Path | File | Auth | Validation (Zod) | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/admin/users` | `list-users.ts` | Admin | — | `200` / `403` |
| `POST` | `/api/admin/users/:id/coins` | `adjust-user-coins.ts` | Admin | `mode: 'add' \| 'set'`, `amount: number` | `200` / `400` / `403` |
| `PATCH` | `/api/admin/users/:id/role` | `update-user-role.ts` | Admin | `role: 'admin' \| 'user'` | `200` / `400` / `403` |
| `POST` | `/api/admin/items` | `create-item.ts` | Admin | `name`, `kind` (`plush`/`card`), `species`, `rarity`, hex colors | `201` / `400` / `403` |
| `PATCH` | `/api/admin/items/:id` | `update-item.ts` | Admin | partial item fields | `200` / `400` / `403` |
| `DELETE` | `/api/admin/items/:id` | `delete-item.ts` | Admin | — | `200` / `400` / `403` |
| `PATCH` | `/api/admin/settings` | `update-settings.ts` | Admin | `bagCost`, `dailyReward`, `rarityRates` (tổng = 100%) | `200` / `400` / `403` |

## Fallback
- Mọi đường dẫn `/api/*` không khớp trả `404` kèm `{ error: "Không tìm thấy endpoint API." }`.
- Mọi lỗi không xác định trả `500` kèm `{ error: "..." }`.

