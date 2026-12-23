export const INDIA_TIMEZONE = 'Asia/Kolkata';

/**
 * Returns today's calendar date (YYYY-MM-DD) in Asia/Kolkata timezone.
 */
export function getTodayIST(referenceDate: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: INDIA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(referenceDate);
}

/**
 * Parses a YYYY-MM-DD or ISO string into UTC midnight milliseconds for deterministic day diffs.
 */
export function parseDateToUtcDay(dateStr: string): number | null {
  if (!dateStr) return null;
  const datePart = dateStr.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!match) {
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return null;
    return Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate());
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return Date.UTC(year, month, day);
}

/**
 * Calculates whole days remaining until deadline relative to Asia/Kolkata today.
 * Negative means expired. Null means ongoing / no deadline.
 */
export function getDaysUntilDeadlineIST(
  deadline?: string,
  referenceDate: Date = new Date(),
): number | null {
  if (!deadline) return null;
  const deadlineUtc = parseDateToUtcDay(deadline);
  const todayUtc = parseDateToUtcDay(getTodayIST(referenceDate));
  if (deadlineUtc === null || todayUtc === null) return null;
  return Math.round((deadlineUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

export function isClosingSoonIST(
  deadline?: string,
  withinDays = 14,
  referenceDate: Date = new Date(),
): boolean {
  const days = getDaysUntilDeadlineIST(deadline, referenceDate);
  return days !== null && days >= 0 && days <= withinDays;
}

export function isExpiredIST(deadline?: string, referenceDate: Date = new Date()): boolean {
  const days = getDaysUntilDeadlineIST(deadline, referenceDate);
  return days !== null && days < 0;
}

/**
 * Calculates completed age in years on a specific cutoff date (or today IST).
 */
export function calculateAgeOnDate(dateOfBirth: string, cutoffDateStr?: string): number | null {
  const dobPart = dateOfBirth.slice(0, 10);
  const dobMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dobPart);
  if (!dobMatch) return null;

  const targetStr = cutoffDateStr ? cutoffDateStr.slice(0, 10) : getTodayIST();
  const targetMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(targetStr);
  if (!targetMatch) return null;

  const birthYear = Number(dobMatch[1]);
  const birthMonth = Number(dobMatch[2]);
  const birthDay = Number(dobMatch[3]);

  const targetYear = Number(targetMatch[1]);
  const targetMonth = Number(targetMatch[2]);
  const targetDay = Number(targetMatch[3]);

  let age = targetYear - birthYear;
  if (targetMonth < birthMonth || (targetMonth === birthMonth && targetDay < birthDay)) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

export function formatDateIST(dateStr?: string): string {
  if (!dateStr) return 'Ongoing / No fixed deadline';
  const parsed = new Date(dateStr.length === 10 ? `${dateStr}T00:00:00+05:30` : dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: INDIA_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}
