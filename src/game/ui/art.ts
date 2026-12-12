// Avatar, Kılık ve Tepki ikonları dosya değil, avatars.ts, guises.ts ve reactions.ts'teki piksel verisinden üretilen
// dokulardır.

import { Scene, Textures } from 'phaser';
import { AVATARS, PIXEL_BASE, type PixelArt } from '../online/avatars.ts';
import { REACTIONS } from '../online/reactions.ts';

function pixelTexture(scene: Scene, key: string, art: PixelArt, base: Record<string, string> = {}) {
    if (scene.textures.exists(key)) return;
    const canvas = document.createElement('canvas');
    canvas.width = art.rows[0].length;
    canvas.height = art.rows.length;
    const ctx = canvas.getContext('2d')!;
    art.rows.forEach((row, y) =>
        [...row].forEach((cell, x) => {
            const color = art.palette[cell] ?? base[cell];
            if (cell === '.' || !color) return;
            ctx.fillStyle = color;
            ctx.fillRect(x, y, 1, 1);
        })
    );
    // NEAREST: büyütülen pikseller bulanıklaşmasın, keskin kare kalsın.
    scene.textures.addCanvas(key, canvas)?.setFilter(Textures.FilterMode.NEAREST);
}

/** Avatar ve Tepki dokularını bir kez üretir. Her ekran create() başında çağırır (ikinci çağrı hiçbir şey yapmaz). */
export function prepareArt(scene: Scene) {
    AVATARS.forEach((art, i) => pixelTexture(scene, `avatar-${i}`, art, PIXEL_BASE));
    REACTIONS.forEach((art, i) => pixelTexture(scene, `reaction-${i}`, art));
    pixelTexture(scene, 'crown', CROWN);
    pixelTexture(scene, 'eye', EYE);
}

/** Avatar harfleriyle çizilmiş bir resmin (ör. Kılık) dokusu; key ile bir kez üretilir. */
export function avatarArtTexture(scene: Scene, key: string, art: PixelArt) {
    pixelTexture(scene, key, art, PIXEL_BASE);
}

// Canlı Yayının izlenme sayacındaki göz.
const EYE: PixelArt = {
    name: 'Göz',
    palette: { k: '#1b1b1b', w: '#fffaf0' },
    rows: ['...kkk...', '.kkwwwkk.', 'kwwkkkwwk', 'kwwkkkwwk', '.kkwwwkk.', '...kkk...']
};

// Etap Kralının tacı.
const CROWN: PixelArt = {
    name: 'Taç',
    palette: { y: '#e4a400', r: '#d7263d', k: '#1b1b1b', w: '#fff1c2' },
    rows: [
        '...k.....k.....k...',
        '..kyk...kyk...kyk..',
        '..kyyk.kyyyk.kyyk..',
        '.kyyyykyyyyykyyyyk.',
        '.kyywyyyyryyyyywyyk',
        '.kyyyyyyyyyyyyyyyyk',
        '.kkkkkkkkkkkkkkkkkk'
    ]
};
