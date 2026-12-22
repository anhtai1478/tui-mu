import { useGame } from '../../context/GameContext';
import { RARITY_META } from '../blindbox/catalog';

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return '';
  }
}

export function HistoryPage() {
  const { state, isSignedIn, findItemById } = useGame();

  const subtitle = isSignedIn
    ? `Đã đồng bộ qua ${
        state.storageMode === 'supabase' ? 'Supabase Cloud' : 'Backend API (db.json)'
      } (tối đa 50 lần gần nhất).`
    : 'Đang lưu tạm trên máy (chế độ Khách, tối đa 50 lần gần nhất).';

  return (
    <div>
      <div className="mb-5 border-b border-line pb-4">
        <h2 className="ts-title text-[clamp(2rem,3.8vw,3rem)] text-ink">Lịch sử mở thẻ</h2>
        <p className="mt-1.5 text-[15px] text-ink-muted">{subtitle}</p>
      </div>

      {state.history.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-5 py-9 text-center text-sm text-ink-muted">
          Chưa có lượt xé túi nào. Chọn một túi mù và kéo để mở nhé!
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {state.history.map((item) => {
            const charm = findItemById(item.charmId);
            const meta = RARITY_META[item.rarity];
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-[14px] border border-line bg-surface px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  {charm?.imageUrl ? (
                    <img
                      src={charm.imageUrl}
                      alt={charm.name}
                      loading="lazy"
                      className="h-[46px] w-[34px] shrink-0 rounded-[7px] border border-line object-cover object-top"
                    />
                  ) : (
                    <div
                      className="h-[46px] w-[34px] shrink-0 rounded-[7px] border border-line"
                      style={{ background: charm ? charm.primary : meta.color }}
                    />
                  )}
                  <div>
                    <div className="text-sm font-bold text-ink">{charm ? charm.name : item.charmId}</div>
                    <div className="text-xs text-ink-muted">
                      {charm ? `${charm.series} · ` : ''}
                      {meta.label} · {formatTime(item.openedAt)}
                    </div>
                  </div>
                </div>
                <div
                  className="text-right text-xs font-bold"
                  style={{ color: item.isDuplicate ? '#6B6058' : meta.color }}
                >
                  {item.isDuplicate ? `Trùng (+${item.refundCoins} xu)` : 'Mẫu mới'}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
