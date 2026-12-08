// Maç ekranının bu cihazdaki belleği: hangi aşamanın çizileceği, hangi sesin bir kez çalınacağı, geri sayım,
// Etap Sonucu kartının taşınması ve Maç sonu Geri Bildirimi.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { followsRoundEnd, MatchScreenMemory, viewKeyOf, type Me } from '../src/game/online/MatchScreenMemory.ts';
import { COUNTDOWN_MS, ROUND_END_MS } from '../src/game/online/MatchState.ts';
import { legResultCard } from '../src/game/online/matchCards.ts';
import { racingRoom, roomWithTeams, GAME_POOL } from './fixtures.ts';

// Kırmızı (0): r1, r2. Mavi (1): b1, b2. İki Etap.
const TEAMS = [
    ['r1', 'r2'],
    ['b1', 'b2']
];
const R1: Me = { id: 'r1', teamId: 0 };
const B1: Me = { id: 'b1', teamId: 1 };
const SPECTATOR: Me = { id: 's1', teamId: null };
const NOW = 1_000_000;

// Tur Açılışını gören cihaz, sonra yarışın başladığını görür.
function introThenRace(memory: MatchScreenMemory, me: Me, options: { target?: number } = {}) {
    const room = roomWithTeams(TEAMS, { spectators: ['s1'] });
    room.setTargetScore(options.target ?? 3);
    room.startMatch(GAME_POOL);
    const intro = memory.takeCues(room.snapshot().match!, me, NOW);
    room.beginRace(room.currentRound!);
    const race = memory.takeCues(room.snapshot().match!, me, NOW);
    return { room, intro, race };
}

test('BAŞLA Tur Açılışından yarışa geçişte bir kez çalar', () => {
    const memory = new MatchScreenMemory();
    const { room, intro, race } = introThenRace(memory, SPECTATOR);
    assert.deepEqual([intro, race], [[], ['go']]);
    assert.deepEqual(memory.takeCues(room.snapshot().match!, SPECTATOR, NOW), []);
});

test('Tur Açılışını görmeden yarışa gelen cihazda BAŞLA çalmaz', () => {
    const memory = new MatchScreenMemory();
    const room = racingRoom(TEAMS, { spectators: ['s1'] });
    assert.deepEqual(memory.takeCues(room.snapshot().match!, SPECTATOR, NOW), []);
});

test('Sırası gelen Oyuncuya sekme uyarısı; Turun ilk Etabında sıra sesi yok (BAŞLA yeter)', () => {
    const memory = new MatchScreenMemory();
    const { race } = introThenRace(memory, R1);
    assert.deepEqual(race, ['go', 'tabAlert']);
});

test('Devirle sırası gelen Oyuncuya sekme uyarısı ve sıra sesi bir kez', () => {
    const memory = new MatchScreenMemory();
    const room = racingRoom(TEAMS);
    room.completeLeg('r1', 3000);
    const r2: Me = { id: 'r2', teamId: 0 };
    assert.deepEqual(memory.takeCues(room.snapshot().match!, r2, NOW), ['tabAlert', 'turn']);
    assert.deepEqual(memory.takeCues(room.snapshot().match!, r2, NOW), []);
});

test('Tur Sonunda Turu alan Takımda zafer, diğerinde kayıp sesi bir kez; İzleyicide ses yok', () => {
    const room = racingRoom(TEAMS, { spectators: ['s1'] });
    room.completeLeg('b1', 3000);
    room.completeLeg('b2', 3000);
    const match = room.snapshot().match!;
    const [blue, red, spectator] = [B1, R1, SPECTATOR].map(me => {
        const memory = new MatchScreenMemory();
        return [memory.takeCues(match, me, NOW), memory.takeCues(match, me, NOW)];
    });
    assert.deepEqual(blue, [['roundWin'], []]);
    assert.deepEqual(red, [['roundLose'], []]);
    assert.deepEqual(spectator, [[], []]);
});

test('Diğer Takımlar ayrılınca Maç sesi hemen ve bir kez çalar', () => {
    const memory = new MatchScreenMemory();
    const room = racingRoom(TEAMS);
    room.remove('b1');
    room.remove('b2');
    const match = room.snapshot().match!;
    assert.deepEqual(memory.showFrame(match, NOW, null).stage, 'matchOver');
    assert.deepEqual([memory.takeCues(match, R1, NOW), memory.takeCues(match, R1, NOW)], [['victory'], []]);
});

function wonByBlue(memory: MatchScreenMemory, me: Me) {
    const { room } = introThenRace(memory, me, { target: 1 });
    room.completeLeg('b1', 3000);
    room.completeLeg('b2', 3000);
    return room.snapshot().match!;
}

test('Hedef Sayıyla biten Maçta önce son Turun Tur Sonu (Final Turu) gösterilir, süresi dolunca Maç sonu', () => {
    const memory = new MatchScreenMemory();
    const match = wonByBlue(memory, R1);
    assert.equal(memory.showFrame(match, NOW, null).stage, 'finalRound');
    assert.equal(memory.showFrame(match, NOW + ROUND_END_MS - 1, null).stage, 'finalRound');
    assert.equal(memory.showFrame(match, NOW + ROUND_END_MS, null).stage, 'matchOver');
});

test('Final Turunun süresi ekranın onu ilk gösterdiği andan sayılır', () => {
    const memory = new MatchScreenMemory();
    const match = wonByBlue(memory, R1);
    const later = NOW + 60_000;
    assert.equal(memory.showFrame(match, later, null).stage, 'finalRound');
    assert.equal(memory.showFrame(match, later + ROUND_END_MS, null).stage, 'matchOver');
});

