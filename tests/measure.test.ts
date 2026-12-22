// Ölçüm kayıtlarının sözleşmesi: Worker'ın kabul ettiği kayıt biçimi (src/shared/measure.ts).
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_TEAMS } from '../src/shared/limits.ts';
import { parseRecord, type RecordOf, type RecordType } from '../src/shared/measure.ts';
import { feedbackRecord } from '../src/game/online/feedbackRecords.ts';

const AT = 1_800_000_000_000;
const lineup = (team: number) => ({ team, players: [`d${team}a`, `d${team}b`] });

// Her türden geçerli bir kayıt, isteğe bağlı alanları dolu. invalid: o tür için sınır dışı bir alan.
const EXAMPLES: { [T in RecordType]: { record: RecordOf<T>; invalid: Record<string, unknown> } } = {
    room_opened: {
        record: { type: 'room_opened', room: 'r1', owner: 'd0', at: AT, version: 'v1' },
        invalid: { owner: 'a b' }
    },
    room_closed: { record: { type: 'room_closed', room: 'r1', at: AT, maxPlayers: 4 }, invalid: { maxPlayers: 13 } },
    player_joined: { record: { type: 'player_joined', room: 'r1', player: 'd1', at: AT }, invalid: { at: 1000 } },
    player_left: { record: { type: 'player_left', room: 'r1', player: 'd1', at: AT }, invalid: { player: '' } },
    match_started: {
        record: {
            type: 'match_started',
            match: 'm1',
            room: 'r1',
            at: AT,
            teams: [lineup(0), lineup(2)],
            targetScore: 5,
            matchDurationMin: 10,
            hasBots: 0,
            version: 'v1'
        },
        invalid: { matchDurationMin: 7 }
    },
    match_ended: {
        record: { type: 'match_ended', match: 'm1', at: AT, reason: 'target_reached', winner: 0 },
        invalid: { reason: 'bored' }
    },
    round_ended: {
        record: { type: 'round_ended', match: 'm1', round: 1, startedAt: AT, roundMs: 30000, winner: 1, points: 1 },
        invalid: { winner: MAX_TEAMS }
    },
    leg_ended: {
        record: {
            type: 'leg_ended',
            match: 'm1',
            round: 1,
            leg: 2,
            team: 0,
            player: 'd1',
            miniGame: 'StroopPrototype',
            startedAt: AT,
            legMs: 5800,
            result: 'completed',
            progress: 1
        },
        invalid: { progress: 1.5 }
    },
    feedback: {
        record: {
            type: 'feedback',
            kind: 'match_end',
            player: 'd1',
            room: 'r1',
            match: 'm1',
            rating: 4,
            text: 'güzel',
            userAgent: 'Mozilla/5.0',
            screen: '1920x1080',
            version: 'v1'
        },
        invalid: { rating: 6 }
    },
    minigame_vote: {
        record: { type: 'minigame_vote', match: 'm1', player: 'd1', miniGame: 'StroopPrototype', vote: -1 },
        invalid: { vote: 0 }
    }
};

const OPTIONAL_FIELDS: Partial<Record<RecordType, string[]>> = {
    match_started: ['matchDurationMin'],
    match_ended: ['winner'],
    feedback: ['room', 'match', 'rating', 'text', 'userAgent', 'screen']
};

const without = (record: object, field: string) =>
    Object.fromEntries(Object.entries(record).filter(([key]) => key !== field));

for (const [type, { record, invalid }] of Object.entries(EXAMPLES)) {
    const optionalFields = OPTIONAL_FIELDS[type as RecordType] ?? [];
    const requiredFields = Object.keys(record).filter(key => key !== 'type' && !optionalFields.includes(key));

    test(`${type}: geçerli kayıt olduğu gibi kabul edilir`, () => {
        assert.deepEqual(parseRecord(record), { record });
    });

    test(`${type}: zorunlu alanı eksik kayıt reddedilir`, () => {
        requiredFields.forEach(field => {
            assert.deepEqual(parseRecord(without(record, field)), { problem: `${type}: '${field}' eksik` });
            assert.deepEqual(parseRecord({ ...record, [field]: null }), { problem: `${type}: '${field}' eksik` });
        });
    });

    test(`${type}: tanımsız alanlı kayıt reddedilir`, () => {
        assert.deepEqual(parseRecord({ ...record, extra: 1 }), { problem: `${type}: tanımsız alan 'extra'` });
    });

    test(`${type}: sınır dışı değerli kayıt reddedilir`, () => {
        const [field] = Object.keys(invalid);
        assert.deepEqual(parseRecord({ ...record, ...invalid }), { problem: `${type}: '${field}' geçersiz` });
    });
}

test('İsteğe bağlı alan null gelirse verilmemiş sayılır ve kayıttan çıkarılır', () => {
    const { record } = EXAMPLES.feedback;
    const nulls = Object.fromEntries(OPTIONAL_FIELDS.feedback!.map(field => [field, null]));
    assert.deepEqual(parseRecord({ ...record, ...nulls }), {
        record: { type: 'feedback', kind: 'match_end', player: 'd1', version: 'v1' }
    });
    assert.deepEqual(parseRecord({ ...EXAMPLES.match_ended.record, winner: null }), {
        record: without(EXAMPLES.match_ended.record, 'winner')
    });
});

test('Nesne olmayan değer ve bilinmeyen tür reddedilir', () => {
    assert.deepEqual(parseRecord([EXAMPLES.room_opened.record]), { problem: 'kayıt bir nesne olmalı' });
    assert.deepEqual(parseRecord('room_opened'), { problem: 'kayıt bir nesne olmalı' });
    assert.deepEqual(parseRecord({ type: 'toString' }), { problem: 'bilinmeyen tür: toString' });
});

test('En çok Takımlı Maç kabul edilir, bir fazlası reddedilir', () => {
    const match = EXAMPLES.match_started.record;
    const teams = Array.from({ length: MAX_TEAMS }, (_, team) => lineup(team));
    assert.deepEqual(parseRecord({ ...match, teams }), { record: { ...match, teams } });
    assert.deepEqual(parseRecord({ ...match, teams: [...teams, lineup(MAX_TEAMS)] }), {
        problem: "match_started: 'teams' geçersiz"
    });
});

test('Aynı Takımın iki kez yazıldığı ya da boş Takımlı Maç reddedilir', () => {
    const match = EXAMPLES.match_started.record;
    assert.deepEqual(parseRecord({ ...match, teams: [lineup(1), lineup(1)] }), {
        problem: "match_started: 'teams' geçersiz"
    });
    assert.deepEqual(parseRecord({ ...match, teams: [lineup(0), { team: 1, players: [] }] }), {
        problem: "match_started: 'teams' geçersiz"
    });
});

// Kayıt ağdan JSON olarak geçer: undefined alanlar düşer.
const overTheWire = (record: object) => JSON.parse(JSON.stringify(record));

test('Maç sonu ve serbest Geri Bildirim kayıtları sözleşmeye uyar', () => {
    const sender = { player: 'd1', userAgent: 'Mozilla/5.0', screen: '390x844', version: 'v1' };
    const records = [
        feedbackRecord(sender, { room: 'r1', match: 'm1' }, { kind: 'match_end', rating: 5, text: 'güzel' }),
        feedbackRecord(sender, { room: 'r1', match: 'm1' }, { kind: 'match_end', rating: 3 }),
        feedbackRecord(sender, {}, { kind: 'free', text: 'Lobide bir hata var' })
    ];
    records.map(overTheWire).forEach(record => assert.deepEqual(parseRecord(record), { record }));
});
