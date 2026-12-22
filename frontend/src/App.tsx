import { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { sound } from './shared/sound';
import { useGame } from './context/GameContext';
import { useToast } from './context/ToastContext';
import { HomePage } from './features/home/HomePage';
import { ShopPage } from './features/shop/ShopPage';
import { OpenBagPage } from './features/blindbox/OpenBagPage';
import { CollectionPage } from './features/collection/CollectionPage';
import { DecoratePage } from './features/decorate/DecoratePage';
import { HistoryPage } from './features/history/HistoryPage';
import { AdminPage } from './features/admin/AdminPage';
import { AuthModal } from './features/auth/AuthModal';
import type { Charm, TabId } from './types';

export default function App() {
  const {
    state,
    items,
    settings,
    isSignedIn,
    isAdmin,
    canCheckinToday,
    ownedCount,
    totalOwnedBags,
    claimDailyCheckin,
  } = useGame();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [selectedBagSignal, setSelectedBagSignal] = useState<{
    bagTypeId: string;
    activateHands: boolean;
    nonce: number;
  } | null>(null);
  const [inspectTarget, setInspectTarget] = useState<{
    charm: Charm;
    quantity: number;
    nonce: number;
  } | null>(null);

  const switchTab = (tab: TabId) => {
    sound.playTap();
    setActiveTab(tab);
  };

  const openSpecificBox = (bagTypeId: string, activateHands = true) => {
    setSelectedBagSignal({ bagTypeId, activateHands, nonce: Date.now() });
    setActiveTab('open');
  };

  const handleCheckin = async () => {
    try {
      const res = await claimDailyCheckin();
      if (res.ok) {
        sound.playCoin();
        showToast(`Đã nhận +${res.reward} xu điểm danh.`);
      } else {
        showToast(res.message || 'Hôm nay bạn đã điểm danh rồi.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể điểm danh lúc này.');
    }
  };

  const tabs: Array<{ id: TabId; label: string; count?: string }> = [
    { id: 'home', label: 'Trang Chủ' },
    { id: 'shop', label: 'Shop', count: totalOwnedBags > 0 ? `${totalOwnedBags}` : undefined },
    { id: 'open', label: 'Xé Túi' },
    { id: 'collection', label: 'Tủ Đồ', count: `${ownedCount}/${items.length}` },
    { id: 'decorate', label: 'Trang Trí' },
    { id: 'history', label: 'Lịch Sử' },
    ...(isAdmin ? [{ id: 'admin' as const, label: 'Quản Trị' }] : []),
  ];

  const resolvedTab: TabId = activeTab === 'admin' && !isAdmin ? 'home' : activeTab;

  return (
    <div
      className={`safe-shell mx-auto flex min-h-dvh flex-col gap-6 px-4 sm:px-6 lg:px-8 ${
        resolvedTab === 'open' ? 'max-w-[1440px]' : 'max-w-[1240px]'
      }`}
    >
      {/* Header & Navigation gộp 1 thanh phẳng Editorial (Taste Skill 2.6) */}
      <header className="flex flex-col gap-3 border-b border-line pb-3.5 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => switchTab('home')}
            className="ts-brand shrink-0 text-[22px] leading-none text-ink hover:opacity-80 sm:text-[26px]"
          >
            Túi Mù 3D
          </button>

          <div className="flex items-center gap-2 lg:hidden">
            <span className="text-sm font-semibold text-ink tabular-nums">
              {state.profile?.coins ?? 0} xu
            </span>
            <button
              type="button"
              aria-label="Bật hoặc tắt âm thanh"
              onClick={() => {
                const next = sound.toggleMute();
                setMuted(next);
                if (!next) sound.playTap();
              }}
              className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted hover:bg-surface-soft hover:text-ink"
            >
              {muted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setAuthModalOpen(true);
              }}
              className="rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink"
            >
              {isSignedIn ? state.profile?.display_name || 'Tài khoản' : 'Đăng nhập'}
            </button>
          </div>
        </div>

        {/* Navigation Links dạng chữ tự nhiên + gạch chân mảnh */}
        <nav
          role="tablist"
          aria-label="Điều hướng chính"
          className="flex flex-nowrap items-center gap-4 overflow-x-auto pb-0.5 sm:gap-5 lg:justify-center"
        >
          {tabs.map((tab) => {
            const isActive = resolvedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => switchTab(tab.id)}
                className={`relative inline-flex shrink-0 items-baseline gap-1.5 whitespace-nowrap pb-1 text-[15px] transition ${
                  isActive
                    ? 'font-semibold text-ink'
                    : 'font-medium text-ink-muted hover:text-ink'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count && (
                  <span className="text-xs font-semibold text-accent tabular-nums">
                    {tab.count}
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[2px] h-[2px] bg-ink"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Tiện ích bên phải (Desktop) */}
        <div className="hidden shrink-0 items-center gap-3 lg:flex">
          <span
            aria-label="Số xu hiện tại"
            className="text-sm font-semibold text-ink tabular-nums"
          >
            {state.profile?.coins ?? 0} xu
          </span>

          <button
            type="button"
            disabled={!canCheckinToday}
            onClick={handleCheckin}
            className="rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-[13px] font-medium text-ink transition hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-50"
          >
            {canCheckinToday ? `Điểm danh +${settings.dailyReward}` : 'Đã điểm danh'}
          </button>

          <button
            type="button"
            aria-label="Bật hoặc tắt âm thanh"
            onClick={() => {
              const next = sound.toggleMute();
              setMuted(next);
              if (!next) sound.playTap();
            }}
            className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted transition hover:bg-surface-soft hover:text-ink"
          >
            {muted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playTap();
              setAuthModalOpen(true);
            }}
            className="rounded-lg border border-line-strong bg-surface px-3.5 py-1.5 text-[13px] font-semibold text-ink transition hover:bg-surface-soft"
          >
            {isSignedIn
              ? state.profile?.display_name || 'Tài khoản'
              : state.backendOnline
                ? 'Đăng nhập'
                : 'Khách'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <section className={resolvedTab === 'home' ? 'block' : 'hidden'}>
          <HomePage
            onGoShop={() => setActiveTab('shop')}
            onGoOpen={() => setActiveTab('open')}
            onOpenBox={openSpecificBox}
            onGoCollection={() => setActiveTab('collection')}
            onGoDecorate={() => setActiveTab('decorate')}
          />
        </section>

        <section className={resolvedTab === 'shop' ? 'block' : 'hidden'}>
          <ShopPage onOpenBagType={openSpecificBox} />
        </section>

        <section className={resolvedTab === 'open' ? 'block' : 'hidden'}>
          <OpenBagPage
            active={resolvedTab === 'open'}
            selectedBagSignal={selectedBagSignal}
            inspectTarget={inspectTarget}
            onClearInspect={() => setInspectTarget(null)}
            onGoShop={() => setActiveTab('shop')}
          />
        </section>

        <section className={resolvedTab === 'collection' ? 'block' : 'hidden'}>
          <CollectionPage
            onInspectCharm={(charm, quantity) => {
              setInspectTarget({ charm, quantity, nonce: Date.now() });
              setActiveTab('open');
            }}
          />
        </section>

        <section className={resolvedTab === 'decorate' ? 'block' : 'hidden'}>
          <DecoratePage onGoOpen={() => setActiveTab('open')} />
        </section>

        <section className={resolvedTab === 'history' ? 'block' : 'hidden'}>
          <HistoryPage />
        </section>

        {isAdmin && (
          <section className={resolvedTab === 'admin' ? 'block' : 'hidden'}>
            <AdminPage />
          </section>
        )}
      </main>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={(role) => setActiveTab(role === 0 ? 'admin' : 'open')}
      />
    </div>
  );
}
