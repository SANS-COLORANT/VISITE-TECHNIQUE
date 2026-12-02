/**
 * Toutes les requêtes SQL littérales des modules Missions se préparent sur une
 * base migrée complète. (Régression : « no such column: s.reference » faisait
 * échouer l'Excel client et le dossier ZIP de toute Mission avec un site.)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from '../database/migrate.js';

const root = new URL('../', import.meta.url);
const sqlite = new DatabaseSync(':memory:');
const db = {
  async execAsync(sql) { sqlite.exec(sql); },
  async runAsync(sql, params = []) { return sqlite.prepare(sql).run(...params); },
  async getAllAsync(sql, params = []) { return sqlite.prepare(sql).all(...params); },
  async getFirstAsync(sql, params = []) { return sqlite.prepare(sql).get(...params) || null; },
  async withTransactionAsync(fn) { sqlite.exec('BEGIN'); try { const r = await fn(); sqlite.exec('COMMIT'); return r; } catch (e) { sqlite.exec('ROLLBACK'); throw e; } },
};

// Template literals or quoted strings that start like SQL and use no interpolation.
const SQL_START = /^\s*(SELECT|INSERT|UPDATE|DELETE|WITH)\b/i;
function literals(src) {
  const out = [];
  const re = /`([^`]*)`|'((?:[^'\\n]|\.)*)'|"((?:[^"\\n]|\.)*)"/g;
  let m;
  while ((m = re.exec(src))) {
    const s = m[1] ?? m[2] ?? m[3];
    if (s && SQL_START.test(s) && !s.includes('${') && /\b(FROM|INTO|SET)\s+\w/i.test(s)) out.push(s); // a bare "DELETE FROM " is a concatenated fragment
  }
  return out;
}

test('les requêtes SQL des modules Missions correspondent au schéma', async () => {
  await migrateDatabase(db);
  const files = readdirSync(root).filter((f) => /^mission.*\.js$/i.test(f));
  assert.ok(files.length > 20);
  const failures = [];
  let checked = 0;
  for (const file of files) {
    for (const sql of literals(readFileSync(new URL(file, root), 'utf8'))) {
      checked += 1;
      try { sqlite.prepare(sql); }
      catch (e) { failures.push(`${file}: ${e.message} :: ${sql.replace(/\s+/g, ' ').slice(0, 140)}`); }
    }
  }
  assert.ok(checked > 100, `trop peu de requêtes trouvées (${checked})`);
  assert.deepEqual(failures, []);
});
