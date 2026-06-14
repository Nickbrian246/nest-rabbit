import { join } from 'path';
import { DataSourceOptions } from 'typeorm';
import { Book, Purchase } from './entities';

/**
 * Single source of truth for the TypeORM connection. Used both by the
 * Nest DatabaseModule (at runtime) and by the TypeORM CLI (for migrations),
 * so the app and the migrations can never disagree on config.
 */
export function buildDataSourceOptions(
  env: NodeJS.ProcessEnv = process.env,
): DataSourceOptions {
  return {
    type: 'mysql',
    host: env.DB_HOST ?? 'localhost',
    port: Number(env.DB_PORT ?? 3306),
    username: env.DB_USERNAME,
    password: env.DB_PASSWORD,
    database: env.DB_DATABASE,
    entities: [Book, Purchase],
    // Glob resolves .ts under ts-node (CLI) and .js once compiled.
    migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
    migrationsTableName: 'migrations_history',
    // Never auto-sync schema — migrations are the only way the schema changes.
    synchronize: true,
  };
}
