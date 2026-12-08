// Maç ekranının sabit düzeni ve yarış panosunun ölçüleri. Çizimi aşama görünümleri yapar. Ağ ya da ekran kodu yok
// (ADR 0001).

import { MARGIN, WIDTH } from '../screen.ts';

export const AREA_X = 320; // sağ alan: aşamaya göre değişen içerik
export const AREA_W = WIDTH - AREA_X - MARGIN;
export const AREA_MID = AREA_X + AREA_W / 2;
export const BAND_Y = 16; // sağ üstteki bant
export const BAND_H = 64;
export const BOARD = { x: 20, y: 100, w: 270, rowHeight: 78 }; // Skor Tablosu, bütün aşamalarda burada
export const BAR_Y = 664; // Tur arasında yarışa kalan süre çubuğu
const BAND_GAP = 16;
export const FEED_TOP = BAND_Y + BAND_H + BAND_GAP; // Canlı Yayın penceresinin üstü (yarış sırasında, bandın altında)

const ABOVE_REACTION_BAR = 676;
const FEED_GAP = 14; // pencere ile Takım sütunları arası
const COLUMN_GAP = 14;
const COLUMN_HEAD = 46; // sütunun üstündeki Takım adı şeridi
const FINISH_GAP = 12; // bitiş çizgisi ile son Etap arası
const MAX_CELL = 104;
const RACE_TOP = 108; // Canlı Yayın yokken sütunların en yüksek yeri: bandın biraz altı

// Etap hücresinde Mini Oyunun adı Oyuncu adından küçük yazılır: aynı genişliğe bu kadar fazla harf sığar.
export const GAME_NAME_EXTRA_CHARS = 2;

export type Area = { x: number; y: number; w: number; h: number };

/**
 * Yarış panosu: Takım sütunları aşağıdan yukarı tırmanır (1. Etap altta, bitiş üstte). cell: bir Etabın yüksekliği;
 * top, height: sütunların üstü ve yüksekliği; feedArea: sütunların üstünde Canlı Yayın penceresine kalan alan.
 */
export type RacingLayout = {
    columnWidth: number;
    head: number;
    cell: number;
    top: number;
    height: number;
    feedArea: Area;
    /** Takım sütununun (0'dan) solu. */
    columnX(column: number): number;
    /** Etabın (0'dan) dikey ortası. */
    legY(leg: number): number;
};

/**
 * @param feedSpace Sütunların üstünde Canlı Yayın için ayrılacak en az yükseklik (0: yer ayrılmaz). Hücreler yalnızca
 *   bu yer kalmıyorsa kısalır.
 */
export function racingLayout({
    teams,
    legs,
    feedSpace
}: {
    teams: number;
    legs: number;
    feedSpace: number;
}): RacingLayout {
    const bottom = ABOVE_REACTION_BAR;
    const columnWidth = (AREA_W - COLUMN_GAP * (teams - 1)) / teams;
    const fixed = COLUMN_HEAD + FINISH_GAP;
    let cell = Math.min(MAX_CELL, (bottom - RACE_TOP - fixed) / legs);
    if (feedSpace > 0) cell = Math.min(cell, (bottom - FEED_TOP - feedSpace - FEED_GAP - fixed) / legs);
    const height = fixed + cell * legs;
    const top = bottom - height;
    const lastLeg = legs - 1;
    return {
        columnWidth,
        head: COLUMN_HEAD,
        cell,
        top,
        height,
        feedArea: { x: AREA_X, y: FEED_TOP, w: AREA_W, h: top - FEED_GAP - FEED_TOP },
        columnX: column => AREA_X + column * (columnWidth + COLUMN_GAP),
        legY: leg => top + fixed + (lastLeg - leg) * cell + cell / 2
    };
}
