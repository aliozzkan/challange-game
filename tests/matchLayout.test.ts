// Yarış panosunun düzeni: Takım sütunları ve Canlı Yayın penceresinin yeri.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { racingLayout } from '../src/game/prototype/online/matchLayout.ts';

test('Canlı Yayın yokken Etap hücreleri en büyük boylarında; sütunlar alanı eşit böler', () => {
    const layout = racingLayout({ teams: 2, legs: 3, feedSpace: 0 });
    assert.deepEqual([layout.columnWidth, layout.cell, layout.top, layout.height], [335, 104, 306, 370]);
    assert.deepEqual([layout.columnX(0), layout.columnX(1)], [320, 669]);
});

test('1. Etap sütunun altında, son Etap bitiş çizgisinin hemen altında', () => {
    const layout = racingLayout({ teams: 2, legs: 3, feedSpace: 0 });
    assert.deepEqual(
        [0, 1, 2].map(leg => layout.legY(leg)),
        [624, 520, 416]
    );
});

test('Canlı Yayın penceresi sığmıyorsa Etap hücreleri kısalır ve pencere sütunların üstünde kalan yeri alır', () => {
    const layout = racingLayout({ teams: 2, legs: 6, feedSpace: 202 });
    assert.equal(layout.cell, 51);
    assert.deepEqual(layout.feedArea, { x: 320, y: 96, w: 684, h: 202 });
});
