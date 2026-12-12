// Karşıya Geç (issue 13) Kılık fikirleri; Ayının renkleriyle gösterilir. Bugünkü şekil: Kare (40×40), yukarıdan görünüş; dört yöne kare kare ilerler.
//   node --experimental-transform-types --no-warnings tools/guise-sheet.ts CrossingPrototype .scratch/mini-oyunlar/kilik-fikirleri/CrossingPrototype.ts

export const IDEAS = [
    // 1. Ayının başı, önden.
    // prettier-ignore
    [
        '.oo....oo.',
        'obbo..obbo',
        'oboooooobo',
        '.oaaaaaao.',
        'oaakaakaao',
        'oaaaaaaaao',
        'oaaabbaaao',
        'oaabkkbaao',
        '.oaaaaaao.',
        '..oooooo..'
    ],
    // 2. Yukarıdan bakılan yürüyen Ayı: baş, kollar, bacaklar.
    // prettier-ignore
    [
        '..oo..oo..',
        '.obboobbo.',
        '.oaaaaaao.',
        '.oakaakao.',
        '..oabbao..',
        '.ooaaaaoo.',
        'oaoabbaoao',
        'oo.oaao.oo',
        '..oaooao..',
        '..oo..oo..'
    ],
    // 3. Arkadan Ayı: kulaklar, sırt ve küçük kuyruk; yola doğru yürür.
    // prettier-ignore
    [
        '.oo....oo.',
        'obboooobbo',
        'oaaaaaaaao',
        'oaaaaaaaao',
        '.oaaaaaao.',
        'oaaaaaaaao',
        'oaaaaaaaao',
        'oaaabbaaao',
        '.oaaaaaao.',
        '..oo..oo..'
    ]
];
