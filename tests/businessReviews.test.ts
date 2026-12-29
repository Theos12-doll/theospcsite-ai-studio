import {test} from 'node:test';
import assert from 'node:assert/strict';
import {businessReviewInput,businessReviewUrl,validGoogleReviewUrl,sortBusinessReviews} from '../src/utils/businessReviews';
import {GOOGLE_BUSINESS_LINK,type BusinessReviewInput} from '../src/types/googleReviews';
const base:BusinessReviewInput={name:' Reviewer ',rating:4,text:'  Genuine feedback. ',sourceUrl:'',excerpt:false,permissionConfirmed:false,published:false,displayOrder:10};
test('draft can be saved but only consent-confirmed reviews may publish',()=>{
  assert.equal(businessReviewInput(base).name,'Reviewer');
  assert.equal(businessReviewInput(base).text,'Genuine feedback.');
  assert.throws(()=>businessReviewInput({...base,published:true}));
  assert.equal(businessReviewInput({...base,published:true,permissionConfirmed:true}).published,true);
});
test('rating, text, name and ordering are validated',()=>{
  for(const rating of [0,6,2.5,NaN])assert.throws(()=>businessReviewInput({...base,rating}));
  for(const name of [' ','x','x'.repeat(81)])assert.throws(()=>businessReviewInput({...base,name}));
  for(const text of ['','x'.repeat(1001)])assert.throws(()=>businessReviewInput({...base,text}));
  for(const displayOrder of [-1,1000,1.1])assert.throws(()=>businessReviewInput({...base,displayOrder}));
});
test('review links are limited to approved Google hosts and otherwise fall back',()=>{
  for(const valid of ['',GOOGLE_BUSINESS_LINK,'https://maps.app.goo.gl/abc','https://www.google.com/maps/place/Example','https://google.com/maps?cid=1','https://g.page/abc/review'])assert.equal(validGoogleReviewUrl(valid),true);
  for(const invalid of ['javascript:alert(1)','http://share.google/x','https://share.google.evil.example/x','https://share.google@evil.example/x','https://user@share.google/x','https://google.com/search','https://maps.app.goo.gl:444/x'])assert.equal(validGoogleReviewUrl(invalid),false);
  assert.equal(businessReviewUrl(''),GOOGLE_BUSINESS_LINK);
  assert.equal(businessReviewUrl('https://evil.example'),GOOGLE_BUSINESS_LINK);
});
test('display order is stable and does not mutate the original list',()=>{
  const rows=[{id:'b',displayOrder:10},{id:'c',displayOrder:2},{id:'a',displayOrder:10}];
  assert.deepEqual(sortBusinessReviews(rows).map(x=>x.id),['c','a','b']);
  assert.equal(rows[0].id,'b');
});
