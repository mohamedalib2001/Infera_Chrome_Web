// Unit tests for watcher conditions (number reading in Arabic and Latin formats, edge cases).
import assert from 'node:assert/strict';
import { parseNumber, conditionMet } from '../extension/lib/watch-match.js';

const nums = [
  ['SAR 1,299.00', 1299], ['1.299,50 €', 1299.5], ['٣٤٩٫٩٩ ر.س', 349.99], ['Price: 12,5', 12.5], ['only 7 left', 7],
  ['2 999 kr', 2999], ['USD 1,234', 1234], ['١٬٢٣٤ ريال', 1234], ['۱۲۰ تومان', 120], ['-3.5°C', -3.5], ['none', null], ['', null],
];
for (const [t, want] of nums) assert.equal(parseNumber(t), want, t);
assert.equal(conditionMet({ type: 'below', value: 1300 }, 'SAR 1,279.50'), true);
assert.equal(conditionMet({ type: 'below', value: 1300 }, 'SAR 1,349.00'), false);
assert.equal(conditionMet({ type: 'below', value: 1300 }, 'Sold out'), false, 'no number is never "below"');
assert.equal(conditionMet({ type: 'above', value: 10 }, '11 seats'), true);
assert.equal(conditionMet({ type: 'contains', value: 'In Stock' }, 'now in stock!'), true, 'contains ignores case');
assert.equal(conditionMet({ type: 'contains', value: 'متوفر' }, 'المنتج متوفر الآن'), true);
assert.equal(conditionMet({ type: 'absent', value: 'Sold out' }, 'Sold out'), false);
assert.equal(conditionMet({ type: 'absent', value: 'Sold out' }, 'Add to cart'), true);
assert.equal(conditionMet({ type: 'changed' }, 'x', null, 'a'), false, 'first read is the baseline');
assert.equal(conditionMet({ type: 'changed' }, 'x', 'a', 'a'), false);
assert.equal(conditionMet({ type: 'changed' }, 'x', 'a', 'b'), true);
console.log(`watcher conditions: ${nums.length + 11} checks passed`);
