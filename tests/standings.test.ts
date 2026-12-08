// Skor Tablosu ve podyum sırası.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { podium, standings } from '../src/game/prototype/online/standings.ts';

test('Skor Tablosunda çok Sayısı olan Takım önde; eşit Sayıda Takım sırası', () => {
    assert.deepEqual(standings({ 0: 1, 1: 2, 2: 1, 3: 0 }, [0, 1, 2, 3]), [1, 0, 2, 3]);
});

test('Podyumda Maçı alan Takım, Sayısı az olsa da (diğer Takımlar ayrıldı) birinci', () => {
    assert.deepEqual(podium({ scores: { 0: 2, 1: 0, 2: 1 }, winner: 1 }, [0, 1, 2]), [1, 0, 2]);
});

test('Kazanansız biten Maçın podyumu Skor Tablosu sırasında', () => {
    assert.deepEqual(podium({ scores: { 0: 0, 1: 1 }, winner: null }, [0, 1]), [1, 0]);
});
