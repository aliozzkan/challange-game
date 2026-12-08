// Mini Oyunların kare süresi.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_FRAME_MS, frameStepMs } from '../src/game/prototype/picker/frameStep.ts';

test('Kare süresi iki oyun güncellemesi arasında geçen süredir, kaç ekran karesi geçtiğinden bağımsız', () => {
    assert.equal(frameStepMs(1016.5, 1000), 16.5);
});

test('Sekme arka plandan dönünce kare süresi üst sınırda kalır', () => {
    assert.equal(frameStepMs(9000, 1000), MAX_FRAME_MS);
});

test('Saat geri giderse kare süresi sıfırdır', () => {
    assert.equal(frameStepMs(1000, 1016), 0);
});
