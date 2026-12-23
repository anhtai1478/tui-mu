import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, RefreshCw, Search } from 'lucide-react';
import { apiRequest } from '../../shared/apiClient';
import { useToast } from '../../context/ToastContext';
import type { CoinTransaction } from '../../types';

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function AdminTransactionsTab() {
  const { showToast } = useToast();
  const [transactions, setTransactions] = useState<CoinTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<{ transactions: CoinTransaction[] }>(
        '/api/admin/transactions?limit=150'
      );
      setTransactions(data.transactions || []);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không tải được lịch sử nạp xu.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return transactions;
    return transactions.filter(
      (tx) =>
        tx.actorName.toLowerCase().includes(q) ||
        tx.actorEmail.toLowerCase().includes(q) ||
        tx.targetName.toLowerCase().includes(q) ||
        tx.targetEmail.toLowerCase().includes(q) ||
        tx.note.toLowerCase().includes(q)
    );
  }, [keyword, transactions]);

  const totalAddedCoins = useMemo(
    () =>
      filtered.reduce((sum, tx) => {
        const delta = tx.balanceAfter - tx.balanceBefore;
        return delta > 0 ? sum + delta : sum;
      }, 0),
    [filtered]
  );

  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-ink">
            Lịch sử nạp &amp; chỉnh xu ({filtered.length} giao dịch)
          </h3>
          <p className="text-xs text-ink-muted">
            Theo dõi chính xác Admin nào đã nạp/chỉnh xu cho người chơi nào, số dư trước và sau.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm tên, email, ghi chú..."
              className="w-52 rounded-xl border border-line-strong bg-cream/60 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-ink"
            />
          </div>
          <button
            type="button"
            onClick={loadTransactions}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface-soft px-3 py-1.5 text-xs font-bold text-ink hover:bg-[#ebe2d4]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 sm:max-w-[420px]">
        <div className="rounded-xl border border-line bg-cream/70 px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-ink-muted">Số giao dịch</div>
          <div className="text-lg font-extrabold text-ink tabular-nums">{filtered.length}</div>
        </div>
        <div className="rounded-xl border border-[#ead08a] bg-gold-soft px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-[#855806]">Tổng xu đã cộng</div>
          <div className="text-lg font-extrabold text-[#6b4704] tabular-nums">
            +{totalAddedCoins.toLocaleString('vi-VN')} xu
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong bg-cream/40 px-5 py-8 text-center text-sm text-ink-muted">
          {loading
            ? 'Đang tải lịch sử nạp xu...'
            : 'Chưa có giao dịch nạp xu nào. Khi Admin cộng hoặc đặt xu cho người chơi, lịch sử sẽ hiện tại đây.'}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {filtered.map((tx) => {
            const delta = tx.balanceAfter - tx.balanceBefore;
            const isPositive = delta >= 0;
            return (
              <div
                key={tx.id}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-line bg-cream/55 p-3 md:flex-row md:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-sm">
                    <span className="font-extrabold text-ink">{tx.actorName}</span>
                    {tx.actorEmail && (
                      <span className="text-xs text-ink-muted">({tx.actorEmail})</span>
                    )}
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <span className="font-extrabold text-ink">{tx.targetName}</span>
                    {tx.targetEmail && (
                      <span className="text-xs text-ink-muted">({tx.targetEmail})</span>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <span>{formatTime(tx.createdAt)}</span>
                    <span>·</span>
                    <span className="tabular-nums">
                      Số dư: <strong>{tx.balanceBefore.toLocaleString('vi-VN')}</strong> →{' '}
                      <strong>{tx.balanceAfter.toLocaleString('vi-VN')} xu</strong>
                    </span>
                    {tx.note && (
                      <>
                        <span>·</span>
                        <span className="rounded bg-surface px-2 py-0.5 font-medium text-ink border border-line">
                          {tx.note}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-extrabold tabular-nums ${
                      tx.mode === 'set'
                        ? 'border border-[#b5d3e2] bg-[#eaf3f8] text-[#2d6f91]'
                        : isPositive
                          ? 'border border-[#b7dab9] bg-[#ebf5ec] text-[#215c27]'
                          : 'border border-[#f2bcbc] bg-[#fdecec] text-[#962626]'
                    }`}
                  >
                    {tx.mode === 'set'
                      ? `Đặt ${tx.balanceAfter.toLocaleString('vi-VN')} xu`
                      : `${delta >= 0 ? '+' : ''}${delta.toLocaleString('vi-VN')} xu`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

