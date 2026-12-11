import { useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { ChangeEvent } from 'react';
import { decodeSrt, parseSrt, sample } from './subtitles';
import type { Cue, CueLine } from './subtitles';
import './style.css';

const number = new Intl.NumberFormat('fa-IR');
const f = (value: number) => number.format(value);
function Icon({kind}: { kind:'cloud'|'file'|'code'|'shield'|'swap'|'alert' }) {
 const paths={cloud:'M3 16v3h18v-3 M12 16V4 m-5 5 5-5 5 5',file:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h8 m-8 4h6',code:'M9 5 2 12l7 7 m6-14 7 7-7 7',shield:'M12 22S4 18 4 11V5l8-3 8 3v6c0 7-8 11-8 11Z M9 12l2 2 4-4',swap:'M3 8h16l-4-4 m6 12H5l4 4',alert:'M12 8v4 m0 4h.01 M21 19H3l9-15z'};
 return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]}/></svg>;
}
function tags(line: CueLine) {
 return [line.mixed&&'حروف راست‌به‌چپ و چپ‌به‌راست',line.hasNumber&&'عدد کنار متن راست‌به‌چپ',line.hasControl&&'نویسهٔ کنترل جهت',line.hasPunctuation&&'نشانه‌گذاری کنار متن راست‌به‌چپ'].filter(Boolean) as string[];
}
function cueTags(cue: Cue) { return [...new Set(cue.lines.flatMap(tags))]; }
const demoName='نمونهٔ ساختگی';
const limit=2*1024*1024;
const rowsPerPage=60;
type View = { cues: Cue[]; issues: ReturnType<typeof parseSrt>['issues']; name: string };
const sampleView = ():View => ({...parseSrt(sample),name:demoName});

