// Maçın zamanlı adımları (MatchClock): Tur Açılışı → yarış → Tur Sonu → yeni Turun Tur Açılışı → ... → Maç Sonu.
// Zaman node:test'in sahte zamanlayıcısıyla ilerletilir.
// Çalıştırma: npm test

import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { MatchClock } from '../src/game/online/MatchClock.ts';
import { ROUND_END_MS, ROUND_INTRO_MS } from '../src/game/online/MatchState.ts';
import type { RoomState } from '../src/game/online/RoomState.ts';
import { GAME_POOL, roomWithTeams } from './fixtures.ts';

/** Kırmızıda Oda Sahibi, Mavide p1; Etap sayısı 1. Oda her değiştiğinde (Room.ts'deki broadcast gibi) sync çağrılır. */
function clockedRoom(t: TestContext) {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const room = roomWithTeams([['owner'], ['p1']]);
    const changed = t.mock.fn(() => clock.sync(Date.now()));
    const schedule = t.mock.fn((ms: number, run: () => void) => void setTimeout(run, ms));
    const clock: MatchClock = new MatchClock(room, { schedule, onChange: changed });
    const change = (action: (room: RoomState) => unknown) => {
        action(room);
        clock.sync(Date.now());
    };
    return { room, change, changed, schedule, tick: (ms: number) => t.mock.timers.tick(ms) };
}

test('Maç Tur Açılışıyla başlar; yarış Tur Açılışı bitince başlar', t => {
    const { room, change, tick } = clockedRoom(t);
    change(room => room.startMatch(GAME_POOL));

    tick(ROUND_INTRO_MS - 1);
    assert.equal(room.matchPhase, 'roundIntro');
    tick(1);
    assert.equal(room.matchPhase, 'racing');
});

test('Yarış başlayınca Oda değişmiş sayılır', t => {
    const { change, changed, tick } = clockedRoom(t);
    change(room => room.startMatch(GAME_POOL));
    tick(ROUND_INTRO_MS);
    assert.equal(changed.mock.callCount(), 1);
});

test('Tur Sonu bitince yeni Turun Tur Açılışı, o da bitince yeni Turun yarışı başlar', t => {
    const { room, change, tick } = clockedRoom(t);
    change(room => room.startMatch(GAME_POOL));
    tick(ROUND_INTRO_MS);
    change(room => room.completeLeg('owner', 3000));
    assert.equal(room.matchPhase, 'roundOver');

    tick(ROUND_END_MS - 1);
    assert.deepEqual([room.currentRound?.round, room.matchPhase], [1, 'roundOver']);
    tick(1);
    assert.deepEqual([room.currentRound?.round, room.matchPhase], [2, 'roundIntro']);
    tick(ROUND_INTRO_MS);
    assert.deepEqual([room.currentRound?.round, room.matchPhase], [2, 'racing']);
});

test('Hedef Sayıya ulaşılınca Maç biter ve yeni Tur başlamaz', t => {
    const { room, change, tick } = clockedRoom(t);
    change(room => room.setTargetScore(1));
    change(room => room.startMatch(GAME_POOL));
    tick(ROUND_INTRO_MS);
    change(room => room.completeLeg('owner', 3000));

    tick(ROUND_END_MS + ROUND_INTRO_MS);
    assert.deepEqual([room.currentRound?.round, room.matchPhase], [1, 'matchOver']);
});

test('Oda aynı Tur aşamasında kaç kez değişirse değişsin o aşama için tek zamanlayıcı kurulur', t => {
    const { change, schedule } = clockedRoom(t);
    change(room => room.startMatch(GAME_POOL));
    change(room => room.setProgress('owner', 0.5));
    change(room => room.setProgress('owner', 0.6));
    assert.equal(schedule.mock.callCount(), 1);
});

test('Tur Açılışında Lobiye dönülüp yeni Maç başlarsa yeni Maçın Tur Açılışı tam sürer', t => {
    const { room, change, tick } = clockedRoom(t);
    change(room => room.startMatch(GAME_POOL));
    tick(ROUND_INTRO_MS / 2);
    change(room => room.endMatch());
    change(room => room.startMatch(GAME_POOL));

    tick(ROUND_INTRO_MS / 2);
    assert.equal(room.matchPhase, 'roundIntro');
    tick(ROUND_INTRO_MS / 2);
    assert.equal(room.matchPhase, 'racing');
});

test('Lobide zamanlayıcı kurulmaz', t => {
    const { change, schedule } = clockedRoom(t);
    change(room => room.addTeam());
    assert.equal(schedule.mock.callCount(), 0);
});

test('Maç Süresi dolunca süren Tur bitince Maç time_up ile biter; sayaç Maç boyunca işler', t => {
    const { room, change, tick } = clockedRoom(t);
    change(room => room.setMatchDuration(5));
    change(room => room.startMatch(GAME_POOL));
    tick(ROUND_INTRO_MS);
    assert.equal(room.snapshot().matchDurationMin, 5);

    tick(5 * 60_000 - ROUND_INTRO_MS - 1);
    assert.equal(room.matchPhase, 'racing');
    tick(1);
    assert.equal(room.matchPhase, 'racing');
    change(room => room.completeLeg('owner', 3000));
    assert.deepEqual([room.matchPhase, room.snapshot().match?.endReason], ['matchOver', 'time_up']);
});

test('Maç Süresi Tur Sonunda dolarsa yeni Tur başlamaz', t => {
    const { room, change, tick } = clockedRoom(t);
    change(room => room.setMatchDuration(5));
    change(room => room.startMatch(GAME_POOL));
    tick(5 * 60_000 - 2000);
    change(room => room.completeLeg('owner', 3000));
    assert.equal(room.matchPhase, 'roundOver');
    tick(2000);
    assert.deepEqual([room.currentRound?.round, room.matchPhase], [1, 'matchOver']);
});

test('Maç Süresi kapalıyken ek zamanlayıcı kurulmaz', t => {
    const { change, schedule } = clockedRoom(t);
    change(room => room.startMatch(GAME_POOL));
    assert.equal(schedule.mock.callCount(), 1);
});
