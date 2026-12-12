// Tuğla Kırma (issue 12) Kılık fikirleri; Ayının renkleriyle gösterilir. Bugünkü şekil: Raket yatay ve geniş (130×18).
//   node --experimental-transform-types --no-warnings tools/guise-sheet.ts BreakoutPrototype .scratch/mini-oyunlar/kilik-fikirleri/BreakoutPrototype.ts

export const IDEAS = [
    // 1. Kollarını iki yana açmış Ayı; top başından ve kollarından seker.
    // prettier-ignore
    [
        '......oo....oo......',
        '.....obboooobbo.....',
        '.....oaaaaaaaao.....',
        '.....oakaaaakao.....',
        'oooooaaaabbaaaaooooo',
        'owaaaaabbkkbbaaaaawo',
        'oaaaaaaaaaaaaaaaaaao',
        'oooooooooooooooooooo'
    ],
    // 2. Tahtayı tutan Ayı; yalnızca başı tahtanın üstünden görünür.
    // prettier-ignore
    [
        '......oo....oo......',
        '.....obboooobbo.....',
        '.....oaaaaaaaao.....',
        '.....oakaaaakao.....',
        '.....oaabkkbaao.....',
        'oooowoooooooooowoooo',
        'obbbbbbbbbbbbbbbbbbo',
        'oooooooooooooooooooo'
    ],
    // 3. Kocaman Ayı pençesi; parmak yastıkları ve ortada büyük yastık.
    // prettier-ignore
    [
        '.oo.oo.oo..oo.oo.oo.',
        'orrorrorroorrorrorro',
        'oaaaaaaaaaaaaaaaaaao',
        'oaaarrrrrrrrrrrraaao',
        'oaaaarrrrrrrrrraaaao',
        '.oooooooooooooooooo.'
    ]
];
