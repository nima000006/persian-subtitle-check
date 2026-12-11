import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const pageURL=pathToFileURL(resolve('dist/index.html')).href;
const fixture='\uFEFF7\r\n00:00:02,100  -->  00:00:04,700\r\nنسخهٔ Beta 2 آماده‌ست؟\r\n<img src=x onerror=alert(1)>\r\n\r\ninvalid\r\n\r\n8\r\n00:00:05,000 --> 00:00:06,000\r\nاین درست است.\r\n';

test('standalone opens offline with no HTTP requests and base direction changes glyph positions',async({page,context})=>{
 const requests:string[]=[];
 page.on('request',req=>{if(/^https?:/.test(req.url())) requests.push(req.url());});
 await context.setOffline(true);
 await page.goto(pageURL);
 await expect(page.getByRole('heading',{name:'نمونهٔ ساختگی'})).toBeVisible();
 const a=page.getByTestId('screen-rtl'), b=page.getByTestId('screen-ltr');
 await expect(a).toHaveAttribute('dir','rtl');await expect(b).toHaveAttribute('dir','ltr');
 await expect(a).toHaveText('نسخهٔ Beta 2 آماده‌ست؟');await expect(b).toHaveText('نسخهٔ Beta 2 آماده‌ست؟');
 const glyphBeforeFirst = (node:Element) => {
   const t=node.firstElementChild!.firstChild!;
   const at=(i:number)=>{const r=document.createRange();r.setStart(t,i);r.setEnd(t,i+1);return r.getBoundingClientRect().x};
   return at((t.textContent??'').length-1)<at(0);
 };
 expect(await a.evaluate(glyphBeforeFirst)).not.toBe(await b.evaluate(glyphBeforeFirst));
 expect(requests).toEqual([]);
});

test('imports BOM/CRLF locally, preserves timing/text, skips broken cue and renders markup literally',async({page})=>{
 await page.goto(pageURL);
 await page.locator('input[type=file]').setInputFiles({name:'fixture.srt',mimeType:'application/x-subrip',buffer:Buffer.from(fixture)});
 await expect(page.getByRole('heading',{name:'fixture.srt'})).toBeVisible();
 await expect(page.locator('time')).toHaveJSProperty('textContent','00:00:02,100  -->  00:00:04,700');
 await expect(page.getByTestId('screen-rtl')).toContainText('<img src=x onerror=alert(1)>');
 await expect(page.getByTestId('screen-rtl').locator('img')).toHaveCount(0);
 await page.locator('summary').click();
 await expect(page.getByText('خط ۶ فایل:')).toBeVisible();
 await page.getByRole('button',{name:/قطعهٔ ۸/}).click();
 await expect(page.getByTestId('screen-ltr')).toHaveText('این درست است.');
});

test('flag filter, keyboard selection and reset are accessible',async({page})=>{
 await page.goto(pageURL);
 const row=page.getByRole('button',{name:/قطعهٔ ۳/});
 await expect(row).toBeVisible(); await row.focus(); await page.keyboard.press('Enter');
 await expect(row).toHaveAttribute('aria-current','true');
 await page.getByRole('checkbox',{name:'فقط نشانه‌دارها'}).check();
 await expect(row).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'قطعهٔ ۱'})).toBeVisible();
 const reset=page.getByRole('button',{name:'بازگشت به نمونه'});
 await reset.focus();await page.keyboard.press('Enter');
 await expect(row).toBeVisible();
});

test('bad extension, unparseable SRT and invalid bytes keep previous view',async({page})=>{
 await page.goto(pageURL);
 const upl=page.locator('input[type=file]');
 await upl.setInputFiles({name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('abc')});
 await expect(page.getByRole('alert')).toContainText('با پسوند SRT');
 await upl.setInputFiles({name:'bad.srt',mimeType:'text/plain',buffer:Buffer.from('abc')});
 await expect(page.getByRole('alert')).toContainText('هیچ قطعه');
 await upl.setInputFiles({name:'bad.srt',mimeType:'text/plain',buffer:Buffer.from([0xc3,0x28])});
 await expect(page.getByRole('alert')).toContainText('UTF-8');
 await expect(page.getByRole('heading',{name:'نمونهٔ ساختگی'})).toBeVisible();
});

test('320px mobile viewport does not overflow and both panes remain visible',async({page})=>{
 await page.setViewportSize({width:320,height:820});
 await page.goto(pageURL);
 await expect(page.getByTestId('screen-rtl')).toBeVisible();
 await expect(page.getByTestId('screen-ltr')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});

test('drag and drop uses the same parser',async({page})=>{
 await page.goto(pageURL);
 await page.locator('.drop').evaluate((node,raw)=>{
   const transfer=new DataTransfer();
   transfer.items.add(new File([raw],'dropped.srt',{type:'application/x-subrip'}));
   node.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:transfer}));
 },fixture);
 await expect(page.getByRole('heading',{name:'dropped.srt'})).toBeVisible();
});
