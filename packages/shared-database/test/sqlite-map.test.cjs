const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');

const directory = mkdtempSync(join(tmpdir(), 'homestay-sqlite-'));
process.env.DATABASE_PATH = join(directory, 'test.sqlite');
const { closeSqliteDatabases, SqliteMap } = require('../dist/index.js');

test('persists records across map instances and supports update/delete', () => {
  try {
    const users = new SqliteMap('test_users', ['username'], ['username']);
    users.set('user-1', { username: 'guest', role: 'GUEST', active: true });

    closeSqliteDatabases();
    const reopened = new SqliteMap('test_users', ['username'], ['username']);
    assert.deepEqual(reopened.get('user-1'), {
      username: 'guest',
      role: 'GUEST',
      active: true,
    });
    assert.equal(reopened.size, 1);
    reopened.set('user-1', {
      username: 'guest',
      role: 'GUEST',
      active: false,
    });
    assert.throws(() =>
      reopened.set('user-2', {
        username: 'guest',
        role: 'HOST',
        active: true,
      })
    );
    closeSqliteDatabases();

    const afterUpdate = new SqliteMap('test_users', ['username'], ['username']);
    assert.equal(afterUpdate.get('user-1').active, false);
    assert.equal(afterUpdate.delete('user-1'), true);
    assert.equal(afterUpdate.size, 0);
  } finally {
    closeSqliteDatabases();
    rmSync(directory, { recursive: true, force: true });
  }
});
