import { useMemo, useState } from 'react';
import { sound } from '../../shared/sound';
import { useGame } from '../../context/GameContext';
import { useToast } from '../../context/ToastContext';
import type { BagType } from '../../types';

interface ShopPageProps {
  onOpenBagType: (bagTypeId: string, activateHands: boolean) => void;
}

const QTY_OPTIONS = [1, 3, 5];

function hexToPaleBg(hex: string): string {
  if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
    return `${hex}22`;
  }
  return '#f2ece3';
}

export function ShopPage({ onOpenBagType }: ShopPageProps) {
  const { state, bagTypes, buyBag } = useGame();
  const { showToast } = useToast();

  const [filter, setFilter] = useState<'all' | 'box' | 'pouch'>('all');
  const [selectedQty, setSelectedQty] = useState<Record<string, number>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleBags = useMemo(() => {
    if (filter === 'box') return bagTypes.filter((b) => b.packaging === 'box');
    if (filter === 'pouch') return bagTypes.filter((b) => b.packaging !== 'box');
    return bagTypes;
  }, [bagTypes, filter]);

  const handleBuy = async (bag: BagType, qty: number, openImmediately: boolean) => {
    setBusyId(bag.id);
    try {
      const res = await buyBag(bag.id, qty);
      sound.playCoin();
      if (openImmediately) {
        showToast(`Đã mua ${bag.name} (-${res.totalCost} xu).`);
        onOpenBagType(bag.id, true);
      } else {
        showToast(`Đã thêm ${qty} ${bag.name} vào kho (-${res.totalCost} xu).`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể mua lúc này.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="ts-title text-[clamp(2rem,3.8vw,3rem)] text-ink">Shop hộp &amp; túi mù</h2>
          <p className="mt-1.5 text-[15px] text-ink-muted">
            Chọn số lượng để giữ trong kho, hoặc mở thẳng trên sân khấu 3D.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-4 text-sm">
            {[
              { id: 'all' as const, label: `Tất cả (${bagTypes.length})` },
              {
                id: 'box' as const,
                label: `Hộp thẻ (${bagTypes.filter((b) => b.packaging === 'box').length})`,
              },
              {
                id: 'pouch' as const,
                label: `Túi mù (${bagTypes.filter((b) => b.packaging !== 'box').length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  sound.playTap();
                  setFilter(tab.id);
                }}
                className={`relative pb-1 transition ${
                  filter === tab.id
                    ? 'font-semibold text-ink'
                    : 'font-medium text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
                {filter === tab.id && (
                  <span className="absolute inset-x-0 -bottom-[2px] h-[2px] bg-ink" />
                )}
              </button>
            ))}
          </div>
          <span className="text-sm font-semibold text-ink tabular-nums">
            Số dư: {state.profile?.coins ?? 0} xu
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visibleBags.map((bag) => {
          const owned = state.bagInventory[bag.id] || 0;
          const qty = selectedQty[bag.id] ?? 1;
          const totalCost = bag.price * qty;
          const isBusy = busyId === bag.id;
          const isBox = bag.packaging === 'box';

          return (
            <article
              key={bag.id}
              className="flex flex-col justify-between gap-4 border-b border-line pb-5"
            >
              <div>
                {/* Sân khấu trưng bày lấy màu nhạt của chính hộp/túi */}
                <div
                  className="relative mb-4 grid h-[196px] place-items-center overflow-hidden rounded-2xl"
                  style={{ background: hexToPaleBg(bag.pouchDesign.topColor) }}
                >
                  {owned > 0 && (
                    <span className="absolute right-3 top-3 rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                      Trong kho: {owned}
                    </span>
                  )}

                  {isBox ? (
                    <div className="relative flex flex-col items-center transition-transform duration-200 hover:-translate-y-1.5">
                      <div
                        className="z-10 h-5 w-[118px] rounded-t-lg border border-white/60 shadow-sm"
                        style={{
                          background: `linear-gradient(180deg, #ffffffaa, ${bag.pouchDesign.topColor})`,
                        }}
                      />
                      <div
                        className="relative grid h-[100px] w-[108px] place-items-center rounded-b-lg border-x border-b border-white/40 shadow-[0_18px_24px_rgba(24,22,20,0.2)]"
                        style={{
                          background: `linear-gradient(180deg, ${bag.pouchDesign.topColor}, ${bag.pouchDesign.bottomColor})`,
                        }}
                      >
                        <div className="grid h-[66px] w-[78px] place-items-center rounded-lg bg-[#fffaf5]/95 text-center shadow-inner">
                          <span
                            className="text-2xl font-extrabold leading-none"
                            style={{ color: bag.pouchDesign.inkColor }}
                          >
                            ?
                          </span>
                          <span
                            className="text-[9px] font-bold uppercase tracking-wide"
                            style={{ color: bag.pouchDesign.inkColor }}
                          >
                            {bag.badge}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="pouch-swatch-line grid h-[126px] w-[96px] place-items-center rounded-xl text-3xl font-extrabold text-white transition-transform duration-200 hover:-translate-y-1.5 hover:rotate-2"
                      style={{
                        background: `linear-gradient(180deg, ${bag.pouchDesign.topColor}, ${bag.pouchDesign.bottomColor})`,
                      }}
                    >
                      ?
                    </div>
                  )}
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-[17px] font-semibold text-ink">{bag.name}</h3>
                  <strong className="shrink-0 text-[15px] font-semibold text-ink tabular-nums">
                    {bag.price} xu
                  </strong>
                </div>
                <p className="mt-1 text-[13.5px] leading-relaxed text-ink-muted">{bag.subtitle}</p>

                {/* Tỷ lệ rơi 4 bậc gọn nhẹ */}
                <p className="mt-2.5 text-xs text-ink-muted tabular-nums">
                  Thường {bag.rarityRates.common}% · Hiếm {bag.rarityRates.rare}% · Siêu Hiếm{' '}
                  {bag.rarityRates.epic}% · Secret {bag.rarityRates.secret}%
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex gap-1">
                    {QTY_OPTIONS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          sound.playTap();
                          setSelectedQty((prev) => ({ ...prev, [bag.id]: n }));
                        }}
                        className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                          qty === n
                            ? 'border-ink bg-ink text-white'
                            : 'border-line bg-surface text-ink-muted hover:border-line-strong'
                        }`}
                      >
                        x{n}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleBuy(bag, qty, false)}
                    className="rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-surface-soft disabled:opacity-50"
                  >
                    Giữ kho ({totalCost} xu)
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    if (owned > 0) {
                      sound.playTap();
                      onOpenBagType(bag.id, true);
                    } else {
                      handleBuy(bag, 1, true);
                    }
                  }}
                  className="ts-button w-full"
                >
                  {owned > 0 ? 'Mở hộp trong kho' : `Mua & mở ngay (${bag.price} xu)`}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
