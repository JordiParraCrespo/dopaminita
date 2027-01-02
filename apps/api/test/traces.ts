import { Redis } from 'ioredis';
import type { BootedApp } from './booted-app';

/** Every table, and every key of Redis, in which `text` is still to be found. */
export async function tracesOf(text: string, { dataSource }: BootedApp): Promise<string[]> {
  const places: string[] = [];
  const tables: { name: string }[] = await dataSource.query(
    `SELECT table_name AS name FROM information_schema.tables WHERE table_schema = 'public'`,
  );
  for (const { name } of tables) {
    const rows = await dataSource.query(
      `SELECT 1 FROM "${name}" AS t WHERE strpos(t::text, $1) > 0 LIMIT 1`,
      [text],
    );
    if (rows.length > 0) places.push(name);
  }
  const redis = new Redis(Number(process.env.REDIS_PORT), String(process.env.REDIS_HOST));
  try {
    for (const key of await redis.keys('*')) {
      if (`${key} ${JSON.stringify(await read(redis, key))}`.includes(text)) places.push(key);
    }
  } finally {
    redis.disconnect();
  }
  return places.sort();
}

async function read(redis: Redis, key: string): Promise<unknown> {
  const type = await redis.type(key);
  if (type === 'string') return redis.get(key);
  if (type === 'hash') return redis.hgetall(key);
  if (type === 'list') return redis.lrange(key, '0', '-1');
  if (type === 'set') return redis.smembers(key);
  if (type === 'zset') return redis.zrange(key, '0', '-1');
  if (type === 'stream') return redis.xrange(key, '-', '+');
  // `none`: it went while this was reading.
  if (type === 'none') return null;
  throw new Error(`Nothing here reads a ${type}`);
}
