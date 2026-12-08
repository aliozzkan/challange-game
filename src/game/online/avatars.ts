// Avatar havuzu (GLOSSARY: Avatar). Her Avatar kodla çizilen 12×12 piksel bir resimdir; dosya yoktur.
// Bu dosyada yalnızca veri var (Phaser yok), böylece Oda kuralları ve testler de kullanabilir.

import type { AvatarIndex } from './domain.ts';

/** Satırlarda (rows): '.' boş, o dış çizgi, a ana renk, b ikinci renk, r vurgu, w beyaz, k koyu. */
export type PixelArt = { name: string; palette: Record<string, string>; rows: string[] };

export const PIXEL_BASE: Record<string, string> = { o: '#1a1a2e', w: '#ffffff', k: '#1a1a2e' };

export const AVATARS: PixelArt[] = [
    {
        name: 'Jöle',
        palette: { a: '#7bd389', b: '#4fa463', r: '#ff8fab' },
        rows: [
            '............',
            '....oooo....',
            '..ooaaaaoo..',
            '.oaaaawaaao.',
            '.oaaaaaaaao.',
            'oaawkaawkaao',
            'oaawkaawkaao',
            'oaaaaaaaaaao',
            'oarraaaarrao',
            'oaaaakkaaaao',
            '.obbbbbbbbo.',
            '..oooooooo..'
        ]
    },
    {
        name: 'Robo',
        palette: { a: '#9aa5b1', b: '#5b6b7b', r: '#ff4d4d' },
        rows: [
            '.....oo.....',
            '.....rr.....',
            '..oooooooo..',
            '..oaaaaaao..',
            '..owkaawko..',
            '..oaaaaaao..',
            '..oakkkkao..',
            '..oooooooo..',
            '.obbbbbbbbo.',
            '.obbrbbwbbo.',
            '.obbbbbbbbo.',
            '..oo....oo..'
        ]
    },
    {
        name: 'Kedi',
        palette: { a: '#ff9f43', b: '#e07b1a', r: '#ff8fab' },
        rows: [
            '.o........o.',
            'oao......oao',
            'oaao....oaao',
            'oaaaooooaaao',
            'oaaaaaaaaaao',
            'oawkaaaawkao',
            'oawkaaaawkao',
            'oaaaarraaaao',
            'obaaakkaaabo',
            '.oaaaaaaaao.',
            '.oaaaaaaaao.',
            '..oooooooo..'
        ]
    },
    {
        name: 'Hayalet',
        palette: { a: '#e8e8ff', b: '#c5c5f0', r: '#ff8fab' },
        rows: [
            '....oooo....',
            '..ooaaaaoo..',
            '.oaaaaaaaao.',
            '.oaaaaaaaao.',
            'oaawwaawwaao',
            'oaawkaawkaao',
            'oaaaaaaaaaao',
            'oaaaakkaaaao',
            'oaaaaaaaaaao',
            'oaaaaaaaaaao',
            'oaoaaoaaoaao',
            '.o..o..o..o.'
        ]
    },
    {
        name: 'Kurbağa',
        palette: { a: '#6ab04c', b: '#a3d977', r: '#ff8fab' },
        rows: [
            '............',
            '..oo....oo..',
            '.owwo..owwo.',
            '.owko..okwo.',
            'oaooaaaaooao',
            'oaaaaaaaaaao',
            'oaaaaaaaaaao',
            'oakaaaaaakao',
            'oaakkkkkkaao',
            '.obbbbbbbbo.',
            'oabbbbbbbbao',
            'oo.oooooo.oo'
        ]
    },
    {
        name: 'Uzaylı',
        palette: { a: '#a29bfe', b: '#7f77e8', r: '#ff8fab' },
        rows: [
            'o..........o',
            '.o........o.',
            '..oooooooo..',
            '.oaaaaaaaao.',
            'oaaaaaaaaaao',
            'okkkaaaakkko',
            'okwkaaaakwko',
            'oakkaaaakkao',
            'oaaaaaaaaaao',
            '.oaaakkaaao.',
            '..oaaaaaao..',
            '...oooooo...'
        ]
    },
    {
        name: 'Şövalye',
        palette: { a: '#c8d6e5', b: '#8395a7', r: '#ee5253' },
        rows: [
            '....oooo....',
            '...orrrro...',
            '..oooooooo..',
            '.oaaaaaaaao.',
            '.oabbbbbbao.',
            '.okkkkkkkko.',
            '.oabbbbbbao.',
            '.oaaaaaaaao.',
            '..oaaaaaao..',
            '.obbbbbbbbo.',
            'obbwbbbbwbbo',
            '.oooooooooo.'
        ]
    },
    {
        name: 'Mantar',
        palette: { a: '#ee5253', b: '#c0392b', r: '#ff8fab' },
        rows: [
            '...oooooo...',
            '.ooaawwaaoo.',
            'oawwaaaawwao',
            'oawwaaaawwao',
            'oaaaawwaaaao',
            'oooooooooooo',
            '..owwwwwwo..',
            '..owkwwkwo..',
            '..owwwwwwo..',
            '..owrwwrwo..',
            '..owwkkwwo..',
            '...oooooo...'
        ]
    },
    {
        name: 'Ayı',
        palette: { a: '#a0522d', b: '#d2a679', r: '#ff8fab' },
        rows: [
            '.oo......oo.',
            'obbo....obbo',
            'oboooooooobo',
            '.oaaaaaaaao.',
            'oaaaaaaaaaao',
            'oaakaaaakaao',
            'oaaaaaaaaaao',
            'oaaabbbbaaao',
            'oaaabkkbaaao',
            '.oaabbbbaao.',
            '..oaaaaaao..',
            '...oooooo...'
        ]
    },
    {
        name: 'Ördek',
        palette: { a: '#ffd23f', b: '#f0b400', r: '#ff8c1a' },
        rows: [
            '...oooo.....',
            '..oaaaao....',
            '.oaaaaaao...',
            '.oaawkaao...',
            '.oaaaaaarrro',
            '.oaaaaaorrro',
            '..oaaaaoooo.',
            '.oaaaaaaaao.',
            'oaabbbbbaaao',
            'oaaabbbaaaao',
            '.oaaaaaaaao.',
            '..oorr.rroo.'
        ]
    },
    {
        name: 'Penguen',
        palette: { a: '#2d3436', b: '#ffffff', r: '#ff9f1a' },
        rows: [
            '....oooo....',
            '..ooaaaaoo..',
            '.oaaaaaaaao.',
            '.oabwbbwbao.',
            '.oabkbbkbao.',
            'oaabbrrbbaao',
            'oaabbbbbbaao',
            'oaabbbbbbaao',
            'oaabbbbbbaao',
            '.oabbbbbbao.',
            '..oobbbboo..',
            '.orro..orro.'
        ]
    },
    {
        name: 'Tavşan',
        palette: { a: '#f5f0e6', b: '#ffb6c1', r: '#ff8fab' },
        rows: [
            '..oo....oo..',
            '.oabo..obao.',
            '.oabo..obao.',
            '.oabo..obao.',
            '..oaooooao..',
            '.oaaaaaaaao.',
            'oaawkaawkaao',
            'oaaaaaaaaaao',
            'oraaakkaaaro',
            '.oaaaaaaaao.',
            '..oaaaaaao..',
            '...oooooo...'
        ]
    }
];

export const AVATAR_COUNT = AVATARS.length;

/** Havuzda step adım ötedeki Avatar (-1 önceki, 1 sonraki); havuzun sonundan başa, başından sona döner. */
export const nextAvatar = (avatar: AvatarIndex, step: number): AvatarIndex =>
    (avatar + step + AVATAR_COUNT) % AVATAR_COUNT;

/** value, list'te geçerli bir sıra numarası mı? Uzak eşten gelen Avatar ya da Tepki numarasını doğrulamak için. */
export const isIndexOf = (list: readonly unknown[], value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < list.length;

export const isAvatar = (value: unknown): value is AvatarIndex => isIndexOf(AVATARS, value);
