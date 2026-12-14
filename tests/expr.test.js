import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, formatResult } from '../src/site/expr.js';

test('basic arithmetic and precedence', () => {
  assert.equal(evaluate('2+2*3'), 8);
  assert.equal(evaluate('(2+2)*3'), 12);
  assert.equal(evaluate('-3^2'), -9);
  assert.equal(evaluate('2^3^2'), 512);
  assert.equal(evaluate('10/4'), 2.5);
  assert.equal(evaluate('2 x 3'), 6);
  assert.equal(evaluate('5!'), 120);
});

test('calculator-style percentages, English and Spanish', () => {
  assert.equal(evaluate('15% of 240'), 36);
  assert.equal(evaluate('15% de 240'), 36);
  assert.equal(evaluate('200 + 15%'), 230);
  assert.equal(evaluate('200 - 10%'), 180);
  assert.equal(evaluate('50% * 8'), 4);
});

test('functions, constants and number formats', () => {
  assert.equal(evaluate('sqrt(16)+1'), 5);
  assert.ok(Math.abs(evaluate('2*pi') - 2 * Math.PI) < 1e-12);
  assert.equal(evaluate('1,234+1'), 1235);
  assert.equal(evaluate('3,5*2'), 7);
  assert.ok(Math.abs(evaluate('sin(30)') - 0.5) < 1e-12);
});

test('search text is not a calculation', () => {
  for (const s of ['budget', 'vram calculator', '12', '', 'rm -rf', '2+', '(1+2', 'alert(1)', '1,23,4+1']) {
    assert.equal(evaluate(s), null, s);
  }
});

test('result formatting drops float noise', () => {
  assert.equal(formatResult(0.1 + 0.2), '0.3');
  assert.equal(formatResult(1234567.5), '1,234,567.5');
  assert.equal(formatResult(1234.5, 'es'), '1234,5');
});
