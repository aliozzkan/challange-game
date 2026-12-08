// Odanın beyni (RoomState): Avatar kuralları.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PLAYERS, RoomState } from '../src/game/prototype/online/RoomState.ts';
import { AVATARS } from '../src/game/prototype/online/avatars.ts';

const avatarOf = (room: RoomState, id: string) => room.snapshot().players.find(p => p.id === id)?.avatar;

test('Oyuncu Odaya seçtiği Avatarla katılır; geçersiz bir Avatar seçtiyse ona ilk Avatar verilir', () => {
    const room = new RoomState('owner', 'Ali', 3);
    room.add('p1', 'Ayşe', 5);
    room.add('p2', 'Can', AVATARS.length);
    room.add('p3', 'Deniz', 1.5);
    assert.equal(avatarOf(room, 'owner'), 3);
    assert.equal(avatarOf(room, 'p1'), 5);
    assert.equal(avatarOf(room, 'p2'), 0);
    assert.equal(avatarOf(room, 'p3'), 0);
});

test('Oyuncu Avatarını Lobide değiştirebilir, Maç sırasında değiştiremez; geçersiz Avatar yok sayılır', () => {
    const room = new RoomState('owner', 'Ali', 0);
    room.add('p1', 'Ayşe', 0);
    room.setAvatar('p1', 4);
    assert.equal(avatarOf(room, 'p1'), 4);
    room.setAvatar('p1', -1);
    assert.equal(avatarOf(room, 'p1'), 4);

    room.assign('owner', 0);
    room.assign('p1', 1);
    assert.equal(room.startMatch(['Stroop']), true);
    room.setAvatar('p1', 7);
    assert.equal(avatarOf(room, 'p1'), 4);
});

test('Dolu Odadaki bir Oyuncu tekrar katılmak isterse reddedilmez', () => {
    const room = new RoomState('owner', 'Ali');
    for (let i = 1; i < MAX_PLAYERS; i++) room.add(`p${i}`, `Oyuncu ${i}`);
    assert.equal(room.isFull, true);
    assert.equal(room.add('p1', 'Oyuncu 1'), true);
});

test('Oda Sahibinin adı da diğer Oyuncular gibi kırpılır ve kısaltılır; boşsa yerine varsayılan ad verilir', () => {
    const nameOf = (room: RoomState) => room.snapshot().players[0].name;
    assert.equal(nameOf(new RoomState('owner', '  Ali  ')), 'Ali');
    assert.equal(nameOf(new RoomState('owner', 'Abdurrahmangazi')), 'Abdurrahmang');
    assert.equal(nameOf(new RoomState('owner', '   ')), 'Oda Sahibi');
});
