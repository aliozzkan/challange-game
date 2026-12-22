// Maçın beyni (MatchState): Tur Açılışı, Devir, elenme, Sayı, Etap Sonucu ve Etap Kralı kuralları.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstLegOf, legResult, winsMatchWithRound, type MatchState } from '../src/game/online/MatchState.ts';
import { GAME_POOL, matchOf } from './fixtures.ts';

const TWO_PAIRS = [
    ['r1', 'r2'],
    ['b1', 'b2']
];
const SOLOS = [['r1'], ['b1']];

const raceOf = (match: MatchState, teamId: number) => match.snapshot().races.find(r => r.teamId === teamId)!;

function racing(teams = TWO_PAIRS, options: Parameters<typeof matchOf>[1] = {}) {
    const fixture = matchOf(teams, options);
    fixture.match.beginRace();
    return fixture;
}

test('Maç Tur Açılışıyla başlar', () => {
    const { match } = matchOf(TWO_PAIRS);
    assert.equal(match.snapshot().phase, 'roundIntro');
    assert.equal(match.snapshot().round, 1);
});

test('Tur Açılışında Etap bitirilemez', () => {
    const { match } = matchOf(TWO_PAIRS);
    assert.equal(match.completeLeg('r1', 4000), false);
    assert.deepEqual(match.snapshot().legs, []);
});

test('Tur Açılışı bitince yarış başlar ve Etap bitirilebilir', () => {
    const { match } = matchOf(TWO_PAIRS);
    assert.equal(match.beginRace(), true);
    assert.equal(match.snapshot().phase, 'racing');
    assert.equal(match.completeLeg('r1', 4000), true);
});

test('Yarış yalnızca Tur Açılışından başlatılabilir', () => {
    const { match } = racing();
    assert.equal(match.beginRace(), false);
});

test('Her Etabın Mini Oyunu havuzdan seçilir; Etap sayısı Takımdaki Oyuncu sayısıdır', () => {
    const { match } = matchOf(TWO_PAIRS);
    assert.deepEqual(match.snapshot().games, ['Stroop', 'Typing']);
});

test('Etabını bitiren Oyuncu yarışı Takımdaki sıradaki Oyuncuya devreder', () => {
    const { match } = racing();
    match.completeLeg('r1', 4000);
    assert.deepEqual([raceOf(match, 0).leg, raceOf(match, 0).runner], [1, 'r2']);
});

test('Sırası olmayan Oyuncu Etap bitiremez', () => {
    const { match } = racing();
    assert.equal(match.completeLeg('r2', 4000), false);
    assert.equal(raceOf(match, 0).leg, 0);
});

test('Sıradaki Oyuncunun bağlantısı koptuysa Devir olmaz, Etabı bitiren Oyuncu sonraki Etabı da oynar', () => {
    const { match, online } = racing([
        ['r1', 'r2', 'r3'],
        ['b1', 'b2', 'b3']
    ]);
    online.delete('r2');
    match.completeLeg('r1', 4000);
    assert.deepEqual([raceOf(match, 0).leg, raceOf(match, 0).runner], [1, 'r1']);
});

test('Etabı oynayan Oyuncu Odadan çıkarsa Etabı bağlı bir Takım arkadaşı baştan devralır', () => {
    const { match, online } = racing();
    match.setProgress('r1', 0.6);
    online.delete('r1');
    match.playerLeft('r1');
    const race = raceOf(match, 0);
    assert.deepEqual([race.leg, race.runner, race.progress], [0, 'r2', 0]);
});

test('Bağlı hiçbir Oyuncusu kalmayan Takım elenir, kalan Takımlarla Maç sürer', () => {
    const { match, online } = racing([['r1'], ['b1'], ['g1']]);
    online.delete('g1');
    match.playerLeft('g1');
    assert.equal(raceOf(match, 2).out, true);
    assert.equal(match.snapshot().phase, 'racing');
});

test('Bağlı Oyuncusu olmadan başlayan Takım Maça girmeden elenir', () => {
    const { match } = matchOf([['r1'], ['b1'], ['g1']], { offline: ['g1'] });
    assert.equal(raceOf(match, 2).out, true);
});