function App(){
 const [view,setView]=useState(sampleView), [selection,setSelection]=useState('1'), [flaggedOnly,setFlaggedOnly]=useState(false), [error,setError]=useState(''), [busy,setBusy]=useState(false);
 const [rowsShown,setRowsShown]=useState(rowsPerPage);
 const [message,setMessage]=useState(''), [dragging,setDragging]=useState(false);
 const input=useRef<HTMLInputElement>(null);
 const importSequence=useRef(0);
 const totalFlagged=view.cues.filter(c=>c.flagged).length;
 const visible=useMemo(()=>view.cues.filter(c=>!flaggedOnly||c.flagged),[view,flaggedOnly]);
 const current=visible.find(c=>c.id===selection)??visible[0];
 function show(next: View) { setView(next);setFlaggedOnly(false);setRowsShown(rowsPerPage);setSelection(next.cues[0]?.id??''); }
 function loadSample() { importSequence.current++;setBusy(false);show(sampleView());setError('');setMessage('نمونهٔ ساختگی بارگذاری شد.');if(input.current)input.current.value=''; }
 async function load(file?: File) {
   if(!file)return;
   const seq=++importSequence.current;
   setError('');setMessage('');setBusy(false);
   if(!/\.srt$/i.test(file.name)){setError('یک فایل با پسوند SRT انتخاب کنید. پیش‌نمایش قبلی تغییر نکرد.');return;}
   if(file.size>limit){setError('فایل نباید بیشتر از ۲ مگابایت باشد. پیش‌نمایش قبلی تغییر نکرد.');return;}
   setBusy(true);
   try {
     const decoded=decodeSrt(await file.arrayBuffer()); if(seq!==importSequence.current)return;
     const parsed=parseSrt(decoded);
     if(!parsed.cues.length){setError('هیچ قطعهٔ قابل‌نمایشی پیدا نشد. ساختار SRT فایل را بررسی کنید.');return;}
     show({...parsed,name:file.name});setMessage(`فایل بارگذاری شد؛ ${f(parsed.cues.length)} قطعه.`);
   } catch {
     if(seq===importSequence.current)setError('فایل خوانده نشد. آن را با کدگذاری UTF-8 ذخیره کنید و دوباره امتحان کنید.');
   } finally { if(seq===importSequence.current)setBusy(false); }
 }
 function onInput(e: ChangeEvent<HTMLInputElement>) { const file=e.target.files?.[0];e.target.value='';void load(file); }
 return <>
   <a className="skip" href="#workspace">رفتن به ابزار بررسی</a>
   <header className="site-head"><div className="wrap header-inner">
     <div className="brand"><div className="brand-icon" aria-hidden="true"><i></i><i></i><i></i></div><div><b>زیرنویس‌سنج</b><span lang="en" dir="ltr">PERSIAN SUBTITLE CHECK</span></div></div>
     <div className="private"><Icon kind="shield"/> آفلاین و خصوصی</div>
   </div></header>
   <main className="wrap" id="workspace">
      <section className="intro" aria-labelledby="main-title">
       <div><p className="eyebrow"><span aria-hidden="true"></span> پیش‌نمایش جهت متن <b dir="ltr">/ 01</b></p>
       <h1 id="main-title">همان زیرنویس،<br/><strong>دو جهت متفاوت.</strong></h1>
       <p>علامت سؤال یا اسم انگلیسی در جای عجیبی دیده می‌شود؟ یک فایل SRT باز کنید و چیدمان راست‌به‌چپ و چپ‌به‌راست را کنار هم ببینید.</p></div>
       <div className="upload-area">
        <div className={'drop '+(dragging?'dragging':'')} onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';setDragging(true)}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);void load(e.dataTransfer.files[0]);}}>
         <div className="upload-icon"><Icon kind="cloud"/></div>
         <strong>فایل زیرنویس را باز کنید</strong><small>بکشید و رها کنید، یا فایل را انتخاب کنید.</small>
         <button className="primary" type="button" onClick={()=>input.current?.click()} disabled={busy}>{busy?'در حال خواندن…':'انتخاب فایل SRT'}</button>
         <input ref={input} type="file" accept=".srt,application/x-subrip" hidden onChange={onInput}/>
         <span className="tiny" dir="ltr">UTF-8 · MAX 2 MB</span>
        </div>
        <div className="upload-foot"><span>بدون تغییر متن یا زمان‌بندی</span><button className="plain" type="button" onClick={loadSample}>بازگشت به نمونه</button></div>
       </div>
      </section>
      {error&&<p role="alert" className="error"><Icon kind="alert"/>{error}</p>}
      <p className="sr-only" role="status">{message}</p>
      <section className="desk" aria-labelledby="desk-title">
       <header className="desk-head">
        <div className="file"><div className="file-icon"><Icon kind="file"/></div><div><h2 id="desk-title"><bdi>{view.name}</bdi></h2><p>فایل در همین مرورگر خوانده شد.</p></div></div>
        <div className="metrics"><span><strong>{f(view.cues.length)}</strong> قطعه</span><span className="flagmetric"><strong>{f(totalFlagged)}</strong> نیازمند نگاه</span></div>
       </header>
       {!!view.issues.length&&<details className="issues"><summary>{f(view.issues.length)} هشدار ساختار یا زمان‌بندی</summary><ul>{view.issues.slice(0,30).map(issue=><li key={issue.fileLine+issue.code}>خط {f(issue.fileLine)} فایل: {issue.code==='time'?'قالب زمان‌بندی نامعتبر است یا پایان بعد از شروع نیست.':'ساختار قطعه معتبر نیست؛ این قسمت رد شد.'}</li>)}</ul>{view.issues.length>30&&<p>فقط ۳۰ هشدار اول نمایش داده شده‌اند.</p>}</details>}
       <div className="desk-grid">
        <section className="cue-list" aria-labelledby="cue-list-title">
         <div className="cue-list-head"><h3 id="cue-list-title">قطعه‌ها</h3><label className="filter"><input type="checkbox" checked={flaggedOnly} onChange={e=>{setFlaggedOnly(e.target.checked);setRowsShown(rowsPerPage);setSelection('')}}/> فقط نشانه‌دارها</label></div>
         {visible.length ? <><ol>{visible.slice(0,rowsShown).map(cue=><li key={cue.id}><button type="button" aria-current={current?.id===cue.id?'true':undefined} onClick={()=>setSelection(cue.id)}><span className={'pin '+(cue.flagged?'is-flag':'')} aria-hidden="true"></span><span className="cue-id">قطعهٔ <bdi>{f(Number(cue.number))}</bdi></span><bdi className="excerpt">{cue.lines[0].text}</bdi></button></li>)}</ol>{rowsShown<visible.length&&<div className="cue-more"><button type="button" onClick={()=>setRowsShown(n=>n+rowsPerPage)}>نمایش {f(Math.min(rowsPerPage,visible.length-rowsShown))} قطعهٔ دیگر</button></div>}</>:<p className="empty">قطعهٔ نشانه‌داری در این فایل پیدا نشد.</p>}
        </section>
        <section className="comparison" aria-labelledby="compare-title">
         {current ? <>
          <div className="compare-heading"><div><p className="eyebrow"><Icon kind="swap"/> مقایسهٔ دیداری</p><h3 id="compare-title">قطعهٔ {f(Number(current.number))}</h3></div><time dir="ltr" className={'timing '+(current.tsValid?'':'invalid')}>{current.timing}</time></div>
          <div className="previews">{(['rtl','ltr'] as const).map(dir=><article className={'preview '+dir} key={dir}><div className="preview-head"><strong>{dir==='rtl'?'راست‌به‌چپ':'چپ‌به‌راست'}</strong><span dir="ltr">{dir.toUpperCase()}</span></div><div className="screen" dir={dir} data-testid={'screen-'+dir}>{current.lines.map((line,i)=><div className="subtitle" key={i}>{line.text}</div>)}</div></article>)}</div>
          {cueTags(current).length>0&&<div className="reasons" aria-label="نشانه‌ها">{cueTags(current).map(tag=><span key={tag}>{tag}</span>)}</div>}
          <p className="sample-note">نشانه‌ها خطای قطعی نیستند. این دو قاب فقط تغییر جهت پایه در مرورگر را نشان می‌دهند، نه خروجی قطعی VLC یا سایر پخش‌کننده‌ها.</p>
         </>:<><h3 id="compare-title">مقایسهٔ دیداری</h3><p>برای دیدن پیش‌نمایش، فیلتر را بردارید.</p></>}
        </section>
       </div>
      </section>
      <footer><span><Icon kind="shield"/> هیچ فایلی آپلود یا ذخیره نمی‌شود.</span><span>فقط پیش‌نمایش · بدون بازنویسی خودکار</span></footer>
   </main>
 </>;
}
createRoot(document.getElementById('root')!).render(<App/>);
