// Boruları Çevir Kalanı: yolda yerine oturmamış parça sayısı.
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRandom } from '../src/game/random.ts';
import { GRID, PipesPuzzle } from '../src/game/minigames/hands/HandsRules.ts';

const PIECES = Array.from({ length: GRID * GRID }, (_, i) => i);

/** Her parçayı, Kalanın en düşük olduğu yöne gelene kadar çevirir. */
function solve(puzzle: PipesPuzzle) {
    for (const i of PIECES) {
        const turns = [0, 1, 2, 3].map(() => {
            puzzle.rotate(i);
            return puzzle.misplaced;
        });
        while (puzzle.misplaced !== Math.min(...turns)) puzzle.rotate(i);
    }
}

test('Bütün yol parçaları yerine oturunca Kalan 0 olur ve bulmaca çözülür', () => {
    const puzzle = new PipesPuzzle(seededRandom(7));
    assert.ok(puzzle.misplaced > 0);
    solve(puzzle);
    assert.equal(puzzle.misplaced, 0);
    assert.ok(puzzle.isSolved);
});

test('Çözülmüş bulmacada bir parçayı çevirmek Kalanı en fazla bir artırır', () => {
    const puzzle = new PipesPuzzle(seededRandom(7));
    solve(puzzle);
    const afterOneTurn = PIECES.map(i => {
        puzzle.rotate(i);
        const misplaced = puzzle.misplaced;
        puzzle.rotate(i);
        puzzle.rotate(i);
        puzzle.rotate(i);
        return misplaced;
    });
    assert.ok(afterOneTurn.includes(1));
    assert.ok(afterOneTurn.every(misplaced => misplaced <= 1));
});
