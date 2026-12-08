// Worker'ın gelen istek gövdesini kayıtlara ayırması (worker/src/records.ts).
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readBatch } from '../worker/src/records.ts';
import { MAX_BATCH } from '../src/shared/measure.ts';

const AT = 1_800_000_000_000;
const joined = (player: string) => ({ type: 'player_joined', room: 'r1', player, at: AT });

test('Tek kayıt da dizi de kabul edilir', () => {
    assert.deepEqual(readBatch(joined('d1')), { records: [joined('d1')], rejected: [] });
    assert.deepEqual(readBatch([joined('d1'), joined('d2')]), { records: [joined('d1'), joined('d2')], rejected: [] });
});

test('Geçersiz kayıt yalnızca kendisi reddedilir; paketteki geçerli kayıtlar yazılır', () => {
    assert.deepEqual(readBatch([joined('d1'), { ...joined('d2'), at: 'dün' }, joined('d3')]), {
        records: [joined('d1'), joined('d3')],
        rejected: [{ index: 1, problem: "player_joined: 'at' geçersiz" }]
    });
});

test('Boş ya da MAX_BATCH kayıttan büyük paket bütünüyle reddedilir', () => {
    assert.deepEqual(readBatch([]), { problem: `1–${MAX_BATCH} kayıt gönderilmeli` });
    const tooMany = Array.from({ length: MAX_BATCH + 1 }, (_, i) => joined(`d${i}`));
    assert.deepEqual(readBatch(tooMany), { problem: `1–${MAX_BATCH} kayıt gönderilmeli` });
    assert.ok('records' in readBatch(tooMany.slice(1)));
});
