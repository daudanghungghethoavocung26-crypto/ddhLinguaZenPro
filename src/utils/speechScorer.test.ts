import test from 'node:test';
import assert from 'node:assert/strict';
import {
  levenshteinDistance,
  scorePronunciation,
  normalizeText,
  alignCharacterDiff,
} from './speechScorer.ts';

test('levenshteinDistance calculates correct edit distance', () => {
  assert.equal(levenshteinDistance('kitten', 'sitting'), 3);
  assert.equal(levenshteinDistance('procrastinate', 'procrastinate'), 0);
  assert.equal(levenshteinDistance('procrastinate', 'procrastenate'), 1);
});

test('normalizeText handles casing, punctuation and accents cleanly', () => {
  assert.equal(normalizeText('Procrastinate!'), 'procrastinate');
  assert.equal(normalizeText('  Hello,   World?!  '), 'hello world');
});

test('scorePronunciation returns 100% for perfect pronunciation', () => {
  const result = scorePronunciation('procrastinate', 'procrastinate');
  assert.equal(result.accuracy, 100);
  assert.equal(result.gradeLevel, 'excellent');
  assert.ok(result.characterDiffs.every((d) => d.status === 'correct'));
});

test('scorePronunciation detects slight mispronunciations and highlights mismatching characters', () => {
  const result = scorePronunciation('procrastinate', 'procrastenat');
  assert.ok(result.accuracy >= 75 && result.accuracy <= 95);
  // Must contain both correct and incorrect character markers
  const correctCount = result.characterDiffs.filter((d) => d.status === 'correct').length;
  const incorrectCount = result.characterDiffs.filter((d) => d.status === 'incorrect').length;
  assert.ok(correctCount > 8);
  assert.ok(incorrectCount > 0);
});

test('scorePronunciation returns low score for completely different words', () => {
  const result = scorePronunciation('procrastinate', 'banana');
  assert.ok(result.accuracy < 40);
  assert.equal(result.gradeLevel, 'poor');
});
