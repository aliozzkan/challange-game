// Kutu İtme (issue 14) Kılık fikirleri; Ayının renkleriyle gösterilir. Bugünkü şekil: Daire (44), yukarıdan; kutuları iter.
//   node --experimental-transform-types --no-warnings tools/guise-sheet.ts SokobanPrototype .scratch/mini-oyunlar/kilik-fikirleri/SokobanPrototype.ts

export const IDEAS = [
    // 1. Baretli Ayı başı.
    // prettier-ignore
    [
        '...oooo...',
        '..owwwwo..',
        '.owwwwwwo.',
        'oooooooooo',
        'obaaaaaabo',
        'oaakaakaao',
        'oaaabbaaao',
        'oaabkkbaao',
        '.oaaaaaao.',
        '..oooooo..'
    ],
    // 2. Yandan, kollarını öne uzatıp iten Ayı.
    // prettier-ignore
    [
        '..oo.oo...',
        '.obbobbo..',
        'oaaaaaaoo.',
        'oaaaakaaao',
        'oaaaaaabko',
        '.oaaaaaoo.',
        'oaaaaaaooo',
        'oaabbaaaaw',
        'oaaaaaaooo',
        '.oo..oo...'
    ],
    // 3. Tulumlu işçi Ayı, önden.
    // prettier-ignore
    [
        '.oo....oo.',
        'obboooobbo',
        'oaakaakaao',
        'oaabkkbaao',
        '.oaaaaaao.',
        'oabaaaabao',
        'oabbbbbbao',
        'oabbbbbbao',
        '.obboobbo.',
        '.ooo..ooo.'
    ]
];
