import { poolMax } from '@ima-jin/db/client';

/** No request-time DB pool: retain the fleet's conservative one-slot ceiling. */
export function assertPoolAllocation(): void {
  if (poolMax(process.env) !== 1) throw new Error('DB_POOL_MAX must match the dykil allocation of 1');
}
