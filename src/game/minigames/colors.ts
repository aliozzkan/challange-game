// Mini Oyunların ortak renkleri: koyu zemin üstünde açık şekiller. Online ekranların "Kartuş Kutusu" paleti ayrı
// (`src/game/ui/palette.ts`).

/** Mini Oyun ekranının zemini. */
export const SCREEN_BG = 0x1b1f2a;
/** Nötr kutu rengi. */
export const BOX = 0x3a4152;
/** Doğru / tamamlandı (kutu). */
export const GREEN = 0x2e7d4f;
/** Doğru / tamamlandı (yazı ve küçük işaret). */
export const DONE = 0x6bd36b;
/** Vurgu. */
export const YELLOW = 0xffd166;
/** Henüz sırası gelmemiş öğe. */
export const PENDING = 0x8a93a6;
/** Tuş ipucu yazısı. */
export const HINT = 0xaabbcc;
/** Engel, hedef. */
export const RED = 0xe57373;
/** İkinci tür engel. */
export const BLUE = 0x64b5f6;
export const WHITE = 0xffffff;
/** Renk ayırt ettiren oyunların (Stroop, Renk Kapısı) dört rengi. */
export const PAINTS = { red: 0xe53935, blue: 0x1e88e5, green: 0x43a047, yellow: 0xfdd835 } as const;
