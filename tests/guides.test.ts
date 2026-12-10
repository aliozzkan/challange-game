// Mini Oyunların Kılavuzları (GLOSSARY: Kılavuz).
// Çalıştırma: npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GOAL_MAX_WORDS, GUIDES, wordCount } from '../src/game/minigames/guides.ts';

test('Her Kılavuzun amacı en fazla üç kelime', () => {
    const tooLong = Object.values(GUIDES).filter(guide => wordCount(guide.goal) > GOAL_MAX_WORDS);
    assert.deepEqual(tooLong, []);
});
