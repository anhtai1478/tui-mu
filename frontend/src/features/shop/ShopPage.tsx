import { useState } from 'react';
import { ShoppingBag, Sparkles } from 'lucide-react';
import { sound } from '../../shared/sound';
import { useGame } from '../../context/GameContext';
import { useToast } from '../../context/ToastContext';
import type { BagType } from '../../types';

interface ShopPageProps {
  onOpenBagType: (bagTypeId: string, activateHands: boolean) => void;
}

const QTY_OPTIONS = [1, 3, 5];

export function ShopPage({ onOpenBagType }: ShopPageProps) {
  const { state, bagTypes, buyBag } = useGame();
  const { showToast } = useToast();

  const [selectedQty, setSelectedQty] = useState<Record<string, number>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleBuy = async (bag: BagType, qty: number, openImmediately: boolean) => {
    setBusyId(bag.id);
    try {
      const res = await buyBag(bag.id, qty);
      sound.playCoin();
      if (openImmediately) {
        showToast(`Đã mua 1 ${bag.name} (-${res.totalCost} xu). Chạm hoặc kéo tay để xé!`);
        onOpenBagType(bag.id, true);
      } else {
        showToast(`Đã mua ${qty} ${bag.name} (-${res.totalCost} xu) vào kho túi.`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể mua túi lúc này.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-ink">Shop Túi Mù</h2>
          <p className="text-[13px] text-ink-muted">
            Chọn loại túi phù hợp — mua trữ sẵn trong kho hoặc xé ngay tại sân khấu 3D full màn hình.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#ead08a] bg-gold-soft px-3.5 py-1.5 text-sm font-bold text-[#6b4704]">
          <span>Số dư:</span>
          <strong>{state.profile?.coins ?? 0} xu</strong>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {bagTypes.map((bag) => {
          const owned = state.bagInventory[bag.id] || 0;
          const qty = selectedQty[bag.id] ?? 1;
          const totalCost = bag.price * qty;
          const isBusy = busyId === bag.id;
          const isBox = bag.packaging === 'box';

          return (
            <div
              key={bag.id}
              className="flex flex-col justify-between gap-3 rounded-[22px] border border-line bg-surface p-4 shadow-[0_4px_16px_rgba(42,31,22,0.05)]"
            >
              <div>
                <div className="relative mb-3 grid h-[170px] place-items-center overflow-hidden rounded-2xl bg-gradient-to-b from-[#faf5ec] to-stage">
                  <span className="absolute left-2.5 top-2.5 rounded-full border border-line bg-white/90 px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
                    {bag.badge}
                  </span>
                  {owned > 0 && (
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-bold text-white">
                      Đang có: {owned}
                    </span>
                  )}

                  {isBox ? (
                    <div className="relative flex flex-col items-center transition-transform hover:-translate-y-1 hover:rotate-1">
                      {/* Nắp hộp vuông */}
                      <div
                        className="z-10 h-5 w-[108px] rounded-t-lg border border-white/60 shadow-sm"
                        style={{
                          background: `linear-gradient(180deg, #fff5f8, ${bag.pouchDesign.topColor})`,
                        }}
                      />
                      {/* Thân hộp vuông Baby Three */}
                      <div
                        className="relative grid h-[92px] w-[100px] place-items-center rounded-b-lg border-x border-b border-white/40 shadow-[0_14px_24px_rgba(122,42,72,0.22)]"
                        style={{
                          background: `linear-gradient(180deg, ${bag.pouchDesign.topColor}, ${bag.pouchDesign.bottomColor})`,
                        }}
                      >
                        <div className="grid h-[62px] w-[72px] place-items-center rounded-lg bg-[#fff9f5]/95 text-center shadow-inner">
                          <span className="text-2xl font-extrabold leading-none" style={{ color: bag.pouchDesign.inkColor }}>
                            ?
                          </span>
                          <span className="text-[9px] font-extrabold uppercase tracking-wide" style={{ color: bag.pouchDesign.inkColor }}>
                            {bag.badge}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="pouch-swatch-line grid h-[116px] w-[88px] place-items-center rounded-xl text-3xl font-extrabold text-white transition-transform hover:-translate-y-1 hover:rotate-2"
                      style={{
                        background: `linear-gradient(180deg, ${bag.pouchDesign.topColor}, ${bag.pouchDesign.bottomColor})`,
                      }}
                    >
                      ?
                    </div>
                  )}
                </div>

                <h3 className="text-base font-extrabold text-ink">{bag.name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">{bag.subtitle}</p>

                <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px] font-semibold text-ink-muted">
                  <span className="rounded-lg bg-[#eef2ec] px-2 py-1 text-[#4f5c4d]">
                    Thường: {bag.rarityRates.common}%
                  </span>
                  <span className="rounded-lg bg-[#eaf3f8] px-2 py-1 text-[#2d6f91]">
                    Hiếm: {bag.rarityRates.rare}%
                  </span>
                  <span className="rounded-lg bg-[#f9ecf2] px-2 py-1 text-[#a94976]">
                    Siêu Hiếm: {bag.rarityRates.epic}%
                  </span>
                  <span className="rounded-lg bg-[#fdf5df] px-2 py-1 text-[#8f6007]">
                    Secret: {bag.rarityRates.secret}%
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2 border-t border-dashed border-line pt-3">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-base font-extrabold text-[#6b4704]">
                    {bag.price} xu / {isBox ? 'hộp' : 'túi'}
                  </strong>
                  <div className="inline-flex gap-1 rounded-lg bg-surface-soft p-0.5">
                    {QTY_OPTIONS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          sound.playTap();
                          setSelectedQty((prev) => ({ ...prev, [bag.id]: n }));
                        }}
                        className={`rounded-md px-2 py-1 text-[11px] font-bold ${
                          qty === n ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
                        }`}
                      >
                        x{n}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleBuy(bag, qty, false)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 py-2 text-xs font-bold text-ink hover:bg-surface-soft disabled:opacity-55"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Mua {qty} vào kho ({totalCost} xu)
                </button>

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
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent px-3 py-2 text-xs font-bold text-white hover:bg-accent-hover disabled:opacity-55"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {owned > 0 ? 'Xé ngay túi trong kho' : `Mua & Xé ngay (${bag.price} xu)`}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

