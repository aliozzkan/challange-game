// Canlı Yayın kuralları: kim kimi izler, oynayan kimin isteğini kabul eder (.scratch/canli-yayin/issues/02).
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RoomState } from '../src/game/online/RoomState.ts';
import { roomWithTeams } from './fixtures.ts';
import { FeedChoice, feedView, mayAsk, mayWatch, watchTarget, type FeedPrefs } from '../src/game/online/feed.ts';

const ON: FeedPrefs = { off: false, teamId: null };

// Kırmızı (0): owner, r2. Mavi (1): b1, b2. İzleyici: s1. green: Yeşil (2) Takımı da olur: g1, g2.
function room({ race = true, green = false } = {}) {
    const teams = [
        ['owner', 'r2'],
        ['b1', 'b2']
    ];
    const state = roomWithTeams(green ? [...teams, ['g1', 'g2']] : teams, { spectators: ['s1'] });
    state.startMatch(['Stroop', 'Typing']);
    if (race) state.beginRace(state.currentRound!);
    return state;
}

const runnerOf = (state: RoomState, teamId: number) =>
    state.snapshot().match!.races.find(r => r.teamId === teamId)!.runner;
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
    state.completeLeg(first, 4000);
    assert.deepEqual(watchTarget(state.snapshot(), first, ON), { teamId: 0, runner: runnerOf(state, 0), live: true });
    assert.notEqual(runnerOf(state, 0), first);
});

