import { describe, expect, it } from 'vitest';
import { nextPinNumber, renumberSheet, resolveNumberConflicts } from '../src/lib/numbering';
import type { Pin } from '../src/lib/types';

const pin = (id: string, sheetId: string, number: number, createdAt = number): Pin => ({
  id, projectId: 'p', sheetId, number, x: 0.5, y: 0.5, location: '', memo: '', createdAt, updatedAt: createdAt,
});

describe('번호', () => {
  it('층마다 1부터, 지운 번호는 다시 안 씀', () => {
    const pins = [pin('a', 's1', 1), pin('b', 's1', 3), pin('c', 's2', 1)];
    expect(nextPinNumber(pins, 's1')).toBe(4);
    expect(nextPinNumber(pins, 's2')).toBe(2);
    expect(nextPinNumber(pins, 's3')).toBe(1);
  });
  it('다시 매기기', () => {
    const pins = [pin('a', 's1', 2), pin('b', 's1', 5), pin('c', 's1', 9), pin('d', 's2', 4)];
    expect(Object.fromEntries(renumberSheet(pins, 's1'))).toEqual({ a: 1, b: 2, c: 3 });
  });
  it('다른 기기 핀과 번호가 겹치면 뒤로', () => {
    const existing = [pin('a', 's1', 1), pin('b', 's1', 2)];
    const incoming = [pin('a', 's1', 1), pin('x', 's1', 2), pin('y', 's1', 3), pin('z', 's2', 1)];
    const { pins, changed } = resolveNumberConflicts(existing, incoming);
    const byId = Object.fromEntries(pins.map((p) => [p.id, p.number]));
    expect(changed).toBe(1);
    expect(byId).toEqual({ a: 1, x: 4, y: 3, z: 1 });
  });
});
