import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversationId, validMarketplaceId, cleanChatText, publicProfileInput } from '../src/utils/accountChat';

test('one deterministic conversation for a specific listing and participant pair', () => {
  assert.equal(conversationId('PRD-123','buyer-1','seller_1'), 'PRD-123~buyer-1~seller_1');
  assert.notEqual(conversationId('PRD-123','buyer-1','seller_1'), conversationId('PRD-123','buyer-2','seller_1'));
  assert.notEqual(conversationId('PRD-123','buyer-1','seller_1'), conversationId('PRD-456','buyer-1','seller_1'));
});
test('self chat and path manipulation rejected', () => {
  for (const unsafe of ['abc/def','abc~def','', 'a'.repeat(129), '..']) {
    assert.equal(validMarketplaceId(unsafe), false);
    assert.throws(() => conversationId(unsafe,'buyer','seller'));
  }
  assert.throws(() => conversationId('p','same','same'));
});
test('message validation trims outer space and enforces size', () => {
  assert.equal(cleanChatText('  Is this available?  '), 'Is this available?');
  assert.equal(cleanChatText('x'.repeat(2000)).length, 2000);
  for (const raw of ['', ' \n ', 'x'.repeat(2001)]) assert.throws(() => cleanChatText(raw));
});
test('public profile input is restricted to explicitly chosen display fields', () => {
  assert.deepEqual(publicProfileInput('  Retro Rig  ', ' Chennai ', ' Used GPUs ', false), {
    displayName:'Retro Rig', city:'Chennai', bio:'Used GPUs', published:false,
  });
  assert.throws(() => publicProfileInput('A','Chennai','',true));
  assert.throws(() => publicProfileInput('Seller','C','',true));
  assert.throws(() => publicProfileInput('Seller','Chennai','x'.repeat(501),true));
});
