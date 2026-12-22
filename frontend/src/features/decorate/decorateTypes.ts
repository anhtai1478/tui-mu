export type BoardThemeId = 'cork' | 'shelf' | 'pastel' | 'midnight';
export type CardFrameId = 'none' | 'tape' | 'polaroid' | 'gold' | 'holo';
export type StickerKind = 'star' | 'heart' | 'crown' | 'sparkle' | 'bow' | 'sakura' | 'tape' | 'vip';

export interface PlacedCard {
  uid: string;
  charmId: string;
  x: number; // % (5..95)
  y: number; // % (5..95)
  rotation: number; // deg
  scale: number; // 0.7..1.45
  frame: CardFrameId;
  zIndex: number;
}

export interface PlacedSticker {
  uid: string;
  kind: StickerKind;
  x: number;
  y: number;
  rotation: number;
  scale: number;
  zIndex: number;
}

export interface DecorateBoardState {
  title: string;
  theme: BoardThemeId;
  cards: PlacedCard[];
  stickers: PlacedSticker[];
}

export interface BoardThemeOption {
  id: BoardThemeId;
  label: string;
  swatch: string;
  border: string;
}

export const BOARD_THEMES: BoardThemeOption[] = [
  {
    id: 'cork',
    label: 'Bảng Ghim Gỗ',
    swatch: 'linear-gradient(145deg, #D9B48F, #BA8E66)',
    border: '#9A724F',
  },
  {
    id: 'shelf',
    label: 'Kệ Gỗ Ấm',
    swatch: 'linear-gradient(180deg, #F3E6D3, #E3CCB0)',
    border: '#B99873',
  },
  {
    id: 'pastel',
    label: 'Tường Kem Pastel',
    swatch: 'linear-gradient(160deg, #FFF5F7, #F9E9EE 55%, #F2EDE4)',
    border: '#DFCFD4',
  },
  {
    id: 'midnight',
    label: 'Tủ Kính Đêm',
    swatch: 'linear-gradient(160deg, #1E2430, #131820)',
    border: '#384152',
  },
];

export const CARD_FRAMES: Array<{ id: CardFrameId; label: string }> = [
  { id: 'none', label: 'Gốc' },
  { id: 'tape', label: 'Washi Tape' },
  { id: 'polaroid', label: 'Polaroid' },
  { id: 'gold', label: 'Hoàng Kim' },
  { id: 'holo', label: 'Top-Loader' },
];

export const STICKER_CATALOG: Array<{ kind: StickerKind; label: string }> = [
  { kind: 'star', label: 'Sao vàng' },
  { kind: 'heart', label: 'Tim hồng' },
  { kind: 'crown', label: 'Vương miện' },
  { kind: 'sparkle', label: 'Lấp lánh' },
  { kind: 'bow', label: 'Nơ ruy-băng' },
  { kind: 'sakura', label: 'Hoa anh đào' },
  { kind: 'tape', label: 'Băng dính' },
  { kind: 'vip', label: 'Huy hiệu VIP' },
];

export function getDecorateStorageKey(userId?: string | null): string {
  return `tuimu_decorate_v1_${userId || 'guest'}`;
}

export function createDefaultBoard(): DecorateBoardState {
  return {
    title: 'Góc trưng bày thẻ của mình',
    theme: 'shelf',
    cards: [],
    stickers: [],
  };
}

export function loadDecorateBoard(userId?: string | null): DecorateBoardState {
  try {
    const raw = localStorage.getItem(getDecorateStorageKey(userId));
    if (!raw) return createDefaultBoard();
    const parsed = JSON.parse(raw) as Partial<DecorateBoardState>;
    const validTheme: BoardThemeId =
      parsed.theme === 'cork' ||
      parsed.theme === 'shelf' ||
      parsed.theme === 'pastel' ||
      parsed.theme === 'midnight'
        ? parsed.theme
        : 'shelf';
    return {
      title: typeof parsed.title === 'string' ? parsed.title : 'Góc trưng bày thẻ của mình',
      theme: validTheme,
      cards: Array.isArray(parsed.cards) ? parsed.cards : [],
      stickers: Array.isArray(parsed.stickers) ? parsed.stickers : [],
    };
  } catch {
    return createDefaultBoard();
  }
}

export function saveDecorateBoard(userId: string | null | undefined, board: DecorateBoardState): void {
  try {
    localStorage.setItem(getDecorateStorageKey(userId), JSON.stringify(board));
  } catch {
    // ignore storage quota errors
  }
}

