import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { sound } from '../../shared/sound';
import { useGame } from '../../context/GameContext';
import { AdminItemsTab } from './AdminItemsTab';
import { AdminUsersTab } from './AdminUsersTab';
import { AdminTransactionsTab } from './AdminTransactionsTab';
import { AdminSettingsTab } from './AdminSettingsTab';

type AdminSubTab = 'items' | 'users' | 'transactions' | 'settings';

export function AdminPage() {
  const { isAdmin } = useGame();
  const [subTab, setSubTab] = useState<AdminSubTab>('items');

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center text-sm text-ink-muted">
        Khu vực này chỉ dành cho tài khoản <strong>Admin</strong>.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#fdf3da] text-[#855806]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-ink">Bảng Quản Trị Admin</h2>
            <p className="text-[13px] text-ink-muted">
              Toàn quyền chỉnh gấu bông, thẻ bài, cộng tiền xu và tỷ lệ rơi.
            </p>
          </div>
        </div>

        <div className="inline-flex gap-1 rounded-xl border border-line bg-surface-soft p-1">
          {[
            { id: 'items' as const, label: 'Gấu bông & Thẻ' },
            { id: 'users' as const, label: 'Người chơi & Xu' },
            { id: 'transactions' as const, label: 'Lịch sử nạp xu' },
            { id: 'settings' as const, label: 'Giá & Tỷ lệ' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                sound.playTap();
                setSubTab(t.id);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                subTab === t.id ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'items' && <AdminItemsTab />}
      {subTab === 'users' && <AdminUsersTab />}
      {subTab === 'transactions' && <AdminTransactionsTab />}
      {subTab === 'settings' && <AdminSettingsTab />}
    </div>
  );
}

