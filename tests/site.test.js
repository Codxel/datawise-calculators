import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { TOOLS, CATEGORIES, toolById } from '../src/site/registry.js';

test('every tool has a page fragment with meta and existing scripts', () => {
  for (const t of TOOLS) {
    const file = `pages/${t.id}.html`;
    assert.ok(existsSync(file), `${file} is missing`);
    const meta = JSON.parse(readFileSync(file, 'utf8').match(/^<!--meta ([\s\S]*?)-->/)[1]);
    assert.ok(meta.title && meta.description, `${t.id} needs a title and description`);
    for (const s of meta.scripts ?? []) assert.ok(existsSync(s), `${t.id}: ${s} not found`);
  }
});

test('language pairs point at each other and categories exist', () => {
  const ids = new Set();
  for (const t of TOOLS) {
    assert.ok(!ids.has(t.id), `duplicate id ${t.id}`);
    ids.add(t.id);
    assert.ok(CATEGORIES[t.category], `${t.id}: unknown category ${t.category}`);
    if (t.pair) {
      const other = toolById(t.pair);
      assert.ok(other, `${t.id}: pair ${t.pair} not found`);
      assert.equal(other.pair, t.id);
      assert.notEqual(other.lang, t.lang);
    }
  }
});
