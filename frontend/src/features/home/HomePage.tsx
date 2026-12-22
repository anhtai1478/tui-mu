import { useMemo, useState, type FormEvent } from 'react';
import { sound } from '../../shared/sound';
import { useGame } from '../../context/GameContext';
import { useToast } from '../../context/ToastContext';
import { RARITY_META } from '../blindbox/catalog';
import { getCharmThumbnails } from '../blindbox/charmThumbnails';
import { TradingCard } from '../blindbox/TradingCard';

interface HomePageProps {
  onGoShop: () => void;
  onGoOpen: () => void;
  onGoCollection: () => void;
}

export function HomePage({ onGoShop, onGoOpen, onGoCollection }: HomePageProps) {
  const { state, items, settings, isSignedIn, isAdmin, ownedCount, signUp, signIn, enterGuestMode } =
    useGame();
  const { showToast } = useToast();

  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState<{ msg: string; ok: boolean } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const featured = useMemo(() => {
    const preferred = ['anime-conan', 'anime-naruto', 'anime-luffy', 'anime-tanjiro'];
    const found = preferred
      .map((id) => items.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
    return found.length >= 4 ? found : items.slice(0, 4);
  }, [items]);
  const thumbnails = useMemo(() => {
    const need3d = featured.filter((c) => !c.imageUrl);
    return need3d.length ? getCharmThumbnails(need3d) : new Map<string, string>();
  }, [featured]);

  const backendLabel = state.backendOnline
    ? state.storageMode === 'supabase'
      ? 'Backend Online · Supabase Cloud'
      : 'Backend Online · Local API (db.json)'
    : 'Backend Offline · Chạy npm start để bật API';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!email.trim() || !password) {
      setFeedback({ msg: 'Vui lòng nhập đầy đủ email và mật khẩu.', ok: false });
      return;
    }

    setSubmitting(true);
    try {
      if (authMode === 'register') {
        const res = await signUp(email.trim(), password, displayName.trim());
        if (res.needsEmailConfirm) {
          setFeedback({
            msg: 'Đăng ký thành công! Hãy mở email xác nhận rồi đăng nhập.',
            ok: true,
          });
          return;
        }
        showToast('Đăng ký thành công! Đã lưu vào Backend (+500 xu).');
      } else {
        await signIn(email.trim(), password);
        showToast('Đăng nhập thành công!');
      }
      setPassword('');
      onGoOpen();
    } catch (err) {
      setFeedback({
        msg: err instanceof Error ? err.message : 'Không thể kết nối Backend API.',
        ok: false,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.9fr)]">
      {/* Hero */}
      <div className="flex flex-col gap-4 rounded-[22px] border border-line bg-surface p-5 shadow-[0_2px_8px_rgba(42,31,22,0.05)] sm:p-6">
        <span
          className={`inline-flex items-center gap-2 self-start rounded-full border px-3 py-1 text-xs font-bold ${
            state.backendOnline
              ? 'border-[#b7dab9] bg-[#ebf5ec] text-[#215c27]'
              : 'border-[#ead08a] bg-[#fdf5df] text-[#7a5207]'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              state.backendOnline ? 'bg-[#2f8a39]' : 'bg-[#d99b26]'
            }`}
          />
          {backendLabel}
        </span>

        <h2 className="text-[28px] font-extrabold leading-[1.15] tracking-tight text-ink sm:text-[36px]">
          Xé túi mù 3D &amp; sưu tầm {items.length} thẻ bài
        </h2>
        <p className="max-w-[560px] text-[15px] leading-relaxed text-ink-muted">
          Tự tay xé túi mù &amp; bật nắp hộp 3D để mở ra thẻ bài ảnh gốc từ truyện (Conan, Naruto,
          One Piece, Doraemon, Dragon Ball, Demon Slayer). Admin có toàn quyền thêm thẻ mới &amp; chỉnh
          tỷ lệ rơi.
        </p>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {featured.map((charm) => {
            const meta = RARITY_META[charm.rarity];
            return (
              <div key={charm.id} className="flex flex-col items-center gap-1.5 text-center">
                <TradingCard charm={charm} fallbackThumb={thumbnails.get(charm.id)} />
                <div className="text-[11px] font-bold" style={{ color: meta.color }}>
                  {meta.label} ({settings.rarityRates[charm.rarity]}%)
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-dashed border-line pt-3.5 sm:grid-cols-3">
          <div>
            <strong className="block text-sm font-extrabold text-ink">500 xu tân thủ</strong>
            <span className="text-[12.5px] text-ink-muted">Tặng ngay khi đăng ký tài khoản mới</span>
          </div>
          <div>
            <strong className="block text-sm font-extrabold text-ink">Toàn quyền Admin</strong>
            <span className="text-[12.5px] text-ink-muted">Thêm gấu bông, thẻ bài, cộng xu &amp; tỷ lệ</span>
          </div>
          <div>
            <strong className="block text-sm font-extrabold text-ink">Web &amp; APK Android</strong>
            <span className="text-[12.5px] text-ink-muted">Dùng chung tài khoản trên cả hai nền tảng</span>
          </div>
        </div>
      </div>

      {/* Cột phải */}
      {isSignedIn && state.user ? (
        <div className="rounded-[22px] border border-line bg-surface p-5 shadow-[0_10px_28px_rgba(42,31,22,0.08)]">
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-extrabold text-ink">
              {state.profile?.display_name || 'Người chơi'}
            </h3>
            {isAdmin && (
              <span className="rounded-full border border-[#ead08a] bg-[#fdf3da] px-2 py-0.5 text-[10.5px] font-extrabold uppercase text-[#855806]">
                Admin
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[13px] text-ink-muted">{state.user.email}</p>

          <div className="my-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-line bg-surface-soft p-3">
              <span className="block text-xs font-semibold text-ink-muted">Số dư</span>
              <strong className="text-lg font-extrabold text-ink">
                {state.profile?.coins ?? 0} xu
              </strong>
            </div>
            <div className="rounded-xl border border-line bg-surface-soft p-3">
              <span className="block text-xs font-semibold text-ink-muted">Đã sưu tầm</span>
              <strong className="text-lg font-extrabold text-ink">
                {ownedCount} / {items.length}
              </strong>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                onGoOpen();
              }}
              className="w-full rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white transition hover:bg-accent-hover"
            >
              Vào Xé Túi Ngay
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                onGoShop();
              }}
              className="w-full rounded-xl border border-line-strong bg-surface-soft px-4 py-2.5 text-sm font-bold text-ink transition hover:bg-[#ebe2d4]"
            >
              Vào Shop Mua Túi Mù
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                onGoCollection();
              }}
              className="w-full rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-soft"
            >
              Mở Tủ Đồ Sưu Tầm
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-[22px] border border-line bg-surface p-5 shadow-[0_10px_28px_rgba(42,31,22,0.08)]">
          <h3 className="text-xl font-extrabold text-ink">Tài khoản người chơi</h3>
          <p className="mb-3.5 mt-0.5 text-[13px] text-ink-muted">
            Đăng ký hoặc đăng nhập để gọi API và lưu bộ sưu tập.
          </p>

          <div className="mb-3.5 grid grid-cols-2 gap-1.5 rounded-xl bg-surface-soft p-1">
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setAuthMode('register');
                setFeedback(null);
              }}
              className={`rounded-lg py-2 text-[13px] font-bold transition ${
                authMode === 'register'
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Đăng ký
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setAuthMode('login');
                setFeedback(null);
              }}
              className={`rounded-lg py-2 text-[13px] font-bold transition ${
                authMode === 'login'
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Đăng nhập
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
            {authMode === 'register' && (
              <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink">
                <span>Tên hiển thị</span>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={40}
                  placeholder="Ví dụ: An Nhiên"
                  className="rounded-xl border border-line-strong bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
                />
              </label>
            )}

            <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink">
              <span>Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="ban@example.com"
                className="rounded-xl border border-line-strong bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
              />
            </label>

            <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink">
              <span>Mật khẩu</span>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                placeholder="Ít nhất 6 ký tự"
                className="rounded-xl border border-line-strong bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent"
              />
            </label>

            {feedback && (
              <div
                role="alert"
                className={`rounded-xl border px-3 py-2 text-[13px] font-semibold ${
                  feedback.ok
                    ? 'border-[#b7dab9] bg-[#ebf5ec] text-[#215c27]'
                    : 'border-[#f2bcbc] bg-[#fdecec] text-[#962626]'
                }`}
              >
                {feedback.msg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white transition hover:bg-accent-hover disabled:opacity-55"
            >
              {authMode === 'register' ? 'Đăng ký & Nhận 500 xu' : 'Đăng nhập vào game'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              sound.playTap();
              enterGuestMode();
              showToast('Vào chơi thử ở chế độ Khách (lưu tạm trên máy).');
              onGoOpen();
            }}
            className="mt-2 w-full rounded-xl border border-line bg-surface-soft px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-[#ebe2d4]"
          >
            Chơi thử không cần tài khoản
          </button>
        </div>
      )}
    </div>
  );
}
