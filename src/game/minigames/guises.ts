// Kılıklar (GLOSSARY: Kılık; ADR 0004). Phaser'sız: dokuyu MiniGame.guise(), seçim sayfasını tools/guise-sheet.ts üretir.

import { AVATARS, PIXEL_BASE, type PixelArt } from '../online/avatars.ts';
import type { AvatarIndex } from '../online/domain.ts';

/** Avatarın harfleriyle çizilmiş satırlar ('.' boş); renkleri Avatarın paletinden (a, b, r) ve PIXEL_BASE'den gelir. */
export type GuiseRows = readonly string[];

export type GuiseSet = {
    /** Kılığı henüz çizilmemiş Avatar bu şekli kendi renkleriyle kullanır. */
    shape: GuiseRows;
    /** Avatar adına göre elle çizilmiş Kılıklar; hepsi shape boyunda. */
    drawn: Readonly<Record<string, GuiseRows>>;
};

export const GUISE_LETTERS: ReadonlySet<string> = new Set([
    '.',
    ...Object.keys(PIXEL_BASE),
    ...AVATARS.flatMap(art => Object.keys(art.palette))
]);

/** Sahne anahtarına göre. Burada olan Mini Oyunda Avatar Kılığa dönüşür, Kalanın yanında ayrıca durmaz. */
export const GUISES: Readonly<Record<string, GuiseSet>> = {
    ShooterPrototype: {
        // prettier-ignore
        shape: [
            '......oo......',
            '.....oawo.....',
            '.o..oaaaao..o.',
            'oaooabbbbaooao',
            'orr.oooooo.rro'
        ],
        drawn: {}
    }
};

/** Mini Oyunun Kılığı yoksa null. */
export function guiseOf(gameKey: string, avatar: AvatarIndex, games = GUISES): PixelArt | null {
    const set = games[gameKey];
    if (!set) return null;
    const art = AVATARS[avatar];
    return { name: `${art.name} · ${gameKey}`, palette: art.palette, rows: [...(set.drawn[art.name] ?? set.shape)] };
}
