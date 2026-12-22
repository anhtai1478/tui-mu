import type { Charm } from '../../types';
import { RARITY_META } from './catalog';

interface TradingCardProps {
  charm: Charm;
  locked?: boolean;
  fallbackThumb?: string;
  quantity?: number;
  size?: 'sm' | 'md' | 'lg';
  showSeries?: boolean;
  className?: string;
}

const FRAME_STYLE: Record<
  Charm['rarity'],
  { border: string; outerBg: string; badgeBg: string; badgeText: string; tag: string }
> = {
  common: {
    border: '#D5CBBF',
    outerBg: 'linear-gradient(155deg, #F6F1EA 0%, #E7DDD0 100%)',
    badgeBg: '#EEF2EC',
    badgeText: '#4F5C4D',
    tag: 'C',
  },
  rare: {
    border: '#5FA8D3',
    outerBg: 'linear-gradient(155deg, #E6F4FC 0%, #B4DBF0 100%)',
    badgeBg: '#EAF3F8',
    badgeText: '#1F5E80',
    tag: 'R',
  },
  epic: {
    border: '#D97BA5',
    outerBg: 'linear-gradient(155deg, #FCEAF2 0%, #F0B6D0 50%, #D9E5FF 100%)',
    badgeBg: '#F9ECF2',
    badgeText: '#963262',
    tag: 'SSR',
  },
  secret: {
    border: '#E5AE2C',
    outerBg: 'linear-gradient(145deg, #FFF7D6 0%, #F7D469 45%, #FFE8B5 72%, #F2B642 100%)',
    badgeBg: '#FDF3D2',
    badgeText: '#7A4F04',
    tag: 'SR',
  },
};

export function TradingCard({
  charm,
  locked = false,
  fallbackThumb,
  quantity,
  size = 'md',
  showSeries = true,
  className = '',
}: TradingCardProps) {
  const frame = FRAME_STYLE[charm.rarity];
  const meta = RARITY_META[charm.rarity];
  const imgSrc = charm.imageUrl || fallbackThumb;
  const isAnimeArt = Boolean(charm.imageUrl);

  const dims =
    size === 'sm'
      ? 'w-[104px] h-[146px] p-1 rounded-[12px]'
      : size === 'lg'
        ? 'w-[216px] h-[302px] p-2 rounded-[20px]'
        : 'w-full aspect-[5/7] p-1.5 rounded-[14px]';

  if (locked) {
    return (
      <div
        className={`relative flex flex-col overflow-hidden border-2 border-dashed border-[#c9bfb2] bg-[#ece5da] ${dims} ${className}`}
      >
        <div className="relative flex-1 overflow-hidden rounded-[9px] bg-[#dfd6c8]">
          {imgSrc ? (
            <img
              src={imgSrc}
              alt="Thẻ chưa mở khóa"
              loading="lazy"
              className="h-full w-full object-cover object-top opacity-20 brightness-0"
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-3xl font-extrabold text-[#9b8f82]">
              ?
            </div>
          )}
          <span
            aria-hidden="true"
            className="absolute inset-0 grid place-items-center text-2xl font-extrabold text-ink-muted/80"
          >
            ?
          </span>
        </div>
        <div className="mt-1.5 h-3 w-3/4 self-center rounded-full bg-[#d4cabd]" />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col overflow-hidden border-2 shadow-[0_6px_16px_rgba(32,22,16,0.12)] ${dims} ${className}`}
      style={{ background: frame.outerBg, borderColor: frame.border }}
    >
      {/* Dải ánh kim chéo cho thẻ Siêu Hiếm & Secret */}
      {(charm.rarity === 'epic' || charm.rarity === 'secret') && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20"
          style={{
            background:
              charm.rarity === 'secret'
                ? 'linear-gradient(125deg, rgba(255,255,255,0) 20%, rgba(255,250,210,0.48) 44%, rgba(255,255,255,0) 62%)'
                : 'linear-gradient(125deg, rgba(255,255,255,0) 24%, rgba(255,255,255,0.34) 48%, rgba(255,255,255,0) 68%)',
          }}
        />
      )}

      {/* Khung ảnh nhân vật */}
      <div
        className="relative flex-1 overflow-hidden rounded-[9px] border border-white/75"
        style={{ background: isAnimeArt ? '#1E1A17' : meta.bg }}
      >
        {/* Nhãn độ hiếm */}
        <span
          className="absolute left-1.5 top-1.5 z-10 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold leading-none shadow-sm"
          style={{ background: frame.badgeBg, color: frame.badgeText }}
        >
          {frame.tag}
        </span>

        {/* Số lượng sở hữu */}
        {quantity !== undefined && quantity > 0 && (
          <span className="absolute right-1.5 top-1.5 z-10 rounded-full bg-black/70 px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-white backdrop-blur-sm">
            x{quantity}
          </span>
        )}

        {imgSrc ? (
          <img
            src={imgSrc}
            alt={charm.name}
            loading="lazy"
            className={`h-full w-full ${isAnimeArt ? 'object-cover object-top' : 'object-contain p-2'}`}
          />
        ) : (
          <div className="grid h-full w-full place-items-center">
            <span
              className="h-12 w-12 rounded-full"
              style={{ background: charm.primary }}
            />
          </div>
        )}
      </div>

      {/* Thanh tên dưới chân thẻ */}
      <div className="mt-1 flex flex-col items-center rounded-[7px] bg-white/92 px-1 py-1 text-center backdrop-blur-sm">
        <div
          className={`w-full truncate font-extrabold leading-tight text-ink ${
            size === 'lg' ? 'text-sm' : size === 'sm' ? 'text-[9.5px]' : 'text-[10.5px]'
          }`}
        >
          {charm.name}
        </div>
        {showSeries && size !== 'sm' && (
          <div
            className={`font-bold leading-tight ${size === 'lg' ? 'text-[11px] mt-0.5' : 'text-[9px]'}`}
            style={{ color: frame.badgeText }}
          >
            {charm.series} · {meta.label}
          </div>
        )}
      </div>
    </div>
  );
}

