import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ArrowUpToLine,
  LayoutGrid,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { sound } from '../../shared/sound';
import { useGame } from '../../context/GameContext';
import { useToast } from '../../context/ToastContext';
import { TradingCard } from '../blindbox/TradingCard';
import { DecorateSticker } from './DecorateSticker';
import {
  BOARD_THEMES,
  CARD_FRAMES,
  STICKER_CATALOG,
  createDefaultBoard,
  loadDecorateBoard,
  saveDecorateBoard,
  type BoardThemeId,
  type CardFrameId,
  type DecorateBoardState,
  type PlacedCard,
  type PlacedSticker,
  type StickerKind,
} from './decorateTypes';

interface DecoratePageProps {
  onGoOpen: () => void;
}

type SelectedItem = { type: 'card' | 'sticker'; uid: string } | null;

function getBoardBackgroundStyle(theme: BoardThemeId): CSSProperties {
  if (theme === 'cork') {
    return {
      background:
        'radial-gradient(circle at 20% 15%, rgba(255,244,225,0.22), transparent 45%), repeating-radial-gradient(circle at 0 0, rgba(90,56,28,0.08) 0 1px, transparent 1px 10px), linear-gradient(145deg, #D9B48F, #BE9269)',
      borderColor: '#9A724F',
    };
  }
  if (theme === 'pastel') {
    return {
      background:
        'radial-gradient(circle at 12% 18%, rgba(255,255,255,0.75), transparent 40%), linear-gradient(160deg, #FFF5F7, #F9E9EE 55%, #F2EDE4)',
      borderColor: '#DFCFD4',
    };
  }
  if (theme === 'midnight') {
    return {
      background:
        'radial-gradient(circle at 50% 0%, rgba(245,196,67,0.16), transparent 55%), linear-gradient(165deg, #212836, #131720)',
      borderColor: '#3A4356',
    };
  }
  return {
    background:
      'linear-gradient(180deg, #F6ECDC 0%, #EAD9C1 32%, #DFC6A6 32.5%, #EFE0CC 35%, #E7D2B6 66%, #D7BC9A 66.5%, #ECDAC2 69%, #DFC5A4 100%)',
    borderColor: '#B99873',
  };
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function DecoratePage({ onGoOpen }: DecoratePageProps) {
  const { state, items, findItemById } = useGame();
  const { showToast } = useToast();

  const userId = state.user?.id || 'guest';
  const [board, setBoard] = useState<DecorateBoardState>(() => loadDecorateBoard(userId));
  const [selected, setSelected] = useState<SelectedItem>(null);
  const [trayTab, setTrayTab] = useState<'cards' | 'stickers'>('cards');
  const boardRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    type: 'card' | 'sticker';
    uid: string;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
  } | null>(null);

  // Tải lại bảng trang trí khi đổi tài khoản
  useEffect(() => {
    setBoard(loadDecorateBoard(userId));
    setSelected(null);
  }, [userId]);

  // Tự động lưu vào localStorage mỗi khi thay đổi
  useEffect(() => {
    saveDecorateBoard(userId, board);
  }, [userId, board]);

  const ownedItems = useMemo(
    () => items.filter((item) => Boolean(state.inventory[item.id]?.quantity)),
    [items, state.inventory]
  );

  const maxZ = useMemo(() => {
    const zs = [
      ...board.cards.map((c) => c.zIndex),
      ...board.stickers.map((s) => s.zIndex),
    ];
    return zs.length ? Math.max(...zs) : 1;
  }, [board.cards, board.stickers]);

  const selectedCard = useMemo(
    () =>
      selected?.type === 'card'
        ? board.cards.find((c) => c.uid === selected.uid) || null
        : null,
    [board.cards, selected]
  );

  const selectedSticker = useMemo(
    () =>
      selected?.type === 'sticker'
        ? board.stickers.find((s) => s.uid === selected.uid) || null
        : null,
    [board.stickers, selected]
  );

  const addCardToBoard = (charmId: string) => {
    sound.playTap();
    const uid = `c-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
    const idx = board.cards.length;
    const col = idx % 4;
    const row = Math.floor(idx / 4) % 2;
    const card: PlacedCard = {
      uid,
      charmId,
      x: 20 + col * 20 + ((idx % 2) * 2 - 1),
      y: row === 0 ? 32 : 70,
      rotation: (idx % 3 - 1) * 5,
      scale: 1,
      frame: idx % 3 === 0 ? 'tape' : idx % 3 === 1 ? 'polaroid' : 'holo',
      zIndex: maxZ + 1,
    };
    setBoard((prev) => ({ ...prev, cards: [...prev.cards, card] }));
    setSelected({ type: 'card', uid });
  };

  const addStickerToBoard = (kind: StickerKind) => {
    sound.playTap();
    const uid = `s-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
    const sticker: PlacedSticker = {
      uid,
      kind,
      x: 42 + Math.random() * 16,
      y: 38 + Math.random() * 18,
      rotation: Math.round((Math.random() - 0.5) * 24),
      scale: 1,
      zIndex: maxZ + 1,
    };
    setBoard((prev) => ({ ...prev, stickers: [...prev.stickers, sticker] }));
    setSelected({ type: 'sticker', uid });
  };

  const autoArrange = () => {
    sound.playTap();
    const source = ownedItems.slice(0, 8);
    if (!source.length) {
      showToast('Bạn chưa mở được thẻ nào. Vào Xé Túi để mở thẻ trước nhé!');
      return;
    }
    const frames: CardFrameId[] = ['tape', 'polaroid', 'gold', 'holo'];
    const arranged: PlacedCard[] = source.map((item, idx) => {
      const cols = Math.min(source.length, 4);
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const totalRows = Math.ceil(source.length / cols);
      const xStep = cols === 1 ? 0 : 66 / (cols - 1);
      const x = cols === 1 ? 50 : 17 + col * xStep;
      const y = totalRows === 1 ? 50 : row === 0 ? 30 : 72;
      return {
        uid: `c-auto-${item.id}-${idx}`,
        charmId: item.id,
        x,
        y,
        rotation: ((idx % 3) - 1) * 4,
        scale: cols >= 4 ? 0.94 : 1.04,
        frame: item.rarity === 'secret' ? 'gold' : item.rarity === 'epic' ? 'holo' : frames[idx % frames.length],
        zIndex: idx + 1,
      };
    });
    const bonusStickers: PlacedSticker[] = [
      { uid: `s-auto-1-${Date.now()}`, kind: 'crown', x: 17, y: 12, rotation: -10, scale: 0.95, zIndex: 20 },
      { uid: `s-auto-2-${Date.now()}`, kind: 'sparkle', x: 86, y: 14, rotation: 12, scale: 1.0, zIndex: 21 },
      { uid: `s-auto-3-${Date.now()}`, kind: 'heart', x: 88, y: 84, rotation: 14, scale: 0.9, zIndex: 22 },
    ];
    setBoard((prev) => ({ ...prev, cards: arranged, stickers: bonusStickers }));
    setSelected(null);
    showToast(`Đã tự sắp xếp ${arranged.length} thẻ đẹp mắt!`);
  };

  const handleClear = () => {
    if (!board.cards.length && !board.stickers.length) return;
    if (!window.confirm('Xóa toàn bộ thẻ và sticker khỏi bảng trang trí?')) return;
    sound.playTap();
    setBoard((prev) => ({ ...prev, cards: [], stickers: [] }));
    setSelected(null);
    showToast('Đã dọn sạch bảng trang trí.');
  };

  const handleSave = () => {
    saveDecorateBoard(userId, board);
    sound.playCoin();
    showToast('Đã lưu góc trang trí thẻ bài của bạn!');
  };

  const updateSelected = useCallback(
    (
      updater: (item: PlacedCard | PlacedSticker) => Partial<PlacedCard & PlacedSticker>
    ) => {
      if (!selected) return;
      setBoard((prev) => {
        if (selected.type === 'card') {
          return {
            ...prev,
            cards: prev.cards.map((c) =>
              c.uid === selected.uid ? { ...c, ...updater(c) } : c
            ),
          };
        }
        return {
          ...prev,
          stickers: prev.stickers.map((s) =>
            s.uid === selected.uid ? { ...s, ...updater(s) } : s
          ),
        };
      });
    },
    [selected]
  );

  const deleteSelected = () => {
    if (!selected) return;
    sound.playTap();
    setBoard((prev) => ({
      ...prev,
      cards: selected.type === 'card' ? prev.cards.filter((c) => c.uid !== selected.uid) : prev.cards,
      stickers:
        selected.type === 'sticker'
          ? prev.stickers.filter((s) => s.uid !== selected.uid)
          : prev.stickers,
    }));
    setSelected(null);
  };

  const startDrag = (
    e: ReactPointerEvent<HTMLDivElement>,
    type: 'card' | 'sticker',
    uid: string,
    x: number,
    y: number
  ) => {
    e.stopPropagation();
    setSelected({ type, uid });
    dragRef.current = {
      type,
      uid,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: x,
      startY: y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const moveDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const rect = boardRef.current?.getBoundingClientRect();
    if (!drag || !rect) return;
    const dxPct = ((e.clientX - drag.startClientX) / rect.width) * 100;
    const dyPct = ((e.clientY - drag.startClientY) / rect.height) * 100;
    const nx = clamp(drag.startX + dxPct, 6, 94);
    const ny = clamp(drag.startY + dyPct, 8, 92);

    setBoard((prev) => {
      if (drag.type === 'card') {
        return {
          ...prev,
          cards: prev.cards.map((c) => (c.uid === drag.uid ? { ...c, x: nx, y: ny } : c)),
        };
      }
      return {
        ...prev,
        stickers: prev.stickers.map((s) => (s.uid === drag.uid ? { ...s, x: nx, y: ny } : s)),
      };
    });
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    dragRef.current = null;
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* Thanh công cụ phía trên */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-sm">
        <div className="flex flex-1 min-w-[220px] flex-col gap-1">
          <input
            type="text"
            value={board.title}
            maxLength={48}
            onChange={(e) => setBoard((prev) => ({ ...prev, title: e.target.value }))}
            aria-label="Tiêu đề góc trang trí"
            className="rounded-lg border border-transparent bg-transparent px-1.5 py-0.5 text-lg font-extrabold text-ink outline-none focus:border-line-strong focus:bg-surface-soft"
          />
          <div className="flex flex-wrap items-center gap-1.5 px-1.5">
            {BOARD_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  sound.playTap();
                  setBoard((prev) => ({ ...prev, theme: t.id }));
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-bold transition ${
                  board.theme === t.id
                    ? 'border-ink bg-surface-soft text-ink shadow-sm'
                    : 'border-line bg-surface text-ink-muted hover:bg-cream'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border"
                  style={{ background: t.swatch, borderColor: t.border }}
                />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={autoArrange}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#ead08a] bg-gold-soft px-3 py-2 text-xs font-bold text-[#6b4704] hover:bg-[#fae8b7]"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Tự sắp xếp đẹp
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 py-2 text-xs font-bold text-ink hover:bg-surface-soft"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Dọn bảng
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-white hover:bg-accent-hover"
          >
            <Save className="h-3.5 w-3.5" />
            Lưu góc trang trí
          </button>
        </div>
      </div>

      {/* Khu vực chính: Bảng trang trí + Kho thẻ/sticker */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_310px]">
        <div className="flex flex-col gap-2.5">
          <div
            ref={boardRef}
            onClick={() => setSelected(null)}
            style={getBoardBackgroundStyle(board.theme)}
            className="relative h-[500px] w-full overflow-hidden rounded-[24px] border-4 shadow-[inset_0_4px_20px_rgba(30,20,12,0.12),0_10px_28px_rgba(42,31,22,0.09)] sm:h-[560px]"
          >
            {/* Tiêu đề trang trí in trên bảng */}
            <div className="pointer-events-none absolute inset-x-4 top-3 z-0 text-center">
              <span
                className={`inline-block rounded-full px-4 py-1 text-xs font-extrabold tracking-wide shadow-sm ${
                  board.theme === 'midnight'
                    ? 'bg-white/10 text-[#FFE596] backdrop-blur'
                    : 'bg-white/80 text-ink backdrop-blur'
                }`}
              >
                {board.title || createDefaultBoard().title}
              </span>
            </div>

            {/* Trạng thái bảng trống */}
            {board.cards.length === 0 && board.stickers.length === 0 && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center p-6 text-center">
                <div
                  className={`max-w-[300px] rounded-2xl border border-dashed px-5 py-4 text-sm font-semibold ${
                    board.theme === 'midnight'
                      ? 'border-white/25 bg-black/25 text-white/80'
                      : 'border-ink/25 bg-white/75 text-ink-muted'
                  }`}
                >
                  Bấm vào thẻ đã mở hoặc sticker bên phải để đặt lên bảng, sau đó kéo thả tự do nhé!
                </div>
              </div>
            )}

            {/* Các thẻ bài trên bảng */}
            {board.cards.map((placed) => {
              const charm = findItemById(placed.charmId);
              if (!charm) return null;
              const isSelected = selected?.type === 'card' && selected.uid === placed.uid;

              return (
                <div
                  key={placed.uid}
                  role="button"
                  tabIndex={0}
                  onPointerDown={(e) => startDrag(e, 'card', placed.uid, placed.x, placed.y)}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    left: `${placed.x}%`,
                    top: `${placed.y}%`,
                    zIndex: placed.zIndex,
                    transform: `translate(-50%, -50%) rotate(${placed.rotation}deg) scale(${placed.scale})`,
                  }}
                  className={`absolute cursor-grab touch-none select-none active:cursor-grabbing ${
                    isSelected ? 'ring-2 ring-accent ring-offset-2 rounded-[14px]' : ''
                  }`}
                >
                  {/* Khung trang trí */}
                  <div
                    className={`relative ${
                      placed.frame === 'polaroid'
                        ? 'rounded-[10px] bg-white p-2 pb-6 shadow-xl'
                        : placed.frame === 'gold'
                          ? 'rounded-[15px] bg-gradient-to-br from-[#FFF4C2] via-[#EAB938] to-[#B87E0F] p-1.5 shadow-xl'
                          : placed.frame === 'holo'
                            ? 'rounded-[15px] bg-gradient-to-tr from-[#C7F2FF]/80 via-white/90 to-[#FFD3EB]/85 p-1.5 shadow-xl ring-1 ring-white/90'
                            : ''
                    }`}
                  >
                    {/* Miếng băng dính washi cho khung tape */}
                    {placed.frame === 'tape' && (
                      <>
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -left-3 -top-2 z-30 h-5 w-12 -rotate-[22deg] rounded-[2px] bg-[#FAD6B8]/90 shadow-sm border border-white/60"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -right-3 -top-2 z-30 h-5 w-12 rotate-[20deg] rounded-[2px] bg-[#F7BAC9]/85 shadow-sm border border-white/60"
                        />
                      </>
                    )}

                    {/* Đinh ghim vàng cho khung gold */}
                    {placed.frame === 'gold' && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1/2 -top-2 z-30 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-[#FFF8DC] bg-[#D99B1E] shadow-md"
                      />
                    )}

                    <TradingCard charm={charm} size="sm" showSeries={false} />

                    {placed.frame === 'polaroid' && (
                      <span className="absolute inset-x-1 bottom-1 truncate text-center text-[9.5px] font-bold text-ink-muted">
                        {charm.name}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Các sticker trên bảng */}
            {board.stickers.map((st) => {
              const isSelected = selected?.type === 'sticker' && selected.uid === st.uid;
              return (
                <div
                  key={st.uid}
                  role="button"
                  tabIndex={0}
                  onPointerDown={(e) => startDrag(e, 'sticker', st.uid, st.x, st.y)}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    left: `${st.x}%`,
                    top: `${st.y}%`,
                    zIndex: st.zIndex,
                    transform: `translate(-50%, -50%) rotate(${st.rotation}deg) scale(${st.scale})`,
                  }}
                  className={`absolute cursor-grab touch-none select-none active:cursor-grabbing ${
                    isSelected ? 'rounded-xl ring-2 ring-accent ring-offset-2' : ''
                  }`}
                >
                  <DecorateSticker
                    kind={st.kind}
                    className={st.kind === 'tape' ? 'h-8 w-20' : st.kind === 'vip' ? 'h-10 w-18' : 'h-12 w-12'}
                  />
                </div>
              );
            })}
          </div>

          {/* Thanh chỉnh nhanh khi chọn 1 thẻ hoặc sticker */}
          {(selectedCard || selectedSticker) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2.5 shadow-sm">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateSelected((it) => ({ rotation: it.rotation - 15 }))}
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-soft px-2.5 py-1.5 text-xs font-bold text-ink hover:bg-[#ebe2d4]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  -15°
                </button>
                <button
                  type="button"
                  onClick={() => updateSelected((it) => ({ rotation: it.rotation + 15 }))}
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-soft px-2.5 py-1.5 text-xs font-bold text-ink hover:bg-[#ebe2d4]"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  +15°
                </button>
                <button
                  type="button"
                  onClick={() => updateSelected((it) => ({ scale: clamp(it.scale - 0.12, 0.7, 1.45) }))}
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-soft px-2 py-1.5 text-xs font-bold text-ink hover:bg-[#ebe2d4]"
                  aria-label="Thu nhỏ"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateSelected((it) => ({ scale: clamp(it.scale + 0.12, 0.7, 1.45) }))}
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-soft px-2 py-1.5 text-xs font-bold text-ink hover:bg-[#ebe2d4]"
                  aria-label="Phóng to"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateSelected(() => ({ zIndex: maxZ + 1 }))}
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-soft px-2.5 py-1.5 text-xs font-bold text-ink hover:bg-[#ebe2d4]"
                >
                  <ArrowUpToLine className="h-3.5 w-3.5" />
                  Lên trên
                </button>
              </div>

              {selectedCard && (
                <div className="flex flex-wrap items-center gap-1">
                  {CARD_FRAMES.map((fr) => (
                    <button
                      key={fr.id}
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        updateSelected(() => ({ frame: fr.id }));
                      }}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                        selectedCard.frame === fr.id
                          ? 'border-ink bg-ink text-white'
                          : 'border-line bg-surface text-ink-muted hover:bg-surface-soft'
                      }`}
                    >
                      {fr.label}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={deleteSelected}
                className="inline-flex items-center gap-1 rounded-lg border border-[#f2bcbc] bg-[#fdecec] px-2.5 py-1.5 text-xs font-bold text-[#962626] hover:bg-[#fad6d6]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Xóa
              </button>
            </div>
          )}
        </div>

        {/* Cột phải: Kho thẻ đã mở & Sticker */}
        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-sm">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-surface-soft p-1">
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setTrayTab('cards');
              }}
              className={`rounded-lg py-2 text-xs font-bold ${
                trayTab === 'cards' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
              }`}
            >
              Thẻ đã mở ({ownedItems.length})
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playTap();
                setTrayTab('stickers');
              }}
              className={`rounded-lg py-2 text-xs font-bold ${
                trayTab === 'stickers' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
              }`}
            >
              Sticker ({STICKER_CATALOG.length})
            </button>
          </div>

          {trayTab === 'cards' ? (
            ownedItems.length === 0 ? (
              <div className="flex flex-col items-center gap-2.5 rounded-xl border border-dashed border-line-strong bg-cream/60 p-5 text-center">
                <p className="text-xs font-semibold text-ink-muted">
                  Bạn chưa mở được thẻ nào để trang trí.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    sound.playTap();
                    onGoOpen();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-white hover:bg-accent-hover"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Xé Túi Ngay
                </button>
              </div>
            ) : (
              <div className="grid max-h-[480px] grid-cols-2 gap-2.5 overflow-y-auto pr-1">
                {ownedItems.map((charm) => (
                  <button
                    key={charm.id}
                    type="button"
                    onClick={() => addCardToBoard(charm.id)}
                    className="group flex flex-col items-center gap-1 rounded-xl border border-line bg-cream/40 p-1.5 transition hover:border-accent hover:bg-surface-soft"
                  >
                    <TradingCard
                      charm={charm}
                      quantity={state.inventory[charm.id]?.quantity}
                      showSeries={false}
                    />
                    <span className="text-[10px] font-bold text-ink-muted group-hover:text-accent">
                      + Đặt lên bảng
                    </span>
                  </button>
                ))}
              </div>
            )
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {STICKER_CATALOG.map((st) => (
                <button
                  key={st.kind}
                  type="button"
                  onClick={() => addStickerToBoard(st.kind)}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-line bg-cream/50 p-3 transition hover:border-accent hover:bg-surface-soft"
                >
                  <DecorateSticker
                    kind={st.kind}
                    className={st.kind === 'tape' ? 'h-7 w-16' : st.kind === 'vip' ? 'h-9 w-16' : 'h-11 w-11'}
                  />
                  <span className="text-[11px] font-bold text-ink">{st.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

