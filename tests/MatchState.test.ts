// Maçın beyni (MatchState): Tur Açılışı, Etap Sonucu ve Etap Kralı kuralları.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstLegOf, legResult, MatchState } from '../src/game/prototype/online/MatchState.ts';

// Takım başına Oyuncular (Kırmızı 0, Mavi 1, ...). Etap sırası karıştırılmasın diye random hep 0,999 döner.
function match({
    teams = [
        ['r1', 'r2'],
        ['b1', 'b2']
    ],
    target = 3,
    offline = [] as string[]
} = {}) {
    const online = new Set(teams.flat().filter(id => !offline.includes(id)));
    const state = new MatchState(
        teams.map((members, id) => ({ id, members })),
        ['Stroop', 'Typing', 'Mash'],
        target,
        id => online.has(id),
        () => 0.999
    );
    return { state, online };
}

test('Maç Tur Açılışıyla başlar; Tur Açılışında Etap bitirilemez, Tur Açılışı bitince yarış başlar', () => {
    const { state } = match();
    assert.equal(state.snapshot().phase, 'roundIntro');
    assert.equal(state.completeLeg('r1', 4000), false);

    assert.equal(state.beginRace(), true);
    assert.equal(state.snapshot().phase, 'racing');
    assert.equal(state.completeLeg('r1', 4000), true);
});

test('Etap Sonucu, aynı Etabı tamamlayan rakiplere göre Etap Süresiyle belirlenir', () => {
    const { state } = match();
    state.beginRace();
    state.completeLeg('b1', 5000); // Mavi 1. Etabı önce bitirdi ama daha yavaş
    let legs = state.snapshot().legs;
    assert.deepEqual(legResult(legs, 0, 1), { rank: 1, rivals: 0 }); // şimdilik 1.

    state.completeLeg('r1', 4000);
    legs = state.snapshot().legs;
    assert.deepEqual(legResult(legs, 0, 0), { rank: 1, rivals: 1 });
    assert.deepEqual(legResult(legs, 0, 1), { rank: 2, rivals: 1 });
});

test('Etap Süresi bilinmeyen Etap sıralamaya girmez', () => {
    const { state } = match();
    state.beginRace();
    state.completeLeg('r1');
    state.completeLeg('b1', Number.NaN);
    state.completeLeg('b2', 3000); // Mavi 2. Etapta
    const legs = state.snapshot().legs;
    assert.deepEqual(legResult(legs, 0, 0), { rank: null, rivals: 0 });
    assert.deepEqual(legResult(legs, 0, 1), { rank: null, rivals: 0 });
    assert.deepEqual(legResult(legs, 1, 1), { rank: 1, rivals: 0 });
});

test('Henüz bildirilmemiş bir Etap Süresinin sırası önceden hesaplanabilir', () => {
    const { state } = match();
    state.beginRace();
    state.completeLeg('b1', 5000);
    // Kırmızı'nın Oyuncusu 4,2 sn'de bitirdi; Oda Sahibine haber henüz ulaşmadı.
    assert.deepEqual(legResult(state.snapshot().legs, 0, 0, 4200), { rank: 1, rivals: 1 });
    assert.deepEqual(legResult(state.snapshot().legs, 0, 0, 6000), { rank: 2, rivals: 1 });
});

test('Etap Sonuçları yalnızca süren Turunkiler olarak gösterilir', () => {
    const { state } = match({ teams: [['r1'], ['b1']] });
    state.beginRace();
    state.completeLeg('r1', 4000);
    assert.equal(state.snapshot().legs.length, 1);
    state.startRound();
    assert.deepEqual(state.snapshot().legs, []);
});

test('Etap Kralı, en az bir rakibin de tamamladığı Etaplardaki birinciliklerle belirlenir; berabere kalanların hepsi Etap Kralıdır', () => {
    const { state } = match();
    // 1. Tur: Kırmızı'dan r1 1. Etabı Mavi'den b1'den hızlı bitirdi. r2 2. Etabı rakipsiz bitirip Turu aldı.
    state.beginRace();
    state.completeLeg('b1', 5000);
    state.completeLeg('r1', 4000);
    state.completeLeg('r2', 1000);
    assert.deepEqual(state.snapshot().legKing, { players: ['r1'], firsts: 1 });

    // 2. Tur: b1 1. Etapta r1'den hızlı; b2 2. Etabı rakipsiz bitirip Turu aldı.
    state.startRound();
    state.beginRace();
    state.completeLeg('r1', 6000);
    state.completeLeg('b1', 5500);
    state.completeLeg('b2', 900);
    assert.deepEqual(state.snapshot().legKing, { players: ['r1', 'b1'], firsts: 1 });
});

test('Hiçbir Etap rakipli tamamlanmadıysa Etap Kralı yoktur', () => {
    const { state } = match({ teams: [['r1'], ['b1']] });
    state.beginRace();
    state.completeLeg('r1', 4000);
    assert.equal(state.snapshot().legKing, null);
});

test('Tur Açılışında Oyuncunun ilk Etabı, Etap sırasındaki yeridir', () => {
    const { state } = match();
    const { races } = state.snapshot();
    assert.equal(firstLegOf(races, 'r1'), 0);
    assert.equal(firstLegOf(races, 'r2'), 1);
});

test('Etap sırasındaki ilk Oyuncu bağlı değilse ilk Etabı ondan sonraki bağlı Oyuncu oynar', () => {
    const { state } = match({
        teams: [
            ['r1', 'r2', 'r3'],
            ['b1', 'b2']
        ],
        offline: ['r1']
    });
    const { races } = state.snapshot();
    assert.equal(firstLegOf(races, 'r2'), 0);
    assert.equal(firstLegOf(races, 'r3'), 2);
});

test('İzleyicinin ve elenmiş Takımın Oyuncusunun Etabı yoktur', () => {
    const { state } = match({ teams: [['r1'], ['b1'], ['g1']], offline: ['g1'] });
    const { races } = state.snapshot();
    assert.equal(firstLegOf(races, 'izleyici'), null);
    assert.equal(firstLegOf(races, 'g1'), null);
});
