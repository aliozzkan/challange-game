// Tepki kuralları: kim, ne zaman ve ne sıklıkla Tepki gönderebilir.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canReact, ReactionGate } from '../src/game/prototype/online/reactions.ts';
import { matchOf } from './fixtures.ts';

function racing() {
    const { match } = matchOf([
        ['r1', 'r2'],
        ['b1', 'b2']
    ]);
    match.beginRace();
    return match;
}

test('Yarış sırasında o an Mini Oyun oynayan Oyuncu Tepki gönderemez', () => {
    assert.equal(canReact(racing().snapshot(), 'r1'), false);
});

test('Yarış sırasında sırasını bekleyen Oyuncu ve İzleyici Tepki gönderebilir', () => {
    const match = racing();
    assert.equal(canReact(match.snapshot(), 'r2'), true);
    assert.equal(canReact(match.snapshot(), 'spectator'), true);
});

test('Yarış sürmüyorsa (Lobi, Tur Açılışı, Tur Sonu) herkes Tepki gönderebilir', () => {
    assert.equal(canReact(null, 'r1'), true);
    const { match } = matchOf([['r1'], ['b1']]);
    assert.equal(canReact(match.snapshot(), 'r1'), true);

    match.beginRace();
    match.completeLeg('r1', 3000);
    assert.equal(match.snapshot().phase, 'roundOver');
    assert.equal(canReact(match.snapshot(), 'b1'), true);
});

test('Bir Oyuncu 1,5 saniyede en fazla bir Tepki gönderebilir', () => {
    const gate = new ReactionGate();
    assert.equal(gate.allow('p1', 10_000), true);
    assert.equal(gate.allow('p1', 11_000), false);
    assert.equal(gate.allow('p1', 11_500), true);
});

test('Tepki sıklığı sınırı Oyuncu başınadır', () => {
    const gate = new ReactionGate();
    gate.allow('p1', 10_000);
    assert.equal(gate.allow('p2', 11_000), true);
});
