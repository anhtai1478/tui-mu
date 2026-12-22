import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Hand, ShoppingBag, Sparkles } from 'lucide-react';
import { sound } from '../../shared/sound';
import { useGame } from '../../context/GameContext';
import { useToast } from '../../context/ToastContext';
import { RARITY_META } from './catalog';
import { BlindBoxStage } from './stage3d';
import { HandTearOverlay } from './HandTearOverlay';
import { RevealModal } from './RevealModal';
import type { BagType, Charm, OpenBagResult } from '../../types';

interface OpenBagPageProps {
  active: boolean;
  selectedBagSignal: { bagTypeId: string; activateHands: boolean; nonce: number } | null;
  inspectTarget: { charm: Charm; quantity: number; nonce: number } | null;
  onClearInspect: () => void;
  onGoShop: () => void;
}

export function OpenBagPage({
  active,
  selectedBagSignal,
  inspectTarget,
  onClearInspect,
  onGoShop,
}: OpenBagPageProps) {
  const { state, bagTypes, ownedCount, openBag } = useGame();
  const { showToast } = useToast();

  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<BlindBoxStage | null>(null);

  const [selectedBagId, setSelectedBagId] = useState<string>(bagTypes[0]?.id || 'bag-standard');
  const [handsActive, setHandsActive] = useState(false);
  const [tearProgress, setTearProgress] = useState(0);
  const [isOpening, setIsOpening] = useState(false);
  const [stageError, setStageError] = useState(false);
  const [lastResult, setLastResult] = useState<OpenBagResult | null>(null);
  const [revealOpen, setRevealOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'bag' | 'result' | 'inspect'>('bag');

  const selectedBag: BagType = useMemo(
    () => bagTypes.find((b) => b.id === selectedBagId) || bagTypes[0],
    [bagTypes, selectedBagId]
  );

  const ownedCountForSelected = state.bagInventory[selectedBag.id] || 0;

  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;
    try {
      const s = new BlindBoxStage(el);
      stageRef.current = s;
      s.showBag(selectedBag.pouchDesign, selectedBag.packaging);
      return () => {
        s.dispose();
        stageRef.current = null;
      };
    } catch (err) {
      console.error('WebGL stage init failed:', err);
      setStageError(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (active && stageRef.current) {
      requestAnimationFrame(() => stageRef.current?.handleResize());
    }
  }, [active]);

  // Khi chuyển từ Shop sang ("Mua & Xé ngay")
  useEffect(() => {
    if (!selectedBagSignal) return;
    const bag = bagTypes.find((b) => b.id === selectedBagSignal.bagTypeId) || bagTypes[0];
    setSelectedBagId(bag.id);
    setViewMode('bag');
    setLastResult(null);
    setRevealOpen(false);
    setTearProgress(0);
    setHandsActive(selectedBagSignal.activateHands);
    onClearInspect();
    stageRef.current?.showBag(bag.pouchDesign, bag.packaging);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBagSignal]);

  // Khi bấm xem lại mẫu 3D từ Tủ Đồ
  useEffect(() => {
    if (!inspectTarget) return;
    setViewMode('inspect');
    setHandsActive(false);
    setRevealOpen(false);
    setLastResult(null);
    stageRef.current?.inspectCharm(inspectTarget.charm);
  }, [inspectTarget]);

  const showBagState = useCallback(
    (bag: BagType = selectedBag, autoHands = false) => {
      setViewMode('bag');
      setLastResult(null);
      setRevealOpen(false);
      setTearProgress(0);
      setHandsActive(autoHands);
      onClearInspect();
      stageRef.current?.showBag(bag.pouchDesign, bag.packaging);
    },
    [onClearInspect, selectedBag]
  );

  const handleSelectBagType = (bag: BagType) => {
    if (isOpening) return;
    sound.playTap();
    setSelectedBagId(bag.id);
    showBagState(bag, false);
  };

  const handleTearProgress = useCallback((value: number) => {
    setTearProgress(value);
    stageRef.current?.setTearProgress(value);
  }, []);

  const triggerOpenBag = useCallback(async () => {
    if (isOpening) return;
    const hasOwned = (state.bagInventory[selectedBag.id] || 0) > 0;
    if (!hasOwned && (!state.profile || state.profile.coins < selectedBag.price)) {
      sound.playTap();
      showToast(
        `Không đủ xu (cần ${selectedBag.price} xu) và chưa có "${selectedBag.name}" trong kho.`
      );
      setTearProgress(0);
      stageRef.current?.setTearProgress(0);
      return;
    }

    setIsOpening(true);
    setHandsActive(false);
    setTearProgress(1);
    onClearInspect();
    sound.playTear();

    let result: OpenBagResult;
    try {
      result = await openBag(selectedBag.id);
    } catch (err) {
      setIsOpening(false);
      setTearProgress(0);
      stageRef.current?.setTearProgress(0);
      showToast(err instanceof Error ? err.message : 'Có lỗi khi mở túi mù.');
      return;
    }

    const finalize = () => {
      setIsOpening(false);
      sound.playReveal(result.charm.rarity);
      setLastResult(result);
      setViewMode('result');
      setRevealOpen(true);
    };

    if (stageRef.current) {
      stageRef.current.playOpenSequence(result.charm, finalize);
    } else {
      finalize();
    }
  }, [isOpening, onClearInspect, openBag, selectedBag, showToast, state.bagInventory, state.profile]);

  const isBox = selectedBag.packaging === 'box';
  const modeLabel = isOpening
    ? isBox
      ? 'Đang mở hộp Baby Three...'
      : 'Đang xé túi mù...'
    : viewMode === 'inspect' && inspectTarget
      ? `${inspectTarget.charm.name} · ${RARITY_META[inspectTarget.charm.rarity].label} (x${inspectTarget.quantity})`
      : viewMode === 'result' && lastResult
        ? `${lastResult.charm.name} · ${RARITY_META[lastResult.charm.rarity].label}`
        : handsActive
          ? isBox
            ? 'Kéo bàn tay phải sang phải để bật nắp hộp!'
            : 'Kéo bàn tay phải sang phải để xé!'
          : `${selectedBag.name} — Chạm vào ${isBox ? 'hộp' : 'túi'} để hiện bàn tay`;

  return (
    <>
      {/* FULL-PAGE 3D STAGE */}
      <div className="relative flex min-h-[540px] h-[calc(100dvh-180px)] w-full flex-col overflow-hidden rounded-[24px] border border-line bg-gradient-to-b from-[#faf5ec] via-[#f6efe4] to-[#ece1d1] shadow-[0_12px_36px_rgba(42,31,22,0.09)]">
        {/* Thanh trạng thái nổi phía trên */}
        <div className="pointer-events-none absolute inset-x-4 top-3.5 z-30 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full border border-line bg-white/90 px-3.5 py-1.5 text-xs font-bold text-ink shadow-sm backdrop-blur">
            {modeLabel}
          </span>
          <div className="pointer-events-auto flex items-center gap-2">
            {viewMode !== 'bag' && (
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  showBagState(selectedBag, false);
                }}
                className="rounded-full border border-line-strong bg-white/95 px-3.5 py-1.5 text-xs font-bold text-ink shadow-sm transition hover:bg-surface-soft"
              >
                Xé túi khác
              </button>
            )}
            <span className="hidden rounded-full border border-line bg-white/85 px-3 py-1.5 text-xs font-semibold text-ink-muted backdrop-blur sm:inline">
              {selectedBag.badge}
            </span>
          </div>
        </div>

        {/* Sân khấu Three.js chiếm trọn màn hình */}
        <div
          ref={stageContainerRef}
          className="relative flex-1 w-full cursor-grab touch-none active:cursor-grabbing"
          aria-label="Sân khấu 3D túi mù toàn màn hình"
        >
          {stageError && (
            <div className="absolute inset-0 m-8 grid place-items-center rounded-2xl border border-dashed border-line-strong bg-surface/90 p-8 text-center text-sm text-ink-muted">
              Thiết bị này chưa bật WebGL nên không hiển thị được khung 3D. Bạn vẫn có thể bấm{' '}
              <strong>Xé nhanh</strong> ở thanh phía dưới!
            </div>
          )}
        </div>

        {/* Khi CHƯA bấm vào túi: Vùng bấm trực tiếp lên túi để bật 2 bàn tay xé */}
        {viewMode === 'bag' && !handsActive && !isOpening && !stageError && (
          <button
            type="button"
            onClick={() => {
              sound.playTap();
              setHandsActive(true);
            }}
            aria-label="Chạm vào túi mù để hiện bàn tay xé"
            className="group absolute left-1/2 top-[44%] z-20 flex h-[280px] w-[220px] -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center justify-end rounded-3xl bg-transparent pb-3 transition focus:outline-none"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white/95 px-4 py-2 text-xs font-extrabold text-ink shadow-lg transition group-hover:scale-105 group-hover:bg-accent group-hover:text-white group-hover:border-accent">
              <Hand className="h-4 w-4" />
              {isBox ? 'Bấm vào hộp để mở nắp' : 'Bấm vào túi để lấy tay xé'}
            </span>
          </button>
        )}

        {/* Khi ĐÃ bấm vào túi: Hiện 2 bàn tay kẹp mép túi 3D để kéo xé */}
        {viewMode === 'bag' && handsActive && !isOpening && !stageError && (
          <HandTearOverlay
            disabled={isOpening}
            progress={tearProgress}
            bagCost={ownedCountForSelected > 0 ? 0 : selectedBag.price}
            onProgress={handleTearProgress}
            onComplete={triggerOpenBag}
          />
        )}

        {/* Dock chọn loại túi & hành động phía dưới */}
        <div className="z-30 flex flex-wrap items-center justify-between gap-2 border-t border-line/80 bg-white/92 px-3.5 py-2.5 backdrop-blur-md">
          <div className="flex flex-1 flex-nowrap items-center gap-2 overflow-x-auto pb-0.5">
            {bagTypes.map((bag) => {
              const activeBag = bag.id === selectedBag.id;
              const qty = state.bagInventory[bag.id] || 0;
              return (
                <button
                  key={bag.id}
                  type="button"
                  onClick={() => handleSelectBagType(bag)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition ${
                    activeBag
                      ? 'border-ink bg-surface-soft shadow-sm'
                      : 'border-line bg-surface hover:bg-cream'
                  }`}
                >
                  <span
                    className={`grid place-items-center text-[11px] font-extrabold text-white ${
                      bag.packaging === 'box'
                        ? 'h-7 w-7 rounded-md border-t-4 border-white/75 shadow-sm'
                        : 'h-7 w-6 rounded-md'
                    }`}
                    style={{
                      background: `linear-gradient(180deg, ${bag.pouchDesign.topColor}, ${bag.pouchDesign.bottomColor})`,
                    }}
                  >
                    {bag.packaging === 'box' ? 'B' : '?'}
                  </span>
                  <div className="leading-tight">
                    <div className="text-[11.5px] font-bold text-ink">{bag.badge}</div>
                    <div className="text-[10.5px] font-semibold text-ink-muted">
                      {qty > 0 ? `Có ${qty} ${bag.packaging === 'box' ? 'hộp' : 'túi'}` : `${bag.price} xu`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                onGoShop();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 py-2 text-xs font-bold text-ink hover:bg-surface-soft"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Shop Túi
            </button>

            {viewMode === 'bag' && !handsActive && (
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setHandsActive(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#ead08a] bg-gold-soft px-3 py-2 text-xs font-bold text-[#6b4704] hover:bg-[#fae8b7]"
              >
                <Hand className="h-3.5 w-3.5" />
                Lấy tay xé
              </button>
            )}

            <button
              type="button"
              disabled={isOpening}
              onClick={triggerOpenBag}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-white transition hover:bg-accent-hover disabled:opacity-55"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {ownedCountForSelected > 0 ? 'Xé 1 túi có sẵn' : `Xé nhanh (${selectedBag.price} xu)`}
            </button>
          </div>
        </div>
      </div>

      <RevealModal
        result={revealOpen ? lastResult : null}
        ownedCount={ownedCount}
        onInspect={() => {
          sound.playTap();
          setRevealOpen(false);
        }}
        onOpenNext={() => {
          sound.playTap();
          showBagState(selectedBag, true);
        }}
        onClose={() => setRevealOpen(false)}
      />
    </>
  );
}
