import { describe, expect, it } from 'vitest';

import { isSnapshotV1, makeSnapshotV1 } from '../lib/localSnapshot';

describe('localSnapshot', () => {
  it('makeSnapshotV1 adds version and createdAt', () => {
    const snap = makeSnapshotV1({
      selectedTypeId: 'array',
      code: 'print(1)',
      inputsText: 'n = 1',
      steps: [],
    });

    expect(snap.version).toBe(1);
    expect(typeof snap.createdAt).toBe('string');
    expect(Number.isNaN(Date.parse(snap.createdAt))).toBe(false);
    expect(snap.selectedTypeId).toBe('array');
  });

  it('isSnapshotV1 returns true for valid shape', () => {
    const snap = makeSnapshotV1({
      selectedTypeId: 'grid',
      code: 'x=1',
      inputsText: '{}',
      steps: [],
    });

    expect(isSnapshotV1(snap)).toBe(true);
  });

  it('isSnapshotV1 rejects invalid values', () => {
    expect(isSnapshotV1(null)).toBe(false);
    expect(
      isSnapshotV1({
        version: 1,
        createdAt: 'now',
        selectedTypeId: 'x',
        code: 'c',
        inputsText: 'i',
        steps: 'nope',
      }),
    ).toBe(false);

    expect(
      isSnapshotV1({
        version: 2,
        createdAt: new Date().toISOString(),
        selectedTypeId: 'x',
        code: 'c',
        inputsText: 'i',
        steps: [],
      }),
    ).toBe(false);
  });
});
