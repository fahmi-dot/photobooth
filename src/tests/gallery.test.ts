// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { hasPin, isValidPin, resultId, setPin, verifyPin } from '../domain/gallery';
import type { PhotoSlot } from '../domain/types';

const slot = (id: string): PhotoSlot => ({ id, blob: new Blob(['x']), capturedAt: 1, width: 1, height: 1 });

describe('gallery PIN', () => {
  beforeEach(() => localStorage.clear());

  it('isValidPin accepts 4-6 digits only', () => {
    expect(isValidPin('1234')).toBe(true);
    expect(isValidPin('123456')).toBe(true);
    for (const bad of ['123', '1234567', '12a4', '']) expect(isValidPin(bad)).toBe(false);
  });

  it('setPin then verifyPin', async () => {
    expect(hasPin()).toBe(false);
    await setPin('2468');
    expect(hasPin()).toBe(true);
    expect(await verifyPin('2468')).toBe(true);
    expect(await verifyPin('2469')).toBe(false);
    const stored = localStorage.getItem('ourshoots.pinHash')!;
    expect(stored).toMatch(/^[0-9a-f]{64}$/);
    expect(stored).not.toContain('2468');
  });

  it('setPin rejects invalid PIN', async () => {
    await expect(setPin('12')).rejects.toThrow();
    expect(hasPin()).toBe(false);
  });
});

describe('resultId', () => {
  it('is stable per session and changes with slots', () => {
    expect(resultId([slot('a'), slot('b')])).toBe(resultId([slot('a'), slot('b')]));
    expect(resultId([slot('a'), slot('b')])).not.toBe(resultId([slot('a'), slot('c')]));
    expect(resultId([slot('a'), null])).toBe('a');
  });
});
