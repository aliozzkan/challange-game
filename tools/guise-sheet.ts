// Kılık seçim sayfası (spec: Kılık akışı). Harf dizilerini PNG'ye çevirip yan yana gösteren tek bir HTML yazar; Node
// dışında paket kullanmaz.
//
//   node --experimental-transform-types tools/guise-sheet.ts <Mini Oyun anahtarı>
//       12 Avatarın o Mini Oyundaki Kılığı; Kılığı çizilmemiş Avatar ortak şekille görünür.
//   node --experimental-transform-types tools/guise-sheet.ts <Mini Oyun anahtarı> <fikirler.ts>
//       fikirler.ts'in IDEAS dizisindeki (GuiseRows[]) Kılık fikirleri Ayının renkleriyle, seçmek için; Mini Oyun
//       guises.ts'te henüz yoksa da çalışır.
//
// Sayfa .scratch/mini-oyunlar/kilik-<anahtar>.html olarak yazılır.

import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { AVATARS, PIXEL_BASE, type PixelArt } from '../src/game/online/avatars.ts';
import { GUISES, guiseOf, type GuiseRows } from '../src/game/minigames/guises.ts';

const OUT_DIR = '.scratch/mini-oyunlar';
/** Sayfada bir pikselin kaç ekran pikseli olduğu. */
const SCALE = 8;
const IDEA_AVATAR = 'Ayı';

type Card = { title: string; images: PixelArt[] };

function avatarCards(key: string): Card[] {
    return AVATARS.map((avatar, index) => {
        const drawn = GUISES[key].drawn[avatar.name] !== undefined;
        return { title: `${avatar.name}${drawn ? '' : ' (ortak şekil)'}`, images: [avatar, guiseOf(key, index)!] };
    });
}

async function ideaCards(key: string, file: string): Promise<Card[]> {
    const { IDEAS } = (await import(pathToFileURL(resolve(file)).href)) as { IDEAS?: GuiseRows[] };
    if (!Array.isArray(IDEAS)) throw new Error(`${file} bir IDEAS dizisi (GuiseRows[]) dışa aktarmalı.`);
    const bear = AVATARS.findIndex(avatar => avatar.name === IDEA_AVATAR);
    const onBear = (shape: GuiseRows) => guiseOf(key, bear, { [key]: { shape, drawn: {} } })!;
    const ideas = IDEAS.map((shape, i) => ({ title: `Fikir ${i + 1}`, images: [AVATARS[bear], onBear(shape)] }));
    const existing = GUISES[key];
    return existing ? [{ title: 'Ortak şekil', images: [AVATARS[bear], onBear(existing.shape)] }, ...ideas] : ideas;
}

function page(title: string, list: Card[]) {
    const figures = list
        .map(card => {
            const images = card.images
                .map(art => `<img src="${pngDataUrl(art)}" width="${art.rows[0].length * SCALE}" alt="${art.name}">`)
                .join('');
            return `<figure>${images}<figcaption>${card.title}</figcaption></figure>`;
        })
        .join('\n');
    return `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><title>${title}</title><style>
body { font: 15px system-ui, sans-serif; background: #1a1d27; color: #e8ecf5; margin: 24px; }
main { display: flex; flex-wrap: wrap; gap: 24px; }
figure { margin: 0; padding: 12px; background: #2a2f3d; display: flex; flex-direction: column; gap: 8px; }
img { image-rendering: pixelated; }
</style></head><body><h1>${title}</h1><main>
${figures}
</main></body></html>
`;
}

// ---- PNG (RGBA, süzgeçsiz satırlar) ----

const PNG_SIGNATURE = Buffer.from('\x89PNG\r\n\x1a\n', 'latin1');
const UINT32 = 4;
const IHDR_LENGTH = 13;
const BIT_DEPTH = 8;
const COLOR_TYPE_RGBA = 6;
const RGBA = 4;
/** Her PNG satırının başındaki süzgeç baytı; Buffer.alloc'un bıraktığı 0 "süzgeçsiz" demek. */
const FILTER_BYTE = 1;
const OPAQUE = 255;
const HEX_RGB = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;
const HEX_BASE = 16;

function pngDataUrl(art: PixelArt) {
    const width = art.rows[0].length;
    const height = art.rows.length;
    const rowBytes = FILTER_BYTE + width * RGBA;
    const pixels = Buffer.alloc(height * rowBytes);
    art.rows.forEach((row, y) => {
        const rowStart = y * rowBytes + FILTER_BYTE;
        [...row].forEach((cell, x) => {
            const rgb = HEX_RGB.exec(art.palette[cell] ?? PIXEL_BASE[cell] ?? '');
            if (cell === '.' || !rgb) return;
            const at = rowStart + x * RGBA;
            rgb.slice(1).forEach((channel, i) => (pixels[at + i] = parseInt(channel, HEX_BASE)));
            pixels[at + RGBA - 1] = OPAQUE;
        });
    });
    const header = Buffer.alloc(IHDR_LENGTH);
    header.writeUInt32BE(width, 0);
    header.writeUInt32BE(height, UINT32);
    header.set([BIT_DEPTH, COLOR_TYPE_RGBA], 2 * UINT32);
    const png = Buffer.concat([
        PNG_SIGNATURE,
        chunk('IHDR', header),
        chunk('IDAT', deflateSync(pixels)),
        chunk('IEND', Buffer.alloc(0))
    ]);
    return `data:image/png;base64,${png.toString('base64')}`;
}

function chunk(type: string, data: Buffer) {
    const length = Buffer.alloc(UINT32);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(UINT32);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
}

const [gameKey, ideasFile] = process.argv.slice(2);
if (!gameKey || (!ideasFile && !GUISES[gameKey])) {
    console.error(`Kılığı olan Mini Oyunlar: ${Object.keys(GUISES).join(', ')}`);
    process.exit(1);
}

const cards = ideasFile ? await ideaCards(gameKey, ideasFile) : avatarCards(gameKey);
const outFile = `${OUT_DIR}/kilik-${gameKey}.html`;
writeFileSync(outFile, page(ideasFile ? `${gameKey}: Kılık fikirleri` : `${gameKey}: ${AVATARS.length} Kılık`, cards));
console.log(`Yazıldı: ${outFile}`);
