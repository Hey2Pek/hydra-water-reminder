export type TimePart = 'hour' | 'minute';

/** Keep a short editable draft; reject an invalid second digit, never clamp to another time. */
export function sanitizeTimePart(text: string, part: TimePart, hour12 = false): string {
  const digits = text.replace(/[^0-9]/g, '').slice(0, 2);
  const maximum = part === 'hour' ? hour12 ? 12 : 23 : 59;
  return Number(digits) > maximum ? digits.slice(0, 1) : digits;
}

export function formatTimePart(text: string, part: TimePart, hour12 = false): string {
  const value = sanitizeTimePart(text, part, hour12);
  return (hour12 && part === 'hour' && Number(value) === 0 ? '12' : value).padStart(2, '0');
}
