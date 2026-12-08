// Odadaki Oyuncuyu, Takımı ve elenmiş Takımı bulma.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isTeamOut, matchTeamIds, playerById, teamName, teamOf } from '../src/game/prototype/online/roomLookup.ts';
import { roomWithTeams } from './fixtures.ts';

test('Oyuncu kimliğiyle bulunur; Odada olmayan kimlik ya da kimliksiz arama boş döner', () => {
    const room = roomWithTeams([['r1'], ['b1']]).snapshot();
    assert.equal(playerById(room, 'b1')?.name, 'b1');
    assert.equal(playerById(room, 'gone'), undefined);
    assert.equal(playerById(room, undefined), undefined);
});

test('Takımın adı; bilinmeyen Takım ya da Takımsız için "?"', () => {
    const room = roomWithTeams([['r1'], ['b1']]).snapshot();
    assert.equal(teamName(room, 1), 'Mavi');
    assert.equal(teamName(room, 7), '?');
    assert.equal(teamName(room, null), '?');
});

test('Oyuncunun Takımı; İzleyici ve Odada olmayan için null', () => {
    const room = roomWithTeams([['r1'], ['b1']], { spectators: ['s1'] }).snapshot();
    assert.equal(teamOf(room, 'b1'), 1);
    assert.equal(teamOf(room, 's1'), null);
    assert.equal(teamOf(room, 'gone'), null);
});

test('Takım bağlı Oyuncusu kalmayınca elenmiş sayılır; Maç yoksa ya da Takımsızsa elenmiş değildir', () => {
    const state = roomWithTeams([['r1'], ['b1'], ['g1']]);
    state.startMatch(['Stroop']);
    state.remove('g1');
    const room = state.snapshot();
    assert.equal(isTeamOut(room.match, 2), true);
    assert.equal(isTeamOut(room.match, 0), false);
    assert.equal(isTeamOut(room.match, null), false);
    assert.equal(isTeamOut(null, 0), false);
});

test('Maçtaki Takımlar Odadaki sırayla; Maçta Sayısı olmayan Takım listelenmez', () => {
    const state = roomWithTeams([['r1'], ['b1']]);
    state.startMatch(['Stroop']);
    const room = state.snapshot();
    assert.deepEqual(matchTeamIds({ ...room, teams: [...room.teams, { id: 3, name: 'Sarı' }] }), [0, 1]);
    assert.deepEqual(matchTeamIds({ ...room, match: null }), []);
});
