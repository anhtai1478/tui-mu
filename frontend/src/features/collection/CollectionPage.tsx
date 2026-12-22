import { useMemo, useState } from 'react';
import { sound } from '../../shared/sound';
import { useGame } from '../../context/GameContext';
import { getCharmThumbnails } from '../blindbox/charmThumbnails';
import { TradingCard } from '../blindbox/TradingCard';
import type { Charm, Rarity } from '../../types';

interface CollectionPageProps {
  onInspectCharm: (charm: Charm, quantity: number) => void;
}

export function CollectionPage({ onInspectCharm }: CollectionPageProps) {
  const { state, items, ownedCount } = useGame();
  const [filter, setFilter] = useState<'all' | Rarity>('all');
  const [seriesFilter, setSeriesFilter] = useState<string>('all');
  const thumbnails = useMemo(() => {
    const need3d = items.filter((i) => !i.imageUrl);
    return need3d.length ? getCharmThumbnails(need3d) : new Map<string, string>();
  }, [items]);

  const seriesOptions = useMemo(() => {
    const order = [
      'Doraemon',
      'Dragon Ball',
      'Demon Slayer',
      'Conan',
      'Naruto',
      'One Piece',
      'Baby Three',
      'Series 01',
    ];
    const unique = Array.from(new Set(items.map((i) => i.series || 'Khác')));
    unique.sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia === -1 && ib === -1) return a.localeCompare(b);
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
    return unique;
  }, [items]);

  const filters: Array<{ id: 'all' | Rarity; label: string }> = [
    { id: 'all', label: `Tất cả (${items.length})` },
    { id: 'common', label: 'Thường' },
    { id: 'rare', label: 'Hiếm' },
    { id: 'epic', label: 'Siêu Hiếm' },
    { id: 'secret', label: 'Secret Ẩn' },
  ];

  const list = useMemo(
    () =>
      items.filter(
        (c) =>
          (filter === 'all' || c.rarity === filter) &&
          (seriesFilter === 'all' || c.series === seriesFilter)
      ),
    [filter, seriesFilter, items]
  );

  const percent = items.length ? Math.round((ownedCount / items.length) * 100) : 0;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="ts-title text-[clamp(2rem,3.8vw,3rem)] text-ink">Tủ thẻ sưu tầm</h2>
          <p className="mt-1.5 text-[15px] text-ink-muted">
            Bấm vào thẻ đã mở để xoay 3D 360° trên sân khấu.
          </p>
        </div>
        <div className="min-w-[180px] text-right">
          <strong className="mb-1.5 block text-sm font-semibold text-ink tabular-nums">
            {ownedCount} / {items.length} ({percent}%)
          </strong>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-soft">
            <div
              className="h-full rounded-full bg-ink transition-[width] duration-300"
              style={{ width: `${Math.min(100, percent)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Lọc theo bộ sưu tập Anime / Series */}
      <div className="mb-2 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => {
            sound.playTap();
            setSeriesFilter('all');
          }}
          className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
            seriesFilter === 'all'
              ? 'border-accent bg-accent text-white'
              : 'border-line bg-surface text-ink-muted hover:bg-surface-soft'
          }`}
        >
          Mọi bộ ({items.length})
        </button>
        {seriesOptions.map((sr) => (
          <button
            key={sr}
            type="button"
            onClick={() => {
              sound.playTap();
              setSeriesFilter(sr);
            }}
            className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
              seriesFilter === sr
                ? 'border-accent bg-accent text-white'
                : 'border-line bg-surface text-ink-muted hover:bg-surface-soft'
            }`}
          >
            {sr} ({items.filter((i) => i.series === sr).length})
          </button>
        ))}
      </div>

      <div className="mb-3.5 flex flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              sound.playTap();
              setFilter(item.id);
            }}
            className={`rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition ${
              filter === item.id
                ? 'border-ink bg-ink text-white'
                : 'border-line bg-surface text-ink-muted hover:bg-surface-soft'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {list.map((charm) => {
          const owned = state.inventory[charm.id];
          const thumb = thumbnails.get(charm.id);

          if (owned) {
            return (
              <button
                key={charm.id}
                type="button"
                onClick={() => {
                  sound.playTap();
                  onInspectCharm(charm, owned.quantity);
                }}
                className="group relative flex flex-col text-left transition hover:-translate-y-1 focus:outline-none"
              >
                <TradingCard charm={charm} fallbackThumb={thumb} quantity={owned.quantity} />
                <span className="mt-1 self-center rounded-full border border-line bg-white/90 px-2 py-0.5 text-[10px] font-bold text-ink-muted opacity-90 group-hover:bg-accent group-hover:text-white group-hover:border-accent">
                  Xoay thẻ 3D
                </span>
              </button>
            );
          }

          return (
            <div key={charm.id} className="flex flex-col">
              <TradingCard charm={charm} locked fallbackThumb={thumb} />
              <span className="mt-1 self-center text-[10.5px] font-semibold text-ink-muted">
                Chưa mở khóa
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
