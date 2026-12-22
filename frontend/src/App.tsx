import { useState } from 'react';
import { Palette, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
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

  const handleCheckin = async () => {
    try {
      const res = await claimDailyCheckin();
      if (res.ok) {
        sound.playCoin();
        showToast(`Điểm danh thành công! Bạn nhận được +${res.reward} xu.`);
      } else {
        showToast(res.message || 'Hôm nay bạn đã điểm danh rồi.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể điểm danh lúc này.');
    }
  };

  const tabs: Array<{ id: TabId; label: string; badge?: string; admin?: boolean; icon?: 'palette' }> = [
    { id: 'home', label: 'Trang Chủ' },
    { id: 'shop', label: 'Shop Túi', badge: totalOwnedBags > 0 ? `${totalOwnedBags}` : undefined },
    { id: 'open', label: 'Xé Túi' },
    { id: 'collection', label: 'Tủ Đồ', badge: `${ownedCount}/${items.length}` },
    { id: 'decorate', label: 'Trang Trí', icon: 'palette' },
    { id: 'history', label: 'Lịch Sử' },
    ...(isAdmin ? [{ id: 'admin' as const, label: 'Quản Trị', admin: true }] : []),
  ];

  const resolvedTab: TabId = activeTab === 'admin' && !isAdmin ? 'home' : activeTab;

  return (
    <div
      className={`safe-shell mx-auto flex min-h-dvh flex-col gap-3 px-3 sm:px-4 ${
        resolvedTab === 'open' ? 'max-w-[1440px]' : 'max-w-[1160px]'
      }`}
    >
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-3.5 py-2.5 shadow-[0_2px_8px_rgba(42,31,22,0.05)] sm:px-4 sm:py-3">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent text-xl font-extrabold text-white"
          >
            ?
          </div>
          <div>
            <h1 className="text-lg font-extrabold leading-tight tracking-tight text-ink">
              Túi Mù 3D
            </h1>
            <span className="block text-xs font-medium text-ink-muted">
              Shop Túi · Thú Bông &amp; Thẻ Bài
            </span>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
          <div
            aria-label="Số xu hiện tại"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#ead08a] bg-gold-soft px-3 py-1.5 text-sm text-[#6b4704]"
          >
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#e5a922]" />
            <strong>{state.profile?.coins ?? 0}</strong>
            <span className="text-xs font-semibold opacity-85">xu</span>
          </div>

          <button
            type="button"
            disabled={!canCheckinToday}
            onClick={handleCheckin}
            className="rounded-xl border border-line bg-surface-soft px-3 py-2 text-[13px] font-semibold text-ink transition hover:bg-[#ebe2d4] disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm"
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
            className="grid h-[38px] w-[38px] place-items-center rounded-[11px] border border-line bg-surface text-ink hover:bg-surface-soft"
          >
            {muted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playTap();
              setAuthModalOpen(true);
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-[13px] font-semibold transition sm:text-sm ${
              isAdmin
                ? 'border-[#ead08a] bg-gold-soft text-[#6b4704]'
                : 'border-line-strong bg-surface text-ink hover:bg-surface-soft'
            }`}
          >
            {isAdmin && <ShieldCheck className="h-4 w-4" />}
            {isSignedIn
              ? state.profile?.display_name || 'Tài khoản'
              : state.backendOnline
                ? 'Đăng nhập'
                : 'Chế độ Khách'}
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav
        role="tablist"
        aria-label="Điều hướng chính"
        className="flex w-full flex-nowrap gap-1 overflow-x-auto rounded-[14px] border border-line bg-surface-soft p-1 sm:inline-flex sm:w-auto sm:self-start sm:gap-1.5"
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
              className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-[10px] px-3 py-2 text-xs font-semibold transition sm:gap-1.5 sm:px-4 sm:text-sm ${
                isActive ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {tab.admin && <ShieldCheck className="h-3.5 w-3.5 text-[#a8710a]" />}
              {tab.icon === 'palette' && <Palette className="h-3.5 w-3.5 text-accent" />}
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="text-[11px] font-bold text-accent sm:text-xs">{tab.badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Main Content */}
      <main className="flex-1">
        <section className={resolvedTab === 'home' ? 'block' : 'hidden'}>
          <HomePage
            onGoShop={() => setActiveTab('shop')}
            onGoOpen={() => setActiveTab('open')}
            onGoCollection={() => setActiveTab('collection')}
          />
        </section>

        <section className={resolvedTab === 'shop' ? 'block' : 'hidden'}>
          <ShopPage
            onOpenBagType={(bagTypeId, activateHands) => {
              setSelectedBagSignal({ bagTypeId, activateHands, nonce: Date.now() });
              setActiveTab('open');
            }}
          />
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