test('Elenen Takım sonraki Turlarda da elenmiş kalır, Oyuncusu geri bağlansa da', () => {
    const { match, online } = racing([['r1'], ['b1'], ['g1']]);
    online.delete('g1');
    match.playerLeft('g1');
    online.add('g1');
    match.completeLeg('r1', 4000);
    match.startRound();
    assert.equal(raceOf(match, 2).out, true);
});

test('Elenen Takımın Oyuncusu Etap bitiremez', () => {
    const { match, online } = racing([['r1'], ['b1'], ['g1']]);
    online.delete('g1');
    match.playerLeft('g1');
    assert.equal(match.completeLeg('g1', 4000), false);
});

test('Tek Takım kalınca Maçı o kazanır, Sayısı Hedef Sayıdan az olsa da', () => {
    const { match, online } = racing(SOLOS);
    online.delete('b1');
    match.playerLeft('b1');
    const snapshot = match.snapshot();
    assert.deepEqual([snapshot.phase, snapshot.winner, snapshot.roundWinner], ['matchOver', 0, null]);
    assert.equal(snapshot.scores[0], 0);
});

test('Bütün Takımların bağlantısı aynı anda koparsa Maç kazanansız biter', () => {
    const { match, online } = racing(SOLOS);
    online.clear();
    match.playerLeft('r1');
    assert.deepEqual([match.snapshot().phase, match.snapshot().winner], ['matchOver', null]);
});

test('Son Etabı ilk bitiren Takım Turu ve 1 Sayı alır, Tur Sonu başlar', () => {
    const { match } = racing();
    match.completeLeg('b1', 4000);
    match.completeLeg('b2', 4000);
    const snapshot = match.snapshot();
    assert.deepEqual([snapshot.phase, snapshot.roundWinner, snapshot.scores], ['roundOver', 1, { 0: 0, 1: 1 }]);
});

test('Tur Sonunda Turu alan Takımın o Turda kazandığı Sayı bilinir', () => {
    const { match } = racing(SOLOS);
    match.completeLeg('b1', 4000);
    assert.equal(match.snapshot().roundPoints, 1);
});

test('Turu alan Takım yokken kazanılan Sayı sıfırdır', () => {
    const { match } = racing(SOLOS);
    match.completeLeg('b1', 4000);
    match.startRound();
    assert.equal(match.snapshot().roundPoints, 0);
});

test('Tur Sonunda Etap bitirilemez', () => {
    const { match } = racing(SOLOS);
    match.completeLeg('r1', 4000);
    assert.equal(match.completeLeg('b1', 4000), false);
});

test('Hedef Sayıya ulaşan Takım Maçı kazanır', () => {
    const { match } = racing(SOLOS, { target: 2 });
    match.completeLeg('r1', 4000);
    match.startRound();
    match.beginRace();
    match.completeLeg('r1', 4000);
    const snapshot = match.snapshot();
    assert.deepEqual([snapshot.phase, snapshot.winner, snapshot.scores[0]], ['matchOver', 0, 2]);
});

test('Turu alınca Hedef Sayıya ulaşacak Takımın Maçı da alacağı Oda Sahibinden önce bilinir', () => {
    const { match } = racing(SOLOS, { target: 2 });
    match.completeLeg('r1', 4000);
    match.startRound();
    const snapshot = match.snapshot();
    assert.deepEqual([winsMatchWithRound(snapshot, 0), winsMatchWithRound(snapshot, 1)], [true, false]);
});

test('Maç sürerken bitiş nedeni yoktur', () => {
    const { match } = racing(SOLOS, { target: 2 });
    match.completeLeg('r1', 4000);
    assert.equal(match.snapshot().endReason, null);
});

test('Hedef Sayıya ulaşılarak biten Maçın bitiş nedeni bilinir', () => {
    const { match } = racing(SOLOS, { target: 1 });
    match.completeLeg('r1', 4000);
    assert.equal(match.snapshot().endReason, 'target_reached');
});

test('Tek Takım kaldığı için biten Maçın bitiş nedeni bilinir', () => {
    const { match, online } = racing(SOLOS);
    online.delete('b1');
    match.playerLeft('b1');
    assert.equal(match.snapshot().endReason, 'last_team');
});

test('Hiç Takım kalmadığı için biten Maçın bitiş nedeni bilinir', () => {
    const { match, online } = racing(SOLOS);
    online.clear();
    match.playerLeft('r1');
    assert.equal(match.snapshot().endReason, 'no_team');
});

