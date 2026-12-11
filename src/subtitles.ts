export type CueLine = { text: string; mixed: boolean; hasNumber: boolean; hasControl: boolean; hasPunctuation: boolean };
export type Cue = { id: string; number: string; timing: string; fileLine: number; lines: CueLine[]; mixed: boolean; flagged: boolean; tsValid: boolean };
export type Issue = { fileLine: number; code: 'structure' | 'time' };
const rtl = /(?=[\p{Script=Arabic}\p{Script=Hebrew}])\p{Letter}/u;
const ltr = /(?=[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}])\p{Letter}/u;
const controls = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u;
const punctuation = /[!?؟.,،:؛…()[\]«»—–-]/u;
const time = /^\s*(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})\s*-->\s*(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})(?:[ \t]+[A-Za-z0-9: -]+)?\s*$/;
export const inspectLine = (text: string): CueLine => ({
  text,
  mixed: rtl.test(text) && ltr.test(text),
  hasNumber: rtl.test(text) && /\p{Decimal_Number}/u.test(text),
  hasControl: controls.test(text),
  hasPunctuation: rtl.test(text) && punctuation.test(text),
});
const ms = (a: string[]) => ((+a[0]*60 + +a[1])*60 + +a[2])*1000 + +a[3];
export function decodeSrt(bytes: ArrayBuffer) {
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}
export function parseSrt(file: string): { cues: Cue[]; issues: Issue[] } {
  const input = file.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
  const cues: Cue[] = [];
  const issues: Issue[] = [];
  for (let i=0; i<input.length;) {
    if (!input[i].trim()) { i++; continue; }
    const start=i;
    const block:string[]=[];
    while (i<input.length && input[i].trim()) block.push(input[i++]);
    const numbered = /^\s*\d+\s*$/.test(block[0]);
    const timing = block[numbered ? 1 : 0];
    const rawLines = block.slice(numbered ? 2 : 1);
    if (!timing?.includes('-->') || !rawLines.length) {
      issues.push({ fileLine: start+1, code:'structure' }); continue;
    }
    const m=timing.match(time);
    const startMs = m ? ms(m.slice(1,5)) : NaN;
    const endMs = m ? ms(m.slice(5,9)) : NaN;
    const tsValid = Number.isSafeInteger(startMs) && Number.isSafeInteger(endMs) && startMs < endMs;
    if (!tsValid) issues.push({ fileLine: start+(numbered?2:1), code:'time' });
    const lines = rawLines.map(inspectLine);
    cues.push({ id: String(start+1), number: numbered ? block[0].trim() : String(cues.length+1), timing, fileLine:start+1, lines, mixed: lines.some(line=>line.mixed), flagged: lines.some(line=>line.mixed || line.hasNumber || line.hasControl), tsValid });
  }
  return {cues, issues};
}
export const sample = `1
00:00:01,000 --> 00:00:03,800
نسخهٔ Beta 2 آماده‌ست؟

2
00:00:04,200 --> 00:00:06,900
— فایل SRT رو توی VLC باز کن!

3
00:00:07,100 --> 00:00:09,000
فردا دوباره امتحانش می‌کنیم.

4
00:00:09,500 --> 00:00:12,000
کد پیگیری ۰۰۲۱۸ بود.
عدد رو دقیقاً همین‌طور وارد کن.

5
00:00:12,400 --> 00:00:15,000
از منوی Settings، گزینهٔ زیرنویس رو بزن.

6
00:00:15,300 --> 00:00:18,000
این یک نمونهٔ ساختگی برای تست است.
`;
