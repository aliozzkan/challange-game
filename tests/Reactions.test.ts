// Tepki kuralları: kim, ne zaman ve ne sıklıkla Tepki gönderebilir.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MatchState } from '../src/game/prototype/online/MatchState.ts';
import { canReact, ReactionGate } from '../src/game/prototype/online/reactions.ts';

test('Yarış sırasında o an Mini Oyun oynayan Oyuncu Tepki gönderemez; diğer herkes ve diğer anlarda herkes gönderebilir', () => {
    const match = new MatchState(
        [
            { id: 0, members: ['r1', 'r2'] },
            { id: 1, members: ['b1', 'b2'] }
        ],
        ['Stroop', 'Mash'],
        3,
        () => true,
        () => 0.999
    );
    assert.equal(canReact(null, 'r1'), true); // Lobi
    assert.equal(canReact(match.snapshot(), 'r1'), true); // Tur Açılışı

    match.beginRace();
    assert.equal(canReact(match.snapshot(), 'r1'), false); // 1. Etabı oynuyor
    assert.equal(canReact(match.snapshot(), 'r2'), true); // sırasını bekliyor
    assert.equal(canReact(match.snapshot(), 'spectator'), true); // İzleyici

    match.completeLeg('r1', 3000);
    match.completeLeg('r2', 3000);
    assert.equal(match.snapshot().phase, 'roundOver');
    assert.equal(canReact(match.snapshot(), 'b1'), true); // Tur Sonu
});

test('Bir Oyuncu 1,5 saniyede en fazla bir Tepki gönderebilir; sınır Oyuncu başınadır', () => {
    const gate = new ReactionGate();
    assert.equal(gate.allow('p1', 10_000), true);
    assert.equal(gate.allow('p1', 11_000), false);
    assert.equal(gate.allow('p2', 11_000), true);
    assert.equal(gate.allow('p1', 11_500), true);
});
