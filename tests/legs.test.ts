// Sırası gelen Etap: bu Oyuncu şu an hangi Etabı oynamalı, bir Etabı oynuyor mu.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currentLeg, isRunning, legToPlayNow, playerOfLeg } from '../src/game/online/legs.ts';
import { matchOf } from './fixtures.ts';

// Kırmızı (0): r1, r2. Mavi (1): b1, b2. Yeşil (2): g1, g2.
const TEAMS = [
    ['r1', 'r2'],
    ['b1', 'b2'],
    ['g1', 'g2']
];

function racing(options: Parameters<typeof matchOf>[1] = {}) {
    const { match } = matchOf(TEAMS, options);
    match.beginRace();
    return match;
}

test('Önceki Maçta bitirilen Etap, yeni Maçta aynı Tur ve Etap numarasındaki Etabı engellemez', () => {
    const previous = racing({ target: 1, id: 'previous' });
    const finished = legToPlayNow(previous.snapshot(), 'r1', '')!.token;

    const next = racing({ target: 1, id: 'next' });
    assert.equal(legToPlayNow(next.snapshot(), 'r1', finished)?.race.leg, 0);
});

test('Elenmiş Takımın sırası gelen Oyuncusu Etap oynamaz', () => {
    const state = racing({ offline: ['g1', 'g2'] });
    assert.equal(legToPlayNow(state.snapshot(), 'g1', ''), null);
});

test('Yarış başlamadan Etap oynanmaz', () => {
    const { match: state } = matchOf(TEAMS);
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

test('Oyuncunun o an oynadığı Etap Devirle değişir; Devirden sonra eski Etap artık onun değildir', () => {
    const state = racing({ offline: ['r2'] });
    const first = currentLeg(state.snapshot(), 'r1')!.token;
    state.completeLeg('r1', 3000);

    const second = currentLeg(state.snapshot(), 'r1');
    assert.equal(second?.race.leg, 1);
    assert.notEqual(second?.token, first);
});

test('Etabını oynamayan Oyuncunun o an oynadığı Etap yoktur', () => {
    const state = racing({ offline: ['g1', 'g2'] });
    assert.deepEqual(
        ['r2', 'g1', 'spectator'].map(id => currentLeg(state.snapshot(), id)),
        [null, null, null]
    );
});

test('Biten Etabı onu bitiren Oyuncu oynamıştır: Devir olmadıysa sıradaki değil', () => {
    const state = racing({ offline: ['r2'] });
    state.completeLeg('r1', 3000);
    state.completeLeg('r1', 3000);
    const match = state.snapshot();
    assert.equal(playerOfLeg(match, match.races[0], 1), 'r1');
});

test('Süren Etabı sırası gelen Oyuncu, gelecek Etabı Etap sırasındaki Oyuncu oynar', () => {
    const state = racing({ offline: ['b1'] });
    const blue = state.snapshot().races[1];
    assert.deepEqual([playerOfLeg(state.snapshot(), blue, 0), playerOfLeg(state.snapshot(), blue, 1)], ['b2', 'b2']);
    const red = state.snapshot().races[0];
    assert.equal(playerOfLeg(state.snapshot(), red, 1), 'r2');
});

test('Aynı Etabı oynayan bütün Takımlar aynı tohumu alır; sonraki Etabın tohumu farklıdır', () => {
    const state = racing();
    const red = currentLeg(state.snapshot(), 'r1')!.seed;
    const blue = currentLeg(state.snapshot(), 'b1')!.seed;
    state.completeLeg('r1', 3000);
    const redNext = currentLeg(state.snapshot(), 'r2')!.seed;

    assert.equal(red, blue);
    assert.notEqual(red, redNext);
});
