// Maç ekranının Mini Oyun üstünde gösterdiği kartlar: Etap Sonucu ve "Tur bitti".
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { legResultCard, roundEndCard, short } from '../src/game/prototype/online/matchCards.ts';
import { legToken } from '../src/game/prototype/online/legs.ts';
import { INK, teamColor } from '../src/game/ui/palette.ts';
import { racingRoom } from './fixtures.ts';

// Kırmızı (0): r1, r2. Mavi (1): b1, b2. İki Etap.
const TEAMS = [
    ['r1', 'r2'],
    ['b1', 'b2']
];

const red = (room: ReturnType<typeof racingRoom>) => room.snapshot().match!.races[0];

test('Devirde Etap Sonucu kartı süreyi, şimdiki sırayı ve Takım arkadaşını söyler', () => {
    const room = racingRoom(TEAMS);
    room.completeLeg('b1', 2000);

    const result = legResultCard(room.snapshot(), 'r1', red(room), 4250);
    assert.deepEqual(result.card, { title: '4,3 SN', lines: ['Şimdilik 2.', 'Devir → r2'], ms: 2500 });
    assert.equal(result.continues, null);
});

test('Rakibi henüz bitirmemiş Etapta Etap Sonucu "Şimdilik 1."', () => {
    const room = racingRoom(TEAMS);
    assert.deepEqual(legResultCard(room.snapshot(), 'r1', red(room), 4000).card.lines[0], 'Şimdilik 1.');
});

test('Devir olmadıysa kart sonraki Etaba taşınır: Takım beklemez, kart o Etabın geri sayımında görünür', () => {
    const room = racingRoom(TEAMS);
    room.remove('r2');
    const match = room.snapshot().match!;

    const result = legResultCard(room.snapshot(), 'r1', red(room), 3000);
    assert.deepEqual(result.card, {
        title: 'Önceki Etap: 3,0 SN',
        lines: ['Şimdilik 1. Sıradaki Etap da sende'],
        ms: 0
    });
    assert.equal(result.continues, legToken(match, { teamId: 0, leg: 1 }));
});

test('Turun son Etabını bitiren Oyuncuya kart Turu aldığını Takım renginde söyler', () => {
    const room = racingRoom(TEAMS);
    room.completeLeg('r1', 3000);

    const result = legResultCard(room.snapshot(), 'r2', red(room), 5000);
    assert.deepEqual(result.card, {
        title: 'Turu aldınız!',
        lines: ['Son Etap: 5,0 SN'],
        ms: 1500,
        color: teamColor(0)
    });
    assert.equal(result.continues, null);
});

test('Hedef Sayıya ulaştıran son Etabın kartı Maçı aldığını söyler', () => {
    const room = racingRoom(TEAMS, { target: 1 });
    room.completeLeg('r1', 3000);
    assert.equal(legResultCard(room.snapshot(), 'r2', red(room), 5000).card.title, 'Maçı aldınız!');
});

test('Turu başka Takım bitirince Mini Oyundaki Oyuncuya kart kimin aldığını söyler', () => {
    const room = racingRoom(TEAMS);
    room.completeLeg('b1', 3000);
    room.completeLeg('b2', 3000);
    assert.deepEqual(roundEndCard(room.snapshot(), 'r1'), {
        title: 'Turu kaybettiniz',
        lines: ['Turu Mavi aldı'],
        ms: 1200,
        color: INK
    });
});

test('Maçı başka Takım bitirince kart Maçı kaybettiğini söyler', () => {
    const room = racingRoom(TEAMS, { target: 1 });
    room.completeLeg('b1', 3000);
    room.completeLeg('b2', 3000);
    const card = roundEndCard(room.snapshot(), 'r1');
    assert.deepEqual([card.title, card.lines], ['Maçı kaybettiniz', ['Maçı Mavi aldı']]);
});

test('Diğer Takımlar Odadan ayrılınca Mini Oyundaki Oyuncuya kart Maçı aldığını söyler', () => {
    const room = racingRoom(TEAMS);
    room.remove('b1');
    room.remove('b2');
    assert.deepEqual(roundEndCard(room.snapshot(), 'r1'), {
        title: 'Maçı aldınız!',
        lines: ['Diğer Takımlar Odadan ayrıldı'],
        ms: 1200,
        color: teamColor(0)
    });
});

test('Uzun ad üç noktayla kısaltılır; sığan ad olduğu gibi kalır', () => {
    assert.equal(short('Kırmızı Şimşekler', 8), 'Kırmızı…');
    assert.equal(short('Mavi', 8), 'Mavi');
});
