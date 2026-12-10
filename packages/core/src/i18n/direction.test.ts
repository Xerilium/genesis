import { describe, it, expect } from 'vitest';
import { Direction } from './direction.js';

describe('Direction', () => {
  // @req FR:i18n/lang.dir
  // @req FR:i18n/$text-direction
  it('returns rtl for right-to-left languages', () => {
    expect(Direction.of('ar')).toBe('rtl');
    expect(Direction.of('he')).toBe('rtl');
    expect(Direction.of('fa')).toBe('rtl');
  });

  // @req FR:i18n/lang.dir
  it('returns ltr for left-to-right languages', () => {
    expect(Direction.of('en')).toBe('ltr');
    expect(Direction.of('fr')).toBe('ltr');
    expect(Direction.of('ja')).toBe('ltr');
  });

  // @req FR:i18n/lang.dir
  it('ignores the region subtag and is case-insensitive', () => {
    expect(Direction.of('ar-EG')).toBe('rtl');
    expect(Direction.of('AR')).toBe('rtl');
    expect(Direction.of('en-US')).toBe('ltr');
  });

  // @req FR:i18n/lang.dir
  it('treats an unknown or empty tag as ltr', () => {
    expect(Direction.of('')).toBe('ltr');
    expect(Direction.of('qps-ploc')).toBe('ltr');
  });
});
