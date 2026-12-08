// Etap ilerlemesinin seyreltilmesi (throttle): hızlı yazan bir Oyuncu ağı mesaja boğmasın.
// Zaman node:test'in sahte zamanlayıcısı ve saatiyle ilerletilir.
// Çalıştırma: npm test

import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { throttle } from '../src/game/prototype/online/throttle.ts';

const EVERY_MS = 200;

function throttled(t: TestContext) {
    t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
    const sent: number[] = [];
    const report = throttle(value => sent.push(value), EVERY_MS);
    return { sent, report, tick: (ms: number) => t.mock.timers.tick(ms) };
}

test('İlk ilerleme hemen yollanır', t => {
    const { sent, report } = throttled(t);
    report(0.1);
    assert.deepEqual(sent, [0.1]);
});

test('Sınırın içinde gelen ilerlemelerden yalnızca sonuncusu, sınır dolunca yollanır', t => {
    const { sent, report, tick } = throttled(t);
    report(0.1);
    tick(50);
    report(0.2);
    tick(50);
    report(0.3);

    tick(EVERY_MS - 100 - 1);
    assert.deepEqual(sent, [0.1]);
    tick(1);
    assert.deepEqual(sent, [0.1, 0.3]);
});

test('Sınır geçtikten sonra gelen ilerleme hemen yollanır', t => {
    const { sent, report, tick } = throttled(t);
    report(0.1);
    tick(EVERY_MS);
    report(0.2);
    assert.deepEqual(sent, [0.1, 0.2]);
});

test('Gecikmeyle yollanan ilerlemeden sonra da sınır yeniden sayılır', t => {
    const { sent, report, tick } = throttled(t);
    report(0.1);
    report(0.2);
    tick(EVERY_MS);
    report(0.3);

    tick(EVERY_MS - 1);
    assert.deepEqual(sent, [0.1, 0.2]);
    tick(1);
    assert.deepEqual(sent, [0.1, 0.2, 0.3]);
});
