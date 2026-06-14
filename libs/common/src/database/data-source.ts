import 'dotenv/config';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from './data-source-options';

/**
 * Standalone DataSource consumed by the TypeORM CLI (migration:* scripts).
 * Loads .env itself via `dotenv/config` since the CLI runs outside Nest.
 */
const dataSource = new DataSource(buildDataSourceOptions());

export default dataSource;