test('Yeni Tur, Tur Açılışıyla ve ilk Etaptan başlar', () => {
    const { match } = racing();
    match.completeLeg('r1', 4000);
    match.completeLeg('r2', 4000);
    match.startRound();
    const snapshot = match.snapshot();
    assert.deepEqual([snapshot.round, snapshot.phase, snapshot.roundWinner], [2, 'roundIntro', null]);
    assert.deepEqual([raceOf(match, 0).leg, raceOf(match, 0).runner], [0, 'r1']);
});

test('Etap içindeki ilerleme 0 ile 1 arasına sınırlanır', () => {
    const { match } = racing();
    match.setProgress('r1', 1.7);
    assert.equal(raceOf(match, 0).progress, 1);
    match.setProgress('r1', -0.3);
    assert.equal(raceOf(match, 0).progress, 0);
});

test('Sayı olmayan ilerleme yok sayılır', () => {
    const { match } = racing();
    match.setProgress('r1', 0.5);
    assert.equal(match.setProgress('r1', Number.NaN), false);
    assert.equal(raceOf(match, 0).progress, 0.5);
});

test('İlerleme yalnızca değiştiyse durum değişmiş sayılır', () => {
    const { match } = racing();
    assert.equal(match.setProgress('r1', 0.5), true);
    assert.equal(match.setProgress('r1', 0.5), false);
});

test('İlerlemeyi yalnızca yarış sürerken Etabı oynayan Oyuncu bildirebilir', () => {
    const { match } = matchOf(TWO_PAIRS);
    assert.equal(match.setProgress('r1', 0.5), false);
    match.beginRace();
    assert.equal(match.setProgress('r2', 0.5), false);
    assert.equal(raceOf(match, 0).progress, 0);
});

test('Devirde yeni Oyuncunun ilerlemesi sıfırdan başlar', () => {
    const { match } = racing();
    match.setProgress('r1', 0.8);
    match.completeLeg('r1', 4000);
    assert.equal(raceOf(match, 0).progress, 0);
});

test('Etap Süresi milisaniyeye yuvarlanarak kaydedilir', () => {
    const { match } = racing();
    match.completeLeg('r1', 4000.6);
    assert.equal(match.snapshot().legs[0].ms, 4001);
});

test('Geçersiz Etap Süresiyle de Etap tamamlanır ama süresi bilinmez', () => {
    const { match } = racing();
    assert.equal(match.completeLeg('r1', -1), true);
    match.completeLeg('b1', Number.POSITIVE_INFINITY);
    match.completeLeg('r2', Number.NaN);
    assert.deepEqual(
        match.snapshot().legs.map(l => l.ms),
        [null, null, null]
    );
});

test('Etap Sonucu, aynı Etabı tamamlayan rakiplere göre Etap Süresiyle belirlenir', () => {
    const { match } = racing();
    match.completeLeg('b1', 5000); // Mavi 1. Etabı önce bitirdi ama daha yavaş
    let legs = match.snapshot().legs;
    assert.deepEqual(legResult(legs, 0, 1), { rank: 1, rivals: 0 }); // şimdilik 1.

    match.completeLeg('r1', 4000);
    legs = match.snapshot().legs;
    assert.deepEqual(legResult(legs, 0, 0), { rank: 1, rivals: 1 });
    assert.deepEqual(legResult(legs, 0, 1), { rank: 2, rivals: 1 });
});

test('Etap Süresi bilinmeyen Etap sıralamaya girmez', () => {
    const { match } = racing();
    match.completeLeg('r1');
    match.completeLeg('b1', Number.NaN);
    match.completeLeg('b2', 3000); // Mavi 2. Etapta
    const legs = match.snapshot().legs;
    assert.deepEqual(legResult(legs, 0, 0), { rank: null, rivals: 0 });
    assert.deepEqual(legResult(legs, 0, 1), { rank: null, rivals: 0 });
    assert.deepEqual(legResult(legs, 1, 1), { rank: 1, rivals: 0 });
});

test('Henüz bildirilmemiş bir Etap Süresinin sırası önceden hesaplanabilir', () => {
    const { match } = racing();
    match.completeLeg('b1', 5000);
    // Kırmızı'nın Oyuncusu 4,2 sn'de bitirdi; Oda Sahibine haber henüz ulaşmadı.
    assert.deepEqual(legResult(match.snapshot().legs, 0, 0, 4200), { rank: 1, rivals: 1 });
    assert.deepEqual(legResult(match.snapshot().legs, 0, 0, 6000), { rank: 2, rivals: 1 });
});