test('Hedef Sayıyla biten Maçta önce Tur sesi, Maç sesi Maç sonu gösterilince', () => {
    const memory = new MatchScreenMemory();
    const match = wonByBlue(memory, B1);
    assert.deepEqual(memory.takeCues(match, B1, NOW), ['roundWin']);
    memory.showFrame(match, NOW, null);
    assert.deepEqual(memory.takeCues(match, B1, NOW + 1), []);
    assert.equal(memory.showFrame(match, NOW + ROUND_END_MS, null).stage, 'matchOver');
    assert.deepEqual(memory.takeCues(match, B1, NOW + ROUND_END_MS), ['victory']);
});

test('Yarış başlarken ilk Etabı oynayan Oyuncunun Mini Oyunu geri sayımsız açılır', () => {
    const memory = new MatchScreenMemory();
    const { room } = introThenRace(memory, R1);
    const match = room.snapshot().match!;
    assert.equal(memory.startLeg(match, memory.legToPlay(match, 'r1')!).countdownMs, 0);
});

test('Tur Açılışını görmeden ilk Etabı açan Oyuncu geri sayımı görür', () => {
    const memory = new MatchScreenMemory();
    const match = racingRoom(TEAMS).snapshot().match!;
    assert.equal(memory.startLeg(match, memory.legToPlay(match, 'r1')!).countdownMs, COUNTDOWN_MS);
});

test('Devirle sırası gelen Oyuncunun Mini Oyunu geri sayımla açılır', () => {
    const memory = new MatchScreenMemory();
    const r2: Me = { id: 'r2', teamId: 0 };
    const { room } = introThenRace(memory, r2);
    room.completeLeg('r1', 3000);
    const match = room.snapshot().match!;
    assert.equal(memory.startLeg(match, memory.legToPlay(match, 'r2')!).countdownMs, COUNTDOWN_MS);
});

test('Bitirilen Etap, Oda Sahibi onaylayana kadar yeniden açılmaz', () => {
    const memory = new MatchScreenMemory();
    const room = racingRoom(TEAMS);
    const match = room.snapshot().match!;
    const leg = memory.legToPlay(match, 'r1')!;
    memory.startLeg(match, leg);
    memory.finishLeg(leg.token, legResultCard(room.snapshot(), 'r1', leg.race, 3000));
    assert.equal(memory.legToPlay(match, 'r1'), null);
});

test('Devirde Etap Sonucu kartı hemen gösterilir', () => {
    const memory = new MatchScreenMemory();
    const room = racingRoom(TEAMS);
    const leg = memory.legToPlay(room.snapshot().match!, 'r1')!;
    const result = legResultCard(room.snapshot(), 'r1', leg.race, 3000);
    assert.deepEqual(memory.finishLeg(leg.token, result), result.card);
});

test('Devir olmadıysa Etap Sonucu kartı aynı Oyuncunun sonraki Etabının geri sayımında bir kez gösterilir', () => {
    const memory = new MatchScreenMemory();
    const room = racingRoom(TEAMS);
    room.remove('r2');
    const first = memory.legToPlay(room.snapshot().match!, 'r1')!;
    const result = legResultCard(room.snapshot(), 'r1', first.race, 3000);
    assert.equal(memory.finishLeg(first.token, result), undefined);
    room.completeLeg('r1', 3000);

    const match = room.snapshot().match!;
    const second = memory.legToPlay(match, 'r1')!;
    assert.deepEqual(memory.startLeg(match, second).notice, result.card);
    assert.equal(memory.startLeg(match, second).notice, undefined);
});

test('Maç sonu Geri Bildirimi Maç başına bir kez sorulur; o Maçta açılan Mini Oyunlarla', () => {
    const memory = new MatchScreenMemory();
    const room = racingRoom(TEAMS);
    const match = room.snapshot().match!;
    memory.startLeg(match, memory.legToPlay(match, 'r1')!);
    memory.startLeg(match, memory.legToPlay(match, 'r1')!);
    assert.deepEqual(memory.takeFeedbackGames(match.id), ['Stroop']);
    assert.equal(memory.takeFeedbackGames(match.id), null);
});

test('Mini Oyun açılmamış Maçta Geri Bildirim beğenisiz sorulur', () => {
    const memory = new MatchScreenMemory();
    assert.deepEqual(memory.takeFeedbackGames('other'), []);
});

test('Tur Sonunda kazanılan Sayı animasyonu her Tur için bir kez', () => {
    const memory = new MatchScreenMemory();
    const room = racingRoom(TEAMS);
    room.completeLeg('b1', 3000);
    room.completeLeg('b2', 3000);
    const match = room.snapshot().match!;
    assert.deepEqual([memory.takeRoundPointsAnimation(match), memory.takeRoundPointsAnimation(match)], [true, false]);
});

test('Ara çubuğu yalnızca bir önceki Turun Tur Sonundan Tur Açılışına geçişte kesintisiz akar', () => {
    const room = racingRoom(TEAMS);
    room.completeLeg('b1', 3000);
    room.completeLeg('b2', 3000);
    const roundOver = viewKeyOf(room.snapshot().match!, 'roundOver');
    room.startNextRound(room.currentRound!);
    const intro = viewKeyOf(room.snapshot().match!, 'roundIntro');
    assert.equal(followsRoundEnd(roundOver, intro), true);
    assert.equal(followsRoundEnd(null, intro), false);
    assert.equal(followsRoundEnd({ ...roundOver, matchId: 'other' }, intro), false);
});
