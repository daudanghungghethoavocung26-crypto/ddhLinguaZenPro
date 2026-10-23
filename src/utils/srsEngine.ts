import { Flashcard, SRSGrade } from '../types/index.ts';

export interface SRSState {
  repetition: number;
  intervalDays: number;
  easeFactor: number;
  dueDate: string; // YYYY-MM-DD
  lastReviewed?: string;
  lapses: number;
  state: 'new' | 'learning' | 'review' | 'mastered';
}

/**
 * Formats a Date object to YYYY-MM-DD in local time
 */
export function formatDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString(): string {
  return formatDate(new Date());
}

/**
 * Adds n days to a date string YYYY-MM-DD
 */
export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return formatDate(date);
}

/**
 * Calculates new SuperMemo SM-2 spaced repetition state based on recall performance
 * @param current Current card SRS state
 * @param grade 1: Again (failed), 2: Hard (struggled), 3: Good (recalled), 4: Easy (instant recall)
 * @param referenceDate Optional date string (defaults to today)
 */
export function calculateSM2(
  current: SRSState,
  grade: SRSGrade,
  referenceDate: string = getTodayDateString()
): SRSState {
  // Map our 1-4 grade to standard SM-2 0-5 quality score
  // 1: Again -> 1
  // 2: Hard  -> 2
  // 3: Good  -> 4
  // 4: Easy  -> 5
  const qMap: Record<SRSGrade, number> = {
    1: 1,
    2: 2,
    3: 4,
    4: 5,
  };
  const q = qMap[grade];

  let ef = current.easeFactor ?? 2.5;
  // Calculate new Ease Factor
  ef = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (ef < 1.3) ef = 1.3;
  ef = Math.round(ef * 100) / 100;

  let rep = current.repetition ?? 0;
  let interval = 1;
  let lapses = current.lapses ?? 0;
  let state: SRSState['state'] = 'learning';

  if (q < 3) {
    // Failed or struggled heavily -> reset repetition counter, interval becomes 1 day
    rep = 0;
    interval = 1;
    lapses += 1;
    state = 'learning';
  } else {
    // Successfully remembered
    if (rep === 0) {
      interval = grade === 4 ? 2 : 1;
      rep = 1;
      state = 'review';
    } else if (rep === 1) {
      interval = grade === 4 ? 8 : 6;
      rep = 2;
      state = 'review';
    } else {
      const bonus = grade === 4 ? 1.25 : 1.0;
      interval = Math.max(1, Math.round(current.intervalDays * ef * bonus));
      rep += 1;
      state = interval >= 21 ? 'mastered' : 'review';
    }
  }

  const nextDueDate = addDays(referenceDate, interval);

  return {
    repetition: rep,
    intervalDays: interval,
    easeFactor: ef,
    dueDate: nextDueDate,
    lastReviewed: referenceDate,
    lapses,
    state,
  };
}

/**
 * Checks if a card is currently due for review
 */
export function isCardDue(card: Flashcard, referenceDate: string = getTodayDateString()): boolean {
  return card.srs.dueDate <= referenceDate;
}

/**
 * Sorts due cards by priority: lapsed cards first, then oldest due
 */
export function prioritizeDueCards(cards: Flashcard[], referenceDate: string = getTodayDateString()): Flashcard[] {
  const due = cards.filter((c) => isCardDue(c, referenceDate));
  return due.sort((a, b) => {
    // Lapsed/learning first
    if (a.srs.state === 'learning' && b.srs.state !== 'learning') return -1;
    if (b.srs.state === 'learning' && a.srs.state !== 'learning') return 1;
    // Then by earlier due date
    return a.srs.dueDate.localeCompare(b.srs.dueDate);
  });
}

/**
 * Estimates retention percentage based on average ease factor and review history
 */
export function calculateRetentionRate(cards: Flashcard[]): number {
  if (!cards.length) return 100;
  const reviewed = cards.filter((c) => c.srs.lastReviewed);
  if (!reviewed.length) return 100;
  const totalLapses = reviewed.reduce((sum, c) => sum + (c.srs.lapses || 0), 0);
  const totalReviews = reviewed.reduce((sum, c) => sum + Math.max(1, c.srs.repetition + (c.srs.lapses || 0)), 0);
  const retention = Math.max(70, Math.min(99, Math.round(((totalReviews - totalLapses) / totalReviews) * 100)));
  return retention;
}
