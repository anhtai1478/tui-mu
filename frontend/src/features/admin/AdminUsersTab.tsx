import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiRequest } from '../../shared/apiClient';
import { useGame } from '../../context/GameContext';
import { useToast } from '../../context/ToastContext';
import type { AdminUserSummary, UserRole } from '../../types';

export function AdminUsersTab() {
  const { state, refreshGameState } = useGame();
  const { showToast } = useToast();

  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ users: AdminUserSummary[] }>('/api/admin/users');
      setUsers(data.users || []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không tải được danh sách người chơi.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const adjustCoins = async (userId: string, mode: 'add' | 'set', amount: number) => {
    const note = (notes[userId] || '').trim();
    try {
      await apiRequest(`/api/admin/users/${encodeURIComponent(userId)}/coins`, {
        method: 'POST',
        body: { mode, amount, note: note || undefined },
      });
      showToast(
        mode === 'add'
          ? `Đã ${amount >= 0 ? 'cộng' : 'trừ'} ${Math.abs(amount)} xu! (Đã ghi lịch sử nạp)`
          : `Đã đặt số xu thành ${amount} xu! (Đã ghi lịch sử nạp)`
      );
      if (note) {
        setNotes((prev) => ({ ...prev, [userId]: '' }));
      }
      await loadUsers();
      if (state.user?.id === userId) {
        await refreshGameState();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật xu.');
    }
  };

  const toggleRole = async (user: AdminUserSummary) => {
    const nextRole: UserRole = user.role === 0 ? 2 : 0;
    try {
      await apiRequest(`/api/admin/users/${encodeURIComponent(user.id)}/role`, {
        method: 'PATCH',
        body: { role: nextRole },
      });
      showToast(
        `Đã đổi quyền "${user.display_name}" thành ${nextRole === 0 ? 'Admin (0)' : 'User (2)'}.`
      );
      await loadUsers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể đổi quyền.');
    }
  };

  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-ink">
            Người chơi &amp; Quản lý tiền xu ({users.length})
          </h3>
          <p className="text-xs text-ink-muted">
            Cộng nhanh xu, nhập số tùy chỉnh hoặc cấp quyền Admin cho bất kỳ tài khoản nào.
          </p>
        </div>
        <button
          type="button"
          onClick={loadUsers}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface-soft px-3 py-1.5 text-xs font-bold text-ink hover:bg-[#ebe2d4]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      <div className="flex flex-col gap-2.5">
        {users.map((u) => {
          const customVal = customAmounts[u.id] ?? '1000';
          return (
            <div
              key={u.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-line bg-cream/60 p-3 md:flex-row md:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <strong className="text-sm font-extrabold text-ink">{u.display_name}</strong>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold uppercase ${
                      u.role === 0
                        ? 'bg-[#fdf3da] text-[#855806] border border-[#ead08a]'
                        : 'bg-surface-soft text-ink-muted border border-line'
                    }`}
                  >
                    {u.role === 0 ? 'Admin (0)' : 'User (2)'}
                  </span>
                </div>
                <div className="text-xs text-ink-muted">
                  {u.email || 'Chưa có email'} · Đã mở {u.ownedCount} mẫu
                </div>
                <div className="mt-1 text-sm font-extrabold text-[#6b4704]">{u.coins} xu</div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[500, 1000, 5000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => adjustCoins(u.id, 'add', amt)}
                    className="rounded-lg border border-[#ead08a] bg-gold-soft px-2.5 py-1.5 text-xs font-bold text-[#6b4704] hover:bg-[#fae8b7]"
                  >
                    +{amt}
                  </button>
                ))}

                <input
                  type="text"
                  value={notes[u.id] ?? ''}
                  maxLength={160}
                  onChange={(e) =>
                    setNotes((prev) => ({ ...prev, [u.id]: e.target.value }))
                  }
                  placeholder="Ghi chú (VD: CK 50k)"
                  aria-label={`Ghi chú nạp xu cho ${u.display_name}`}
                  className="w-40 rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-xs outline-none focus:border-accent"
                />
                <input
                  type="number"
                  value={customVal}
                  onChange={(e) =>
                    setCustomAmounts((prev) => ({ ...prev, [u.id]: e.target.value }))
                  }
                  className="w-20 rounded-lg border border-line-strong bg-surface px-2 py-1 text-xs font-semibold outline-none focus:border-accent"
                  aria-label={`Số xu cho ${u.display_name}`}
                />
                <button
                  type="button"
                  onClick={() => adjustCoins(u.id, 'add', Number(customVal) || 0)}
                  className="rounded-lg bg-accent px-2.5 py-1.5 text-xs font-bold text-white hover:bg-accent-hover"
                >
                  Cộng
                </button>
                <button
                  type="button"
                  onClick={() => adjustCoins(u.id, 'set', Number(customVal) || 0)}
                  className="rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-bold text-ink hover:bg-surface-soft"
                >
                  Đặt xu
                </button>
                {state.user?.id !== u.id && (
                  <button
                    type="button"
                    onClick={() => toggleRole(u)}
                    className="rounded-lg border border-line bg-surface-soft px-2.5 py-1.5 text-xs font-bold text-ink hover:bg-[#ebe2d4]"
                  >
                    {u.role === 0 ? 'Hạ User (2)' : 'Lên Admin (0)'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

