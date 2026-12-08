// Canlı Yayın kuralları: kim kimi izler, oynayan kimin isteğini kabul eder (.scratch/canli-yayin/issues/02).
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RoomState } from '../src/game/prototype/online/RoomState.ts';
import { mayAsk, mayWatch, watchTarget, type FeedPrefs } from '../src/game/prototype/online/feed.ts';

const ON: FeedPrefs = { off: false, teamId: null };

// Kırmızı (0): owner, r2. Mavi (1): b1, b2. İzleyici: s1. green: Yeşil (2) Takımı da olur: g1, g2.
function room({ race = true, green = false } = {}) {
    const state = new RoomState('owner', 'Ali', 0);
    ['r2', 'b1', 'b2', 's1'].forEach(id => state.add(id, id));
    if (green) {
        state.addTeam();
        ['g1', 'g2'].forEach(id => {
            state.add(id, id);
            state.assign(id, 2);
        });
    }
    state.assign('owner', 0);
    state.assign('r2', 0);
    state.assign('b1', 1);
    state.assign('b2', 1);
    state.startMatch(['Stroop', 'Typing']);
    if (race) state.match!.beginRace();
    return state;
}

const runnerOf = (state: RoomState, teamId: number) => state.match!.races.find(r => r.teamId === teamId)!.runner;
const waiting = (state: RoomState, teamId: number) =>
    state.snapshot().players.find(p => p.teamId === teamId && p.id !== runnerOf(state, teamId))!.id;

test('Sırasını bekleyen Oyuncu kendi Takımının oynayan Oyuncusunu izler', () => {
    const state = room();
    const me = waiting(state, 0);
    assert.deepEqual(watchTarget(state.snapshot(), me, ON), { teamId: 0, runner: runnerOf(state, 0), live: true });
});

test('O an Mini Oyun oynayan Oyuncu kimseyi izlemez', () => {
    const state = room();
    assert.equal(watchTarget(state.snapshot(), runnerOf(state, 0), ON), null);
});

test('Etabını bitirip Devir yapan Oyuncu Takımının yeni oynayan Oyuncusunu izler', () => {
    const state = room();
    const first = runnerOf(state, 0);
    state.match!.completeLeg(first, 4000);
    assert.deepEqual(watchTarget(state.snapshot(), first, ON), { teamId: 0, runner: runnerOf(state, 0), live: true });
    assert.notEqual(runnerOf(state, 0), first);
});

test('Yarış sürmüyorsa (Tur Açılışı, Tur Sonu, Maç sonu, Lobi) yayın yoktur', () => {
    const intro = room({ race: false });
    assert.equal(watchTarget(intro.snapshot(), waiting(intro, 0), ON), null);

    const over = room();
    const watcher = waiting(over, 1);
    over.match!.completeLeg(runnerOf(over, 0), 4000);
    over.match!.completeLeg(runnerOf(over, 0), 4000); // Kırmızı Turu aldı: Tur Sonu
    assert.equal(over.snapshot().match!.phase, 'roundOver');
    assert.equal(watchTarget(over.snapshot(), watcher, ON), null);

    over.endMatch();
    assert.equal(watchTarget(over.snapshot(), watcher, ON), null);
});

test('Canlı Yayını kapatan Oyuncu kimseyi izlemez', () => {
    const state = room();
    assert.equal(watchTarget(state.snapshot(), waiting(state, 0), { off: true, teamId: null }), null);
    assert.equal(watchTarget(state.snapshot(), 's1', { off: true, teamId: null }), null);
});

// Mavi bir Tur alır, sonraki Turun yarışı başlar: lider Mavi.
function blueLeads() {
    const state = room();
    state.match!.completeLeg(runnerOf(state, 1), 4000);
    state.match!.completeLeg(runnerOf(state, 1), 4000);
    state.match!.startRound();
    state.match!.beginRace();
    return state;
}

test('İzleyici Takım seçmediyse lider Takımın oynayan Oyuncusunu izler', () => {
    const state = blueLeads();
    assert.deepEqual(watchTarget(state.snapshot(), 's1', ON), { teamId: 1, runner: runnerOf(state, 1), live: true });
});

test('İzleyici seçtiği Takımı izler, lider başka olsa da', () => {
    const state = blueLeads();
    assert.deepEqual(watchTarget(state.snapshot(), 's1', { off: false, teamId: 0 }), {
        teamId: 0,
        runner: runnerOf(state, 0),
        live: true
    });
});

test('İzleyicinin seçtiği Takım elenirse lider Takımı izler; elenen Takımın yayını olmaz', () => {
    const state = room({ green: true });
    state.remove('g1');
    state.remove('g2'); // Yeşil'in bağlı Oyuncusu kalmadı: elendi, Maç sürüyor
    assert.equal(state.snapshot().match!.phase, 'racing');
    const target = watchTarget(state.snapshot(), 's1', { off: false, teamId: 2 });
    assert.equal(target?.teamId, 0); // Sayılar eşit: lider, kalanların ilki
});

test('Oynayan bir botsa onu gösterir ama yayın beklenmez (botun ekranı yok)', () => {
    const state = new RoomState('owner', 'Ali', 0);
    state.add('bot1', 'Bot', 0, true);
    state.add('s1', 's1');
    state.assign('bot1', 0);
    state.assign('owner', 1);
    state.startMatch(['Stroop']);
    state.match!.beginRace();
    assert.deepEqual(watchTarget(state.snapshot(), 's1', { off: false, teamId: 0 }), {
        teamId: 0,
        runner: 'bot1',
        live: false
    });
});

test('Oynayan yayınını Takım arkadaşlarına ve İzleyicilere verir, rakip Takıma vermez', () => {
    const state = room();
    const runner = runnerOf(state, 0);
    const room1 = state.snapshot();
    assert.equal(mayWatch(room1, waiting(state, 0), runner), true);
    assert.equal(mayWatch(room1, 's1', runner), true);
    assert.equal(mayWatch(room1, 'b1', runner), false);
    assert.equal(mayWatch(room1, 'b2', runner), false);
});

test('Yarış sürmüyorsa ya da istenen Oyuncu artık oynamıyorsa yayın verilmez', () => {
    const state = room();
    const first = runnerOf(state, 0);
    const watcher = waiting(state, 0);
    state.match!.completeLeg(first, 4000); // Devir: artık oynayan watcher
    assert.equal(mayWatch(state.snapshot(), watcher, first), false);
    assert.equal(mayWatch(state.snapshot(), first, first), false);

    const intro = room({ race: false });
    assert.equal(mayWatch(intro.snapshot(), waiting(intro, 0), runnerOf(intro, 0)), false);
});

test('Rakip Takımdan gelen istek, oynayanın sırası gelmeden de reddedilir; Takım arkadaşı ve İzleyici bekletilir', () => {
    const state = room({ race: false }); // Tur Açılışı: kimse henüz oynamıyor
    const runner = runnerOf(state, 0);
    assert.equal(mayAsk(state.snapshot(), 'b1', runner), false);
    assert.equal(mayAsk(state.snapshot(), waiting(state, 0), runner), true);
    assert.equal(mayAsk(state.snapshot(), 's1', runner), true);
    assert.equal(mayAsk(state.snapshot(), 'yok', runner), false);
});
