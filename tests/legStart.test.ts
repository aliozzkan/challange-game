// Mini Oyunun açılışı: Maç Etabında geri sayım, tek başına oynarken BOŞLUK ile başlatma.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LegCountdown, startsRun } from '../src/game/prototype/picker/legStart.ts';

const FADE_MS = 200;

test('geri sayımlı Etapta kural kartında kalan saniye yukarı yuvarlanarak gösterilir', () => {
    const countdown = new LegCountdown(3000, FADE_MS, 10_000);
    assert.deepEqual(countdown.step(10_000), { kind: 'count', secondsLeft: 3 });
    assert.deepEqual(countdown.step(11_001), { kind: 'count', secondsLeft: 2 });
    assert.deepEqual(countdown.step(12_999), { kind: 'count', secondsLeft: 1 });
});

test('geri sayım bitince Mini Oyun başlar', () => {
    const countdown = new LegCountdown(3000, FADE_MS, 10_000);
    assert.deepEqual(countdown.step(13_000), { kind: 'start' });
});

test('geri sayımsız Etapta kart gösterilmez, Mini Oyun ekran açılma geçişi bitince başlar', () => {
    const countdown = new LegCountdown(0, FADE_MS, 10_000);
    assert.deepEqual(countdown.step(10_000), { kind: 'wait' });
    assert.deepEqual(countdown.step(10_199), { kind: 'wait' });
    assert.deepEqual(countdown.step(10_200), { kind: 'start' });
});

test('yalnızca geri sayımsız Etap BAŞLA ile açılır: Tur Açılışındaki 3-2-1 onun geri sayımıydı', () => {
    assert.ok(new LegCountdown(0, FADE_MS, 0).flashesGo);
    assert.ok(!new LegCountdown(3000, FADE_MS, 0).flashesGo);
});

const space = { key: ' ', repeat: false };

test('tek başına oynarken BOŞLUK Mini Oyunu başlatır', () => {
    assert.ok(startsRun(space, Infinity));
});

test('bitişten sonraki 800 ms içinde basılan BOŞLUK oyunu yeniden başlatmaz (tuşa abanılırken)', () => {
    assert.ok(!startsRun(space, 800));
    assert.ok(startsRun(space, 801));
});

test('basılı tutulan BOŞLUK ve başka tuşlar oyunu başlatmaz', () => {
    assert.ok(!startsRun({ key: ' ', repeat: true }, Infinity));
    assert.ok(!startsRun({ key: 'Enter', repeat: false }, Infinity));
});
