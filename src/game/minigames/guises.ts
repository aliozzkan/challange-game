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
    // Oduncu: sağa, ağaca bakar; baltayı iki eliyle öne uzatır (issue 10, Fikir 2). Ortak şekil Ayınınki.
    // prettier-ignore
    Lumberjack: {
        shape: [
            '.oo....oo.....',
            'obbo..obbo....',
            'oboooooobo....',
            '.oaaaaaao.....',
            'oaakaakaao....',
            'oaaabbaaao....',
            'oaabkkbaao....',
            '.oaabbaao..oo.',
            '..oaaaao..owwo',
            '.oaaaaaaooowwo',
            'oaaobbaakkkkwo',
            'oaoobbbaooowwo',
            '.o.obbbbo..oo.',
            '..oaaoaao.....',
            '..oaaoaao.....',
            '..ooo.ooo.....'
        ],
        drawn: {
            'Jöle': [
                '..............',
                '...oooo.......',
                '.ooaaaaoo.....',
                'oaaawaaaao....',
                'oawkaawkao....',
                'oaaaaaaaao....',
                'oarraarrao....',
                '.oaakkaao..oo.',
                '..oaaaao..owwo',
                '.oaaaaaaooowwo',
                'oaaobbaakkkkwo',
                'oaoobbbaooowwo',
                '.o.obbbbo..oo.',
                '..oaaoaao.....',
                '..oaaoaao.....',
                '..ooo.ooo.....'
            ],
            'Robo': [
                '....oo........',
                '....rr........',
                '.oooooooo.....',
                '.oaaaaaao.....',
                '.owkaawko.....',
                '.oaaaaaao.....',
                '.oakkkkao.....',
                '.oooooooo..oo.',
                '..oaaaao..owwo',
                '.oaaaaaaooowwo',
                'oaaobbaakkkkwo',
                'oaoobbbaooowwo',
                '.o.obbbbo..oo.',
                '..oaaoaao.....',
                '..oaaoaao.....',
                '..ooo.ooo.....'
            ],
            'Kedi': [
                'o........o....',
                'oao....oao....',
                'oaaooooaao....',
                'oaaaaaaaao....',
                'oawkaawkao....',
                'oaaarraaao....',
                'obaakkaabo....',
                '.oaaaaaao..oo.',
                '..oaaaao..owwo',
                '.oaaaaaaooowwo',
                'oaaobbaakkkkwo',
                'oaoobbbaooowwo',
                '.o.obbbbo..oo.',
                '..oaaoaao.....',
                '..oaaoaao.....',
                '..ooo.ooo.....'
            ],
            'Hayalet': [
                '...oooo.......',
                '.ooaaaaoo.....',
                'oaaaaaaaao....',
                'oawwaawwao....',
                'oawkaawkao....',
                'oaaaaaaaao....',
                'oaaakkaaao....',
                '.oaaaaaao..oo.',
                '..oaaaao..owwo',
                '.oaaaaaaooowwo',
                'oaaobbaakkkkwo',
                'oaoobbbaooowwo',
                '.o.obbbbo..oo.',
                '..oaaoaao.....',
                '..oaaoaao.....',
                '..ooo.ooo.....'
            ],
            'Kurbağa': [
                '.oo....oo.....',
                'owwo..owwo....',
                'owko..okwo....',
                'oaooaaooao....',
                'oaaaaaaaao....',
                'oakaaaakao....',
                'oaakkkkaao....',
                '.oaaaaaao..oo.',
                '..oaaaao..owwo',
                '.oaaaaaaooowwo',
                'oaaobbaakkkkwo',
                'oaoobbbaooowwo',
                '.o.obbbbo..oo.',
                '..oaaoaao.....',
                '..oaaoaao.....',
                '..ooo.ooo.....'
            ],
            'Uzaylı': [
                'o........o....',
                '.o......o.....',
                '..oooooo......',
                '.oaaaaaao.....',
                'okkaaaakko....',
                'okwkaakwko....',
                'oaaaaaaaao....',
                '.oaakkaao..oo.',
                '..oaaaao..owwo',
                '.oaaaaaaooowwo',
                'oaaobbaakkkkwo',
                'oaoobbbaooowwo',
                '.o.obbbbo..oo.',
                '..oaaoaao.....',
                '..oaaoaao.....',
                '..ooo.ooo.....'
            ],
            'Şövalye': [
                '...oooo.......',
                '..orrrro......',
                '.oooooooo.....',
                '.oaaaaaao.....',
                '.oabbbbao.....',
                '.okkkkkko.....',
                '.oabbbbao.....',
                '.oaaaaaao..oo.',
                '..oaaaao..owwo',
                '.oaaaaaaooowwo',
                'oaaobbaakkkkwo',
                'oaoobbbaooowwo',
                '.o.obbbbo..oo.',
                '..oaaoaao.....',
                '..oaaoaao.....',
                '..ooo.ooo.....'
            ],
            'Mantar': [
                '..oooooo......',
                '.oaawwaao.....',
                'oawwaawwao....',
                'oaaawwaaao....',
                'oooooooooo....',
                '.owkwwkwo.....',
                '.owwrrwwo.....',
                '.owwkkwwo..oo.',
                '..owwwwo..owwo',
                '.owwwwwwooowwo',
                'owwowwwwkkkkwo',
                'owoowwwwooowwo',
                '.o.owwwwo..oo.',
                '..owwowwo.....',
                '..owwowwo.....',
                '..ooo.ooo.....'
            ],
            'Ördek': [
                '...oooo.......',
                '..oaaaao......',
                '.oaaaaaao.....',
                '.oaawkaao.....',
                '.oaaaaaarr....',
                '.oaaaaaorr....',
                '..oaaaaoo.....',
                '.oaaaaaao..oo.',
                '..oaaaao..owwo',
                '.oaaaaaaooowwo',
                'oaaobbaakkkkwo',
                'oaoobbbaooowwo',
                '.o.obbbbo..oo.',
                '..oaaoaao.....',
                '..oaaoaao.....',
                '..ooo.ooo.....'
            ],
            'Penguen': [
                '...oooo.......',
                '.ooaaaaoo.....',
                'oaaaaaaaao....',
                'oabwbbwbao....',
                'oabkbbkbao....',
                'oaabrrbaao....',
                'oaabbbbaao....',
                '.oabbbbao..oo.',
                '..oaaaao..owwo',
                '.oaaaaaaooowwo',
                'oaaobbaakkkkwo',
                'oaoobbbaooowwo',
                '.o.obbbbo..oo.',
                '..oaaoaao.....',
                '..oaaoaao.....',
                '..ooo.ooo.....'
            ],
            'Tavşan': [
                '.oo....oo.....',
                'oabo..obao....',
                'oabo..obao....',
                '.oaooooao.....',
                'oaaaaaaaao....',
                'oawkaawkao....',
                'oraakkaaro....',
                '.oaaaaaao..oo.',
                '..oaaaao..owwo',
                '.oaaaaaaooowwo',
                'oaaobbaakkkkwo',
                'oaoobbbaooowwo',
                '.o.obbbbo..oo.',
                '..oaaoaao.....',
                '..oaaoaao.....',
                '..ooo.ooo.....'
            ]
        }
    },
    // Gemi: Avatarın başı biçiminde (issue 09, Fikir 1). Ortak şekil Ayınınki.
    // prettier-ignore
    ShooterPrototype: {
        shape: [
            '..oo........oo..',
            '.obbo......obbo.',
            '.oboooooooooobo.',
            '..oaaaaaaaaaao..',
            'ooaawkaaaawkaaoo',
            'oaaaaaabbaaaaaao',
            'oaoaaabkkbaaaoao',
            'oo.oaabbbbaao.oo',
            '...ooaaaaaaoo...',
            '....rr.oo.rr....'
        ],
        drawn: {
            'Jöle': [
                '................',
                '......oooo......',
                '....ooaaaaoo....',
                '..oaaaawaaaaao..',
                'ooaawkaaaawkaaoo',
                'oaaaaaaaaaaaaaao',
                'oaoarraaaarraoao',
                'oo.oaaakkaaao.oo',
                '...obbbbbbbbo...',
                '....rr.oo.rr....'
            ],
            Robo: [
                '.......oo.......',
                '.......rr.......',
                '...oooooooooo...',
                '...oaaaaaaaao...',
                'oo.owkaaaawko.oo',
                'obboaaaaaaaaobbo',
                'obboakkkkkkaobbo',
                'oo.oooooooooo.oo',
                '...obbbrrbbbo...',
                '....rr.oo.rr....'
            ],
            Kedi: [
                '..o..........o..',
                '.oao........oao.',
                '.oaaooooooooaao.',
                '..oaaaaaaaaaao..',
                'ooaawkaaaawkaaoo',
                'oaaaaaarraaaaaao',
                'oaoaaaakkaaaaoao',
                'oo.obaaaaaabo.oo',
                '...ooaaaaaaoo...',
                '....rr.oo.rr....'
            ],
            Hayalet: [
                '......oooo......',
                '....ooaaaaoo....',
                '...oaaaaaaaao...',
                '..oaaaaaaaaaao..',
                'ooaawkaaaawkaaoo',
                'oaaaaaaaaaaaaaao',
                'oaoaaaakkaaaaoao',
                'oo.oaaaaaaaao.oo',
                '...oaaoaaoaao...',
                '....rr.oo.rr....'
            ],
            'Kurbağa': [
                '...oo......oo...',
                '..owwo....owwo..',
                '..owko....okwo..',
                '..oaooaaaaooao..',
                'ooaaaaaaaaaaaaoo',
                'oaaaaaaaaaaaaaao',
                'oaoakaaaaaakaoao',
                'oo.oakkkkkkao.oo',
                '...obbbbbbbbo...',
                '....rr.oo.rr....'
            ],
            'Uzaylı': [
                '..o..........o..',
                '...o........o...',
                '....oooooooo....',
                '..oaaaaaaaaaao..',
                'ookkkaaaaaakkkoo',
                'oakwkaaaaaakwkao',
                'oaoaaaakkaaaaoao',
                'oo.oaaaaaaaao.oo',
                '...ooaaaaaaoo...',
                '....rr.oo.rr....'
            ],
            'Şövalye': [
                '......oooo......',
                '.....orrrro.....',
                '...oooooooooo...',
                '..oaaaaaaaaaao..',
                'ooabbbbbbbbbbaoo',
                'oaakkkkkkkkkkaao',
                'oaoabbbbbbbbaoao',
                'oo.oaaaaaaaao.oo',
                '...obbwbbwbbo...',
                '....rr.oo.rr....'
            ],
            Mantar: [
                '.....oooooo.....',
                '...ooaawwaaoo...',
                '..oawwaaaawwao..',
                '.oaaaaawwaaaaao.',
                'oooooooooooooooo',
                'oaoowwwwwwwwooao',
                'oaaowkwwwwkwoaao',
                'oo.owwwrrwwwo.oo',
                '....owwkkwwo....',
                '....rr.oo.rr....'
            ],
            'Ördek': [
                '......rrrr......',
                '.....orrrro.....',
                '....oooooooo....',
                '..oaaaaaaaaaao..',
                'ooaawkaaaawkaaoo',
                'oaaaaaaaaaaaaaao',
                'oaoabbbbbbbbaoao',
                'oo.oaabbbbaao.oo',
                '...ooaaaaaaoo...',
                '....rr.oo.rr....'
            ],
            Penguen: [
                '......oooo......',
                '....ooaaaaoo....',
                '...oaaaaaaaao...',
                '..oaabbbbbbaao..',
                'ooaabkbbbbkbaaoo',
                'oaaabbbrrbbbaaao',
                'oaoabbbbbbbbaoao',
                'oo.oabbbbbbao.oo',
                '...ooaaaaaaoo...',
                '....rr.oo.rr....'
            ],
            'Tavşan': [
                '...oo......oo...',
                '..oabo....obao..',
                '..oabo....obao..',
                '..oaaaaaaaaaao..',
                'ooaawkaaaawkaaoo',
                'oaaaaaaaaaaaaaao',
                'oaoraaakkaaaroao',
                'oo.oaaaaaaaao.oo',
                '...ooaaaaaaoo...',
                '....rr.oo.rr....'
            ]
        }
    }
};

/** Mini Oyunun Kılığı yoksa null. */
export function guiseOf(gameKey: string, avatar: AvatarIndex, games = GUISES): PixelArt | null {
    const set = games[gameKey];
    if (!set) return null;
    const art = AVATARS[avatar];
    return { name: `${art.name} · ${gameKey}`, palette: art.palette, rows: [...(set.drawn[art.name] ?? set.shape)] };
}
