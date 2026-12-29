import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verifiedBadgeMatches, reviewInput, reportId, noticePath } from '../src/utils/trust';
import type { SellerProfile } from '../src/types/models';
import type { SellerBadge } from '../src/types/trust';
const profile: SellerProfile = { uid:'seller',displayName:'Retro Rig',city:'Chennai',bio:'',published:true };
const badge: SellerBadge = {uid:'seller',displayName:'Retro Rig',city:'Chennai',verified:true,updatedAt:null};
test('verification badge matches only the approved seller name and city',()=>{
  assert.equal(verifiedBadgeMatches(profile,badge),true);
  for (const changed of [{...profile,uid:'other'},{...profile,displayName:'New name'},{...profile,city:'Mumbai'}]) assert.equal(verifiedBadgeMatches(changed,badge),false);
  assert.equal(verifiedBadgeMatches(profile,{...badge,verified:false}),false);
  assert.equal(verifiedBadgeMatches(profile,null),false);
  assert.equal(verifiedBadgeMatches(null,badge),false);
});
test('review requires integer 1–5 stars and a bounded trimmed body',()=>{
  assert.deepEqual(reviewInput(4,'  Everything worked well.  '),{rating:4,body:'Everything worked well.'});
  for(const n of [0,6,1.5,NaN,Infinity]) assert.throws(()=>reviewInput(n,'Valid review body.'));
  for(const body of ['','   ','Too short','x'.repeat(801)]) assert.throws(()=>reviewInput(5,body));
  assert.equal(reviewInput(1,'x'.repeat(800)).body.length,800);
});
test('reports have one stable id per reporter, kind and target',()=>{
  assert.equal(reportId('buyer','LISTING','PRD-123'),'buyer~LISTING~PRD-123');
  assert.equal(reportId('buyer','CONVERSATION','PRD-123~buyer~seller'),'buyer~CONVERSATION~PRD-123~buyer~seller');
  assert.notEqual(reportId('buyer','SELLER','seller'),reportId('buyer2','SELLER','seller'));
  for(const target of ['','abc/def','..','x~y']) assert.throws(()=>reportId('buyer','LISTING',target));
  for(const target of ['x','x~y','x~y~z~q','x~y~../z']) assert.throws(()=>reportId('buyer','CONVERSATION',target));
});
test('notice routes never navigate to an external or malformed url',()=>{
  assert.equal(noticePath({kind:'MESSAGE',reference:'PRD-1~buyer~seller'}),'/messages/PRD-1~buyer~seller');
  for(const reference of ['https://example.com','a~b~../c','a~b','']) assert.equal(noticePath({kind:'MESSAGE',reference}),'/account');
  assert.equal(noticePath({kind:'REVIEW',reference:'PRD-1~buyer~seller'}),'/account');
});
