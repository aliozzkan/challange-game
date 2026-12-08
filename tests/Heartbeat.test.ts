// Nabız (Heartbeat): bağlantıdaki eşler düzenli yoklanır; uzun süre sesi gelmeyen eş kopmuş sayılır.
// Zaman node:test'in sahte zamanlayıcısı ve saatiyle ilerletilir.
// Çalıştırma: npm test

import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { Heartbeat, PING_EVERY_MS, SILENT_AFTER_MS } from '../src/game/online/Heartbeat.ts';

const BEATS_UNTIL_SILENT = SILENT_AFTER_MS / PING_EVERY_MS;

function heartbeat(t: TestContext) {
    t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1_000_000 });
    const pinged: string[] = [];
    const silent: string[] = [];
    const beat = new Heartbeat({
        ping: peer => pinged.push(peer),
        silent: peer => silent.push(peer),
        repeat: (ms, run) => {
            const pulse = setInterval(run, ms);
            return () => clearInterval(pulse);
        },
        now: () => Date.now()
    });
    t.after(() => beat.stop());
    return { beat, pinged, silent, tick: (ms: number) => t.mock.timers.tick(ms) };
}

test('İzlenen her eş her nabızda yoklanır', t => {
    const { beat, pinged, tick } = heartbeat(t);
    beat.watch('p1');
    beat.watch('p2');
    tick(PING_EVERY_MS);
    assert.deepEqual(pinged, ['p1', 'p2']);
});

test('SILENT_AFTER_MS süresince sesi gelmeyen eş kopmuş sayılır ve bir daha yoklanmaz', t => {
    const { beat, pinged, silent, tick } = heartbeat(t);
    beat.watch('p1');
    tick(SILENT_AFTER_MS);
    assert.deepEqual(silent, []);

    tick(PING_EVERY_MS);
    assert.deepEqual(silent, ['p1']);
    tick(PING_EVERY_MS);
    assert.equal(pinged.length, BEATS_UNTIL_SILENT);
});

test('Sesi gelen eşin süresi baştan sayılır', t => {
    const { beat, silent, tick } = heartbeat(t);
    beat.watch('p1');
    tick(SILENT_AFTER_MS);
    beat.heard('p1');
    tick(SILENT_AFTER_MS);
    assert.deepEqual(silent, []);
});

test('İzlenmeyen bir eşin sesi onu izlemeye başlatmaz', t => {
    const { beat, pinged, tick } = heartbeat(t);
    beat.heard('p1');
    tick(PING_EVERY_MS);
    assert.deepEqual(pinged, []);
});

test('Bırakılan eş yoklanmaz ve kopmuş sayılmaz', t => {
    const { beat, pinged, silent, tick } = heartbeat(t);
    beat.watch('p1');
    beat.forget('p1');
    tick(SILENT_AFTER_MS + PING_EVERY_MS);
    assert.deepEqual([pinged, silent], [[], []]);
});

test('Durdurulan nabız kimseyi yoklamaz', t => {
    const { beat, pinged, tick } = heartbeat(t);
    beat.watch('p1');
    beat.stop();
    tick(PING_EVERY_MS);
    assert.deepEqual(pinged, []);
});