test('Etap Sonuçları yalnızca süren Turunkiler olarak gösterilir', () => {
    const { match } = racing(SOLOS);
    match.completeLeg('r1', 4000);
    assert.equal(match.snapshot().legs.length, 1);
    match.startRound();
    assert.deepEqual(match.snapshot().legs, []);
});

test('Etap Kralı, en az bir rakibin de tamamladığı Etaplardaki birinciliklerle belirlenir; berabere kalanların hepsi Etap Kralıdır', () => {
    const { match } = racing();
    // 1. Tur: Kırmızı'dan r1 1. Etabı Mavi'den b1'den hızlı bitirdi. r2 2. Etabı rakipsiz bitirip Turu aldı.
    match.completeLeg('b1', 5000);
    match.completeLeg('r1', 4000);
    match.completeLeg('r2', 1000);
    assert.deepEqual(match.snapshot().legKing, { players: ['r1'], firsts: 1 });

    // 2. Tur: b1 1. Etapta r1'den hızlı; b2 2. Etabı rakipsiz bitirip Turu aldı.
    match.startRound();
    match.beginRace();
    match.completeLeg('r1', 6000);
    match.completeLeg('b1', 5500);
    match.completeLeg('b2', 900);
    assert.deepEqual(match.snapshot().legKing, { players: ['r1', 'b1'], firsts: 1 });
});

test('Hiçbir Etap rakipli tamamlanmadıysa Etap Kralı yoktur', () => {
    const { match } = racing(SOLOS);
    match.completeLeg('r1', 4000);
    assert.equal(match.snapshot().legKing, null);
});

test('Tur Açılışında Oyuncunun ilk Etabı, Etap sırasındaki yeridir', () => {
    const { match } = matchOf(TWO_PAIRS);
    const { races } = match.snapshot();
    assert.equal(firstLegOf(races, 'r1'), 0);
    assert.equal(firstLegOf(races, 'r2'), 1);
});

test('Etap sırasındaki ilk Oyuncu bağlı değilse ilk Etabı ondan sonraki bağlı Oyuncu oynar', () => {
    const { match } = matchOf(
        [
            ['r1', 'r2', 'r3'],
            ['b1', 'b2', 'b3']
        ],
        { offline: ['r1'] }
    );
    const { races } = match.snapshot();
    assert.equal(firstLegOf(races, 'r2'), 0);
    assert.equal(firstLegOf(races, 'r3'), 2);
});

test('İzleyicinin ve elenmiş Takımın Oyuncusunun Etabı yoktur', () => {
    const { match } = matchOf([['r1'], ['b1'], ['g1']], { offline: ['g1'] });
    const { races } = match.snapshot();
    assert.equal(firstLegOf(races, 'izleyici'), null);
    assert.equal(firstLegOf(races, 'g1'), null);
});

test('Maç boş ya da eşit olmayan Takımlarla kurulamaz', () => {
    assert.throws(() => matchOf([['r1'], []]), /en az bir Oyuncu/);
    assert.throws(() => matchOf([['r1', 'r2'], ['b1']]), /eşit/);
});

test('Maç, her Etaba bir Mini Oyun yetmeyen havuzla kurulamaz', () => {
    const fourEach = [
        ['r1', 'r2', 'r3', 'r4'],
        ['b1', 'b2', 'b3', 'b4']
    ];
    assert.equal(GAME_POOL.length, 3);
    assert.throws(() => matchOf(fourEach), /Mini Oyun/);
});

test('Maç Süresi Tur ortasında dolarsa Tur tamamlanır, sonra en çok Sayısı olan Takım kazanır (time_up)', () => {
    const { match } = racing(SOLOS, { target: 5, durationMin: 5 });
    match.completeLeg('r1', 3000);
    match.startRound();
    match.beginRace();
    assert.equal(match.timeUp(), true);
    assert.equal(match.snapshot().phase, 'racing');

    match.completeLeg('r1', 3000);
    const { phase, winner, endReason, scores } = match.snapshot();
    assert.deepEqual([phase, winner, endReason, scores[0]], ['matchOver', 0, 'time_up', 2]);
});

