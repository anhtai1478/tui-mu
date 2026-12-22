import { useGame } from '../../context/GameContext';
import { RARITY_META } from './catalog';
import { getCharmThumbnails } from './charmThumbnails';
import { TradingCard } from './TradingCard';
import type { OpenBagResult } from '../../types';

interface RevealModalProps {
  result: OpenBagResult | null;
  ownedCount: number;
  onInspect: () => void;
  onOpenNext: () => void;
  onClose: () => void;
}

export function RevealModal({
  result,
  ownedCount,
  onInspect,
  onOpenNext,
  onClose,
}: RevealModalProps) {
  const { items, settings } = useGame();
  if (!result) return null;

  const meta = RARITY_META[result.charm.rarity];
  const thumb = result.charm.imageUrl ? undefined : getCharmThumbnails([result.charm]).get(result.charm.id);
  const statusText = result.isDuplicate ? `Đã có (x${result.quantity})` : 'Thẻ mới!';
  const metaText = result.isDuplicate
    ? `Xé trùng thẻ này, bạn được hoàn lại +${result.refundCoins} xu. Số dư: ${result.coins} xu.`
    : `Đã mở khóa trong Tủ Đồ (${ownedCount}/${items.length}). Số dư: ${result.coins} xu.`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reveal-charm-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[65] grid place-items-center bg-[#18130f]/55 p-4 backdrop-blur-sm"
    >
      <div className="animate-reveal-pop flex w-full max-w-[400px] flex-col items-center gap-2 rounded-[26px] border border-line bg-surface px-5 py-6 text-center shadow-2xl">
        <span
          className="inline-flex items-center rounded-full border px-3 py-1 text-xs font-extrabold"
          style={{ background: meta.bg, color: meta.color, borderColor: meta.border }}
        >
          {statusText}
        </span>

        <div
          className="relative my-1.5 grid w-full place-items-center overflow-hidden rounded-[18px] py-4"
          style={{ background: meta.bg }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-5 opacity-70"
            style={{ background: `radial-gradient(circle, ${meta.border} 0%, transparent 70%)` }}
          />
          <div className="animate-reveal-float relative z-10">
            <TradingCard charm={result.charm} fallbackThumb={thumb} size="lg" />
          </div>
        </div>

        <span
          className="inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold"
          style={{ background: meta.bg, color: meta.color, borderColor: meta.border }}
        >
          Thẻ bài · {result.charm.series} · {meta.label}
        </span>

        <h2 id="reveal-charm-title" className="text-2xl font-extrabold tracking-tight text-ink">
          {result.charm.name}
        </h2>
        <p className="text-[13.5px] leading-relaxed text-ink-muted">{result.charm.description}</p>
        <div className="mt-1 w-full rounded-xl border border-line bg-surface-soft px-3 py-2.5 text-[12.5px] text-ink">
          {metaText}
        </div>

        <div className="mt-2 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={onInspect}
            className="rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-soft"
          >
            Ngắm thẻ 3D 360°
          </button>
          <button
            type="button"
            onClick={onOpenNext}
            className="rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
          >
            Xé túi tiếp ({settings.bagCost} xu)
          </button>
        </div>
      </div>
    </div>
  );
}
