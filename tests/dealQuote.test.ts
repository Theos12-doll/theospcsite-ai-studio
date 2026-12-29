import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateDealQuote, NEXT_DEAL_STATUS } from '../src/utils/dealQuote';

test('free standard marketplace quote', () => {
  const q = calculateDealQuote(25000, 0, 0, 0);
  assert.equal(q.buyerTotal, 25000);
  assert.equal(q.sellerNet, 25000);
  assert.equal(q.successFee, 0);
});
test('success fee is deducted only from the item value; services and shipping are separately quoted', () => {
  const q = calculateDealQuote(25000, 2, 750, 350);
  assert.equal(q.buyerTotal, 26100);
  assert.equal(q.sellerNet, 24500);
  assert.equal(q.successFee, 500);
  assert.equal(q.buyerTotal - q.sellerNet, 1600);
});
test('rounds to paise', () => {
  const q = calculateDealQuote(3999.99, 1.25, 100.11, 75.09);
  assert.equal(q.successFee, 50);
  assert.equal(q.sellerNet, 3949.99);
  assert.equal(q.buyerTotal, 4175.19);
});
test('invalid fee or amounts are rejected', () => {
  for (const input of [[0,1,0,0], [100,101,0,0], [100,-1,0,0], [100,2,-1,0], [100,2,0,-1], [NaN,2,0,0]]) {
    assert.throws(() => calculateDealQuote(input[0], input[1], input[2], input[3]));
  }
});
test('only delivered deals can complete, disputed deals require further review', () => {
  const predecessors = Object.keys(NEXT_DEAL_STATUS).filter(k => NEXT_DEAL_STATUS[k as keyof typeof NEXT_DEAL_STATUS].includes('COMPLETED'));
  assert.deepEqual(predecessors, ['DELIVERED']);
  assert.deepEqual(NEXT_DEAL_STATUS.COMPLETED, []);
  assert.deepEqual(NEXT_DEAL_STATUS.CANCELLED, []);
  assert.ok(!NEXT_DEAL_STATUS.SHIPPED.includes('COMPLETED'));
  assert.ok(!NEXT_DEAL_STATUS.DISPUTED.includes('COMPLETED'));
});