test('Yarış sürmüyorsa (Tur Açılışı, Tur Sonu, Maç sonu, Lobi) yayın yoktur', () => {
    const intro = room({ race: false });
    assert.equal(watchTarget(intro.snapshot(), waiting(intro, 0), ON), null);

    const over = room();
    const watcher = waiting(over, 1);
    over.completeLeg(runnerOf(over, 0), 4000);
    over.completeLeg(runnerOf(over, 0), 4000); // Kırmızı Turu aldı: Tur Sonu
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
    state.completeLeg(runnerOf(state, 1), 4000);
    state.completeLeg(runnerOf(state, 1), 4000);
    state.startNextRound(state.currentRound!);
    state.beginRace(state.currentRound!);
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
    const state = new RoomState({ id: 'owner', name: 'Ali', avatar: 0 });
    state.add({ id: 'bot1', name: 'Bot', bot: true });
    state.add({ id: 's1', name: 's1' });
    state.assign('bot1', 0);
    state.assign('owner', 1);
    state.startMatch(['Stroop']);
    state.beginRace(state.currentRound!);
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

test('İstenen Oyuncu artık oynamıyorsa yayın verilmez', () => {
    const state = room();
    const first = runnerOf(state, 0);
    const watcher = waiting(state, 0);
    state.completeLeg(first, 4000); // Devir: artık oynayan watcher
    assert.equal(mayWatch(state.snapshot(), watcher, first), false);
    assert.equal(mayWatch(state.snapshot(), first, first), false);
});

test('Yarış sürmüyorsa yayın verilmez', () => {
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

test('İzleyici başta lider Takımı izler ve lider değişse de o Takımda kalır', () => {
    const state = room(); // Sayılar eşit: lider Kırmızı
    const choice = new FeedChoice(false);
    assert.equal(choice.follow(state.snapshot(), 's1')?.teamId, 0);

    state.completeLeg(runnerOf(state, 1), 4000);
    state.completeLeg(runnerOf(state, 1), 4000); // Mavi Turu aldı: lider Mavi
    state.startNextRound(state.currentRound!);
    state.beginRace(state.currentRound!);
    assert.equal(choice.follow(state.snapshot(), 's1')?.teamId, 0);
});

test('İzleyicinin Takım seçimi yeni Maçta sıfırlanır: yeniden lideri izler', () => {
    const state = room();
    const choice = new FeedChoice(false);
    choice.follow(state.snapshot(), 's1');
    choice.chooseTeam(1);
    assert.equal(choice.follow(state.snapshot(), 's1')?.teamId, 1);

    state.endMatch();
    state.startMatch(['Stroop', 'Typing']);
    state.beginRace(state.currentRound!);
    assert.equal(choice.follow(state.snapshot(), 's1')?.teamId, 0); // Sayılar eşit: lider Kırmızı
});

test('Canlı Yayını kapalı İzleyici, açtığı andaki lideri izler', () => {
    const state = room();
    const choice = new FeedChoice(true);
    assert.equal(choice.follow(state.snapshot(), 's1'), null);

    state.completeLeg(runnerOf(state, 1), 4000);
    state.completeLeg(runnerOf(state, 1), 4000);
    state.startNextRound(state.currentRound!);
    state.beginRace(state.currentRound!);
    choice.setOff(false);
    assert.equal(choice.follow(state.snapshot(), 's1')?.teamId, 1);
});

const RED: FeedPrefs = { off: false, teamId: 0 };

test('Pencere izlenen Oyuncuyu, oynadığı Etabın Mini Oyununu ve ilerlemesini gösterir', () => {
    const state = room();
    const me = waiting(state, 0);
    const target = watchTarget(state.snapshot(), me, ON);
    state.setProgress(runnerOf(state, 0), 0.4);
    assert.deepEqual(feedView(state.snapshot(), me, { target, streamFrom: null }), {
        teamId: 0,
        runner: runnerOf(state, 0),
        gameKey: 'Stroop',
        live: true,
        stream: false,
        teams: [],
        progress: 0.4
    });
});

test('Devirde yeni görüntü gelene kadar başlık eski oynayanı ve bitirdiği Etabı gösterir', () => {
    const state = room();
    const first = runnerOf(state, 0);
    state.completeLeg(first, 4000);
    const target = watchTarget(state.snapshot(), 's1', RED);
    const view = feedView(state.snapshot(), 's1', { target, streamFrom: first });
    assert.equal(view?.runner, first);
    assert.equal(view?.gameKey, 'Stroop');
    assert.equal(view?.progress, 1);
    assert.equal(view?.stream, true);
});

test('Yeni oynayanın görüntüsü gelince başlık onu ve sıradaki Etabı gösterir', () => {
    const state = room();
    state.completeLeg(runnerOf(state, 0), 4000);
    const target = watchTarget(state.snapshot(), 's1', RED);
    const view = feedView(state.snapshot(), 's1', { target, streamFrom: runnerOf(state, 0) });
    assert.equal(view?.runner, runnerOf(state, 0));
    assert.equal(view?.gameKey, 'Typing');
});

test('İzleyici, elenmemiş Takımların düğmelerini görür; Takım üyesi görmez', () => {
    const state = room();
    const snapshot = state.snapshot();
    const spectatorTarget = watchTarget(snapshot, 's1', RED);
    assert.deepEqual(feedView(snapshot, 's1', { target: spectatorTarget, streamFrom: null })?.teams, [0, 1]);
    const me = waiting(state, 0);
    const memberTarget = watchTarget(snapshot, me, ON);
    assert.deepEqual(feedView(snapshot, me, { target: memberTarget, streamFrom: null })?.teams, []);
});

test('Kimse izlenmiyorsa ya da yarış sürmüyorsa pencere yoktur', () => {
    const state = room();
    assert.equal(feedView(state.snapshot(), runnerOf(state, 0), { target: null, streamFrom: null }), null);
    const target = watchTarget(state.snapshot(), 's1', RED);
    state.completeLeg(runnerOf(state, 0), 4000);
    state.completeLeg(runnerOf(state, 0), 4000); // Tur Sonu
    assert.equal(feedView(state.snapshot(), 's1', { target, streamFrom: null }), null);
});

test('Finale kalamayan Takımın Oyuncusu İzleyici gibi finalist Takımın Canlı Yayınını seçer', () => {
    const state = roomWithTeams([['r1'], ['b1'], ['g1']]);
    state.setTargetScore(5);
    state.setMatchDuration(5);
    state.startMatch(['Stroop']);
    const round = () => state.currentRound!;
    state.beginRace(round());
    state.completeLeg('r1', 3000);
    state.startNextRound(round());
    state.beginRace(round());
    state.completeLeg('b1', 3000);
    state.timeUp(state.snapshot().match!.id);
    state.startNextRound(round());
    state.beginRace(round());
    const match = state.snapshot().match!;
    assert.equal(match.final, true);
    const choice = new FeedChoice(false);
    assert.equal(choice.follow(state.snapshot(), 'g1')?.teamId, 0);
    choice.chooseTeam(1);
    assert.equal(choice.follow(state.snapshot(), 'g1')?.teamId, 1);
    assert.equal(mayAsk(state.snapshot(), 'g1', 'b1'), true);
    assert.equal(mayAsk(state.snapshot(), 'r1', 'b1'), false);
});
