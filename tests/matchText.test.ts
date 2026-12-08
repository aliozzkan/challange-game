// Maç ekranının bantlarında yazanlar: yarışta Oyuncunun durumu ve Maç sonucu.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchOverSummary, statusBand } from '../src/game/prototype/online/matchText.ts';
import type { RoomSnapshot } from '../src/game/prototype/online/RoomState.ts';
import { ACCENT, ALERT, MUTED, teamColor } from '../src/game/ui/palette.ts';
import { racingRoom } from './fixtures.ts';

// Kırmızı (0): r1, r2. Mavi (1): b1, b2. İki Etap: Stroop, Typing.
const TEAMS = [
    ['r1', 'r2'],
    ['b1', 'b2']
];
const gameName = (key: string | undefined) => key ?? '';

test('Yarışta İzleyiciye bant izlemesini ve Tepki göndermesini söyler', () => {
    const room = racingRoom(TEAMS, { spectators: ['s1'] }).snapshot();
    assert.deepEqual(statusBand(room, 's1', gameName), {
        text: 'İzleyicisin: yarışı izle, Tepki gönder',
        teamId: null
    });
});

test('Sırası gelen Oyuncuya bant Mini Oyunu Takım renginde söyler', () => {
    const room = racingRoom(TEAMS).snapshot();
    assert.deepEqual(statusBand(room, 'r1', gameName), { text: 'Sıra sende: Stroop', teamId: 0 });
});

test('Sırası gelmeyen Oyuncuya bant kimin oynadığını ve kaç Etap sonra sırasının geldiğini söyler', () => {
    const room = racingRoom(TEAMS).snapshot();
    assert.equal(statusBand(room, 'r2', gameName).text, 'r1 oynuyor: Stroop  ·  Sıran 1 Etap sonra');
});

test('Etabını bitiren Oyuncuya bant Takım arkadaşının oynadığını ve Etabını bitirdiğini söyler', () => {
    const state = racingRoom(TEAMS);
    state.completeLeg('r1', 3000);
    assert.equal(statusBand(state.snapshot(), 'r1', gameName).text, 'r2 oynuyor: Typing  ·  Etabını bitirdin');
});

test('Takımı elenen Oyuncuya bant nötr renkte Takımının elendiğini söyler', () => {
    const room = racingRoom(TEAMS).snapshot();
    const match = room.match!;
    const outRoom = { ...room, match: { ...match, races: match.races.map(r => ({ ...r, out: r.teamId === 0 })) } };
    assert.deepEqual(statusBand(outRoom, 'r2', gameName), { text: 'Takımın elendi', teamId: null });
});

function wonByBlue(): RoomSnapshot {
    const state = racingRoom(TEAMS, { target: 1, spectators: ['s1'] });
    state.completeLeg('b1', 3000);
    state.completeLeg('b2', 3000);
    return state.snapshot();
}

test('Hedef Sayıyla biten Maçta kazanan Takıma ZAFER, kaybedene MAĞLUBİYET', () => {
    const room = wonByBlue();
    assert.deepEqual(matchOverSummary(room, 'b1'), {
        headline: 'ZAFER!',
        detail: 'Mavi Takımı 1 Sayıya ilk ulaştı.',
        color: ACCENT
    });
    assert.deepEqual(matchOverSummary(room, 'r1'), {
        headline: 'MAĞLUBİYET',
        detail: 'Mavi Takımı 1 Sayıya ilk ulaştı.',
        color: ALERT
    });
});

test('İzleyiciye Maç sonu kazananı Takım renginde söyler', () => {
    const summary = matchOverSummary(wonByBlue(), 's1');
    assert.deepEqual([summary.headline, summary.color], ['Kazanan: Mavi', teamColor(1)]);
});

test('Diğer Takımlar ayrılınca Maçı kalan Takım alır: kalan Takıma ve İzleyiciye ayrı açıklama', () => {
    const state = racingRoom(TEAMS, { spectators: ['s1'] });
    state.remove('b1');
    state.remove('b2');
    const room = state.snapshot();
    assert.equal(matchOverSummary(room, 'r1').detail, 'Diğer Takımlar ayrıldı: Maç sizin!');
    assert.equal(matchOverSummary(room, 's1').detail, 'Diğer Takımlar ayrıldı: Maçı Kırmızı aldı.');
});

test('Kazanansız biten Maçta sonuç nötr', () => {
    const room = racingRoom(TEAMS).snapshot();
    const noTeam = { ...room, match: { ...room.match!, phase: 'matchOver' as const, endReason: 'no_team' as const } };
    assert.deepEqual(matchOverSummary(noTeam, 'r1'), {
        headline: 'Maç bitti',
        detail: 'Bütün Takımlar Odadan ayrıldı.',
        color: MUTED
    });
});
