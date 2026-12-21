// Ağdan gelen mesajların doğrulanması: Oda Sahibine ve Oyunculara gelen mesajlar.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseToOwner, parseToPlayer } from '../src/game/online/messages.ts';

test('Oda Sahibi mesaj olmayan veriyi ve bilmediği mesaj türünü yok sayar', () => {
    assert.equal(parseToOwner(null), null);
    assert.equal(parseToOwner('ping'), null);
    assert.equal(parseToOwner({ type: 'kick' }), null);
});

test('Oyuncu mesaj olmayan veriyi ve bilmediği mesaj türünü Odanın durumu saymaz', () => {
    assert.equal(parseToPlayer(null), null);
    assert.equal(parseToPlayer({ type: 'kick', room: {} }), null);
});

test('Katılma mesajı adı, Avatarı, cihaz kimliğini ve bot işaretini taşır', () => {
    assert.deepEqual(parseToOwner({ type: 'join', name: 'Ayşe', avatar: 3, device: 'abc-123_X', bot: true }), {
        type: 'join',
        name: 'Ayşe',
        avatar: 3,
        device: 'abc-123_X',
        bot: true
    });
});

test('Katılma mesajında yanlış tipte alanlar düşürülür; geçersiz cihaz kimliği ölçüme girmez', () => {
    assert.deepEqual(parseToOwner({ type: 'join', name: 7, avatar: '3', device: 'a b', bot: 'evet' }), {
        type: 'join',
        name: '',
        avatar: undefined,
        device: undefined,
        bot: false
    });
    assert.deepEqual(parseToOwner({ type: 'join', name: 'Can', device: 'x'.repeat(65) }), {
        type: 'join',
        name: 'Can',
        avatar: undefined,
        device: undefined,
        bot: false
    });
});

test('Etap bitişi Etap Süresi olmadan da geçerlidir; sayı olmayan bir Etap Süresi düşürülür', () => {
    assert.deepEqual(parseToOwner({ type: 'legDone', legMs: 1234 }), { type: 'legDone', legMs: 1234 });
    assert.deepEqual(parseToOwner({ type: 'legDone', legMs: '1234' }), { type: 'legDone', legMs: undefined });
});

test('İlerleme, Avatar ve Tepki mesajları sayı taşımıyorsa yok sayılır', () => {
    assert.deepEqual(parseToOwner({ type: 'progress', value: 0.5 }), { type: 'progress', value: 0.5 });
    assert.deepEqual(parseToOwner({ type: 'avatar', value: 2 }), { type: 'avatar', value: 2 });
    assert.deepEqual(parseToOwner({ type: 'react', reaction: 1 }), { type: 'react', reaction: 1 });
    assert.equal(parseToOwner({ type: 'progress', value: '0.5' }), null);
    assert.equal(parseToOwner({ type: 'avatar' }), null);
    assert.equal(parseToOwner({ type: 'react', reaction: null }), null);
});

test('Oyuncu Odanın durumunu yalnızca durum mesajından alır', () => {
    const room = {
        id: 'oda',
        players: [],
        teams: [],
        startProblem: null,
        targetScore: 5,
        matchDurationMin: null,
        match: null
    };
    assert.deepEqual(parseToPlayer({ type: 'state', room, phaseMsLeft: null, matchMsLeft: 90_000 }), {
        type: 'state',
        room,
        phaseMsLeft: null,
        matchMsLeft: 90_000
    });
    assert.equal(parseToPlayer({ type: 'state' }), null);
    assert.equal(parseToPlayer({ type: 'state', room: null }), null);
});

test('Oyuncu Tepkiyi gönderenin kimliği ve Tepkinin sırasıyla alır; Oda doluysa reddedildiğini öğrenir', () => {
    const reaction = { type: 'reaction', from: 'p1', reaction: 2 };
    assert.deepEqual(parseToPlayer(reaction), reaction);
    assert.equal(parseToPlayer({ type: 'reaction', from: 1, reaction: 2 }), null);
    assert.equal(parseToPlayer({ type: 'reaction', from: 'p1' }), null);
    assert.deepEqual(parseToPlayer({ type: 'rejected' }), { type: 'rejected' });
    assert.deepEqual(parseToPlayer({ type: 'ping' }), { type: 'ping' });
});
