import { existsSync, mkdirSync, readFileSync } from 'fs';
import { DatabaseSync } from 'node:sqlite';
import { dirname, join, resolve } from 'path';

export type SqliteScalar = string | number | null;

const databases = new Map<string, DatabaseSync>();

function findWorkspaceRoot(): string {
  let directory = process.cwd();

  while (true) {
    const manifestPath = join(directory, 'package.json');
    if (existsSync(manifestPath)) {
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
        name?: string;
      };
      if (manifest.name === 'homestay-platform') {
        return directory;
      }
    }

    const parent = dirname(directory);
    if (parent === directory) {
      throw new Error(
        'Could not locate the homestay-platform workspace root for SQLite.'
      );
    }
    directory = parent;
  }
}

function resolveDatabasePath(): string {
  const configuredPath = process.env.DATABASE_PATH || 'data/homestay.sqlite';
  return configuredPath === ':memory:'
    ? configuredPath
    : resolve(findWorkspaceRoot(), configuredPath);
}

export function getSqliteDatabase(): DatabaseSync {
  const databasePath = resolveDatabasePath();
  const existing = databases.get(databasePath);
  if (existing) return existing;

  if (databasePath !== ':memory:') {
    mkdirSync(dirname(databasePath), { recursive: true });
  }

  const database = new DatabaseSync(databasePath);
  database.exec('PRAGMA busy_timeout = 5000;');
  database.exec('PRAGMA journal_mode = WAL;');
  database.exec('PRAGMA foreign_keys = ON;');
  databases.set(databasePath, database);
  return database;
}

export function closeSqliteDatabases(): void {
  for (const database of databases.values()) {
    database.close();
  }
  databases.clear();
}

export class SqliteMap<T extends object> {
  private readonly database = getSqliteDatabase();
  private readonly insertStatement: ReturnType<DatabaseSync['prepare']>;
  private readonly selectStatement: ReturnType<DatabaseSync['prepare']>;
  private readonly deleteStatement: ReturnType<DatabaseSync['prepare']>;
  private readonly countStatement: ReturnType<DatabaseSync['prepare']>;
  private readonly selectAllStatement: ReturnType<DatabaseSync['prepare']>;
  private readonly columns: string[];

  constructor(
    private readonly tableName: string,
    indexedFields: readonly string[] = [],
    uniqueFields: readonly string[] = [],
    integerFields: readonly string[] = []
  ) {
    const identifiers = [tableName, ...indexedFields, ...uniqueFields];
    if (
      identifiers.some(
        (identifier) => !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(identifier)
      )
    ) {
      throw new Error('Invalid SQLite table or column identifier.');
    }

    this.columns = Array.from(new Set([...indexedFields, ...uniqueFields]));
    const columnDefinitions = this.columns.map((column) => {
      const type = integerFields.includes(column) ? 'INTEGER' : 'TEXT';
      const unique = uniqueFields.includes(column) ? ' UNIQUE' : '';
      return `"${column}" ${type}${unique}`;
    });

    this.database.exec(
      `CREATE TABLE IF NOT EXISTS "${tableName}" (` +
        ['id TEXT PRIMARY KEY NOT NULL', ...columnDefinitions, 'payload TEXT NOT NULL'].join(
          ', '
        ) +
        ');'
    );

    const existingColumns = new Set(
      (this.database.prepare(`PRAGMA table_info("${tableName}")`).all() as {
        name: string;
      }[]).map((column) => column.name)
    );
    for (const column of this.columns) {
      if (!existingColumns.has(column)) {
        const type = integerFields.includes(column) ? 'INTEGER' : 'TEXT';
        this.database.exec(
          `ALTER TABLE "${tableName}" ADD COLUMN "${column}" ${type};`
        );
      }
    }

    for (const column of indexedFields) {
      this.database.exec(
        `CREATE INDEX IF NOT EXISTS "idx_${tableName}_${column}" ` +
          `ON "${tableName}"("${column}");`
      );
    }

    const insertColumns = ['id', ...this.columns, 'payload'];
    const placeholders = insertColumns.map(() => '?').join(', ');
    const updates = [...this.columns, 'payload']
      .map((column) => `"${column}" = excluded."${column}"`)
      .join(', ');

    this.insertStatement = this.database.prepare(
      `INSERT INTO "${tableName}" (${insertColumns
        .map((column) => `"${column}"`)
        .join(', ')}) VALUES (${placeholders}) ` +
        `ON CONFLICT("id") DO UPDATE SET ${updates};`
    );
    this.selectStatement = this.database.prepare(
      `SELECT payload FROM "${tableName}" WHERE id = ?;`
    );
    this.deleteStatement = this.database.prepare(
      `DELETE FROM "${tableName}" WHERE id = ?;`
    );
    this.countStatement = this.database.prepare(
      `SELECT COUNT(*) AS count FROM "${tableName}";`
    );
    this.selectAllStatement = this.database.prepare(
      `SELECT payload FROM "${tableName}";`
    );
  }

  get size(): number {
    return Number(
      (this.countStatement.get() as { count: number | bigint }).count
    );
  }

  get(id: string): T | undefined {
    const row = this.selectStatement.get(id) as
      | { payload: string }
      | undefined;
    return row ? (JSON.parse(row.payload) as T) : undefined;
  }

  has(id: string): boolean {
    return this.get(id) !== undefined;
  }

  set(id: string, value: T): this {
    const values: SqliteScalar[] = [id];
    for (const column of this.columns) {
      const fieldValue = (value as Record<string, unknown>)[column];
      values.push(
        typeof fieldValue === 'boolean'
          ? Number(fieldValue)
          : fieldValue === undefined
            ? null
            : (fieldValue as SqliteScalar)
      );
    }
    values.push(JSON.stringify(value));
    this.insertStatement.run(...values);
    return this;
  }

  delete(id: string): boolean {
    const result = this.deleteStatement.run(id);
    return Number(result.changes) > 0;
  }

  values(): IterableIterator<T> {
    const rows = this.selectAllStatement.all() as { payload: string }[];
    return rows.map((row) => JSON.parse(row.payload) as T)[Symbol.iterator]();
  }

}
