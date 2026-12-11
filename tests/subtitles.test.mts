import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeSrt, inspectLine, parseSrt, sample } from '../src/subtitles.ts';
const times = '00:01:02,003  -->  00:01:03,004';
test('decodes UTF-8 BOM without mutating text, keeps CRLF timing notation', () => {
  const subtitle='  نسخهٔ Beta 2 آماده‌ست؟  ';
  const bytes=new TextEncoder().encode('\uFEFF1\r\n'+times+'\r\n'+subtitle+'\r\n');
  const result=parseSrt(decodeSrt(bytes.buffer));
  assert.equal(result.issues.length,0);
  assert.equal(result.cues[0].timing,times);
  assert.equal(result.cues[0].lines[0].text,subtitle);
});
test('rejects invalid UTF-8 byte sequences',()=>assert.throws(()=>decodeSrt(Uint8Array.from([0xc3,0x28]).buffer)));
test('preserves multiple lines and tags mixed, digits and invisible bidi markers independently',()=>{
  const text='عدد ۰۰۲۱۸ کنار VLC؟\u200f';
  assert.deepEqual(inspectLine(text),{text,mixed:true,hasNumber:true,hasControl:true,hasPunctuation:true});
  assert.equal(inspectLine('زیرنویس فارسی؟').mixed,false);
  assert.equal(inspectLine('۰۰۲۱۸').hasNumber,false);
  assert.deepEqual(parseSrt(sample).cues[3].lines.map(l=>l.text),['کد پیگیری ۰۰۲۱۸ بود.','عدد رو دقیقاً همین‌طور وارد کن.']);
});
test('skips malformed blocks without swallowing later cues',()=>{
 const r=parseSrt('not a valid block\n\n2\n'+times+'\nدرست است');
 assert.deepEqual(r.issues,[{fileLine:1,code:'structure'}]);
 assert.equal(r.cues[0].fileLine,3);
});
test('reports invalid time and leaves original string visible',()=>{
 const bad='00:01:03,004 --> 00:01:02,003';
 const r=parseSrt('1\n'+bad+'\nالف');
 assert.deepEqual(r.issues,[{fileLine:2,code:'time'}]);
 assert.equal(r.cues[0].timing,bad);
});
test('does not silently parse HTML or drop potentially unsafe-looking text',()=>{
 const raw='<img src=x onerror=alert(1)> سلام';
 assert.equal(parseSrt('1\n'+times+'\n'+raw).cues[0].lines[0].text,raw);
});
test('supports unnumbered captions without collapsing duplicate numeric cue identifiers',()=>{
 const r=parseSrt(times+'\nالف\n\n1\n'+times+'\nب');
 assert.deepEqual(r.cues.map(c=>[c.id,c.number]),[['1','1'],['4','1']]);
});
