import { useCallback, useEffect, useRef, useState } from 'react';
import { sound } from '../../shared/sound';

interface HandTearOverlayProps {
  disabled?: boolean;
  progress: number;
  bagCost: number;
  onProgress: (value: number) => void;
  onComplete: () => void;
}

export function HandTearOverlay({
  disabled,
  progress,
  bagCost,
  onProgress,
  onComplete,
}: HandTearOverlayProps) {
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const lastRustleRef = useRef(0);
  const [dragging, setDragging] = useState(false);

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const zone = zoneRef.current;
      if (!zone) return 0;
      const rect = zone.getBoundingClientRect();
      const raw = (clientX - rect.left - 36) / Math.max(1, rect.width - 72);
      const next = Math.max(0, Math.min(1, raw));
      onProgress(next);

      const now = performance.now();
      if (next > 0.06 && now - lastRustleRef.current > 100) {
        lastRustleRef.current = now;
        sound.playRustle();
      }
      return next;
    },
    [onProgress]
  );

  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      if (!draggingRef.current || disabled) return;
      const p = updateFromClientX(e.clientX);
      if (p >= 0.82) {
        draggingRef.current = false;
        setDragging(false);
        onComplete();
      }
    };
    const handleEnd = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      setDragging(false);
      if (!disabled) onProgress(0);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  }, [disabled, onComplete, onProgress, updateFromClientX]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (disabled) return;
    e.stopPropagation();
    draggingRef.current = true;
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const tearPercent = Math.round(progress * 100);

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-start pt-[56px] sm:pt-[68px] lg:pt-[84px]">
      {/* Vùng kéo xé ngay mép trên miệng túi 3D */}
      <div
        ref={zoneRef}
        onPointerDown={handlePointerDown}
        role="slider"
        aria-label="Kéo bàn tay sang phải để xé miệng túi mù"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={tearPercent}
        tabIndex={0}
        className="pointer-events-auto relative h-[78px] w-[250px] cursor-grab touch-none select-none active:cursor-grabbing sm:w-[290px]"
      >
        {/* Đường răng cưa xé rách miệng túi */}
        <svg
          viewBox="0 0 280 28"
          className="pointer-events-none absolute inset-x-0 top-[24px] h-7 w-full overflow-visible"
        >
          <path
            d="M 10 14 L 26 8 L 42 18 L 60 9 L 78 19 L 96 8 L 114 18 L 132 9 L 150 18 L 168 8 L 186 19 L 204 9 L 222 18 L 240 8 L 258 17 L 270 12"
            fill="none"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="3"
            strokeDasharray="6 6"
            strokeLinecap="round"
          />
          {progress > 0.01 && (
            <path
              d="M 10 14 L 26 8 L 42 18 L 60 9 L 78 19 L 96 8 L 114 18 L 132 9 L 150 18 L 168 8 L 186 19 L 204 9 L 222 18 L 240 8 L 258 17 L 270 12"
              fill="none"
              stroke="#FFE066"
              strokeWidth="4.5"
              strokeLinecap="round"
              pathLength={100}
              style={{
                strokeDasharray: 100,
                strokeDashoffset: Math.max(0, 100 - tearPercent),
                filter: 'drop-shadow(0 0 6px rgba(255, 210, 60, 0.9))',
              }}
            />
          )}
        </svg>

        {/* Bàn tay trái giữ chặt mép túi */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[-18px] top-[14px] drop-shadow-md transition-transform"
          style={{
            transform: `rotate(${-8 - progress * 8}deg) translateY(${progress * 4}px)`,
          }}
        >
          <svg width="56" height="56" viewBox="0 0 64 64" fill="none">
            <path
              d="M12 36 C10 26, 16 18, 22 18 C25 18, 27 21, 27 26 L27 16 C27 11, 33 11, 33 16 L33 25 C33 20, 39 20, 39 25 L39 30 C39 26, 44 26, 44 31 L44 39 C44 48, 37 54, 27 54 C17 54, 13 46, 12 36 Z"
              fill="#FBD1B7"
              stroke="#6B442E"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M27 26 C32 26, 38 30, 39 35"
              stroke="#6B442E"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <rect x="6" y="42" width="22" height="12" rx="5" fill="#E05A3E" stroke="#6B442E" strokeWidth="2.5" />
          </svg>
        </div>

        {/* Bàn tay phải kẹp mép túi kéo sang phải để xé */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-[6px] drop-shadow-lg ${
            !dragging && progress < 0.03 ? 'animate-hand-nudge' : ''
          }`}
          style={{
            left: `calc(${Math.min(82, Math.max(12, progress * 78 + 12))}% - 22px)`,
            transform: dragging
              ? `rotate(${6 + progress * 16}deg) scale(1.06) translateY(${-progress * 6}px)`
              : undefined,
          }}
        >
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
            {/* Ngón cái + ngón trỏ đang kẹp mép giấy */}
            <path
              d="M42 18 C42 12, 34 12, 34 18 L34 30 C30 27, 22 28, 19 32 C17 35, 20 39, 26 39 L34 39 L36 47 C38 53, 45 56, 51 54 C57 52, 59 45, 58 37 L55 24 C54 19, 48 18, 46 23 L46 20 C46 15, 42 14, 42 18 Z"
              fill="#FBD1B7"
              stroke="#6B442E"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M34 30 C38 30, 41 33, 41 37"
              stroke="#6B442E"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx="22" cy="34" r="3" fill="#FFF2E8" stroke="#6B442E" strokeWidth="1.8" />
            <rect x="44" y="42" width="18" height="12" rx="5" fill="#2D6F91" stroke="#1E3F52" strokeWidth="2.5" />
          </svg>
        </div>

        {/* Nhãn gợi ý nhỏ ngay dưới bàn tay */}
        <div className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-white/95 px-3 py-1 text-[11.5px] font-extrabold text-ink shadow-sm">
          {progress > 0.05
            ? `Đang xé túi... ${tearPercent}%`
            : `Nắm bàn tay kéo sang phải • ${bagCost} xu`}
        </div>
      </div>
    </div>
  );
}

