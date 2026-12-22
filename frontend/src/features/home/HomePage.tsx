import { useMemo, useState, type FormEvent } from 'react';
import { sound } from '../../shared/sound';
import { useGame } from '../../context/GameContext';
import { useToast } from '../../context/ToastContext';
import { TradingCard } from '../blindbox/TradingCard';

interface HomePageProps {
  onGoShop: () => void;
  onGoOpen: () => void;
  onOpenBox: (bagTypeId: string, activateHands?: boolean) => void;
  onGoCollection: () => void;
  onGoDecorate: () => void;
}

const FAN_SERIES = [
  { cardId: 'anime-conan', bagId: 'bag-conan', label: 'Conan' },
  { cardId: 'anime-naruto', bagId: 'bag-naruto', label: 'Naruto' },
  { cardId: 'anime-luffy', bagId: 'bag-onepiece', label: 'One Piece' },
  { cardId: 'anime-doraemon', bagId: 'bag-doraemon', label: 'Doraemon' },
  { cardId: 'anime-tanjiro', bagId: 'bag-demonslayer', label: 'Demon Slayer' },
];

export function HomePage({
  onGoShop,
  onGoOpen,
  onOpenBox,
  onGoCollection,
  onGoDecorate,
}: HomePageProps) {
  const { state, items, bagTypes, isSignedIn, ownedCount, signUp, signIn, enterGuestMode } =
    useGame();
  const { showToast } = useToast();

  const [selectedIndex, setSelectedIndex] = useState(2); // Luffy upright ở giữa ban đầu
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState<{ msg: string; ok: boolean } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fanCards = useMemo(
    () =>
      FAN_SERIES.map((entry) => ({
        ...entry,
        card: items.find((c) => c.id === entry.cardId) || null,
        bag: bagTypes.find((b) => b.id === entry.bagId) || null,
      })).filter((entry) => entry.card !== null),
    [items, bagTypes]
  );

  const safeIndex = fanCards.length ? selectedIndex % fanCards.length : 0;
  const activeEntry = fanCards[safeIndex] || null;
  const activeBag = activeEntry?.bag || bagTypes[0];

  const getSlot = (idx: number): string => {
    const total = fanCards.length;
    if (!total) return 'hidden';
    let diff = idx - safeIndex;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    if (diff === 0) return '0';
    if (diff === -1) return '-1';
    if (diff === 1) return '1';
    if (diff === -2) return '-2';
    if (diff === 2) return '2';
    return 'hidden';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!email.trim() || !password) {
      setFeedback({ msg: 'Vui lòng nhập đủ email và mật khẩu.', ok: false });
      return;
    }

    setSubmitting(true);
    try {
      if (authMode === 'register') {
        const res = await signUp(email.trim(), password, displayName.trim());
        if (res.needsEmailConfirm) {
          setFeedback({
            msg: 'Đăng ký thành công. Hãy mở email xác nhận trước khi đăng nhập.',
            ok: true,
          });
          return;
        }
        showToast('Đã tạo tài khoản và tặng 500 xu.');
      } else {
        await signIn(email.trim(), password);
        showToast('Đăng nhập thành công.');
      }
      setPassword('');
      onGoOpen();
    } catch (err) {
      setFeedback({
        msg: err instanceof Error ? err.message : 'Không thể kết nối máy chủ.',
        ok: false,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-12 pb-6">
      {/* === OPENING: SAMPLER FAN (Taste Skill 2.6) === */}
      <section className="grid grid-cols-1 items-center gap-6 pt-1 lg:grid-cols-[200px_minmax(0,1fr)_250px] lg:gap-8">
        {/* Heading trải ngang trên desktop */}
        <div className="lg:col-span-3">
          <h2 className="ts-title text-[clamp(2.4rem,6.4vw,4.9rem)] text-ink">
            Xé túi mù, giữ thẻ gốc
          </h2>
          <p className="mt-3 max-w-[54ch] text-[clamp(1rem,1.25vw,1.2rem)] leading-relaxed text-ink-muted">
            {items.length} thẻ sưu tầm dùng ảnh nhân vật gốc từ Conan, Naruto, One Piece, Doraemon,
            Dragon Ball và Demon Slayer. Chọn một bộ rồi mở hộp bằng tay ngay.
          </p>
        </div>

        {/* Cột trái: Danh sách chọn bộ thẻ */}
        <div
          role="group"
          aria-label="Chọn bộ thẻ nổi bật"
          className="flex flex-row flex-wrap gap-2 lg:flex-col lg:gap-1"
        >
          {fanCards.map((entry, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={entry.bagId}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  sound.playTap();
                  setSelectedIndex(idx);
                }}
                className={`rounded-lg px-3 py-1.5 text-left text-[15px] transition lg:px-0 lg:py-1 ${
                  isSelected
                    ? 'bg-surface-soft font-semibold text-ink lg:bg-transparent lg:underline lg:decoration-2 lg:underline-offset-4'
                    : 'font-medium text-ink-muted hover:text-ink'
                }`}
              >
                {entry.label}
              </button>
            );
          })}
        </div>

        {/* Trung tâm: Quạt 5 thẻ anime thật */}
        <div className="ts-fan" aria-label="Quạt trưng bày 5 bộ thẻ nổi bật">
          {fanCards.map((entry, idx) => {
            const slot = getSlot(idx);
            const isActive = slot === '0';
            if (!entry.card) return null;
            return (
              <div
                key={entry.cardId}
                role="button"
                tabIndex={0}
                data-slot={slot}
                aria-label={`Xem bộ ${entry.label}`}
                aria-pressed={isActive}
                onClick={() => {
                  sound.playTap();
                  if (isActive) {
                    onOpenBox(entry.bagId, true);
                  } else {
                    setSelectedIndex(idx);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (isActive) onOpenBox(entry.bagId, true);
                    else setSelectedIndex(idx);
                  }
                }}
                className="ts-fan-card focus:outline-none"
              >
                <TradingCard charm={entry.card} />
              </div>
            );
          })}
        </div>

        {/* Cột phải: Thông tin hộp đang chọn + nút hành động chính */}
        <div className="flex flex-col items-start gap-3 lg:items-end lg:self-end lg:text-right">
          {activeBag && (
            <div>
              <div className="ts-brand text-xl text-ink">{activeBag.name}</div>
              <p className="mt-1 text-sm text-ink-muted">
                {activeBag.price} xu · tỷ lệ Secret {activeBag.rarityRates.secret}%
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              sound.playTap();
              if (activeBag) onOpenBox(activeBag.id, true);
              else onGoOpen();
            }}
            className="ts-button w-full sm:w-auto lg:w-full"
          >
            Mở hộp ngay
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playTap();
              onGoShop();
            }}
            className="text-sm font-medium text-ink-muted underline decoration-line-strong underline-offset-4 hover:text-ink"
          >
            Xem cả {bagTypes.length} loại hộp &amp; túi
          </button>
        </div>
      </section>

      {/* === PHẦN DƯỚI: TÀI KHOẢN / TIẾN ĐỘ PHẲNG === */}
      <section className="grid grid-cols-1 gap-8 border-t border-line pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(340px,420px)] lg:gap-12">
        <div className="flex flex-col justify-between gap-6">
          <div>
            <h3 className="ts-title text-[clamp(1.6rem,2.8vw,2.2rem)] text-ink">
              Sưu tầm, lưu cloud và bày lên bảng trang trí
            </h3>
            <p className="mt-2 max-w-[52ch] text-[15px] leading-relaxed text-ink-muted">
              Mỗi lượt xé được xử lý qua máy chủ{' '}
              {state.storageMode === 'supabase'
                ? 'Supabase Cloud'
                : state.backendOnline
                  ? 'Backend API'
                  : 'chế độ Khách'}
              . Thẻ đã mở có thể xoay 3D 360°, bọc khung Polaroid hoặc dán sticker ở mục Trang Trí.
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-6 border-t border-line pt-5 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium text-ink-muted">Bộ sưu tập</dt>
              <dd className="mt-1 text-2xl font-semibold text-ink tabular-nums">
                {items.length} thẻ
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">Quà tân thủ</dt>
              <dd className="mt-1 text-2xl font-semibold text-ink tabular-nums">500 xu</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">Nền tảng</dt>
              <dd className="mt-1 text-2xl font-semibold text-ink">Web &amp; APK</dd>
            </div>
          </dl>
        </div>

        {isSignedIn && state.user ? (
          <div className="flex flex-col justify-between gap-5 rounded-2xl border border-line bg-surface p-6">
            <div>
              <div className="text-xs font-medium text-ink-muted">Đang đăng nhập</div>
              <div className="ts-brand mt-1 text-2xl text-ink">
                {state.profile?.display_name || 'Người chơi'}
              </div>
              <div className="text-sm text-ink-muted">{state.user.email}</div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-y border-line py-4">
              <div>
                <div className="text-xs text-ink-muted">Số dư</div>
                <div className="text-xl font-semibold text-ink tabular-nums">
                  {state.profile?.coins ?? 0} xu
                </div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Đã mở</div>
                <div className="text-xl font-semibold text-ink tabular-nums">
                  {ownedCount} / {items.length}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  onGoCollection();
                }}
                className="ts-button flex-1"
              >
                Mở Tủ Đồ
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  onGoDecorate();
                }}
                className="flex-1 rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-soft"
              >
                Trang Trí thẻ
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-line bg-surface p-6">
            <div className="mb-4 flex items-center gap-5 border-b border-line pb-2.5">
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setAuthMode('register');
                  setFeedback(null);
                }}
                className={`relative pb-1 text-[15px] ${
                  authMode === 'register'
                    ? 'font-semibold text-ink'
                    : 'font-medium text-ink-muted hover:text-ink'
                }`}
              >
                Đăng ký
                {authMode === 'register' && (
                  <span className="absolute inset-x-0 -bottom-[11px] h-[2px] bg-ink" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playTap();
                  setAuthMode('login');
                  setFeedback(null);
                }}
                className={`relative pb-1 text-[15px] ${
                  authMode === 'login'
                    ? 'font-semibold text-ink'
                    : 'font-medium text-ink-muted hover:text-ink'
                }`}
              >
                Đăng nhập
                {authMode === 'login' && (
                  <span className="absolute inset-x-0 -bottom-[11px] h-[2px] bg-ink" />
                )}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
              {authMode === 'register' && (
                <label className="flex flex-col gap-1 text-[13px] font-medium text-ink">
                  <span>Tên hiển thị</span>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={40}
                    placeholder="An Nhiên"
                    className="rounded-lg border border-line-strong bg-cream/60 px-3 py-2 text-sm outline-none focus:border-ink"
                  />
                </label>
              )}

              <label className="flex flex-col gap-1 text-[13px] font-medium text-ink">
                <span>Email</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  placeholder="ban@example.com"
                  className="rounded-lg border border-line-strong bg-cream/60 px-3 py-2 text-sm outline-none focus:border-ink"
                />
              </label>

              <label className="flex flex-col gap-1 text-[13px] font-medium text-ink">
                <span>Mật khẩu</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                  placeholder="Ít nhất 6 ký tự"
                  className="rounded-lg border border-line-strong bg-cream/60 px-3 py-2 text-sm outline-none focus:border-ink"
                />
              </label>

              {feedback && (
                <div
                  role="alert"
                  className={`rounded-lg border px-3 py-2 text-[13px] font-medium ${
                    feedback.ok
                      ? 'border-[#b7dab9] bg-[#ebf5ec] text-[#215c27]'
                      : 'border-[#f2bcbc] bg-[#fdecec] text-[#962626]'
                  }`}
                >
                  {feedback.msg}
                </div>
              )}

              <button type="submit" disabled={submitting} className="ts-button mt-1 w-full">
                {authMode === 'register' ? 'Tạo tài khoản (+500 xu)' : 'Đăng nhập'}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                sound.playTap();
                enterGuestMode();
                showToast('Đang chơi ở chế độ Khách (lưu tạm trên máy).');
                onGoOpen();
              }}
              className="mt-3 w-full text-center text-sm font-medium text-ink-muted underline decoration-line-strong underline-offset-4 hover:text-ink"
            >
              Chơi thử không cần tài khoản
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
