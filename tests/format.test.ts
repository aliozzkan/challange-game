// Ekranların ortak renk ve yazı biçimi Phaser'sız modüllerde durur; Maç ekranının kararları bunlarla test edilebilir.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hex, MUTED, teamColor } from '../src/game/ui/palette.ts';
import { seconds, truncate, up } from '../src/game/ui/format.ts';

test('Etap Süresi saniyenin onda birine yuvarlanır ve virgülle yazılır', () => {
    assert.equal(seconds(4235), '4,2 SN');
    assert.equal(seconds(4250), '4,3 SN');
    assert.equal(seconds(0), '0,0 SN');
});

test('Uzun ad üç noktayla kısaltılır; sığan ad olduğu gibi kalır', () => {
    assert.equal(truncate('Kırmızı Şimşekler', 8), 'Kırmızı…');
    assert.equal(truncate('Mavi', 8), 'Mavi');
});

test('büyük harfe çevirme Türkçe kurala uyar', () => {
    assert.equal(up('istanbul ılık'), 'İSTANBUL ILIK');
});

test('Takım rengi Takım id sırasıyla verilir: Kırmızı, Mavi, Yeşil, Sarı', () => {
    assert.deepEqual([0, 1, 2, 3].map(teamColor), [0xd7263d, 0x1b65d4, 0x1e9e4a, 0xe4a400]);
});

test('Takımı olmayan (İzleyici) ya da bilinmeyen Takım nötr renkte gösterilir', () => {
    assert.equal(teamColor(null), MUTED);
    assert.equal(teamColor(undefined), MUTED);
    assert.equal(teamColor(7), MUTED);
});

test('renk CSS hex dizesine altı haneyle çevrilir', () => {
    assert.equal(hex(0xd7263d), '#d7263d');
    assert.equal(hex(0x00ff00), '#00ff00');
});
