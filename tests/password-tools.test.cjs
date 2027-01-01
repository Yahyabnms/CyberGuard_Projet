const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { generate, scorePassword, lookup, parseRange } = require('../src/services/passwordCore');
const bytes = async n => crypto.randomBytes(n);
const keys = ['uppercase','lowercase','digits','symbols'];
const patterns = [/[A-Z]/,/[a-z]/,/[0-9]/,/[^a-zA-Z0-9]/];

test('all 15 group choices, both length limits, with and without ambiguous characters', async () => {
  for (let mask=1; mask<16; mask++) {
    const flags = Object.fromEntries(keys.map((key,i) => [key, !!(mask & (1 << i))]));
    for (const length of [8,20,64]) {
      for (const excludeSimilar of [false,true]) {
        const s = await generate({ ...flags, length, excludeSimilar }, bytes);
        assert.equal(s.length, length);
        patterns.forEach((p,i) => assert.equal(p.test(s), flags[keys[i]]));
        if (excludeSimilar) assert.doesNotMatch(s, /[O0I1l|]/);
      }
    }
  }
});
test('rejects invalid lengths and empty group selection before entropy is requested', async () => {
  for (const length of [7,65,NaN,8.5,'8']) await assert.rejects(generate({length}), RangeError);
  await assert.rejects(generate(Object.fromEntries(keys.map(k=>[k,false]))), RangeError);
});
test('does not map rejected bytes into the alphabet', async () => {
  const onlyDigits = { length:8, uppercase:false, lowercase:false, symbols:false, excludeSimilar:false };
  const s = await generate(onlyDigits, async () => [255,0,1,2,3,4,5,6,7]);
  assert.equal(s,'01234567');
});
test('no insecure fallback after entropy failure', async () => {
  await assert.rejects(generate({},async () => {throw new Error('entropy');}),/entropy/);
});
test('common, repeated, sequential and long varied examples', () => {
  assert.equal(scorePassword('Password123!').score,0);
  assert.equal(scorePassword('').score,0);
  assert.ok(scorePassword('Xq7!Xq7!Xq7!Xq7!Xq7!').score<=1);
  assert.ok(scorePassword('abcdefghij0123456789').score<=2);
  assert.equal(scorePassword('qR7*Vx2%Pw9!Lh3+Fs8@').score,4);
});
const suffix='B'.repeat(35);
const digest=async () => 'abcde'+suffix;
test('range request includes only the prefix and padding option',async () => {
  let seen;
  const ans=await lookup('fictional demo',digest,async (url,opts)=>{
    seen={url,opts};
    return 'A'.repeat(35)+':0\r\n'+suffix.toLowerCase()+':25\r\n';
  });
  assert.deepEqual(seen,{url:'https://api.pwnedpasswords.com/range/ABCDE',opts:{method:'GET',headers:{'Add-Padding':'true'},signal:undefined}});
  assert.deepEqual(ans,{breached:true,count:25});
});
test('padding and unrelated suffixes do not count as a match',()=>{
  for(const row of [suffix+':0','A'.repeat(35)+':23']) assert.deepEqual(parseRange(row,suffix),{breached:false,count:0});
});
test('malformed or offline responses never yield a clean verdict',async () => {
  for(const row of [null,'','<html>','A:9',suffix+':2\nerror']) {
    await assert.rejects(lookup('demo',digest,async()=>row),{code:'BREACH_UNAVAILABLE'});
  }
  await assert.rejects(lookup('demo',digest,async()=>{throw Error('offline');}),{code:'BREACH_UNAVAILABLE'});
});
test('cancelled and empty checks do not start requests',async()=>{
  let calls=0;
  const request=()=>{calls++;};
  await assert.rejects(lookup('demo',digest,request,AbortSignal.abort()));
  await assert.rejects(lookup('',digest,request));
  assert.equal(calls,0);
});
