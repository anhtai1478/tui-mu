import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { useToast } from '../../context/ToastContext';
import type { UserRole } from '../../types';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthSuccess: (role?: UserRole) => void;
}

export function AuthModal({ open, onClose, onAuthSuccess }: AuthModalProps) {
  const { state, isSignedIn, signIn, signUp, signOut, enterGuestMode } = useGame();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState<{ msg: string; ok: boolean } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const storageLabel =
    state.storageMode === 'supabase'
      ? 'Supabase Cloud'
      : state.storageMode === 'local-json'
        ? 'Backend API (backend/data/db.json)'
        : 'Offline';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!email.trim() || !password) {
      setFeedback({ msg: 'Vui lòng nhập đầy đủ email và mật khẩu.', ok: false });
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const res = await signUp(email.trim(), password, displayName.trim());
        if (res.needsEmailConfirm) {
          setFeedback({
            msg: 'Đăng ký thành công! Hãy mở email xác nhận rồi đăng nhập.',
            ok: true,
          });
          return;
        }
        onClose();
        showToast('Đăng ký thành công! Đã lưu vào Backend và tặng 500 xu.');
        onAuthSuccess(2);
      } else {
        const loggedUser = await signIn(email.trim(), password);
        onClose();
        showToast('Đăng nhập thành công!');
        onAuthSuccess(loggedUser.role);
      }
      setPassword('');
    } catch (err) {
      setFeedback({ msg: err instanceof Error ? err.message : 'Thao tác thất bại.', ok: false });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 grid place-items-center bg-[#18130f]/45 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-[420px] rounded-[22px] border border-line bg-surface p-5 shadow-2xl">
        <div className="mb-3.5 flex items-start justify-between gap-3">
          <div>
            <h2 id="auth-modal-title" className="text-xl font-extrabold text-ink">
              {isSignedIn ? 'Tài khoản của bạn' : mode === 'signup' ? 'Đăng ký tài khoản' : 'Đăng nhập'}
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-muted">
              {isSignedIn
                ? `Vai trò: ${state.user?.role === 0 ? 'ADMIN (0 · Toàn quyền)' : 'Người chơi (2)'}`
                : state.backendOnline
                  ? `Lưu tài khoản qua Backend API (${storageLabel})`
                  : 'Đang tạm chơi ở chế độ Khách'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface text-ink hover:bg-surface-soft"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isSignedIn && state.user ? (
          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-line bg-surface-soft p-3.5">
              <strong className="block text-sm text-ink">
                {state.profile?.display_name || 'Người chơi'}
              </strong>
              <span className="block text-[13px] text-ink-muted">{state.user.email}</span>
              <span className="mt-1 block text-xs text-ink-muted">Nơi lưu: {storageLabel}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                signOut();
                onClose();
                showToast('Đã đăng xuất.');
              }}
              className="w-full rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-soft"
            >
              Đăng xuất
            </button>
          </div>
        ) : (
          <>
            <div className="mb-3.5 grid grid-cols-2 gap-1.5 rounded-xl bg-surface-soft p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setFeedback(null);
                }}
                className={`rounded-lg py-2 text-[13px] font-bold ${
                  mode === 'signin' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setFeedback(null);
                }}
                className={`rounded-lg py-2 text-[13px] font-bold ${
                  mode === 'signup' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
                }`}
              >
                Đăng ký
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
              {mode === 'signup' && (
                <label className="flex flex-col gap-1 text-[13px] font-semibold">
                  <span>Tên hiển thị</span>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={40}
                    placeholder="Ví dụ: An Nhiên"
                    className="rounded-xl border border-line-strong px-3 py-2.5 text-sm outline-none focus:border-accent"
                  />
                </label>
              )}

              <label className="flex flex-col gap-1 text-[13px] font-semibold">
                <span>Email</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ban@example.com"
                  className="rounded-xl border border-line-strong px-3 py-2.5 text-sm outline-none focus:border-accent"
                />
              </label>

              <label className="flex flex-col gap-1 text-[13px] font-semibold">
                <span>Mật khẩu</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ít nhất 6 ký tự"
                  className="rounded-xl border border-line-strong px-3 py-2.5 text-sm outline-none focus:border-accent"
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
                className="w-full rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-55"
              >
                {mode === 'signup' ? 'Tạo tài khoản (+500 xu)' : 'Đăng nhập'}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                enterGuestMode();
                onClose();
                showToast('Đang chơi ở chế độ Khách (dữ liệu lưu trên máy).');
              }}
              className="mt-2 w-full rounded-xl border border-line bg-surface-soft px-4 py-2.5 text-sm font-semibold text-ink hover:bg-[#ebe2d4]"
            >
              Tiếp tục chơi thử (Khách)
            </button>
          </>
        )}
      </div>
    </div>
  );
}
