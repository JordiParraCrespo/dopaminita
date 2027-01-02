import { describe, expect, it } from 'vitest';
import { chatTime, startsNewMoment } from './chat-time';

const now = new Date(2027, 0, 15, 18, 42);

describe('chatTime', () => {
  it.each([
    ['today', new Date(2027, 0, 15, 9, 5), '9:05 AM'],
    ['a clock that is a little ahead', new Date(2027, 0, 15, 18, 43), '6:43 PM'],
    ['yesterday, though under a day ago', new Date(2027, 0, 14, 23, 59), 'Yesterday 11:59 PM'],
    ['this week', new Date(2027, 0, 11, 8, 0), 'Monday 8:00 AM'],
    ['a week ago', new Date(2027, 0, 8, 8, 0), 'January 8, 8:00 AM'],
    ['last year', new Date(2026, 11, 31, 8, 0), 'December 31, 2026, 8:00 AM'],
  ])('tells the time of %s', (_, at, shown) => {
    expect(chatTime(at, now, 'en-US').replaceAll(' ', ' ')).toBe(shown);
  });

  it('starts a day with a capital in Spanish too', () => {
    expect(chatTime(new Date(2027, 0, 14, 9, 5), now, 'es-ES')).toBe('Ayer 9:05');
    expect(chatTime(new Date(2027, 0, 13, 9, 5), now, 'es-ES')).toBe('Miércoles 9:05');
  });
});

describe('startsNewMoment', () => {
  const at = (minutes: number) => new Date(now.getTime() + minutes * 60_000);

  it('gives the first line its time, and one that comes after a silence', () => {
    expect(startsNewMoment(at(0), undefined)).toBe(true);
    expect(startsNewMoment(at(16), at(0))).toBe(true);
    expect(startsNewMoment(at(15), at(0))).toBe(false);
    expect(startsNewMoment(at(0), at(0))).toBe(false);
  });
});
