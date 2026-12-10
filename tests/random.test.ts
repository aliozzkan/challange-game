// Ortak rastgelelik: tohumlu kaynak.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRandom } from '../src/game/random.ts';

const draw = (seed: number) => Array.from({ length: 5 }, seededRandom(seed));

test('Aynı tohum aynı diziyi, farklı tohum farklı diziyi verir', () => {
    assert.deepEqual(draw(42), draw(42));
    assert.notDeepEqual(draw(42), draw(43));
});
