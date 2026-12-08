// Sayıyı Aklında Tut'ta sayının yazılması.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DigitInput } from '../src/game/prototype/picker/DigitInput.ts';

test('yazılan rakamlar gösterilir, henüz rakam yoksa alt çizgi', () => {
    const input = new DigitInput('123');
    assert.equal(input.shown, '_');
    assert.equal(input.press('1'), 'typing');
    assert.equal(input.shown, '1');
});

test('rakam olmayan tuşlar yok sayılır, Backspace son rakamı siler', () => {
    const input = new DigitInput('123');
    input.press('1');
    input.press('2');
    assert.equal(input.press('a'), 'ignored');
    assert.equal(input.press('Enter'), 'ignored');
    assert.equal(input.press('Backspace'), 'typing');
    assert.equal(input.shown, '1');
});

test('cevap kadar rakam yazılınca ENTER beklemeden denetlenir', () => {
    const input = new DigitInput('123');
    input.press('1');
    input.press('2');
    assert.equal(input.press('3'), 'right');
});

test('yanlış sayı yazılınca yazılanlar silinir, yeniden yazılabilir', () => {
    const input = new DigitInput('123');
    input.press('1');
    input.press('2');
    assert.equal(input.press('4'), 'wrong');
    assert.equal(input.shown, '_');
});
