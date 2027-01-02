import { DataSource } from 'typeorm';
import { databaseConfig } from '../config/database.config';

/** Runs the migrations this database has not seen, over a connection of its own. */
export async function migrate(): Promise<void> {
  const { host, port, username, password, database } = databaseConfig();
  const source = new DataSource({
    type: 'postgres',
    host,
    port,
    username,
    password,
    database,
    migrations: [`${__dirname}/../migrations/*{.ts,.js}`],
  });
  await source.initialize();
  try {
    await source.runMigrations();
  } finally {
    await source.destroy();
  }
}
