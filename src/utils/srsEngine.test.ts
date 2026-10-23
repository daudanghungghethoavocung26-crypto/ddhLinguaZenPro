import test from 'node:test';
import assert from 'node:assert';
import { calculateSM2, addDays, SRSState } from './srsEngine.ts';

test('SM-2 Engine: initial card graded Good (3) advances interval to 1 day and repetition 1', () => {
  const initial: SRSState = {
    repetition: 0,
    intervalDays: 1,
    easeFactor: 2.5,
    dueDate: '2026-10-18',
    lapses: 0,
    state: 'new',
  };

  const next = calculateSM2(initial, 3, '2026-10-18');
  assert.strictEqual(next.repetition, 1);
  assert.strictEqual(next.intervalDays, 1);
  assert.strictEqual(next.dueDate, '2026-10-19');
  assert.strictEqual(next.state, 'review');
  assert.strictEqual(next.lapses, 0);
});

test('SM-2 Engine: second repetition graded Good (3) advances interval to 6 days and repetition 2', () => {
  const initial: SRSState = {
    repetition: 1,
    intervalDays: 1,
    easeFactor: 2.5,
    dueDate: '2026-10-19',
    lapses: 0,
    state: 'review',
  };

  const next = calculateSM2(initial, 3, '2026-10-19');
  assert.strictEqual(next.repetition, 2);
  assert.strictEqual(next.intervalDays, 6);
  assert.strictEqual(next.dueDate, '2026-10-25');
});

test('SM-2 Engine: third repetition with Good (3) scales interval by ease factor', () => {
  const initial: SRSState = {
    repetition: 2,
    intervalDays: 6,
    easeFactor: 2.5,
    dueDate: '2026-10-25',
    lapses: 0,
    state: 'review',
  };

  const next = calculateSM2(initial, 3, '2026-10-25');
  assert.strictEqual(next.repetition, 3);
  assert.strictEqual(next.intervalDays, 15); // Math.round(6 * 2.5) = 15
  assert.strictEqual(next.dueDate, '2026-11-09');
});

test('SM-2 Engine: failure (Again = 1) resets repetition to 0, sets interval to 1 day and increments lapses', () => {
  const initial: SRSState = {
    repetition: 4,
    intervalDays: 30,
    easeFactor: 2.3,
    dueDate: '2026-10-18',
    lapses: 1,
    state: 'mastered',
  };

  const next = calculateSM2(initial, 1, '2026-10-18');
  assert.strictEqual(next.repetition, 0);
  assert.strictEqual(next.intervalDays, 1);
  assert.strictEqual(next.dueDate, '2026-10-19');
  assert.strictEqual(next.lapses, 2);
  assert.strictEqual(next.state, 'learning');
  // Ease factor must decrease on failure
  assert.ok(next.easeFactor < 2.3);
  // Ease factor never drops below 1.3
  assert.ok(next.easeFactor >= 1.3);
});

test('addDays correctly formats leap year and month changes', () => {
  assert.strictEqual(addDays('2026-10-31', 1), '2026-11-01');
  assert.strictEqual(addDays('2026-12-30', 2), '2027-01-01');
});
