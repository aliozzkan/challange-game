// Odanın beyni (RoomState): katılım, ad, Avatar, Takımlar, Hedef Sayı ve Maçın başlayabilmesi.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PLAYERS, MAX_TEAMS, RoomState } from '../src/game/online/RoomState.ts';
import { MAX_TARGET_SCORE, MIN_TARGET_SCORE } from '../src/shared/limits.ts';
import { AVATARS } from '../src/game/online/avatars.ts';
import { REACTION_EVERY_MS, REACTIONS } from '../src/game/online/reactions.ts';
import { GAME_POOL, roomWithTeams, unshuffled } from './fixtures.ts';

const playerOf = (room: RoomState, id: string) => room.snapshot().players.find(p => p.id === id);
const teamIds = (room: RoomState) => room.snapshot().teams.map(t => t.id);

function fullRoom() {
    const room = new RoomState({ id: 'owner', name: 'Ali' });
    for (let i = 1; i < MAX_PLAYERS; i++) room.add({ id: `p${i}`, name: `Oyuncu ${i}` });
    return room;
}

function inMatch() {
    const room = roomWithTeams([['owner'], ['p1']], { spectators: ['s1'] });
    room.startMatch(GAME_POOL);
    return room;
}

test('Oyuncu Odaya seçtiği Avatarla katılır; geçersiz bir Avatar seçtiyse ona ilk Avatar verilir', () => {
    const room = new RoomState({ id: 'owner', name: 'Ali', avatar: 3 });
    room.add({ id: 'p1', name: 'Ayşe', avatar: 5 });
    room.add({ id: 'p2', name: 'Can', avatar: AVATARS.length });
    room.add({ id: 'p3', name: 'Deniz', avatar: 1.5 });
    assert.equal(playerOf(room, 'owner')?.avatar, 3);
    assert.equal(playerOf(room, 'p1')?.avatar, 5);
    assert.equal(playerOf(room, 'p2')?.avatar, 0);
    assert.equal(playerOf(room, 'p3')?.avatar, 0);
});

test('Oyuncu Avatarını Lobide değiştirebilir', () => {
    const room = new RoomState({ id: 'owner', name: 'Ali', avatar: 0 });
    room.add({ id: 'p1', name: 'Ayşe', avatar: 0 });
    room.setAvatar('p1', 4);
    assert.equal(playerOf(room, 'p1')?.avatar, 4);
});

test('Geçersiz Avatar seçimi yok sayılır', () => {
    const room = new RoomState({ id: 'owner', name: 'Ali', avatar: 0 });
    room.add({ id: 'p1', name: 'Ayşe', avatar: 4 });
    room.setAvatar('p1', -1);
    assert.equal(playerOf(room, 'p1')?.avatar, 4);
});

test('Oyuncu Maç sırasında Avatarını değiştiremez', () => {
    const room = inMatch();
    room.setAvatar('p1', 7);
    assert.equal(playerOf(room, 'p1')?.avatar, 0);
});

test('Avatar seçimi yalnızca Odadaki bir Oyuncunun Avatarı değiştiyse Odayı değiştirir', () => {
    const room = new RoomState({ id: 'owner', name: 'Ali', avatar: 0 });
    room.add({ id: 'p1', name: 'Ayşe', avatar: 4 });
    assert.deepEqual(
        [room.setAvatar('p1', 5), room.setAvatar('p1', 5), room.setAvatar('p1', -1), room.setAvatar('yok', 2)],
        [true, false, false, false]
    );
});

test('Odaya yeni katılan Oyuncu İzleyici olarak başlar', () => {
    const room = new RoomState({ id: 'owner', name: 'Ali' });
    room.add({ id: 'p1', name: 'Ayşe' });
    assert.equal(playerOf(room, 'p1')?.teamId, null);
});

test('Dolu Odaya yeni Oyuncu katılamaz', () => {
    const room = fullRoom();
    assert.equal(room.add({ id: 'new', name: 'Yeni' }), false);
    assert.equal(room.snapshot().players.length, MAX_PLAYERS);
});

