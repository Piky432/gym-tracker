import { describe, expect, it } from 'vitest';
import { formatDuration } from './time';

describe('formatDuration', () => {
  it('formats m:ss', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(90)).toBe('1:30');
    expect(formatDuration(605)).toBe('10:05');
  });
  it('clamps negatives and rounds', () => {
    expect(formatDuration(-5)).toBe('0:00');
    expect(formatDuration(59.6)).toBe('1:00');
  });
});
