import { useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../../shared/apiClient';
import { useGame } from '../../context/GameContext';
import { useToast } from '../../context/ToastContext';

export function AdminSettingsTab() {
  const { settings, refreshCatalog } = useGame();
  const { showToast } = useToast();

  const [bagCost, setBagCost] = useState(String(settings.bagCost));
  const [dailyReward, setDailyReward] = useState(String(settings.dailyReward));
  const [common, setCommon] = useState(String(settings.rarityRates.common));
  const [rare, setRare] = useState(String(settings.rarityRates.rare));
  const [epic, setEpic] = useState(String(settings.rarityRates.epic));
  const [secret, setSecret] = useState(String(settings.rarityRates.secret));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setBagCost(String(settings.bagCost));
    setDailyReward(String(settings.dailyReward));
    setCommon(String(settings.rarityRates.common));
    setRare(String(settings.rarityRates.rare));
    setEpic(String(settings.rarityRates.epic));
    setSecret(String(settings.rarityRates.secret));
  }, [settings]);

  const totalRate =
    (Number(common) || 0) + (Number(rare) || 0) + (Number(epic) || 0) + (Number(secret) || 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (Math.abs(totalRate - 100) > 0.01) {
      showToast(`Tổng tỷ lệ 4 bậc đang là ${totalRate}%, cần đúng bằng 100%.`);
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PATCH',
        body: {
          bagCost: Number(bagCost),
          dailyReward: Number(dailyReward),
          rarityRates: {
            common: Number(common),
            rare: Number(rare),
            epic: Number(epic),
            secret: Number(secret),
          },
        },
      });
      await refreshCatalog();
      showToast('Đã lưu cấu hình game!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu cấu hình.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-[560px] rounded-2xl border border-line bg-surface p-5 shadow-sm"
    >
      <h3 className="text-base font-extrabold text-ink">Cấu hình giá &amp; tỷ lệ rơi</h3>
      <p className="mb-4 mt-0.5 text-xs text-ink-muted">
        Thay đổi có hiệu lực ngay lập tức trên server cho toàn bộ người chơi.
      </p>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs font-bold text-ink">
          <span>Giá 1 lượt xé túi (xu)</span>
          <input
            type="number"
            min={0}
            value={bagCost}
            onChange={(e) => setBagCost(e.target.value)}
            className="rounded-xl border border-line-strong px-3 py-2 text-sm font-normal"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-bold text-ink">
          <span>Thưởng điểm danh mỗi ngày (xu)</span>
          <input
            type="number"
            min={0}
            value={dailyReward}
            onChange={(e) => setDailyReward(e.target.value)}
            className="rounded-xl border border-line-strong px-3 py-2 text-sm font-normal"
          />
        </label>
      </div>

      <div className="mb-2 flex items-center justify-between text-xs font-bold">
        <span>Tỷ lệ rơi theo độ hiếm (%)</span>
        <span className={Math.abs(totalRate - 100) < 0.01 ? 'text-[#215c27]' : 'text-[#962626]'}>
          Tổng: {totalRate}%
        </span>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="flex flex-col gap-1 text-xs font-semibold text-ink-muted">
          <span>Thường</span>
          <input
            type="number"
            min={0}
            max={100}
            value={common}
            onChange={(e) => setCommon(e.target.value)}
            className="rounded-xl border border-line-strong px-3 py-2 text-sm font-bold text-ink"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-ink-muted">
          <span>Hiếm</span>
          <input
            type="number"
            min={0}
            max={100}
            value={rare}
            onChange={(e) => setRare(e.target.value)}
            className="rounded-xl border border-line-strong px-3 py-2 text-sm font-bold text-ink"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-ink-muted">
          <span>Siêu Hiếm</span>
          <input
            type="number"
            min={0}
            max={100}
            value={epic}
            onChange={(e) => setEpic(e.target.value)}
            className="rounded-xl border border-line-strong px-3 py-2 text-sm font-bold text-ink"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-ink-muted">
          <span>Secret Ẩn</span>
          <input
            type="number"
            min={0}
            max={100}
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            className="rounded-xl border border-line-strong px-3 py-2 text-sm font-bold text-ink"
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-55"
      >
        Lưu cấu hình
      </button>
    </form>
  );
}