test('Dolu Odadaki bir Oyuncu tekrar katılmak isterse reddedilmez', () => {
    const room = fullRoom();
    assert.equal(room.isFull, true);
    assert.equal(room.add({ id: 'p1', name: 'Oyuncu 1' }), true);
});

test('Oyuncunun adı kırpılır ve kısaltılır; boşsa yerine varsayılan ad verilir', () => {
    const room = new RoomState({ id: 'owner', name: 'Ali' });
    room.add({ id: 'p1', name: '  Ayşe  ' });
    room.add({ id: 'p2', name: 'Abdurrahmangazi' });
    room.add({ id: 'p3', name: '   ' });
    assert.equal(playerOf(room, 'p1')?.name, 'Ayşe');
    assert.equal(playerOf(room, 'p2')?.name, 'Abdurrahmang');
    assert.equal(playerOf(room, 'p3')?.name, 'Oyuncu');
});

test('Oda Sahibinin adı da diğer Oyuncular gibi kırpılır ve kısaltılır; boşsa yerine varsayılan ad verilir', () => {
    const nameOf = (room: RoomState) => room.snapshot().players[0].name;
    assert.equal(nameOf(new RoomState({ id: 'owner', name: '  Ali  ' })), 'Ali');
    assert.equal(nameOf(new RoomState({ id: 'owner', name: 'Abdurrahmangazi' })), 'Abdurrahmang');
    assert.equal(nameOf(new RoomState({ id: 'owner', name: '   ' })), 'Oda Sahibi');
});

test('Odadan ayrılan Oyuncu Oyuncu listesinden çıkar', () => {
    const room = new RoomState({ id: 'owner', name: 'Ali' });
    room.add({ id: 'p1', name: 'Ayşe' });
    room.remove('p1');
    assert.equal(playerOf(room, 'p1'), undefined);
});

test('Oda en az sayıda Takımla, ilk renklerle açılır', () => {
    const room = new RoomState({ id: 'owner', name: 'Ali' });
    assert.deepEqual(
        room.snapshot().teams.map(t => t.name),
        ['Kırmızı', 'Mavi']
    );
});

test('Yeni Takım boştaki ilk renkle açılır', () => {
    const room = new RoomState({ id: 'owner', name: 'Ali' });
    room.addTeam();
    room.removeTeam(0);
    room.addTeam();
    assert.deepEqual(teamIds(room), [0, 1, 2]);
});

test('Takım sayısı üst sınırı aşamaz', () => {
    const room = new RoomState({ id: 'owner', name: 'Ali' });
    for (let i = 0; i <= MAX_TEAMS; i++) room.addTeam();
    assert.equal(room.snapshot().teams.length, MAX_TEAMS);
});

test('Silinen Takımın Oyuncuları İzleyici olur', () => {
    const room = roomWithTeams([['owner'], ['p1']]);
    room.removeTeam(1);
    assert.deepEqual(teamIds(room), [0]);
    assert.equal(playerOf(room, 'p1')?.teamId, null);
});

test('Oyuncu Takıma atanır ve Takımdan alınıp İzleyici yapılabilir', () => {
    const room = new RoomState({ id: 'owner', name: 'Ali' });
    room.add({ id: 'p1', name: 'Ayşe' });
    room.assign('p1', 1);
    assert.equal(playerOf(room, 'p1')?.teamId, 1);
    room.assign('p1', null);
    assert.equal(playerOf(room, 'p1')?.teamId, null);
});

test('Oyuncu olmayan bir Takıma atanamaz', () => {
    const room = new RoomState({ id: 'owner', name: 'Ali' });
    room.add({ id: 'p1', name: 'Ayşe' });
    room.assign('p1', 3);
    assert.equal(playerOf(room, 'p1')?.teamId, null);
});