test('Maç Süresi Tur Sonunda dolarsa yeni Tur başlamaz ve Maç hemen biter', () => {
    const { match } = racing(SOLOS, { target: 5, durationMin: 5 });
    match.completeLeg('b1', 3000);
    assert.equal(match.snapshot().phase, 'roundOver');
    match.timeUp();
    const { phase, winner, endReason } = match.snapshot();
    assert.deepEqual([phase, winner, endReason], ['matchOver', 1, 'time_up']);
    assert.equal(match.round, 1);
});

test('Maç Süresi Tur Açılışında dolarsa Maç hemen biter', () => {
    const { match } = racing(SOLOS, { target: 5, durationMin: 5 });
    match.completeLeg('r1', 3000);
    match.startRound();
    match.timeUp();
    assert.deepEqual(
        [match.snapshot().phase, match.snapshot().winner, match.snapshot().endReason],
        ['matchOver', 0, 'time_up']
    );
});

test('Hedef Sayı süreden önce gelirse Maç target_reached ile biter ve süre dolması etkisizdir', () => {
    const { match } = racing(SOLOS, { target: 1, durationMin: 5 });
    match.completeLeg('r1', 3000);
    assert.equal(match.timeUp(), false);
    assert.deepEqual([match.snapshot().endReason, match.snapshot().winner], ['target_reached', 0]);
});

function tiedAtTimeUp(teams = SOLOS) {
    const fixture = racing(teams, { target: 5, durationMin: 5 });
    const { match } = fixture;
    match.completeLeg('r1', 3000);
    match.startRound();
    match.beginRace();
    match.completeLeg('b1', 3000);
    match.timeUp();
    return fixture;
}

test('Süre dolunca en çok Sayıda beraberlik varsa Tur Sonundan sonra Final Turu başlar, yalnızca finalistler yarışır', () => {
    const { match } = tiedAtTimeUp([['r1'], ['b1'], ['g1']]);
    assert.deepEqual([match.snapshot().phase, match.snapshot().finalNext], ['roundOver', true]);
    match.startRound();
    const snap = match.snapshot();
    assert.deepEqual([snap.phase, snap.final, snap.races.map(r => r.teamId)], ['roundIntro', true, [0, 1]]);
    assert.equal(firstLegOf(snap.races, 'g1'), null);
});

test('Final Turunu ilk bitiren Maçı kazanır (final_round) ve Maç Süresi işlemez', () => {
    const { match } = tiedAtTimeUp();
    match.startRound();
    match.beginRace();
    assert.equal(match.timeUp(), false);
    match.completeLeg('b1', 3000);
    const { phase, winner, endReason } = match.snapshot();
    assert.deepEqual([phase, winner, endReason], ['matchOver', 1, 'final_round']);
});

test('Maç Süresi Tur Açılışında dolup berabere kalınırsa Final Turu hemen başlar', () => {
    const { match } = racing(SOLOS, { target: 5, durationMin: 5 });
    match.completeLeg('r1', 3000);
    match.startRound();
    match.beginRace();
    match.completeLeg('b1', 3000);
    match.startRound();
    match.timeUp();
    const snap = match.snapshot();
    assert.deepEqual([snap.phase, snap.final, snap.races.length], ['roundIntro', true, 2]);
});

test('Final sırasında bir finalist elenirse kalan finalist kazanır (last_team)', () => {
    const { match, online } = tiedAtTimeUp();
    match.startRound();
    match.beginRace();
    online.delete('r1');
    match.playerLeft('r1');
    const { phase, winner, endReason } = match.snapshot();
    assert.deepEqual([phase, winner, endReason], ['matchOver', 1, 'last_team']);
});

test('Final sırasında bütün finalistler elenirse kazanan yoktur (no_team)', () => {
    const { match, online } = tiedAtTimeUp();
    match.startRound();
    match.beginRace();
    online.delete('r1');
    online.delete('b1');
    match.playerLeft('r1');
    match.playerLeft('b1');
    assert.deepEqual([match.snapshot().winner, match.snapshot().endReason], [null, 'no_team']);
});

test('Maç Süresi kapalıyken snapshot süreyi null gösterir', () => {
    assert.equal(matchOf(SOLOS).match.snapshot().durationMin, null);
    assert.equal(matchOf(SOLOS, { durationMin: 10 }).match.snapshot().durationMin, 10);
});
