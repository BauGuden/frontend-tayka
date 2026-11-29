import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decimal, money, progress, savings } from '../lib/commerce.ts';

test('preserves decimal amounts and the retail reference', () => {
  assert.equal(savings('0.1', '0.3')?.amount.toFixed(), '0.2');
  assert.equal(savings('0.1', '0.3')?.percent.toFixed(), '66.7');
  assert.equal(money(decimal('0.1').times('0.2'), 'BOB'), 'Bs 0,02');
  assert.equal(savings('2', null), null);
  assert.equal(savings('2', '1'), null);
});

test('clamps visible progress and preserves exact remaining quantity', () => {
  assert.equal(progress('0.1', '0.3').remaining.toFixed(), '0.2');
  assert.equal(progress('21', '20').percent, 100);
  assert.equal(progress('21', '20').remaining.toFixed(), '0');
  assert.equal(progress('-1', '20').percent, 0);
  assert.equal(progress('0', '0').percent, 0);
});
