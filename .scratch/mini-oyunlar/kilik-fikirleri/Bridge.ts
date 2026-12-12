// Köprü Kur (issue 18) Kılık fikirleri; Ayının renkleriyle gösterilir. Bugünkü şekil: Dik dikdörtgen (24×40), yandan; platformun kenarında durur.
//   node --experimental-transform-types --no-warnings tools/guise-sheet.ts Bridge .scratch/mini-oyunlar/kilik-fikirleri/Bridge.ts

export const IDEAS = [
    // 1. Baretli Ayı, yandan.
    // prettier-ignore
    [
        '..oooo..',
        '.owwwwo.',
        'oooooooo',
        'oaaaakao',
        'oaaaabko',
        '.oaaaoo.',
        'oabbbao.',
        'oabbbaao',
        'oabbbao.',
        '.oaaao..',
        '.oaoao..',
        '.oaoao..',
        '.oo.oo..'
    ],
    // 2. Önünde dik bir çubuk tutan Ayı.
    // prettier-ignore
    [
        '..oo.oo..',
        '.obbobbo.',
        '.oaaaaaok',
        'oaaaakaok',
        'oaaaabkok',
        '.oaaaooak',
        'oabbbaaok',
        'oabbbaook',
        'oabbbao.k',
        '.oaaao..k',
        '.oaoao..k',
        '.oaoao..k',
        '.oo.oo..o'
    ],
    // 3. Önden, elleri belinde Ayı.
    // prettier-ignore
    [
        '.oo..oo.',
        'obboobbo',
        'oaaaaaao',
        'oakaakao',
        'oaabbaao',
        '.oakkao.',
        'oaaaaaao',
        'oobbbboo',
        'oabbbbao',
        '.oaaaao.',
        '.oaooao.',
        '.oo..oo.'
    ]
];
