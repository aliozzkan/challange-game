// Kılık verisi ve seçimi (src/game/minigames/guises.ts).
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AVATARS } from '../src/game/online/avatars.ts';
import { GUISE_LETTERS, GUISES, guiseOf } from '../src/game/minigames/guises.ts';

test('Her Kılık dikdörtgen, yalnızca Avatar harfleriyle ve ortak şekil boyunda çizilir', () => {
    const avatarNames = AVATARS.map(art => art.name);
    for (const [gameKey, { shape, drawn }] of Object.entries(GUISES)) {
        const width = shape[0].length;
        for (const [name, rows] of [['ortak şekil', shape] as const, ...Object.entries(drawn)]) {
            const where = `${gameKey} / ${name}`;
            if (name !== 'ortak şekil') assert.ok(avatarNames.includes(name), `${where}: böyle bir Avatar yok`);
            assert.equal(rows.length, shape.length, `${where}: satır sayısı`);
            rows.forEach((row, y) => {
                assert.equal(row.length, width, `${where}: ${y}. satırın uzunluğu`);
                assert.ok(
                    [...row].every(cell => GUISE_LETTERS.has(cell)),
                    `${where}: ${y}. satırda harf`
                );
            });
        }
    }
});

test('Kılık: Avatarın çizilmiş Kılığı, yoksa Avatarın renkleriyle ortak şekil; Kılıksız Mini Oyunda yok', () => {
    const bear = AVATARS.findIndex(art => art.name === 'Ayı');
    const drawnRows = ['ab', 'ro'];
    const games = { Ship: { shape: ['oo', 'aa'], drawn: { Ayı: drawnRows } } };
    const robot = AVATARS.findIndex(art => art.name === 'Robo');

    assert.deepEqual(guiseOf('Ship', bear, games)?.rows, drawnRows);
    assert.deepEqual(guiseOf('Ship', robot, games), {
        name: 'Robo · Ship',
        palette: AVATARS[robot].palette,
        rows: ['oo', 'aa']
    });
    assert.equal(guiseOf('Stroop', robot, games), null);
});
