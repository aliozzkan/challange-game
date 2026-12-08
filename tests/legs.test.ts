// Sırası gelen Etap: bu Oyuncu şu an hangi Etabı oynamalı, bir Etabı oynuyor mu.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MatchState } from '../src/game/prototype/online/MatchState.ts';
import { isRunning, legToPlayNow } from '../src/game/prototype/online/legs.ts';

// Kırmızı (0): r1, r2. Mavi (1): b1, b2. Yeşil (2): g1, g2. Etap sırası karıştırılmasın diye random hep 0,999 döner.
const TEAMS = [
    ['r1', 'r2'],
    ['b1', 'b2'],
    ['g1', 'g2']
];

function racing({ target = 3, offline = [] as string[] } = {}) {
    const state = new MatchState(
        TEAMS.map((members, id) => ({ id, members })),
        ['Stroop', 'Typing'],
        target,
        id => !offline.includes(id),
        () => 0.999
    );
    state.beginRace();
    return state;
}

test('Önceki Maçta bitirilen Etap, yeni Maçta aynı Tur ve Etap numarasındaki Etabı engellemez', () => {
    const previous = racing({ target: 1 });
    const finished = legToPlayNow(previous.snapshot(), 'r1', '')!.token;

    const next = racing({ target: 1 });
    assert.equal(legToPlayNow(next.snapshot(), 'r1', finished)?.race.leg, 0);
});

test('Elenmiş Takımın sırası gelen Oyuncusu Etap oynamaz', () => {
    const state = racing({ offline: ['g1', 'g2'] });
    assert.equal(legToPlayNow(state.snapshot(), 'g1', ''), null);
});

test('Yarış başlamadan Etap oynanmaz', () => {
    const state = new MatchState(
        TEAMS.map((members, id) => ({ id, members })),
        ['Stroop', 'Typing'],
        3,
        () => true,
        () => 0.999
    );
    assert.equal(legToPlayNow(state.snapshot(), 'r1', ''), null);
});

test('Az önce bitirilen Etap, Oda Sahibi onaylayana kadar yeniden açılmaz', () => {
    const state = racing();
    const finished = legToPlayNow(state.snapshot(), 'r1', '')!.token;
    assert.equal(legToPlayNow(state.snapshot(), 'r1', finished), null);
});

test('Devirde sıradaki Etabı Takım arkadaşı oynar', () => {
    const state = racing();
    const finished = legToPlayNow(state.snapshot(), 'r1', '')!.token;
    state.completeLeg('r1', 3000);

    assert.equal(legToPlayNow(state.snapshot(), 'r1', finished), null);
    const next = legToPlayNow(state.snapshot(), 'r2', '');
    assert.deepEqual([next?.race.leg, next?.gameKey], [1, 'Typing']);
});

test('Devir olmadıysa (Takım arkadaşı bağlı değil) sıradaki Etabı az önce bitiren Oyuncu oynar', () => {
    const state = racing({ offline: ['r2'] });
    const finished = legToPlayNow(state.snapshot(), 'r1', '')!.token;
    state.completeLeg('r1', 3000);

    assert.equal(legToPlayNow(state.snapshot(), 'r1', finished)?.race.leg, 1);
});

test('Yarışta yalnızca elenmemiş bir Takımın sırası gelen Oyuncusu Etap oynuyor sayılır', () => {
    const state = racing({ offline: ['g1', 'g2'] });
    const match = state.snapshot();
    assert.deepEqual(
        ['r1', 'r2', 'g1', 'spectator'].map(id => isRunning(match, id)),
        [true, false, false, false]
    );
});

test('Yarış dışında kimse Etap oynuyor sayılmaz', () => {
    const state = racing({ target: 1 });
    state.completeLeg('r1', 3000);
    state.completeLeg('r2', 3000);
    assert.equal(state.snapshot().phase, 'matchOver');
    assert.deepEqual([isRunning(null, 'r1'), isRunning(state.snapshot(), 'b1')], [false, false]);
});
