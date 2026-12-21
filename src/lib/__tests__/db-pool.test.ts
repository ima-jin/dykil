import { afterEach, expect, it, vi } from 'vitest';
import { assertPoolAllocation } from '../db-pool';

afterEach(() => vi.unstubAllEnvs());

it.each([undefined, '1'])('accepts the one-slot allocation %s without creating a pool', value => {
  vi.stubEnv('DB_POOL_MAX', value);
  expect(() => assertPoolAllocation()).not.toThrow();
  expect(Reflect.get(globalThis, Symbol.for('imajin.db.client'))).toBeUndefined();
});

it.each(['', '0', '-1', '1.5', '6', 'invalid', '01', ' 1', '2', '3', '4', '5'])(
  'rejects invalid or over-budget DB_POOL_MAX=%j before any client', value => {
    vi.stubEnv('DB_POOL_MAX', value);
    expect(() => assertPoolAllocation()).toThrow('DB_POOL_MAX');
    expect(Reflect.get(globalThis, Symbol.for('imajin.db.client'))).toBeUndefined();
  },
);
