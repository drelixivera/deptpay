import { describe, it, expect } from 'vitest';
import { normalizeMatric } from '../api';

describe('normalizeMatric', () => {
  const cases = [
    { input: '2024/410200', expected: '2024/410200', note: 'already canonical' },
    { input: '2024-410200', expected: '2024/410200', note: 'dash normalized to slash' },
    { input: '2024 410200', expected: '2024/410200', note: 'space normalized to slash' },
    { input: '2024.410200', expected: '2024/410200', note: 'dot normalized to slash' },
    { input: '2024_410200', expected: '2024/410200', note: 'underscore normalized to slash' },
    { input: '  2024/410200  ', expected: '2024/410200', note: 'extra outer spaces trimmed' },
    { input: '2024//410200', expected: '2024/410200', note: 'multiple slashes collapsed' },
    { input: '/2024/410200/', expected: '2024/410200', note: 'leading and trailing slashes stripped' },
    { input: 'che/2024/410200', expected: 'CHE/2024/410200', note: 'lowercase prefix uppercased' },
    { input: '2024410200', expected: '2024410200', note: 'continuous digits preserved' },
    { input: '  ', expected: '', note: 'whitespace only' },
    { input: '', expected: '', note: 'empty string' },
  ];

  for (const c of cases) {
    it(`normalizes "${c.input}" to "${c.expected}" (${c.note})`, () => {
      expect(normalizeMatric(c.input)).toBe(c.expected);
    });
  }
});