test('Maç sürerken Takımlar ve Oyuncuların Takımları değiştirilemez', () => {
    const room = inMatch();
    room.addTeam();
    room.removeTeam(1);
    room.assign('s1', 0);
    room.assign('p1', null);
    assert.deepEqual(teamIds(room), [0, 1]);
    assert.deepEqual(
        ['s1', 'p1'].map(id => playerOf(room, id)?.teamId),
        [null, 1]
    );
});

test('Hedef Sayı sınırlar içinde tutulur', () => {
    const room = new RoomState({ id: 'owner', name: 'Ali' });
    room.setTargetScore(MAX_TARGET_SCORE + 1);
    assert.equal(room.snapshot().targetScore, MAX_TARGET_SCORE);
    room.setTargetScore(MIN_TARGET_SCORE - 1);
    assert.equal(room.snapshot().targetScore, MIN_TARGET_SCORE);
});

test('Hedef Sayı Maç sürerken değiştirilemez', () => {
    const room = inMatch();
    const before = room.snapshot().targetScore;
    room.setTargetScore(before + 1);
    assert.equal(room.snapshot().targetScore, before);
});

test('Takım sayısı en azın altındaysa Maç başlayamaz', () => {
    const room = roomWithTeams([['owner'], ['p1']]);
    room.removeTeam(1);
    assert.equal(room.snapshot().startProblem, 'En az 2 Takım gerekli.');
});

test('Oyuncusu olmayan bir Takım varsa Maç başlayamaz', () => {
    const room = roomWithTeams([['owner'], []]);
    assert.equal(room.snapshot().startProblem, 'Her Takımda en az bir Oyuncu olmalı.');
});

test('Takımların Oyuncu sayısı eşit değilse Maç başlayamaz', () => {
    const room = roomWithTeams([['owner', 'p1'], ['p2']]);
    assert.equal(room.snapshot().startProblem, 'Takımların Oyuncu sayısı eşit olmalı.');
});

test('Engel yoksa Maç başlar', () => {
    const room = roomWithTeams([['owner'], ['p1']]);
    assert.equal(room.snapshot().startProblem, null);
    assert.equal(room.startMatch(GAME_POOL), true);
    assert.equal(room.snapshot().match?.phase, 'roundIntro');
});

test('Engel varken Maç başlatılamaz', () => {
    const room = roomWithTeams([['owner', 'p1'], ['p2']]);
    assert.equal(room.startMatch(GAME_POOL), false);
    assert.equal(room.snapshot().match, null);
});

test('Maç sürerken yeni Maç başlatılamaz', () => {
    const room = inMatch();
    const id = room.snapshot().match?.id;
    assert.equal(room.startMatch(GAME_POOL), false);
    assert.equal(room.snapshot().match?.id, id);
});

test('Maç Oyuncuların Odadaki bağlantısını izler: Odadan ayrılan Oyuncunun Takımı elenir', () => {
    const room = roomWithTeams([['owner'], ['p1'], ['p2']]);
    room.startMatch(GAME_POOL);
    room.remove('p2');
    assert.equal(room.snapshot().match?.races[2].out, true);
});

test('Maç bitince Oda Lobiye döner', () => {
    const room = inMatch();
    room.endMatch();
    assert.equal(room.snapshot().match, null);
});

test('Oda ve Maç kimlikleri ile Mini Oyun seçimi Odaya verilen kaynaklardan gelir', () => {
    const room = new RoomState({ id: 'owner', name: 'Ali', avatar: 0 }, unshuffled());
    room.add({ id: 'p1', name: 'Ayşe' });
    room.assign('owner', 0);
    room.assign('p1', 1);
    room.startMatch(GAME_POOL);
    const { id, match } = room.snapshot();
    assert.deepEqual([id, match?.id, match?.games], ['id1', 'id2', ['Stroop']]);
});

test('Oda, Tur Açılışı bitince süren Turun yarışını başlatır', () => {
    const room = inMatch();
    assert.equal(room.beginRace(room.currentRound!), true);
    assert.equal(room.snapshot().match?.phase, 'racing');
});

