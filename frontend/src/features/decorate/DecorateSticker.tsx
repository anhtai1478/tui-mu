import type { StickerKind } from './decorateTypes';

interface DecorateStickerProps {
  kind: StickerKind;
  className?: string;
}

export function DecorateSticker({ kind, className = 'h-12 w-12' }: DecorateStickerProps) {
  switch (kind) {
    case 'star':
      return (
        <svg viewBox="0 0 64 64" className={`drop-shadow-md ${className}`} aria-hidden="true">
          <path
            d="M32 4l8.3 17.6 19.3 2.5-14.2 13.4 3.6 19.1L32 47.4 15 56.6l3.6-19.1L4.4 24.1l19.3-2.5z"
            fill="#F7C948"
            stroke="#FFF9E6"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="24" r="3" fill="#FFFDF2" opacity="0.85" />
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="0 0 64 64" className={`drop-shadow-md ${className}`} aria-hidden="true">
          <path
            d="M32 56S8 40.4 8 22.8C8 14.4 14.5 8 22.2 8c4.4 0 8.2 2.2 9.8 5.6C33.6 10.2 37.4 8 41.8 8 49.5 8 56 14.4 56 22.8 56 40.4 32 56 32 56z"
            fill="#EE6D8E"
            stroke="#FFF5F8"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M17 20c0-3.5 2.5-6 6-6"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.75"
          />
        </svg>
      );
    case 'crown':
      return (
        <svg viewBox="0 0 64 64" className={`drop-shadow-md ${className}`} aria-hidden="true">
          <path
            d="M8 46L12 18l14 14 6-18 6 18 14-14 4 28z"
            fill="#F5C03D"
            stroke="#FFF8E2"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <rect x="8" y="46" width="48" height="8" rx="3" fill="#D99B1E" stroke="#FFF8E2" strokeWidth="2.5" />
          <circle cx="32" cy="14" r="3.5" fill="#E85A78" />
          <circle cx="12" cy="17" r="2.8" fill="#5FA8D3" />
          <circle cx="52" cy="17" r="2.8" fill="#5FA8D3" />
        </svg>
      );
    case 'sparkle':
      return (
        <svg viewBox="0 0 64 64" className={`drop-shadow-sm ${className}`} aria-hidden="true">
          <path
            d="M32 6l5.5 18.5L56 30l-18.5 5.5L32 54l-5.5-18.5L8 30l18.5-5.5z"
            fill="#FFE27A"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M50 8l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#FF9FC0" />
        </svg>
      );
    case 'bow':
      return (
        <svg viewBox="0 0 64 64" className={`drop-shadow-md ${className}`} aria-hidden="true">
          <path
            d="M32 30C22 14 6 16 8 28c1.5 9 14 8 24 4zM32 30c10-16 26-14 24-2-1.5 9-14 8-24 4z"
            fill="#F289A8"
            stroke="#FFF5F8"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M28 34l-8 20 8-5 4 5M36 34l8 20-8-5-4 5" fill="#E26B90" />
          <circle cx="32" cy="31" r="6" fill="#FFD1E0" stroke="#FFF5F8" strokeWidth="2.5" />
        </svg>
      );
    case 'sakura':
      return (
        <svg viewBox="0 0 64 64" className={`drop-shadow-sm ${className}`} aria-hidden="true">
          {[0, 72, 144, 216, 288].map((deg) => (
            <path
              key={deg}
              d="M32 32C24 22 24 10 32 6c8 4 8 16 0 26z"
              transform={`rotate(${deg} 32 32)`}
              fill="#F8BBD0"
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
          ))}
          <circle cx="32" cy="32" r="5.5" fill="#F5C443" />
        </svg>
      );
    case 'tape':
      return (
        <svg viewBox="0 0 96 34" className={`drop-shadow-sm ${className}`} aria-hidden="true">
          <path
            d="M4 4L92 2L88 30L0 32Z"
            fill="#FAD6B8"
            fillOpacity="0.88"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
          <path
            d="M16 4l-4 28M34 3l-4 28M52 3l-4 28M70 2l-4 28"
            stroke="#E58D6E"
            strokeWidth="4"
            opacity="0.45"
          />
        </svg>
      );
    case 'vip':
      return (
        <svg viewBox="0 0 76 42" className={`drop-shadow-md ${className}`} aria-hidden="true">
          <rect
            x="3"
            y="3"
            width="70"
            height="36"
            rx="12"
            fill="#1E1A17"
            stroke="#F5C443"
            strokeWidth="3.5"
          />
          <text
            x="38"
            y="27"
            textAnchor="middle"
            fontSize="18"
            fontWeight="800"
            fill="#FFE173"
            fontFamily="system-ui, sans-serif"
          >
            VIP ★
          </text>
        </svg>
      );
  }
}

