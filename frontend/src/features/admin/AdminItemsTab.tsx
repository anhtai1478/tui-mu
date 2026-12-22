import { useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../../shared/apiClient';
import { useGame } from '../../context/GameContext';
import { useToast } from '../../context/ToastContext';
import { RARITY_META } from '../blindbox/catalog';
import { getCharmThumbnails, invalidateCharmThumbnail } from '../blindbox/charmThumbnails';
import type { Charm, CharmSpecies, ItemKind, Rarity } from '../../types';

const SPECIES_OPTIONS: Array<{ value: CharmSpecies; label: string }> = [
  { value: 'doraemon', label: 'Doraemon · Doraemon' },
  { value: 'nobita', label: 'Doraemon · Nobi Nobita' },
  { value: 'shizuka', label: 'Doraemon · Shizuka' },
  { value: 'gian', label: 'Doraemon · Jaian (Chaien)' },
  { value: 'suneo', label: 'Doraemon · Suneo' },
  { value: 'dorami', label: 'Doraemon · Dorami Hoàng Kim (Secret)' },
  { value: 'goku', label: 'Dragon Ball · Son Goku' },
  { value: 'vegeta', label: 'Dragon Ball · Vegeta' },
  { value: 'piccolo', label: 'Dragon Ball · Piccolo' },
  { value: 'gohan', label: 'Dragon Ball · Son Gohan' },
  { value: 'frieza', label: 'Dragon Ball · Frieza' },
  { value: 'goku-ssj', label: 'Dragon Ball · Goku Siêu Xayda (Secret)' },
  { value: 'tanjiro', label: 'Demon Slayer · Tanjiro' },
  { value: 'nezuko', label: 'Demon Slayer · Nezuko' },
  { value: 'zenitsu', label: 'Demon Slayer · Zenitsu' },
  { value: 'inosuke', label: 'Demon Slayer · Inosuke' },
  { value: 'giyu', label: 'Demon Slayer · Tomioka Giyu' },
  { value: 'rengoku', label: 'Demon Slayer · Viêm Trụ Rengoku (Secret)' },
  { value: 'conan-edogawa', label: 'Conan · Edogawa Conan' },
  { value: 'ran-mouri', label: 'Conan · Mouri Ran' },
  { value: 'sonoko-suzuki', label: 'Conan · Suzuki Sonoko' },
  { value: 'ai-haibara', label: 'Conan · Haibara Ai' },
  { value: 'shinichi-kudo', label: 'Conan · Kudo Shinichi' },
  { value: 'kaito-kid', label: 'Conan · Kaito Kid (Secret)' },
  { value: 'naruto-uzumaki', label: 'Naruto · Uzumaki Naruto' },
  { value: 'sasuke-uchiha', label: 'Naruto · Uchiha Sasuke' },
  { value: 'sakura-haruno', label: 'Naruto · Haruno Sakura' },
  { value: 'kakashi-hatake', label: 'Naruto · Hatake Kakashi' },
  { value: 'itachi-uchiha', label: 'Naruto · Uchiha Itachi' },
  { value: 'naruto-kurama', label: 'Naruto · Cửu Vĩ Vàng (Secret)' },
  { value: 'luffy', label: 'One Piece · Monkey D. Luffy' },
  { value: 'zoro', label: 'One Piece · Roronoa Zoro' },
  { value: 'nami', label: 'One Piece · Nami' },
  { value: 'chopper', label: 'One Piece · Chopper' },
  { value: 'sanji', label: 'One Piece · Sanji' },
  { value: 'luffy-gear5', label: 'One Piece · Luffy Gear 5 (Secret)' },
  { value: 'bb3-strawberry', label: 'Baby Three · Dâu Tây' },
  { value: 'bb3-bunny', label: 'Baby Three · Thỏ Macaron' },
  { value: 'bb3-dino', label: 'Baby Three · Khủng Long Mint' },
  { value: 'bb3-peach', label: 'Baby Three · Đào Tiên' },
  { value: 'bb3-angel', label: 'Baby Three · Mèo Thiên Thần' },
  { value: 'bb3-secret', label: 'Baby Three · Secret Hoàng Kim' },
  { value: 'bear', label: 'Gấu bông' },
  { value: 'bear-secret', label: 'Gấu hoàng kim (vương miện + sao)' },
  { value: 'bunny', label: 'Thỏ tai dài' },
  { value: 'bunny-nebula', label: 'Thỏ ngân hà (sao xoay)' },
  { value: 'cat', label: 'Mèo dễ thương' },
  { value: 'cat-witch', label: 'Mèo phù thủy (đội nón)' },
  { value: 'duck', label: 'Vịt mỏ cam' },
  { value: 'corgi', label: 'Chó Corgi' },
  { value: 'frog', label: 'Ếch xanh' },
  { value: 'capybara', label: 'Capybara đội quýt' },
  { value: 'panda', label: 'Gấu trúc trà sữa' },
  { value: 'unicorn', label: 'Kỳ lân pastel' },
];

interface FormState {
  id?: string;
  name: string;
  kind: ItemKind;
  species: CharmSpecies;
  rarity: Rarity;
  series: string;
  primary: string;
  secondary: string;
  accent: string;
  description: string;
  imageUrl: string;
  active: boolean;
}

const EMPTY_FORM: FormState = {
  name: '',
  kind: 'card',
  species: 'card',
  rarity: 'common',
  series: 'Series 01',
  primary: '#E07A5F',
  secondary: '#F5E1C8',
  accent: '#F2CC8F',
  description: '',
  imageUrl: '',
  active: true,
};

export function AdminItemsTab() {
  const { items, refreshCatalog } = useGame();
  const { showToast } = useToast();

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const thumbnails = useMemo(() => {
    const need3d = items.filter((i) => !i.imageUrl);
    return need3d.length ? getCharmThumbnails(need3d) : new Map<string, string>();
  }, [items]);

  const handleEdit = (item: Charm) => {
    setForm({
      id: item.id,
      name: item.name,
      kind: item.kind === 'card' || item.species === 'card' ? 'card' : 'plush',
      species: item.species,
      rarity: item.rarity,
      series: item.series || 'Series 01',
      primary: item.primary,
      secondary: item.secondary,
      accent: item.accent,
      description: item.description,
      imageUrl: item.imageUrl || '',
      active: item.active !== false,
    });
  };

  const handleReset = () => setForm(EMPTY_FORM);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      showToast('Tên vật phẩm tối thiểu 2 ký tự.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        kind: form.kind,
        species: form.kind === 'card' ? 'card' : form.species,
        rarity: form.rarity,
        series: form.series.trim() || 'Series 01',
        primary: form.primary,
        secondary: form.secondary,
        accent: form.accent,
        description: form.description.trim(),
        imageUrl: form.imageUrl.trim() || undefined,
        active: form.active,
      };

      if (form.id) {
        await apiRequest(`/api/admin/items/${encodeURIComponent(form.id)}`, {
          method: 'PATCH',
          body: payload,
        });
        invalidateCharmThumbnail(form.id);
        showToast('Đã cập nhật vật phẩm!');
      } else {
        await apiRequest('/api/admin/items', { method: 'POST', body: payload });
        showToast('Đã thêm vật phẩm mới vào danh sách xé túi!');
      }
      await refreshCatalog();
      setForm(EMPTY_FORM);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu vật phẩm.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: Charm) => {
    if (!window.confirm(`Xóa "${item.name}" khỏi danh sách?`)) return;
    try {
      await apiRequest(`/api/admin/items/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
      invalidateCharmThumbnail(item.id);
      await refreshCatalog();
      showToast(`Đã xóa "${item.name}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa vật phẩm.');
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
      {/* Form Thêm / Sửa */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-ink">
            {form.id ? 'Sửa vật phẩm' : 'Thêm gấu bông / thẻ mới'}
          </h3>
          {form.id && (
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-bold text-ink-muted underline"
            >
              Hủy sửa
            </button>
          )}
        </div>

        <label className="flex flex-col gap-1 text-xs font-bold text-ink">
          <span>Tên vật phẩm</span>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="VD: Gấu Dâu Tây hoặc Thẻ Rồng Vàng"
            className="rounded-xl border border-line-strong px-3 py-2 text-sm font-normal outline-none focus:border-accent"
          />
        </label>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="flex flex-col gap-1 text-xs font-bold text-ink">
            <span>Loại vật phẩm</span>
            <select
              value={form.kind}
              onChange={(e) => {
                const kind = e.target.value as ItemKind;
                setForm((prev) => ({
                  ...prev,
                  kind,
                  species: kind === 'card' ? 'card' : prev.species === 'card' ? 'bear' : prev.species,
                }));
              }}
              className="rounded-xl border border-line-strong bg-surface px-2.5 py-2 text-sm font-normal"
            >
              <option value="plush">Thú bông 3D</option>
              <option value="card">Thẻ bài 3D</option>
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-bold text-ink">
            <span>Độ hiếm</span>
            <select
              value={form.rarity}
              onChange={(e) => setForm((prev) => ({ ...prev, rarity: e.target.value as Rarity }))}
              className="rounded-xl border border-line-strong bg-surface px-2.5 py-2 text-sm font-normal"
            >
              <option value="common">Thường</option>
              <option value="rare">Hiếm</option>
              <option value="epic">Siêu Hiếm</option>
              <option value="secret">Secret Ẩn</option>
            </select>
          </label>
        </div>

        {form.kind === 'plush' && (
          <label className="flex flex-col gap-1 text-xs font-bold text-ink">
            <span>Dáng thú bông 3D</span>
            <select
              value={form.species === 'card' ? 'bear' : form.species}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, species: e.target.value as CharmSpecies }))
              }
              className="rounded-xl border border-line-strong bg-surface px-2.5 py-2 text-sm font-normal"
            >
              {SPECIES_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="flex flex-col gap-1 text-xs font-bold text-ink">
          <span>Bộ sưu tập (Series)</span>
          <input
            type="text"
            value={form.series}
            onChange={(e) => setForm((prev) => ({ ...prev, series: e.target.value }))}
            className="rounded-xl border border-line-strong px-3 py-2 text-sm font-normal"
          />
        </label>

        <div className="grid grid-cols-3 gap-2">
          <label className="flex flex-col gap-1 text-[11px] font-bold text-ink">
            <span>Màu chính</span>
            <input
              type="color"
              value={form.primary}
              onChange={(e) => setForm((prev) => ({ ...prev, primary: e.target.value }))}
              className="h-9 w-full cursor-pointer rounded-lg border border-line"
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] font-bold text-ink">
            <span>Màu phụ</span>
            <input
              type="color"
              value={form.secondary}
              onChange={(e) => setForm((prev) => ({ ...prev, secondary: e.target.value }))}
              className="h-9 w-full cursor-pointer rounded-lg border border-line"
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] font-bold text-ink">
            <span>Màu nhấn</span>
            <input
              type="color"
              value={form.accent}
              onChange={(e) => setForm((prev) => ({ ...prev, accent: e.target.value }))}
              className="h-9 w-full cursor-pointer rounded-lg border border-line"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1 text-xs font-bold text-ink">
          <span>Link ảnh nhân vật gốc (tùy chọn)</span>
          <input
            type="text"
            value={form.imageUrl}
            onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
            placeholder="https://... hoặc ./cards/anime-conan.png"
            className="rounded-xl border border-line-strong px-3 py-2 text-sm font-normal outline-none focus:border-accent"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs font-bold text-ink">
          <span>Mô tả ngắn</span>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Mô tả hiển thị khi xé trúng vật phẩm này..."
            className="rounded-xl border border-line-strong px-3 py-2 text-sm font-normal outline-none focus:border-accent"
          />
        </label>

        <label className="flex items-center gap-2 text-xs font-semibold text-ink">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
          />
          <span>Đang mở bán (cho phép quay trúng khi xé túi)</span>
        </label>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-55"
        >
          <Plus className="h-4 w-4" />
          {form.id ? 'Lưu thay đổi' : 'Thêm vào kho túi mù'}
        </button>
      </form>

      {/* Danh sách vật phẩm */}
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-extrabold text-ink">
            Danh sách vật phẩm ({items.length})
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {items.map((item) => {
            const meta = RARITY_META[item.rarity];
            const thumb = thumbnails.get(item.id);
            const isCard = item.kind === 'card' || item.species === 'card';
            return (
              <div
                key={item.id}
                className={`flex items-center gap-3 rounded-xl border border-line p-2.5 ${
                  item.active === false ? 'opacity-55' : ''
                }`}
              >
                <div
                  className="grid h-14 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-line"
                  style={{ background: meta.bg }}
                >
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover object-top" />
                  ) : thumb ? (
                    <img src={thumb} alt={item.name} className="h-12 w-12 object-contain" />
                  ) : (
                    <span
                      className="h-7 w-7 rounded-full"
                      style={{ background: item.primary }}
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-ink">{item.name}</div>
                  <div className="text-[11.5px] font-semibold" style={{ color: meta.color }}>
                    {isCard ? 'Thẻ bài' : 'Thú bông'} · {meta.label} · {item.series}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    title="Sửa"
                    className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-surface-soft text-ink hover:bg-[#ebe2d4]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    title="Xóa"
                    className="grid h-8 w-8 place-items-center rounded-lg border border-[#f2bcbc] bg-[#fdecec] text-[#962626] hover:bg-[#fad6d6]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