test('Önceki Maçın Turu için gelen yarış başlatma isteği yeni Maçın Tur Açılışını kısaltmaz', () => {
    const room = inMatch();
    const previous = room.currentRound!;
    room.endMatch();
    room.startMatch(GAME_POOL);
    assert.equal(room.beginRace(previous), false);
    assert.equal(room.snapshot().match?.phase, 'roundIntro');
});

test('Oda, Maçın Etaplarını ve ilerlemesini süren Maça iletir', () => {
    const room = inMatch();
    room.beginRace(room.currentRound!);
    assert.equal(room.setProgress('owner', 0.5), true);
    assert.equal(room.snapshot().match?.races[0].progress, 0.5);
    assert.equal(room.completeLeg('owner', 4000), true);
    assert.equal(room.matchPhase, 'roundOver');
});

test('Tur Sonu bitince Oda yeni Turu başlatır; başka bir Turun isteği yok sayılır', () => {
    const room = inMatch();
    room.beginRace(room.currentRound!);
    const finished = room.currentRound!;
    room.completeLeg('owner', 4000);
    assert.equal(room.startNextRound({ ...finished, round: finished.round + 1 }), false);
    assert.equal(room.startNextRound(finished), true);
    assert.deepEqual([room.snapshot().match?.round, room.matchPhase], [2, 'roundIntro']);
});

test('Yeni Tur yalnızca Tur Sonundan başlatılabilir', () => {
    const room = inMatch();
    assert.equal(room.startNextRound(room.currentRound!), false);
    assert.equal(room.snapshot().match?.round, 1);
});

test('Lobide Maç işlemleri yok sayılır', () => {
    const room = roomWithTeams([['owner'], ['p1']]);
    assert.equal(room.currentRound, null);
    assert.equal(room.matchPhase, null);
    assert.equal(room.completeLeg('owner', 4000), false);
    assert.equal(room.setProgress('owner', 0.5), false);
});

const FIRE = 0;

test('Yarışta o an Mini Oyun oynayan Oyuncunun ve Odada olmayan birinin Tepkisi yayılmaz', () => {
    const room = inMatch();
    room.beginRace(room.currentRound!);
    assert.deepEqual(
        ['owner', 's1', 'yok'].map(id => room.admitReaction(id, FIRE, 10_000)),
        [false, true, false]
    );
});

test('Hazır listede olmayan bir Tepki yayılmaz', () => {
    const room = inMatch();
    assert.deepEqual(
        [REACTIONS.length, 1.5, '0'].map(reaction => room.admitReaction('s1', reaction, 10_000)),
        [false, false, false]
    );
});

test('Oyuncunun sıklık sınırını aşan Tepkisi yayılmaz', () => {
    const room = inMatch();
    assert.deepEqual(
        [10_000, 10_000 + REACTION_EVERY_MS - 1, 10_000 + REACTION_EVERY_MS].map(now =>
            room.admitReaction('s1', FIRE, now)
        ),
        [true, false, true]
    );
});

test('Yayılmayan Tepki sıklık sınırına sayılmaz', () => {
    const room = inMatch();
    room.admitReaction('s1', REACTIONS.length, 10_000);
    assert.equal(room.admitReaction('s1', FIRE, 10_001), true);
});

test('Maç Süresi yalnızca Lobide, seçilebilir değerlerle değişir; varsayılan kapalıdır', () => {
    const room = roomWithTeams([['a'], ['b']]);
    assert.equal(room.snapshot().matchDurationMin, null);
    room.setMatchDuration(10);
    assert.equal(room.snapshot().matchDurationMin, 10);
    room.setMatchDuration(7);
    assert.equal(room.snapshot().matchDurationMin, 10);
    room.startMatch(GAME_POOL);
    room.setMatchDuration(null);
    assert.equal(room.snapshot().matchDurationMin, 10);
});
