(function(){
'use strict';
const APP_VERSION='v168';
const MORI='日本語の森🌲',SECTIONS=['文字・語彙','文法','読解',MORI];
const SEC_INFO={'文字・語彙':{en:'Kanji & Vocabulary',glyph:'字'},'文法':{en:'Grammar',glyph:'文'},'読解':{en:'Reading',glyph:'読'},[MORI]:{en:'用法 Usage',glyph:'森'}};
// v145: 日本語の森🌲 group (用法 now; モリタン decks join in v146); Road and Mock count it as 文字・語彙.
const exSec=q=>{const s=secOf(q);return s===MORI?'文字・語彙':s};
const IC=(d,extra='')=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"${extra}>${d}</svg>`;
const ICONS={
 home:IC('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>'),
 quiz:IC('<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
 vocab:IC('<path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z"/>'),
 kanji:IC('<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M12 3.5v17M3.5 12h17"/>'),
 mori:IC('<path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z"/>'),
 progress:IC('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
 back:IC('<path d="M15 18 9 12l6-6"/>'),
 moon:IC('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
 sun:IC('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
 bolt:IC('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
 redo:IC('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v6h6"/>'),
 bulb:IC('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'),
 flame:IC('<path d="M12 22c4 0 7-2.7 7-6.5 0-3.5-2.5-5.5-3.5-8.5-1 2-2 3-3.5 3.5C12 7 11 4.5 8.5 2 8.5 6 5 8.5 5 13.5 5 18.8 8 22 12 22z"/>'),
 chev:IC('<path d="m9 6 6 6-6 6"/>'),
 play:IC('<path d="M7 4.5v15l12-7.5z"/>')};

const isMoriQ=q=>q.section===MORI||!!q.mori;  // v146: 日本語の森 用法 (Q534–Q608) hides Other choices
const secOf=q=>q.section||(/内容理解|統合理解|情報検索/.test(q.category)?'読解':/文法|並べ替え/.test(q.category)?'文法':'文字・語彙');
const SIM=(window.SIMILAR||[]).slice().sort((a,b)=>(a.shared_strokes||99)-(b.shared_strokes||99)||String(a.shared_reading||'').localeCompare(b.shared_reading||'','ja')||a.id-b.id);
const Q=window.QUESTIONS||[],V=window.VOCAB||[],K=window.KANJI||[];
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem('n1_'+k));return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem('n1_'+k,JSON.stringify(v))}catch(e){}}};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const reduced=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const pct=(c,a)=>a?Math.round(c*100/a):0;
const dayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

/* ---- storage migration (v1 keys kept: missed, stats, vocabStatus, quizOpts, furigana, kanjiMode) ---- */
(function migrate(){
  if(store.get('schema',1)>=2)return;
  if(!store.get('catStats',null))store.set('catStats',{});      // per-category stats start fresh; totals kept in 'stats'
  if(!store.get('daily',null)){const st=store.get('stats',{answered:0});const d={};if(st.answered)d[dayKey()]=0;store.set('daily',d)}
  store.set('schema',2);
})();

let furiOn=store.get('furigana',true);const furi=true;// ruby always rendered; visibility toggled by html.nofuri (v39)
const applyFuri=()=>document.documentElement.classList.toggle('nofuri',!furiOn);applyFuri();
const F=(o,f)=>furi&&o[f+'_ruby']?o[f+'_ruby']:esc(o[f]);
// reading shown beside a word only when furigana is off (ruby already carries it) and it adds info
const RD=(o,cls='mut')=>o.reading===o.word?'':(o.word_ruby&&/<ruby>/.test(o.word_ruby))?`<span class="${cls} offuri">${esc(o.reading)}</span>`:`<span class="${cls}">${esc(o.reading)}</span>`;
let audio=null;function play(src){if(!src)return;if(audio)audio.pause();try{speechSynthesis.cancel()}catch(e){}if(typeof TCH!=='undefined'&&TCH)TCH.pause();audio=new Audio(src);audio.defaultPlaybackRate=audio.playbackRate=1;audio.preservesPitch=true;audio.play().catch(()=>{})}

/* ---- theme ---- */
function applyTheme(){const t=store.get('theme','auto');const dark=t==='dark'||(t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=dark?'dark':'light'}
applyTheme();matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',applyTheme);

/* ---- activity tracking ---- */
function logActivity(n=1){const d=store.get('daily',{});d[dayKey()]=(d[dayKey()]||0)+n;store.set('daily',d)}
function streak(){const d=store.get('daily',{});let s=0;const t=new Date();
  if(!(d[dayKey(t)]>0))t.setDate(t.getDate()-1);
  while(d[dayKey(t)]>0){s++;t.setDate(t.getDate()-1)}return s}
/* v114 daily minutes goal + streak: active study time counts only while the app is visible and you touched/typed/scrolled in the last 90 s */
const GM_IDLE=90000;let gmLast=Date.now();
['pointerdown','keydown','touchstart','wheel','scroll'].forEach(e=>window.addEventListener(e,()=>{gmLast=Date.now()},{passive:true,capture:true}));
const goalMin=()=>store.get('goalMin',20);
function gmAdd(sec){const m=store.get('mins',{}),d=dayKey(),was=(m[d]||0)/60;m[d]=(m[d]||0)+sec;const ks=Object.keys(m).sort();while(ks.length>400)delete m[ks.shift()];store.set('mins',m);
  if(was<goalMin()&&m[d]/60>=goalMin()&&!document.hidden)toast(`Daily goal reached · ${goalMin()} min 🎉`)}
function gmTick(){if(!document.hidden&&Date.now()-gmLast<GM_IDLE)gmAdd(5)}
setInterval(gmTick,5000);
const minsOn=(d=new Date())=>Math.floor((store.get('mins',{})[dayKey(d)]||0)/60);
function goalStreak(){const m=store.get('mins',{}),g=goalMin()*60,t=new Date();let s=0;if(!((m[dayKey(t)]||0)>=g))t.setDate(t.getDate()-1);while((m[dayKey(t)]||0)>=g){s++;t.setDate(t.getDate()-1)}return s}
function goalLine(h=new Date().getHours()){const g=goalMin(),n=minsOn(),sk=goalStreak(),met=n>=g,left=g-n;
  const risk=!met&&h>=19?`<span class="gwarn">${sk?`Streak at risk · ${left} min to go`:`${left} min to reach today’s goal`}</span>`:'';
  return `<a class="gline${met?' met':''}" href="#progress" aria-label="Study time today ${n} of ${g} minutes, ${sk} day streak">${ring(g?n*100/g:0,'','',30)}<span class="gtx"><b>${n}</b><small class="mut"> / ${g} min today</small></span><span class="gsk">🔥 ${sk}<small class="mut"> day${sk===1?'':'s'}</small></span>${risk}</a>`}
function ring(p,label,sub,size=96,color='var(--accent)'){const r=40,C=2*Math.PI*r,v=Math.max(0,Math.min(100,p));
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${r}" class="ring-bg"/><circle cx="50" cy="50" r="${r}" class="ring-fg" style="stroke:${color};stroke-dasharray:${C};stroke-dashoffset:${C*(1-v/100)}"/></svg><div class="ring-t"><b>${label}</b>${sub?`<small>${sub}</small>`:''}</div></div>`}

/* ---------- Home dashboard ---------- */
function secStats(sec){const cs=store.get('catStats',{});let a=0,k=0;for(const cat of new Set(Q.filter(q=>secOf(q)===sec).map(q=>q.category))){a+=(cs[cat]||{}).a||0;k+=(cs[cat]||{}).c||0}return{a,k}}
function mtResume(){  // v155 Home hero: last モリタン Day in the current mode (Reading n1_moriPos / Writing n1_moriPosW)
  const W=moriMode()==='w',o=store.get(W?'moriPosW':'moriPos',{}),days=o.days||{};
  const lo=store.get(W?'moriLastW':'moriLast',0);
  let d=(lo&&MTD[lo-1])?lo:o.last&&MTD[o.last-1]?o.last:0;
  if(!d){const ks=Object.keys(days).map(Number).filter(k=>MTD[k-1]);d=ks.length?Math.max(...ks):1}
  const L=mtList(d),LW=W?L.filter(mtWritable):L,b=days[d];let pos=b?LW.findIndex(x=>x.id===b.id):-1;if(pos<0&&b)pos=Math.min(b.i,Math.max(0,LW.length-1));
  return {W,d,pos:pos>=0?pos:0,n:LW.length}}
function mtOverall(W){if(!W){const ids=new Set();MTD.forEach(x=>x.it.forEach(([id])=>ids.add(id)));const L=[...ids].map(i=>VBY[i]).filter(Boolean),p=mtKnown(L);return {kn:p.kn,le:p.le,n:L.length}}
  return MTD.reduce((a,x)=>{const L=mtList(x.d).filter(mtWritable),p=mtKnownW(L);a.kn+=p.kn;a.le+=p.le;a.n+=L.length;return a},{kn:0,le:0,n:0})}  // summed per Day, like Reading
function home(){
  const d=new Date(),dateJa=`${d.getMonth()+1}月${d.getDate()}日（${'日月火水木金土'[d.getDay()]}）`;
  const sk=goalStreak(),due=mistDue().length,tot=Object.keys(mistDB()).filter(id=>QBY[id]).length,R=mtResume(),T=mtOverall(R.W),f=n=>n.toLocaleString('en-US');
  const ny=Q.filter(q=>secOf(q)===MORI).length,days=Math.max(0,daysLeft());
  app.innerHTML=`<div class="htop"><span class="hdate">${dateJa}</span><span class="hsk">${ICONS.flame} ${sk} day${sk===1?'':'s'}</span></div>
  <a class="hhero hres" id="hres" href="#mori/${R.d}"><span class="hrtop"><b>Resume モリタン</b><span class="hrmode">${R.W?'Writing':'Reading'}</span></span><small class="hcounts">Day ${R.d} · ${R.pos+1} / ${f(R.n)}</small><span class="hmrow"><span class="hmbar" role="progressbar" aria-valuemin="0" aria-valuemax="${T.n}" aria-valuenow="${T.kn}" aria-label="${R.W?'Writing':'Reading'}: ${T.kn} known of ${T.n}"><i style="width:${T.n?T.kn*100/T.n:0}%"></i><i class="hl" style="width:${T.n?T.le*100/T.n:0}%"></i></span><span class="hmmin">Known ${f(T.kn)} / ${f(T.n)} · Learning ${f(T.le)}</span></span></a>
  <nav class="hsc h2x2" aria-label="Shortcuts">
    <button type="button" class="hsl" id="htm"><span class="hsi">✕</span><span>Mistakes</span><small class="mut">${due} due · ${tot}</small></button>
    <a href="#today" class="hsl" id="htd"><span class="hsi ja">今</span><span>Today</span><small class="mut">${days} day${days===1?'':'s'} to N1</small></a>
    <a href="#gpairs" class="hsl"><span class="hsi ja">文</span><span>Grammar pairs</span></a>
    <a href="#mock" class="hsl"><span class="hsi ja">模</span><span>Mock exam</span></a>
  </nav>
  <nav class="hsub" aria-label="More"><a href="#vocab">Words</a><a href="#road">Road</a>${ny?`<button type="button" class="seccard hslink" id="qmori" data-sec="${esc(MORI)}">日本語の森🌲 用法 <small>${ny}</small></button>`:''}</nav>
  <a class="kbhome" id="hkb" href="#builder"><span class="kbhi ja" aria-hidden="true">組</span><span class="kbht"><b>Kanji Builder</b><small>Mini-game · Missing Radical &amp; Assemble</small></span><span class="kbhtag">Game</span><span class="kbhgo" aria-hidden="true">›</span></a>`;
  const o=store.get('quizOpts',{cat:'',shuffle:true,n:10,autoplay:false});wireSecCards(o);
  $('#htm').onclick=()=>{if(due>0)nav('quiz/play',()=>start(shuffle(mistDue()),o,true));else location.hash='#mistakes'};
  if(store.get('wordsFilter',null)===null)store.set('wordsFilter',false);
}

let pending=null;function nav(h,fn){pending=fn;if(location.hash==='#'+h)route();else location.hash=h}

/* ---------- Progress ---------- */
function progress(){
  const st=store.get('stats',{answered:0,correct:0}),cs=store.get('catStats',{}),vs=store.get('vocabStatus',{}),kv=store.get('kanjiViewed',[]),d=store.get('daily',{});
  const known=V.filter(v=>vs[v.id]==='know').length,cats=SECTIONS.filter(x=>Q.some(q=>secOf(q)===x));
  const agg=c=>{let a=0,k=0;for(const cat of new Set(Q.filter(q=>secOf(q)===c).map(q=>q.category))){a+=(cs[cat]||{}).a||0;k+=(cs[cat]||{}).c||0}return{a,k}};
  const rows=cats.map(c=>({c,...agg(c)})),tried=rows.filter(r=>r.a>0);
  const weak=tried.length?tried.reduce((m,r)=>r.k/r.a<m.k/m.a?r:m):null;
  const days=[...Array(7)].map((_,i)=>{const t=new Date();t.setDate(t.getDate()-6+i);return{k:dayKey(t),l:'日月火水木金土'[t.getDay()],n:d[dayKey(t)]||0}});
  const mx=Math.max(5,...days.map(x=>x.n));
  const g=goalMin(),mn=minsOn(),met=mn>=g,h=new Date().getHours(),skg=goalStreak(),left=g-mn;
  const last=store.get('last',''),lastName={quiz:'Quiz',vocab:'Words',kanji:'Kanji',kanjicards:'Kanji cards',similar:'Look-alike kanji',tips:'読解 Tips',study:'Study',today:'Today',mistakes:'Mistakes',gpairs:'Grammar pairs',road:'Road',mock:'Mock exam'}[(last||'').split('/')[0]];
  const qmix=buildQueue('mixed'),est=Math.max(1,Math.ceil((qmix.due*10+(qmix.nw+qmix.nk)*25)/60));
  const risk=!met&&h>=19?`<p class="gwarn">${skg?`Streak at risk · ${left} min to go`:`${left} min to reach today’s goal`}</p>`:'';
  app.innerHTML=`<h1 class="pt">Progress <small>進捗</small></h1>
  <div class="card ptoday"><h2 class="qh2">Today's goal</h2>${minsBar(mn,g)}${risk}
    ${last&&lastName?`<a class="btn ghost pill-btn" href="#${esc(last)}">${ICONS.play} Continue · ${lastName}</a>`:''}</div>
  <div class="card today"><div class="td-h"><div><b>Today's study</b> <small class="mut">学習</small></div></div>
   <div class="td-n td-n3"><div><b>${qmix.due}</b><small>due</small></div><div><b>${qmix.avail}</b><small>new avail.</small></div><div><b>~${qmix.items.length?est:0}</b><small>min</small></div></div>
   ${qmix.pri?`<p class="sm td-p">🎯 ${qmix.pri} word${qmix.pri>1?'s':''} from quiz mistakes queued</p>`:''}
   <div class="td-a"><a class="btn primary" href="#study/mixed">${qmix.items.length?'▶ Start':'✓ All done — study more'}</a><a class="btn ghost" href="#study">Options</a></div></div>
  <div class="totals">${[['Answered',st.answered],['Correct',st.correct],['Accuracy',pct(st.correct,st.answered)+'%'],['Words known',`${known}/${V.length}`],['Kanji viewed',`${kv.length}/${K.length}`],['Streak',streak()+'🔥']].map(([l,v])=>`<div class="card tot"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
  ${weak&&weak.k/weak.a<1?`<div class="card callout">🎯 Weakest section: <b>${esc(weak.c)}</b> — ${pct(weak.k,weak.a)}% (${weak.k}/${weak.a}). <button class="btn sm primary" id="pw">Practice it</button></div>`:''}
  <div class="card"><h3>Last 7 days</h3><div class="chart">${days.map(x=>`<div class="bar-c"><span class="bv">${x.n||''}</span><div class="bar" style="height:${x.n?Math.max(6,x.n*100/mx):2}%"></div><span class="bl">${x.l}</span></div>`).join('')}</div></div>
  <details class="card dsc"><summary><h3>Accuracy by section</h3></summary>${rows.map(r=>`<div class="cat"><div class="cat-h"><span>${esc(r.c)}</span><span class="mut">${r.a?`${pct(r.k,r.a)}% · ${r.k}/${r.a}`:'not tried'}</span></div><div class="hbar"><div style="width:${r.a?pct(r.k,r.a):0}%;background:${r.a&&r.k/r.a<.6?'var(--accent)':'var(--indigo)'}"></div></div></div>`).join('')}
   <p class="mut sm">Section stats are counted from this version onward; overall totals include earlier answers.</p></details>
  ${paceHTML()}
  ${srsStatsHTML()}
  <button class="btn danger" id="reset">Reset all progress</button>`;
  $('#reset').onclick=()=>{if(confirm('Reset ALL quiz, word, kanji and streak progress? This cannot be undone.')){['missed','stats','qAtt','qLast','vocabStatus','catStats','daily','kanjiViewed','last','srs','srsNew','srsLog','srsPri','srsNote','mnemo','bm','simDone','simNew','moriPos','srsW','moriPosW','moriLast','moriLastW'].forEach(k=>localStorage.removeItem('n1_'+k));progress()}};
  wireBackup();
  if($('#pw'))$('#pw').onclick=()=>{const o=store.get('quizOpts',{});nav('quiz/play',()=>start(shuffle(Q.filter(q=>secOf(q)===weak.c)),{...o,cat:weak.c},false))};
}

/* ---------- Quiz ---------- */
let S=null;
function quizSetup(){
  const cats=SECTIONS.filter(x=>Q.some(q=>secOf(q)===x)),missed=store.get('missed',[]),o=store.get('quizOpts',{cats:[],shuffle:true,n:10,autoplay:false});let sel=selCats(o);
  const mainCats=cats.filter(c=>c!==MORI),card=(sec,i)=>{const n=Q.filter(q=>secOf(q)===sec).length,x=secStats(sec),p=x.a?pct(x.k,x.a):null,inf=SEC_INFO[sec];
    const tip=sec==='読解'?`<a class="sectips" href="#tips">読解 Tips</a>`:'';
    const en={ '文字・語彙':'Vocab','文法':'Grammar','読解':'Reading',[MORI]:'用法' }[sec]||inf.en;
    return `<div class="secwrap"><button type="button" class="seccard compact s${i}" data-sec="${esc(sec)}"><span class="sg">${inf.glyph}</span><span class="stx"><b>${esc(en)}</b><small>${esc(sec)}</small></span>
     <span class="smeta"><span>${n}</span>${p!=null?`<span>${p}%</span>`:''}</span></button>${tip}</div>`},secCards=mainCats.map(card).join('');
  app.innerHTML=`<h1 class="pt">Quiz <small>問題</small></h1>${S&&!S.done?`<a class="card resq" href="#quiz/play">▶ <b>Resume your quiz</b> <span class="mut sm">· question ${S.si+1}/${S.steps.length}</span></a>`:''}
  <div class="qquick"><button class="btn ghost" id="qqs">${ICONS.bolt} Quick quiz <small class="mut">10</small></button></div>
  <div class="qsecs"><h2 class="qh2">Sections <small>分野</small></h2><div class="secgrid compact">${secCards}</div></div>
  <div class="card form">
  <div class="msec"><span class="lbl">Section</span><div class="secpills" id="secp" role="group" aria-label="Sections"><button type="button" class="spill" data-c="" aria-pressed="false">全部 All <small>${Q.length}</small></button>${cats.map(c=>`<button type="button" class="spill" data-c="${esc(c)}" aria-pressed="false">${esc(c)} <small>${Q.filter(q=>secOf(q)===c).length}</small></button>`).join('')}</div><p class="mut sm" id="selc"></p></div>
  <label><span class="lbl">Number of questions</span><input id="n" type="number" min="1" max="${Q.length}" value="${o.n}"></label>
  <label class="sw"><input type="checkbox" id="shuf" ${o.shuffle?'checked':''}><span></span> Shuffle questions <small class="mut">· unseen first</small></label>
  <label class="sw"><input type="checkbox" id="auto" ${o.autoplay?'checked':''}><span></span> Autoplay audio after answering</label>
  <label class="sw"><input type="checkbox" id="shc" ${o.sc!==false?'checked':''}><span></span> Shuffle choices</label>
  <p class="rhint mut sm" id="rhint">${roundHint(rkeyCats(sel))}</p>
  <div class="row"><button class="btn primary big" id="go">Start quiz</button><button class="btn ghost big" id="rm" ${missed.length?'':'disabled'}>↺ Review missed only (${missed.length})</button></div></div>`;
  const opts=()=>{const x={cats:sel.slice(),shuffle:$('#shuf').checked,n:Math.max(1,+$('#n').value||10),autoplay:$('#auto').checked,sc:$('#shc').checked};store.set('quizOpts',x);return x};
  const paint=()=>{app.querySelectorAll('.spill').forEach(b=>{const on=b.dataset.c?sel.includes(b.dataset.c):!sel.length;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});$('#selc').textContent=sel.length?`Selected: ${poolOf(rkeyCats(sel)).length}`:`All: ${Q.length}`;$('#rhint').textContent=roundHint(rkeyCats(sel))};paint();
  app.querySelectorAll('.spill').forEach(b=>b.onclick=()=>{const c=b.dataset.c;if(!c)sel=[];else{sel=sel.includes(c)?sel.filter(x=>x!==c):[...sel,c];if(sel.length>=cats.length)sel=[]}sel=SECTIONS.filter(x=>sel.includes(x));store.set('quizOpts',{...store.get('quizOpts',{}),cats:sel});paint()});
  $('#go').onclick=()=>{const x=opts();const rk=rkeyCats(x.cats);let p=poolOf(rk);p=roundPick(p,x.n,rk,!x.shuffle);if(!p.length){toast('Everything here is scheduled for review later');return}nav('quiz/play',()=>{start(p,x,false,x.n);S.rkey=rk})};
  $('#rm').onclick=()=>{const x=opts();let p=Q.filter(q=>missed.includes(q.id));if(x.shuffle)p=shuffle(p);nav('quiz/play',()=>start(p,x,true))};
  $('#qqs').onclick=()=>{nav('quiz/play',()=>{start(smartPick(Q,10,'all'),{...o,shuffle:true},false,10);S.rkey='all'})};
  wireSecCards(o);
}
// v146b: section cards (Sections on Quiz, 日本語の森🌲 on Home) start a quiz of that section
function wireSecCards(o){app.querySelectorAll('.seccard[data-sec]').forEach(b=>b.onclick=()=>{const sec=b.dataset.sec;store.set('quizOpts',{...o,cats:[sec]});nav('quiz/play',()=>{start(smartPick(Q.filter(q=>secOf(q)===sec),o.n||10,sec),{...o,cat:sec,shuffle:true},false,o.n||10);S.rkey=sec})})}
// v146b: 日本語の森🌲 group (用法 + モリタン) on the Home tab
function moriGroup(){
  if(!Q.some(q=>secOf(q)===MORI))return '';
  const n=Q.filter(q=>secOf(q)===MORI).length,x=secStats(MORI),p=x.a?pct(x.k,x.a):null,inf=SEC_INFO[MORI];
  return `<div class="qmori" id="qmori"><h2 class="qh2">日本語の森🌲</h2><div class="secgrid compact"><div class="secwrap"><button type="button" class="seccard compact s3" data-sec="${esc(MORI)}"><span class="sg">${inf.glyph}</span><span class="stx"><b>用法</b><small>${esc(MORI)}</small></span><span class="smeta"><span>${n}</span>${p!=null?`<span>${p}%</span>`:''}</span></button></div>${mtCard()}</div></div>`}

// v39: ~60% of a random quiz comes from the least-attempted questions (passage groups = one unit, min member count)
// v81: unseen-first rounds per filter ('all' or a section). A question counts as seen when shown; passages stay whole;
// when a round is exhausted a new one starts (topped up with least-answered). Scheduled mistakes are excluded until due.
const RIV=[1,3,7];
// v108: multi-section filter. quizOpts.cats = [] (All) or a subset of SECTIONS; legacy quizOpts.cat migrates.
function selCats(o){let c=Array.isArray(o.cats)?o.cats:(o.cat?[o.cat]:[]);c=SECTIONS.filter(x=>c.includes(x));return c}
const rkeyCats=c=>!c.length||SECTIONS.every(x=>c.includes(x)||!Q.some(q=>secOf(q)===x))?'all':c.join('+');
const poolOf=k=>k==='all'?Q:Q.filter(q=>k.split('+').includes(secOf(q)));
function rounds(){let r=store.get('rounds',null);if(!r){const att=store.get('qAtt',{}),seenIds=Object.keys(att).map(Number).filter(i=>QBY[i]);r={all:{n:1,s:seenIds}};
  SECTIONS.forEach(sec=>{r[sec]={n:1,s:seenIds.filter(i=>secOf(QBY[i])===sec)}});
  for(const k in r){const pool=poolOf(k);if(pool.every(q=>r[k].s.includes(q.id)))r[k]={n:2,s:[]}}store.set('rounds',r)}return r}
const rkeyOf=list=>{if(list.length>=Q.length)return'all';const s0=secOf(list[0]);return list.every(q=>secOf(q)===s0)&&list.length===Q.filter(q=>secOf(q)===s0).length?s0:'all'};
// a new combined key ('文法+読解') starts from what its sections have already seen in their current rounds
function seedKey(r,key,peek){if(r[key])return r[key];const v={n:1,s:key.includes('+')?[...new Set(key.split('+').flatMap(k=>(r[k]||{s:[]}).s))]:[]};if(!peek)r[key]=v;return v}
function notDueSet(){const m=mistDB(),t=dn();return new Set(Object.keys(m).filter(id=>m[id].d>t).map(Number))}
function roundInfo(key){const r=seedKey(rounds(),key,true),pool=poolOf(key),S_=new Set(r.s);return {n:r.n,seen:pool.filter(q=>S_.has(q.id)).length,tot:pool.length}}
const roundHint=key=>{const i=roundInfo(key);return `Round ${i.n} · ${i.seen}/${i.tot} seen`};
function markSeen(qs){const r=rounds();let ch=false;for(const q of qs)for(const k of ['all',secOf(q),...Object.keys(r).filter(k=>k.includes('+')&&k.split('+').includes(secOf(q)))]){if(!r[k])r[k]={n:1,s:[]};if(!r[k].s.includes(q.id)){r[k].s.push(q.id);ch=true}}if(ch)store.set('rounds',r)}
function roundPick(list,limit,key,ordered){const att=store.get('qAtt',{}),ex=notDueSet(),r=rounds();seedKey(r,key);const R_=r[key];
  const units=[],gs=new Set();for(const q of list){const g=q.passage_group;let u;if(!g)u=[q];else{if(gs.has(g))continue;gs.add(g);u=Q.filter(x=>x.passage_group===g).sort((a,b)=>a.id-b.id)}if(!u.some(x=>ex.has(x.id)))units.push(u)}
  if(!units.length)return [];const order=a=>ordered?a.slice().sort((x,y)=>x[0].id-y[0].id):shuffle(a);
  if(!(limit>0))limit=1e9;let seen=new Set(R_.s);const pick=[];let c=0;
  const pend=new Set(R_.p||[]),frU=units.filter(u=>u.some(x=>!seen.has(x.id))),fr=ordered?order(frU):qPriority(frU,u=>u.some(x=>pend.has(x.id))?-.5:0).map(o=>o.u);
  for(const u of ordered?[...fr.filter(u=>u.some(x=>pend.has(x.id))),...fr.filter(u=>!u.some(x=>pend.has(x.id)))]:fr){if(c>=limit)break;pick.push(u);c+=u.length}
  const nU=pick.length;if(c<limit){R_.n++;R_.s=[];R_.p=pick.flat().map(q=>q.id);store.set('rounds',r);const cx=qCtx(),rest=units.filter(u=>!pick.includes(u)).map(u=>{const tr=qUnitTier(u,cx);return {u,tr,a:Math.min(...u.map(q=>att[q.id]||0)),x:Math.random()}}).sort((p,q)=>(p.tr===4)-(q.tr===4)||p.tr-q.tr||p.a-q.a||p.x-q.x);
    for(const o of rest){if(c>=limit)break;pick.push(o.u);c+=o.u.length}}
  return (ordered?pick:[...shuffle(pick.slice(0,nU)),...shuffle(pick.slice(nU))]).flat()}
function smartPick(list,limit,key){return roundPick(list,limit,key||rkeyOf(list))}
function start(list,opts,missedMode,limit){if(!list.length){alert('No questions match.');return false}
  // passage groups: a group is always taken whole (members from the full bank, id order) and counts as one unit;
  // with a size limit we add whole units until the limit is reached (may slightly exceed it, never splits a group)
  const units=[],seen=new Set();
  for(const q of list){const g=q.passage_group;if(!g){units.push([q]);continue}if(seen.has(g))continue;seen.add(g);units.push(Q.filter(x=>x.passage_group===g).sort((a,b)=>a.id-b.id))}
  let take=units;if(limit>0){take=[];let c=0;for(const u of units){if(c>=limit)break;take.push(u);c+=u.length}}
  const flat=[],steps=[];take.forEach(u=>{steps.push([flat.length,u.length]);flat.push(...u)});
  const sc=store.get('quizOpts',{}).sc!==false,perm={};if(sc)flat.forEach(q=>{if(!isOrderQ(q))perm[q.id]=shuffle(Object.keys(q.choices))});
  S={sid:Date.now()+''+Math.random(),list:flat,steps,si:0,opts,missedMode,i:0,score:0,wrong:[],ans:{},perm};showQ()}
// v42: shuffled choice order lives in S.perm[qid] (original keys in display order); labels follow position
const corder=q=>(S&&S.perm&&S.perm[q.id])||Object.keys(q.choices);
function dk(q,k){const p=S&&S.perm&&S.perm[q.id];if(!p)return String(k);const i=p.indexOf(String(k));return i<0?String(k):Object.keys(q.choices)[i]}
// rewrite "choice 2", "choices 1 and 3", "option B" in note text to the displayed labels
function rmap(q,t){if(!t||!(S&&S.perm&&S.perm[q.id]))return t;return String(t).replace(/(\b(?:[Cc]hoices?|[Oo]ptions?)\s*)((?:[1-4A-D]\b(?:\s*(?:,|and|or|&|\/)\s*)?)+)/g,(m,a,b)=>a+b.replace(/[1-4A-D]\b/g,d=>q.choices[d]!=null?dk(q,d):d))}
const isKanjiQ=q=>/表記/.test(q.category),isReadingQ=q=>/読み/.test(q.category),isUsageQ=q=>/用法/.test(q.category),isParaQ=q=>/言い換え/.test(q.category);
const hlHTML=(p,r)=>{const t=furi&&r?r:p.map(esc);return `${t[0]}<mark class="hl">${t[1]}</mark>${t[2]}`};
const BLANK=/_{2,}|（[\s　]*）/g;
const isOrderQ=q=>/並べ替え/.test(q.category)&&Array.isArray(q.correct_order),isLongQ=q=>isUsageQ(q)||/内容理解|統合理解|情報検索/.test(q.category)||Object.values(q.choices).some(c=>c.length>14);
// v61: a paragraph that is only （中略） renders as a faded divider (data unchanged, no tap-a-word)
const CHU_RE=/^[\s\u3000]*[（(][\s\u3000]*中略[\s\u3000]*[）)][\s\u3000]*$/;
function chuuryaku(h){const L=h.split('\n'),out=[];for(let i=0;i<L.length;i++){const txt=L[i].replace(/<rt>.*?<\/rt>|<rp>.*?<\/rp>/g,'').replace(/<[^>]+>/g,'');
  if(CHU_RE.test(txt)){while(out.length&&!out[out.length-1].replace(/<[^>]+>/g,'').trim())out.pop();out.push('<span class="chu" role="separator" aria-label="中略 (omitted)"><span>中略</span></span>');while(i+1<L.length&&!L[i+1].replace(/<[^>]+>/g,'').trim())i++;continue}
  out.push(L[i])}return out.join('\n').replace(/\n?(<span class="chu"[^]*?<\/span><\/span>)\n?/g,'$1')}
function passageHTML(q,open){if(!q.passage&&!q.passage_title)return'';const t=q.passage_title?(furi&&q.passage_title_ruby?q.passage_title_ruby:esc(q.passage_title)):'';
  if(!q.passage)return `<p class="ptitle">📄 ${t}</p>`;
  const P=q.passage_w?q:q.pref?Q.find(x=>x.id===q.pref):null;
  return `<details class="passage"${open||(S&&S.passOpen)?' open':''}><summary>📄 ${t||'Passage 本文'}</summary>${P&&P.wl?`<details class="wlist" data-p="${P.id}"><summary>📖 Word list <span class="mut">· ${P.wl.length} words</span></summary><div class="wlb"></div></details>`:''}<div class="ptext ja">${chuuryaku((P?(furi?P.passage_w_ruby:P.passage_w):furi&&q.passage_ruby?q.passage_ruby:esc(q.passage)).replace(/\[(\d+)\]/g,'<b class="blank num">［$1］</b>'))}</div></details>`}
function qHint(t){return t?`<p class="qhint">${t}</p>`:''}
function orderQHTML(q){let i=0;const body=F(q,'question').replace(/_{3,}|★/g,m=>m==='★'?'<b class="slot star">★</b>':'<b class="slot"></b>'.repeat(Math.max(1,Math.round(m.length/5))));
  return `${qHint('Arrange the four parts in order — choose the one that goes in ★')}<p class="q">${body}</p>`}
function orderAnsHTML(q){let si;const sl=q.question.match(/_{3,}|★/g)||[];si=sl.indexOf('★');if(si<0||String(q.correct_order[si])!==String(q.answer))si=q.correct_order.map(String).indexOf(String(q.answer));
  return `<div class="order"><span class="lbl">Correct order 正しい順番</span><div class="osegs">${q.correct_order.map((k,j)=>`<span class="oseg${j===si?' star':''}">${j===si?'<i>★</i>':''}<span class="badge">${esc(k)}</span> ${furi&&q.choices_ruby&&q.choices_ruby[k]?q.choices_ruby[k]:esc(q.choices[k])}</span>${j<q.correct_order.length-1?'<span class="arr">→</span>':''}`).join('')}</div></div>`}
function questionHTML(q){
  if(isOrderQ(q))return orderQHTML(q);
  if(isUsageQ(q))return qHint('Choose the sentence that uses this word correctly')+`<div class="uword">${esc(q.question)}</div>`;
  if(isParaQ(q)&&q.question_hl)return qHint('Choose the closest meaning to the highlighted word')+`<p class="q">${hlHTML(q.question_hl,q.question_hl_ruby)}</p>`;
  if(isKanjiQ(q)&&q.question_tested){const t=furi&&q.question_tested_ruby?q.question_tested_ruby:q.question_tested.map(esc);
    return qHint('Choose the correct kanji for the underlined word')+`<p class="q">${(t[0]+'<span class="tested">'+t[1]+'</span>'+t[2]).replace(BLANK,'<b class="blank">（＿＿）</b>')}</p>`}
  if(isReadingQ(q)&&!furi&&q.complete_sentence_hl&&q.question.includes(q.answer_word)){const i=q.question.indexOf(q.answer_word);
    return qHint('Choose the correct reading of the underlined word')+`<p class="q">${esc(q.question.slice(0,i))}<span class="tested">${esc(q.answer_word)}</span>${esc(q.question.slice(i+q.answer_word.length))}</p>`}
  const body=(q.question_w?(furi?q.question_w_ruby:q.question_w):furi&&isReadingQ(q)&&q.question_ruby_hide?q.question_ruby_hide:F(q,'question')).replace(BLANK,'<b class="blank">（＿＿）</b>').replace(/\[(\d+)\]/g,'<b class="blank num">［$1］</b>');
  return `${isReadingQ(q)?qHint('Choose the correct reading of the underlined word'):''}<p class="q">${body}</p>`}
function choiceHTML(q,k,answered){if(answered&&isUsageQ(q)&&q.choices_hl_w&&q.choices_hl_w[k])return hlHTML(q.choices_hl[k],q.choices_hl_w[k]);if(answered&&q.choices_w&&q.choices_w[k])return q.choices_w[k];if(isUsageQ(q)&&q.choices_hl&&q.choices_hl[k])return hlHTML(q.choices_hl[k],q.choices_hl_ruby&&q.choices_hl_ruby[k]);const r=q.choices_ruby&&q.choices_ruby[k];return furi&&r&&(answered||!isKanjiQ(q))?r:esc(q.choices[k])}
function stepLabel(){const[st,n]=S.steps[S.si];return n>1?`Q${st+1}–${st+n}`:`Q${st+1}`}
/* v113 reading pace: a timer per 読解 step (passage group or single passage); pauses while the app is hidden.
   Targets are app heuristics (not official JLPT numbers): the whole 言語知識・読解 paper is 110 min (official), and prep guides
   commonly budget ~1.5–2 min per short-passage question, a little more for long, integrated and info-retrieval passages. */
const PACE_T=q=>/情報検索|information/.test(q.category)?180:/統合理解|integrated/.test(q.category)?150:q.passage_group?150:120;
let PT=null,PTI=0;
const ptNow=()=>PT?PT.acc+(PT.run?Date.now()-PT.run:0):0;
document.addEventListener('visibilitychange',()=>{if(!PT)return;if(document.hidden){if(PT.run){PT.acc+=Date.now()-PT.run;PT.run=0}}else if(!PT.done&&!PT.run)PT.run=Date.now()});
function ptStart(qs){clearInterval(PTI);PT=null;if(!qs.length||secOf(qs[0])!=='読解'||(S.past&&S.past[S.si]))return;
  PT={si:S.si,sid:S.sid,acc:0,run:Date.now(),tgt:qs.reduce((a,q)=>a+PACE_T(q),0),n:qs.length,cat:qs[0].category,g:qs[0].passage_group||('q'+qs[0].id)};
  const c=app.querySelector('.qcardq');if(c)c.insertAdjacentHTML('afterbegin',`<p class="ptimer mut sm" id="ptm" aria-live="off">⏱ <b>0:00</b> · target ${fmtT(PT.tgt)}</p>`);
  PTI=setInterval(()=>{const e=document.getElementById('ptm');if(!e||!PT||PT.done){clearInterval(PTI);return}e.querySelector('b').textContent=fmtT(ptNow()/1000)},1000)}
function ptFinish(){if(!PT||PT.done||PT.si!==S.si||PT.sid!==S.sid)return'';PT.done=1;clearInterval(PTI);const sec=Math.round(ptNow()/1000),r=sec/PT.tgt;
  const L=store.get('pace',[]);L.push({d:dayKey(),n:PT.n,s:sec,t:PT.tgt,c:PT.cat,g:PT.g,ok:qsOk()});store.set('pace',L.slice(-200));
  const e=document.getElementById('ptm');if(e)e.querySelector('b').textContent=fmtT(sec);
  const v=r<=.6?['fast','Fast — make sure accuracy holds']:r<=1?['ok','On pace ✓']:r<=1.3?['slow',`A bit slow (+${fmtT(sec-PT.tgt)})`]:['slow',`Too slow (+${fmtT(sec-PT.tgt)}) — skim the questions first`];
  return `<p class="pacefb ${v[0]}">⏱ ${fmtT(sec)} for ${PT.n} question${PT.n>1?'s':''} · target ${fmtT(PT.tgt)} · <b>${v[1]}</b></p>`}
function qsOk(){const[st,n]=S.steps[S.si];let c=0;for(let j=0;j<n;j++)if(S.ans[j]!=null&&S.ans[j]===String(S.list[st+j].answer))c++;return c}
function paceHTML(){const L=store.get('pace',[]);if(!L.length)return'';const h=L.slice(-14),W=300,Hh=110,bw=W/Math.max(h.length,7),mx=Math.max(1.6,...h.map(x=>x.s/x.t));
  const last=L.slice(-10),avg=last.reduce((a,x)=>a+x.s/x.t,0)/last.length,acc=last.reduce((a,x)=>a+(x.ok||0),0),tq=last.reduce((a,x)=>a+x.n,0);
  return `<div class="card pace"><h3>Reading pace 読解ペース</h3><p class="mut sm">Last ${last.length} passages: <b>${Math.round(avg*100)}%</b> of target time · ${acc}/${tq} correct</p>
  <svg viewBox="0 0 ${W} ${Hh+14}" class="pchart" role="img" aria-label="Time used vs target per passage"><line x1="0" x2="${W}" y1="${Hh-Hh/mx}" y2="${Hh-Hh/mx}" class="ptl"/>${h.map((x,i)=>{const v=x.s/x.t,hh=Math.max(3,Hh*v/mx);return `<rect x="${i*bw+bw*.2}" y="${Hh-hh}" width="${bw*.6}" height="${hh}" rx="3" class="${v<=1?'pok':'pslow'}"><title>${fmtT(x.s)} / ${fmtT(x.t)}</title></rect>`}).join('')}<text x="${W}" y="${Hh-Hh/mx-4}" text-anchor="end" class="ptx">target</text></svg>
  <p class="mut sm">Targets (app guide, not official): 2:00 per short-passage question, 2:30 per question for longer and integrated passages, 3:00 for information retrieval. The official 言語知識・読解 paper is 110 minutes. <a href="#mock">Timed full paper: Mock exam ›</a></p></div>`}
function showQ(){S.ans={};const[st,n]=S.steps[S.si];S.i=st;const qs=S.list.slice(st,st+n),q0=qs[0];markSeen(qs);
  app.innerHTML=`<div class="qtop">${fmBtns()}<div class="qprog"><div style="width:${S.si*100/S.steps.length}%"></div></div><span class="mut sm">${S.si+1}/${S.steps.length}${n>1?` · ${stepLabel()}`:''}</span><button class="aa qend" id="qend" aria-label="End quiz" title="End quiz">✕</button>${aaBtn()}</div>
  ${n>1?`<div class="card qcardq gpass"><p class="qmeta">${esc(secOf(q0))} · ${esc(q0.category)} · ${n} questions${S.missedMode?' · review':''}</p>${passageHTML(q0,true)}${q0.reading_guide?'':techHTML(q0)}</div>`:''}
  ${qs.map((q,j)=>`<div class="gq" id="gq${j}"><div class="card qcardq">${n>1?`<p class="qmeta">Question ${j+1}/${n}</p>`:`<p class="qmeta">${esc(secOf(q))} · ${esc(q.category)}${S.missedMode?' · review':''}</p>${passageHTML(q)}${q.reading_guide?'':techHTML(q)}`}
  ${questionHTML(q)}${q.reading_guide&&SHOW_GUIDE?`<div class="gw">${guideHTML(q,false)}</div>`:''}</div>
  <div class="choices${isLongQ(q)?' usage long':''}">${corder(q).map(k=>`<button class="choice" data-k="${esc(k)}" data-j="${j}"><span class="ck">${esc(dk(q,k))}</span><span class="cv">${choiceHTML(q,k,false)}</span></button>`).join('')}</div><div class="fbw"></div></div>`).join('')}
  <div id="nxw"></div>`;
  app.querySelectorAll('.choice').forEach(b=>b.onclick=()=>answer(b.dataset.k,+b.dataset.j));
  ptStart(qs);
}
function answer(k,j=0){
  if(S.ans[j]!=null)return;
  const q=S.list[S.i+j],ok=k===String(q.answer);S.ans[j]=k;S.past=S.past||{};S.past[S.si]={...S.ans};
  let missed=store.get('missed',[]),st=store.get('stats',{answered:0,correct:0}),cs=store.get('catStats',{});
  st.answered++;{const qa=store.get('qAtt',{});qa[q.id]=(qa[q.id]||0)+1;store.set('qAtt',qa)}qResAdd(q,ok);cs[q.category]=cs[q.category]||{a:0,c:0};cs[q.category].a++;
  if(ok){S.score++;st.correct++;cs[q.category].c++;if(S.missedMode)missed=missed.filter(x=>x!==q.id)}else{S.wrong.push({q,k});if(!missed.includes(q.id))missed.push(q.id)}
  if(!ok){srsMiss(q);rcAdd(q,k)}mistRec(q,ok);store.set('missed',missed);store.set('stats',st);store.set('catStats',cs);logActivity();
  renderAnswered(j,true);
  if(q.audio&&S.opts.autoplay)play(q.audio);
}
function ansSplit(q){const ex=q.explain,raw=String(ex?ex.answer_note:q.explanation_en||'').trim(),E=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  let t=raw;const ws=[q.answer_word,q.choices[q.answer]].filter(Boolean).map(String).sort((a,b)=>b.length-a.length);
  for(const w of ws){const m=t.match(new RegExp('^'+E(w)+'な?\\s*(?:[（(][^)）]{0,30}[)）])?\\s*(?:means\\b|[:：—–=]|is\\b)?\\s*'));if(m&&m[0].trim().length>w.length-1&&t.length>m[0].length){t=t.slice(m[0].length);break}}
  if(t===raw)t=stripW(raw,q.answer_word)||raw;
  const sents=t.match(/(?:[^.。!?]|[.。!?](?!\s|$))+(?:[.。!?]+(?=\s|$)|$)\s*/g)||[t]  /* v160: don't split at okurigana dots like つ.ぐ */,first=(sents[0]||'').trim(),rest=sents.slice(1).join('').trim();
  let mean='',key=first;const stripped=t!==raw;
  if(stripped&&!isOrderQ(q)&&secOf(q)!=='読解'){const c=first.match(/^([^:;：]{1,70}?)\s*[:;：]\s*(.+)$/);if(c){mean=c[1];key=c[2]}else if(first.length<=60&&!/[\u3040-\u9fff]/.test(first.replace(/\([^)]*\)/g,''))){mean=first.replace(/[.。]\s*$/,'');key=''}}
  if(!key&&rest){const s2=(rest.match(/^.+?[.。!?](?=\s|$)/)||[rest])[0];key=s2;  // v160: keep おごそ.か / つ.ぐ together
  return{mean,key,rest:rest.slice(s2.length).trim()}}
  return{mean,key,rest}}
function otherItems(q){const keys=corder(q).filter(ck=>String(ck)!==String(q.answer)),fromEx={};
  (q.explain&&q.explain.others||[]).forEach(o=>fromEx[String(o.key)]=o);
  return keys.map(ck=>fromEx[String(ck)]||{key:ck,note:'',fake:false})}
function orowHTML(q,o,picked){const cn=(q.choice_notes||{})[o.key]||null;
  const fake=cn?/not a real word|wrong reading|does not connect|not natural|not a (common|natural|correct)/.test(cn.note)&&!cn.example_ja:o.fake;
  const ls=lemmaSplit(stripW(cn?(cn.meaning_en&&cn.meaning_en.trim()!==String(q.choices[o.key]).trim()?cn.meaning_en:''):(o.form?o.form+' ':'')+o.note,q.choices[o.key],cn&&cn.reading),q.choices[o.key]);
  let mean=ls.gloss;const form=cn&&cn.form?`<span class="of">${esc(cn.form)}</span> `:'';
  // the parsed explanation note often carries a usage hint, e.g. "view (見晴らしのいい部屋)": use it when it extends the meaning
  const on=o.note&&!o.fake?String(o.note):'';if(on&&mean&&on.startsWith(mean.trim())&&on.length>mean.trim().length)mean=on;else if(!mean&&on)mean=on;
  let note=cn&&cn.note&&!/^\s*wrong\s*$/i.test(cn.note)?cn.note:'';
  if(picked&&!note&&mean&&!fake){const am=ansSplit(q).mean;note='Doesn’t fit here: the sentence needs '+(am?'“'+am.replace(/\s*\(.*$/,'')+'”':'「'+q.answer_word+'」')+'.'}
  if(note&&mean&&note.trim()===mean.trim())note='';
  return `<div class="orow${fake?' fake':''}${picked?' yours':''}"><span class="badge">${esc(dk(q,o.key))}</span><div class="obody"><div class="oline"><span class="ow">${choiceHTML(q,o.key,true)}</span>${picked?'<span class="ytag">Your answer</span>':''}${mean?`<span class="on2">${form}— ${furiText(rmap(q,mean))}${ls.lem?` <small class="olem mut ja">(${furiText(ls.lem)})</small>`:''}</span>`:''}${note?`<span class="onote">${furiText(rmap(q,note))}</span>`:''}</div>
   ${cn&&cn.example_ja?`<div class="oex"><span class="rei">例</span><div><div class="ja">${furi&&cn.example_ja_ruby?cn.example_ja_ruby:esc(cn.example_ja)}</div><div class="oen">${esc(cn.example_en)}</div></div></div>`:''}</div></div>`}
/* v131 post-answer view: verdict → 正解 → choices → Other choices (all incorrect) → sentence → tip/example → teacher */
function fbHTML(q,k,ok,sent){const ex=q.explain,A=ansSplit(q),ord=isOrderQ(q),rd=secOf(q)==='読解',kr=/読み|reading \(/.test(q.category)&&secOf(q)==='文字・語彙';
  const aw=String(q.answer_word||''),ac=String(q.choices[q.answer]||''),sameW=aw===ac||ord||rd;
  const items=otherItems(q);
  const word=kr?`<span class="aw ja">${F(q,'answer_word')}</span><span class="ard ja">${esc(ac)}</span>`:`<span class="aw ja${rd?' long':''}">${rd?choiceHTML(q,q.answer,true):sameW?F(q,'answer_word'):choiceHTML(q,q.answer,true)}</span>${!sameW?`<span class="mut sm ja">(${F(q,'answer_word')})</span>`:''}`;
  const others=items.length&&!isMoriQ(q)?`<div class="others dsc${isLongQ(q)?' usage':''}"><span class="lbl">Other choices</span>${items.map(o=>orowHTML(q,o,!ok&&String(o.key)===String(k))).join('')}</div>`:'';
  const asent=rd||ord&&!q.complete_sentence?'':`<div class="asent"${q.audio?` data-a="${esc(q.audio)}"`:''}><p class="ja sent">${sent}</p><p class="mut sm en">${esc(q.complete_sentence_en)}</p></div>`;
  return `<div class="card fb ${ok?'is-ok':'is-bad'}">
  <div class="fbh"><div class="verdict">${ok?'<span class="vi">✓</span> Correct':'<span class="vi">✕</span> Incorrect'}</div></div>
  <div class="acard"><div class="ahd"><span class="badge ok">正解 ${esc(dk(q,q.answer))}</span>${word}${rd||ord?'':`<span class="mut sm">${esc(q.answer_romaji)}</span>`}</div>
   ${ord?orderAnsHTML(q):''}${A.mean?`<p class="amean">${furiText(rmap(q,A.mean))}</p>`:''}${A.key?`<p class="akey">${furiText(rmap(q,A.key))}</p>`:''}</div>
  <div class="fbch"></div>
  ${others}
  ${asent}
  ${ex&&ex.tip?`<p class="tip"><b>Tip</b> ${furiText(rmap(q,ex.tip))}</p>`:(A.rest?`<p class="anote tipnote"><b class="tl">Tip</b> ${furiText(rmap(q,A.rest))}</p>`:'')}
  ${q.example_ja?`<div class="ex tight"><span class="lbl">Example</span><div class="ja">${F(q,'example_ja')}</div><div class="mut sm">${esc(q.example_en)}</div></div>`:''}
  ${ex&&ex.tip&&A.rest?`<p class="anote">${furiText(rmap(q,A.rest))}</p>`:''}
  ${q.teacher?teacherHTML(q,ok?null:k):''}</div>`}
function renderAnswered(j,anim){
  const q=S.list[S.i+j],k=S.ans[j],ok=k===String(q.answer),box=$('#gq'+j),[st,n]=S.steps[S.si];
  box.querySelectorAll('.choice').forEach(b=>{b.classList.add('dis');b.setAttribute('aria-disabled','true');b.querySelector('.cv').innerHTML=choiceHTML(q,b.dataset.k,true);
    if(b.dataset.k===String(q.answer)){b.classList.add('ok');if(anim&&ok)b.classList.add('pulse')}else if(b.dataset.k===k){b.classList.add('bad');if(anim)b.classList.add('shake')}});
  const hl=q.complete_sentence_hl?(furi&&q.complete_sentence_hl_ruby?q.complete_sentence_hl_ruby:q.complete_sentence_hl.map(esc)):null;
  const sent=hl?`${hl[0]}<mark class="hl">${hl[1]}</mark>${hl[2]}`:F(q,'complete_sentence');
  const ex=q.explain;
  const gw=box.querySelector('.gw');if(gw){const d=gw.querySelector('details');gw.innerHTML=guideHTML(q,true,d&&d.open)}
  app.querySelectorAll(`mark.ks[data-qs~="${q.id}"]`).forEach(m=>m.classList.add('on'));
  box.querySelector('.fbw').innerHTML=fbHTML(q,k,ok,sent);
  {const slot=box.querySelector('.fbch'),ch=box.querySelector('.choices');if(slot&&ch)slot.replaceWith(ch)}
  if(q.teacher)bindTeacher(box.querySelector('.tch'),q,ok?null:k);
  const done=Object.keys(S.ans).length>=n;
  if(done){$('.qprog div').style.width=`${(S.si+1)*100/S.steps.length}%`;
    $('#nxw').innerHTML=ptFinish()+`<div class="nextbar"><button class="btn primary big full" id="nx">${S.si+1<S.steps.length?'Next →':'See results'}</button></div>`;
    $('#nx').onclick=()=>{if(audio)audio.pause();S.si++;S.si<S.steps.length?(showQ(),window.scrollTo(0,0)):results()}}
  else if(n>1)$('#nxw').innerHTML=`<p class="mut sm gleft">${n-Object.keys(S.ans).length} more question(s) in this passage ↑↓</p>`;
  if(anim){const nxt=done?$('#nxw'):box.querySelector('.fbw');nxt.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'nearest'})}
}
function results(celebrate=true){S.done=true;
  const n=S.list.length,p=pct(S.score,n);
  app.innerHTML=`<div class="card res"><h2>Results 結果</h2>${ring(p,p+'%',`${S.score}/${n}`,140,p>=80?'var(--ok)':p>=50?'var(--indigo)':'var(--accent)')}
  <p class="mut">${p>=80?'すばらしい！ Excellent work.':p>=50?'いい調子！ Keep going.':'がんばろう！ Review and try again.'}</p>
  <div class="row center"><button class="btn primary" id="again">New quiz</button>${S.wrong.length?`<button class="btn ghost" id="rw">↺ Retry missed</button>`:''}<a class="btn ghost" href="#home">Home</a></div><p class="rhint mut sm">${roundHint(S.rkey||'all')}</p>${tdAfterQuiz()}</div>
  ${S.wrong.length?`<h2 class="sec-t">Review missed questions</h2>`+S.wrong.map(({q,k})=>`<div class="card"><p class="ja">${F(q,'complete_sentence')}</p><p class="mut">${esc(q.complete_sentence_en)}</p>
  <p>Your answer: <span class="t-bad">${esc(dk(q,k))}. ${choiceHTML(q,k,true)}</span><br>正解：<span class="t-ok">${esc(dk(q,q.answer))}. ${F(q,'answer_word')}</span> <span class="mut">(${esc(q.answer_romaji)})</span></p>
  <p class="mut sm">${esc(q.explanation_en)}</p>${q.audio?`<button class="btn sm ghost" data-a="${esc(q.audio)}">🔊 Play</button>`:''}</div>`).join(''):'<div class="card t-ok center">Perfect score! 満点！</div>'}`;
  $('#again').onclick=()=>{S=null;saveSess();location.hash='quiz'};app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>play(b.dataset.a));
  if($('#rw'))$('#rw').onclick=()=>start(S.wrong.map(w=>w.q),S.opts,true);
  if(celebrate&&p>=80)confetti();
}
function confetti(){if(reduced())return;const c=document.createElement('div');c.className='confetti';
  const cols=['#2f6fd6','#3f51a5','#f2b134','#2e8b57','#e86aa6'];
  for(let i=0;i<70;i++){const s=document.createElement('i');s.style.left=Math.random()*100+'%';s.style.background=cols[i%5];s.style.animationDelay=Math.random()*.6+'s';s.style.animationDuration=1.8+Math.random()*1.4+'s';s.style.setProperty('--dx',(Math.random()*160-80)+'px');s.style.setProperty('--r',(Math.random()*720)+'deg');c.appendChild(s)}
  document.body.appendChild(c);setTimeout(()=>c.remove(),3800)}

/* ---------- Kanji ---------- */
function kunHTML(list,lab){const seen=new Set(),out=[];
  for(const r of list||[]){const plain=r.replace(/\./g,'');if(seen.has(plain))continue;seen.add(plain);
    const [stem,oku]=r.split('.');out.push(`${esc(stem)}${oku?`<span class="oku">${esc(oku)}</span>`:''}`)}
  return out.length?`<span class="rds kun">${lab?'<i class="rl">訓</i>':''}${out.join('<span class="rdot">·</span>')}</span>`:'<span class="mut">—</span>'}
function onHTML(list,lab){return (list||[]).length?`<span class="rds on">${lab?'<i class="rl">音</i>':''}${list.map(esc).join('<span class="rdot">·</span>')}</span>`:'<span class="mut">—</span>'}
function rdHTML(m){return [m.onyomi.length?onHTML(m.onyomi,1):'',m.kunyomi.length?kunHTML(m.kunyomi,1):''].filter(Boolean).join(' ')}
function diffMark(g,D){let t=esc(g.difference||'');const parts=new Set();g.members.forEach(m=>{const d=D[m.kanji];if(!d)return;(d.by.match(/[\u2E80-\u2FDF\u31C0-\u31EF\u3400-\u9FFF\uF900-\uFAFF\u{20000}-\u{2FFFF}]/gu)||[]).forEach(c=>{if(c!==m.kanji&&!(g.shared_part||'').includes(c))parts.add(c)})});
  if(!parts.size)return t;const re=new RegExp('(['+[...parts].join('')+'])','gu');return t.replace(re,'<b class="dp">$1</b>')}
function kBadges(x){return `<div class="kbadges">${lvBadge(x)}<span class="gb">${gradeTxt(x.grade)}</span></div>`}
function kStats(x){return `<div class="kstats k3"><div class="st"><span class="lbl rlon">音 On</span><div>${onHTML(x.onyomi)}</div></div>
   <div class="st"><span class="lbl rlkun">訓 Kun</span><div>${kunHTML(x.kunyomi)}</div></div>
   <div class="st sx"><span class="sv">${x.stroke_count}<small>画</small></span><span class="sv">${esc(x.radical)} <small class="mut">#${x.radical_number}</small></span></div></div>`}
function markKanji(c){const kv=store.get('kanjiViewed',[]);if(!kv.includes(c)){kv.push(c);store.set('kanjiViewed',kv)}}
const VS={},ORDER={vocab:null,kanji:null};
// v52: deck order/index/hint saved per history entry so Back restores exactly that screen (shared state let a later Words visit overwrite it)
const DECKS=(()=>{try{return JSON.parse(sessionStorage.getItem('n1_decks'))||{}}catch(e){return{}}})();
const seg=(g)=>`<div class="seg"><button class="${g===true?'on':''}" id="tg">Grid</button><button class="${g===false?'on':''}" id="tc">Cards</button><button class="${g==='sim'?'on':''}" id="ts">Look-alike</button></div>`;
const wireSeg=()=>{const t=$('#ts');if(t)t.onclick=()=>{location.hash='similar'}};
const simOf=c=>SIM.filter(g=>g.kanji.includes(c));
function simCard(g,open,focus){const tile=g.part_display||g.shared_part||g.kanji[0];
  return `<div class="card simg${open?' open':''}" data-g="${g.id}">
  <button class="simrow" aria-expanded="${open}"><span class="spk">${esc(tile)}</span>
   <span class="srm"><span class="srt"><b>${esc(g.shared_label||tile)}</b>${g.part_meaning?`<span class="srmean">${esc(g.part_meaning)}</span>`:''}</span>
    ${g.part_expect?`<span class="srx">${esc(g.part_expect)}</span>`:''}
    <span class="srk">${g.members.map(m=>`<i${m.kanji===focus?' class="focus"':''}>${esc(m.kanji)}</i>`).join('')}</span></span>
   <span class="chev" aria-hidden="true">▾</span></button>
  <div class="simx"><div class="simxi">
  <div class="simk">${g.members.map(m=>`<span class="sk${m.kanji===focus?' focus':''}"><b>${esc(m.kanji)}</b><small>${esc(m.meaning_en.split(';')[0])}</small></span>`).join('')}</div>
  <p class="simd">${diffMark(g,Object.fromEntries(g.members.filter(m=>m.diff_by).map(m=>[m.kanji,{by:m.diff_by}])))}</p>
  <div class="simb">${g.members.map(m=>`<div class="simm"><div class="simmk">${K.some(x=>x.kanji===m.kanji)?`<a href="#kanji/${encodeURIComponent(m.kanji)}">${esc(m.kanji)}</a>`:esc(m.kanji)}</div><div class="simmi">
   <div class="simmean">${esc(m.meaning_en)}</div>
   <div class="simr">${rdHTML(m)}</div>
   <div class="simw"><span class="ja">${furi&&m.sample.word_ruby?m.sample.word_ruby:esc(m.sample.word)}</span> <span class="exr sm">${esc(m.sample.reading)}</span> <span class="mut sm">${esc(m.sample.meaning_en)}</span></div></div></div>`).join('')}</div>
  </div></div></div>`}
function setSimOpen(c,o){c.classList.toggle('open',o);c.querySelector('.simrow').setAttribute('aria-expanded',o)}
function wireSim(root,single){root.querySelectorAll('.simrow').forEach(b=>b.onclick=()=>{const c=b.closest('.simg'),o=!c.classList.contains('open');
  if(single&&o)root.querySelectorAll('.simg.open').forEach(x=>{if(x!==c)setSimOpen(x,false)});setSimOpen(c,o)})}
const TIPS=window.TIPS||{sections:[],hints:{}};
function tipKey(q){return Object.keys(TIPS.hints).find(k=>q.category.includes(k))}
document.documentElement.dataset.ts=store.get('ts','m');
// v43 text size: one delegated handler (v41's ✕ End button also has class .aa and was stealing the old querySelector('.aa') hookup)
const fuBtn=()=>`<button class="aa fubtn" type="button" aria-pressed="${furiOn}" aria-label="Furigana ${furiOn?'on':'off'} (tap to toggle)" title="Furigana"><span class="fk">あ</span><span class="fK">亜</span></button>`;
let TCH=null;
function fmtT(t){t=Math.max(0,Math.round(t||0));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function teacherHTML(q,wk){const t=q.teacher,W=wk&&t.w&&t.w[wk],D0=W?W[1]:0,DT=D0+t.duration;return `<div class="tch" data-q="${q.id}"><div class="tpill"><button class="tpb" aria-label="Play teacher explanation">▶</button><span class="tlb">${W?'For your answer, then the explanation':'Teacher explains'}</span><span class="tbar"><i></i>${(W?[{start:0}]:[]).concat((t.chapters||[]).slice(1)).map(c=>`<b style="left:${(100*(c.start+D0)/DT).toFixed(2)}%"></b>`).join('')}</span><span class="ttm">${fmtT(DT)}</span></div>
  <details class="ttr"><summary>Transcript</summary>${trHTML(q,wk)}</details></div>`}
// v73: transcripts live in teacher.js (lazy); chapter blocks are filled on first open
// v82: topic label = the choice itself (kanji + reading) with a subtle ✓ / ✗
function tkLabel(q,ci,title){const ks=Object.keys(q.choices),wr=ks.filter(k=>k!==String(q.answer)),ch=q.teacher.chapters||[];
  if(isOrderQ(q)||ch.length!==wr.length+1)return esc(title);const k=ci?wr[ci-1]:String(q.answer),txt=String(q.choices[k]);if(txt.length>12)return `<i class="tkm ${ci?'x':'o'}">${ci?'✗':'✓'}</i>${esc(title)}`;
  const cn=(q.choice_notes||{})[k]||{},form=ci?cn.form:(q.answer_word!==txt?q.answer_word:''),isK=s=>/[\u4e00-\u9fff]/.test(s);
  let rd=cn.reading||'';if(!rd&&isK(txt)){const v=V.find(v=>v.word===txt);if(v)rd=v.reading}
  const lab=form&&!isK(txt)&&isK(form)?`${esc(form)}<small>（${esc(txt)}）</small>`:rd&&rd!==txt?`${esc(txt)}<small>（${esc(rd)}）</small>`:esc(txt);
  return `<i class="tkm ${ci?'x':'o'}">${ci?'✗':'✓'}</i>${lab}`}
function trHTML(q,wk){const t=q.teacher,T=window.TEACHER&&window.TEACHER[q.id],Wa=wk&&t.w&&t.w[wk],Ws=Wa&&T&&T.w&&T.w[wk],D0=Wa?Wa[1]:0;
  if(T&&T.sg){const ch=t.chapters||[{title:'',start:0}];return `<div class="ttx tkar${store.get('enAll',false)?' enall':''}"><button class="tken" type="button">${store.get('enAll',false)?'Hide English':'Show all English'}</button>${Ws?`<div class="tkc tkw"><div class="tkh"><i class="tkm x">✗</i>${esc(String(q.choices[wk]).length>12?'Your choice':q.choices[wk])} <small>· for you</small></div>${Ws.map(g=>`<span class="tsg" data-s="${g[0]}"><span class="tja">${g[1]}</span>${g[2]?`<span class="ten">${furiText(g[2])}</span>`:''}</span>`).join('')}</div>`:''}${ch.map((c,ci)=>`<div class="tkc">${c.title?`<div class="tkh">${tkLabel(q,ci,c.title)}</div>`:''}${T.sg.filter(g=>g[1]===ci).map(g=>`<span class="tsg" data-s="${+(g[0]+D0).toFixed(2)}"><span class="tja">${g[2]}</span>${g[3]?`<span class="ten">${furiText(g[3])}</span>`:''}</span>`).join('')}</div>`).join('')}</div>`}
  const ph=T?'':' data-ph="1"';
  if(t.chapters)return `<div class="ttx"${ph}>${t.chapters.map((c,i)=>`<div class="tchap" data-s="${c.start}"><span class="tct">${esc(c.title)}</span><span class="tcx">${T?esc(T.ch[i]||'').replace(/\n/g,'<br>'):'…'}</span></div>`).join('')}</div>`;
  return `<div class="ttx"${ph}>${T?esc(T.script).replace(/\n/g,'<br>'):'…'}</div>`}
let teacherP=null;function loadTeacher(){return teacherP||(teacherP=new Promise((ok,no)=>{if(window.TEACHER)return ok(window.TEACHER);const sc=document.createElement('script');sc.src='teacher.js?v='+APP_VERSION.slice(1);sc.onload=()=>ok(window.TEACHER);sc.onerror=()=>{teacherP=null;no()};document.head.appendChild(sc)}))}
function fillTr(el,q,wk){if(!el.querySelector('.ttx[data-ph]'))return;loadTeacher().then(()=>{const x=el.querySelector('.ttx');if(x){const d=document.createElement('div');d.innerHTML=trHTML(q,wk);x.replaceWith(d.firstElementChild);if(el._wire)el._wire();if(el._sync)el._sync()}}).catch(()=>{})}
// v83: when the answer was wrong and a tailored clip exists, the player plays that clip first (it ends with a chime), then the
// main explanation, on one combined timeline. Nothing auto-plays.
// v109: one pending hashchange listener at a time, so old players (and their DOM) can be freed during a long quiz
let TCH_OFF=null;
function bindTeacher(el,q,wk){if(!el)return;if(TCH){TCH.pause();TCH=null}
  const W=wk&&q.teacher.w&&q.teacher.w[wk],D0=W?W[1]:0,DM=q.teacher.duration,DT=D0+DM;
  const a=new Audio(W?W[0]:q.teacher.audio),b=el.querySelector('.tpb'),bar=el.querySelector('.tbar'),fill=bar.querySelector('i'),tm=el.querySelector('.ttm');a.preload='none';
  let ph=W?0:1,want=null;const T=()=>ph===0?a.currentTime:D0+a.currentTime;
  const load=(p,t)=>{ph=p;want=t;a.src=p===0?W[0]:q.teacher.audio;a.load()};
  a.addEventListener('loadedmetadata',()=>{if(want!=null){try{a.currentTime=want}catch(e){}want=null}});
  const seek=t=>{t=Math.max(0,Math.min(DT-.05,t));const p=W&&t<D0?0:1,lt=p===0?t:t-D0;if(p!==ph)load(p,lt);else a.currentTime=lt;TCH=a;if(a.paused)a.play().catch(()=>{})};
  const st=()=>{const p=!a.paused;b.textContent=p?'❚❚':'▶';b.setAttribute('aria-label',p?'Pause':'Play teacher explanation');el.classList.toggle('on',p||T()>0)};
  b.onclick=e=>{e.stopPropagation();if(a.paused){if(TCH&&TCH!==a)TCH.pause();TCH=a;a.play().catch(()=>{})}else a.pause()};
  a.onplay=a.onpause=st;
  a.onended=()=>{if(ph===0){load(1,0);a.play().catch(()=>{});return}if(W)load(0,0);else a.currentTime=0;st();last=-2;sync()};
  a.ontimeupdate=()=>{fill.style.width=(100*T()/DT)+'%';tm.textContent=fmtT(T())+' / '+fmtT(DT)};
  bar.onclick=e=>{e.stopPropagation();const r=bar.getBoundingClientRect();seek(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*DT)};
  el._wire=()=>el.querySelectorAll('.tchap').forEach(c=>c.onclick=e=>{e.stopPropagation();seek(D0+ +c.dataset.s)});el._wire();
  const tr=el.querySelector('.ttr');if(tr){tr.addEventListener('toggle',()=>{if(tr.open)fillTr(el,q,wk)});if(tr.open)fillTr(el,q,wk)}
  a.addEventListener('timeupdate',()=>{let cur=-1;el.querySelectorAll('.tchap').forEach((c,i)=>{if(T()>=D0+ +c.dataset.s)cur=i});el.querySelectorAll('.tchap').forEach((c,i)=>c.classList.toggle('cur',i===cur&&T()>0))});
  let raf=0,last=-2,uScroll=0;const segs=()=>el.querySelectorAll('.tsg');
  const sync=()=>{const S_=segs();if(S_.length){const t=T();let c=-1;S_.forEach((s,i)=>{if(t+0.08>=+s.dataset.s)c=i});if(t===0&&a.paused&&ph===(W?0:1))c=-1;
     if(c!==last){last=c;S_.forEach((s,i)=>{s.classList.toggle('cur',i===c);s.classList.toggle('past',i<c)});
       const tr=el.querySelector('.ttr');if(c>=0&&tr&&tr.open&&Date.now()-uScroll>2500){const r=S_[c].getBoundingClientRect(),H=innerHeight;if(r.top<H*.2||r.bottom>H*.75)S_[c].scrollIntoView({block:'center',behavior:reduced()?'auto':'smooth'})}}}
    if(!a.paused)raf=requestAnimationFrame(sync)};
  a.addEventListener('play',()=>{spkStop();cancelAnimationFrame(raf);raf=requestAnimationFrame(sync)});a.addEventListener('pause',()=>{cancelAnimationFrame(raf);sync()});a.addEventListener('seeked',sync);
  ['touchmove','wheel'].forEach(ev=>window.addEventListener(ev,()=>{uScroll=Date.now()},{passive:true}));
  el.addEventListener('click',e=>{const tb=e.target.closest('.tken');if(tb){e.stopPropagation();const on=!store.get('enAll',false);store.set('enAll',on);el.querySelectorAll('.tkar').forEach(x=>x.classList.toggle('enall',on));el.querySelectorAll('.tken').forEach(b=>b.textContent=on?'Hide English':'Show all English');return}
    const sg=e.target.closest('.tsg');if(!sg||sg.classList.contains('cur'))return;e.stopPropagation();if(TCH&&TCH!==a)TCH.pause();seek(+sg.dataset.s);last=-2;sync()});
  el._sync=()=>{last=-2;sync()};
  if(TCH_OFF)window.removeEventListener('hashchange',TCH_OFF);TCH_OFF=()=>{a.pause();TCH_OFF=null};window.addEventListener('hashchange',TCH_OFF,{once:true})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.fubtn');if(!b)return;e.preventDefault();furiOn=!furiOn;store.set('furigana',furiOn);applyFuri();
  document.querySelectorAll('.fubtn').forEach(x=>{x.setAttribute('aria-pressed',furiOn);x.setAttribute('aria-label','Furigana '+(furiOn?'on':'off')+' (tap to toggle)')});const hf=document.getElementById('hf');if(hf)hf.checked=furiOn});
const TS=['s','m','l','xl'],aaBtn=()=>{const t=store.get('ts','m');return fuBtn()+`<button class="aa aats" type="button" aria-label="Text size: ${t.toUpperCase()} (tap to change)" title="Text size">A<small>a</small><i>${t.toUpperCase()}</i></button>`};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.aats');if(!b)return;e.preventDefault();
  const t=TS[(TS.indexOf(store.get('ts','m'))+1)%TS.length];store.set('ts',t);document.documentElement.dataset.ts=t;
  document.querySelectorAll('.aats').forEach(x=>{x.querySelector('i').textContent=t.toUpperCase();x.setAttribute('aria-label','Text size: '+t.toUpperCase()+' (tap to change)')})});
// ---- tap-a-word (v30): glossary is lazy-loaded on first use
let glossP=null;function loadGloss(){return glossP||(glossP=new Promise((ok,no)=>{if(window.GLOSS)return ok(window.GLOSS);const sc=document.createElement('script');sc.src='glossary.js?v='+APP_VERSION.slice(1);sc.onload=()=>ok(window.GLOSS);sc.onerror=()=>{glossP=null;no()};document.head.appendChild(sc)}))}
const surfOf=el=>{const c=el.cloneNode(true);c.querySelectorAll('rt,rp').forEach(r=>r.remove());return c.textContent.trim()};
let wsheet=null,wcur=null;
function closeWord(){closeWordRaw();ovDrop()}
function closeWordRaw(){if(wsheet)wsheet.classList.remove('show');if(wcur)wcur.classList.remove('on');wcur=null}
function showWord(el){loadGloss().then(G=>{const gi=+el.dataset.g,g=gi<G.length?G[gi]:(window.EXWG||[])[gi-G.length];if(!g)return;
  if(wcur)wcur.classList.remove('on');wcur=el;el.classList.add('on');
  if(!wsheet){wsheet=document.createElement('div');wsheet.className='wsheet';wsheet.setAttribute('role','dialog');document.body.appendChild(wsheet)}
  const [lem,lr,pos,gl,vw,rare]=g,surf=el.dataset.s||surfOf(el),sr=el.dataset.r||lr,isG=pos==='grammar';
  wsheet.innerHTML=`<div class="shgrab" aria-hidden="true"></div><button class="wx" aria-label="Close">×</button>
   <div class="wh"><span class="ws ja">${esc(surf)}</span>${sr&&sr!==surf?`<span class="wr">${esc(sr)}</span>`:''}</div>
   ${lem!==surf||lr!==sr?`<div class="wl ja"><span class="mut">${isG?'pattern':'dictionary form'}</span> <b>${esc(lem)}</b>${lr&&lr!==lem?` 【${esc(lr)}】`:''}</div>`:''}
   <div class="wp"><span class="pill sub">${esc(pos)}</span>${vw?'<span class="pill n1">★ N1 bank</span>':''}${rare?'<span class="pill rare">less common</span>':''}</div>
   <p class="wg">${esc(gl)}</p>${vw?`<a class="btn sm wcard" href="#vocab/${encodeURIComponent(vw)}">Open card →</a>`:''}`;
  wsheet.querySelector('.wx').onclick=closeWord;if(!wsheet.__sw){wsheet.__sw=1;swipeDownClose(wsheet,closeWord,'.shgrab,.wx,.wh')}const a=wsheet.querySelector('.wcard');if(a)a.onclick=()=>closeWord();
  ovOpen(closeWordRaw);requestAnimationFrame(()=>wsheet.classList.add('show'))}).catch(()=>{})}
function renderWL(box){const pid=+box.dataset.p,P=Q.find(x=>x.id===pid);if(!P)return;
  loadGloss().then(G=>{const ko=store.get('wlKanji',false),hf=store.get('wlHard',true);
   let ids=P.wl.slice();if(ko)ids=ids.filter(i=>/[\u3400-\u9fff々]/.test(G[i][0]));
   if(hf){const rk=i=>G[i][5]?0:G[i][4]?1:2;ids=ids.map((i,n)=>[i,n]).sort((a,b)=>rk(a[0])-rk(b[0])||a[1]-b[1]).map(a=>a[0])}
   box.querySelector('.wlb').innerHTML=`<div class="wlc"><label><input type="checkbox" class="wk"${ko?' checked':''}> Kanji words only</label><label><input type="checkbox" class="wh2"${hf?' checked':''}> Hard words first</label></div>
   <ul class="wll">${ids.map(i=>{const [w,r,p,g,vw,rare]=G[i];return `<li class="wli${vw?' n1':rare?' rare':''}" data-g="${i}" data-s="${esc(w)}" data-r="${esc(r)}"><span class="wlw ja">${esc(w)}</span><span class="wlr">${r&&r!==w?esc(r):''}</span><span class="wlg">${esc(g)}</span>${vw?'<i class="mk">★</i>':rare?'<i class="mk">◆</i>':''}</li>`}).join('')}</ul>
   <p class="mut sm wlk">★ in your N1 word bank · ◆ less common word</p>`;
   box.querySelector('.wk').onchange=e=>{store.set('wlKanji',e.target.checked);renderWL(box)};box.querySelector('.wh2').onchange=e=>{store.set('wlHard',e.target.checked);renderWL(box)}})}
document.addEventListener('click',e=>{let w=e.target.closest&&e.target.closest('#app .w[data-g],.wli');if(w&&w.closest('.tsg:not(.cur)'))w=null;
  if(w){e.preventDefault();showWord(w);return}
  if(wsheet&&wsheet.classList.contains('show')&&!e.target.closest('.wsheet,#hbk'))closeWord()},true);
document.addEventListener('toggle',e=>{const d=e.target;if(d.classList&&d.classList.contains('wlist')&&d.open)renderWL(d)},true);
window.addEventListener('hashchange',()=>{if(wsheet&&wsheet.classList.contains('show')){closeWordRaw()}});
// strip a leading "WORD: " / "WORD (reading) — " that repeats the headword
// v116: "大柄 — large build" after the choice 大柄に: drop the lemma when it is just the choice minus particles/okurigana;
// if it genuinely differs (鍛えられた vs 鍛える) keep it small and muted after the meaning, never as a bold duplicate.
const LEM_P=/(?:に|で|な|の|と|が|を|は|も|だ|して|とした|たる|として)+$/;
function lemmaSplit(t,choice){const m=/^\s*([^\s—–:：=()（）]{1,20})\s*(?:[（(][^)）]{0,30}[)）])?\s*[—–:：=]\s*([\s\S]+)$/.exec(t||'');if(!m)return{gloss:t,lem:''};
  const L=m[1],c=String(choice||'').trim(),cs=c.replace(LEM_P,''),Ls=L.replace(/な$/,'');
  const Lc=L.replace(/^〜/,'');if(/^[a-z]+$/i.test(L)||L===c||c.startsWith(L)||Ls===cs||cs===L||L.startsWith(c)||c.startsWith(Lc)||Lc.startsWith(c)||(c.length>=2&&Lc.endsWith(c))||(Lc.length>=2&&c.includes(Lc)))return{gloss:m[2],lem:''};
  if(!/[\u3400-\u9fff\u30a0-\u30ff]/.test(L))return{gloss:t,lem:''};
  return{gloss:m[2],lem:L}}
function stripW(t,...ws){if(!t)return t;const E=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  for(const w of ws.filter(Boolean).sort((a,b)=>b.length-a.length))for(const c of [w,w.replace(/な$/,'')]){const m=t.match(new RegExp('^'+E(c)+'な?\\s*(?:[（(][^)）]{0,30}[)）])?\\s*[:：—–=\\-]\\s*'));if(m&&t.length>m[0].length)return t.slice(m[0].length)}
  return t}
const SHOW_GUIDE=false;  // v59: '💡 How to solve' box hidden on request; data kept in questions.json
function guideHTML(q,answered,open){const g=q.reading_guide;if(!g||!SHOW_GUIDE)return'';
  const ks=g.key_sentences.map(k=>`<li><p class="ja">${furi&&k.ja_ruby?k.ja_ruby:esc(k.ja)}</p><p class="en">${esc(k.en)}</p><p class="why">→ ${esc(k.why)}</p></li>`).join('');
  const tr=Object.entries(g.choice_traps).sort((a,b)=>corder(q).indexOf(a[0])-corder(q).indexOf(b[0])).map(([c,t])=>`<li><span class="ck">${esc(dk(q,c))}</span><div><b class="trap">${esc(t.trap)}</b> <span class="cj">${esc(q.choices[c]||'')}</span><p>${esc(rmap(q,t.evidence))}</p></div></li>`).join('');
  return `<details class="guide"${open?' open':''}><summary>💡 How to solve this question<span class="gtype">${esc(g.type)}</span></summary>
  <div class="gsec"><span class="glbl">📍 Where to look</span><p>${esc(rmap(q,g.where_to_look))}</p></div>
  <div class="gsec"><span class="glbl">🧭 Steps</span><ol class="gsteps">${g.steps.map(t=>`<li>${esc(rmap(q,t))}</li>`).join('')}</ol></div>
  ${answered?`<div class="gsec"><span class="glbl">🔑 Key sentences</span><ul class="gks">${ks}</ul></div>
  <div class="gsec gans"><span class="glbl">✓ Why ${esc(dk(q,q.answer))} is correct</span><p>${esc(rmap(q,g.answer_reason))}</p></div>
  <div class="gsec"><span class="glbl">⚠ Choice traps</span><ul class="gtraps">${tr}</ul></div>
  <div class="gsec gtake"><span class="glbl">★ Takeaway</span><p>${esc(rmap(q,g.takeaway))}</p></div>`
  :`<p class="glock">🔒 Answer the question to see the key sentences, why the answer is right, and the traps in the other choices.</p>`}
  <a href="#tips" class="sm">General 読解 tips →</a></details>`}
function techHTML(q){const k=tipKey(q);if(!k)return'';return `<details class="tech"><summary>💡 Technique · ${esc(k)}</summary><p>${esc(TIPS.hints[k])}</p><a href="#tips" class="sm">Full 読解 guide →</a></details>`}
function tipsView(){app.innerHTML=`<div class="ph"><h1 class="pt">読解 Tips 解き方</h1></div><div class="card tintro"><p>${TIPS.intro||''}</p></div>
  ${TIPS.sections.map((s,i)=>`<details class="card tsec"${i===0?' open':''}><summary>${esc(s.title)}</summary><div class="tbody">${s.html}</div></details>`).join('')}
  <a class="btn primary full" href="#quiz">Practice 読解 →</a>`}
// v46: look-alike groups as a grid; order reshuffles on each fresh entry, kept per history entry (Back restores it)
const SIMO=(()=>{try{return JSON.parse(sessionStorage.getItem('n1_simo'))||{}}catch(e){return{}}})();
const saveSimo=()=>{try{const ks=Object.keys(SIMO);if(ks.length>50)delete SIMO[ks[0]];sessionStorage.setItem('n1_simo',JSON.stringify(SIMO))}catch(e){}};
// v133: look-alike Done — unfinished first; auto-reopen when a future update adds kanji
function simPart(g){return g.shared_part||g.part_display||g.shared_label||''}
function simMems(g){return (g.members||[]).map(m=>m.kanji||m).filter(Boolean).slice().sort()}
function simKey(g){return simPart(g)+'@'+g.id}
function simLoad(k){return store.get(k,{})}
function simSave(k,o){store.set(k,o)}
function simMatch(g,map){
  const part=simPart(g),set=new Set(simMems(g));
  const recs=Object.keys(map||{}).map(k=>({k,r:map[k]}));
  const same=recs.filter(x=>x.r&&x.r.part===part);
  let hit=same.find(x=>x.r.id===g.id);
  if(hit)return hit;
  const sc=same.map(x=>({x,n:(x.r.sig||[]).filter(c=>set.has(c)).length})).filter(s=>s.n).sort((a,b)=>b.n-a.n);
  if(sc[0])return sc[0].x;
  if(same.length===1&&SIM.filter(x=>simPart(x)===part).length===1)return same[0];
  return null}
function simIsDone(g){return !!simMatch(g,simLoad('simDone'))}
function simIsNew(g){return !!simMatch(g,simLoad('simNew'))}
function simNewAdded(g){const h=simMatch(g,simLoad('simNew'));return (h&&h.r.added)||[]}
function simMark(g,on){
  if(g&&typeof g!=='object')g=SIM.find(x=>String(x.id)===String(g));
  if(!g)return;
  const d={...simLoad('simDone')},n={...simLoad('simNew')};
  const drop=m=>{const h=simMatch(g,m);if(h)delete m[h.k]};
  drop(n);drop(d);
  if(on)d[simKey(g)]={part:simPart(g),id:g.id,sig:simMems(g)};
  simSave('simDone',d);simSave('simNew',n)}
function simClearNew(g){const n={...simLoad('simNew')},h=simMatch(g,n);if(!h)return;delete n[h.k];simSave('simNew',n)}
function simSync(){
  const d={...simLoad('simDone')},n={...simLoad('simNew')};let ch=false;
  for(const g of SIM){
    const hit=simMatch(g,d);if(!hit)continue;
    const extra=simMems(g).filter(k=>!(hit.r.sig||[]).includes(k));
    if(extra.length){delete d[hit.k];n[simKey(g)]={part:simPart(g),id:g.id,added:extra,sig:hit.r.sig||[]};ch=true}
    else if(hit.k!==simKey(g)||hit.r.id!==g.id){delete d[hit.k];d[simKey(g)]={part:simPart(g),id:g.id,sig:hit.r.sig||[]};ch=true}
  }
  if(ch){simSave('simDone',d);simSave('simNew',n)}}
function simPartition(ids){
  const by=Object.fromEntries(SIM.map(g=>[g.id,g])),a=[],b=[];
  (ids&&ids.length?ids:SIM.map(g=>g.id)).forEach(id=>{const g=by[id];if(g)(simIsDone(g)?b:a).push(id)});
  return a.concat(b)}
function simShuffleAll(){const a=[],b=[];SIM.forEach(g=>(simIsDone(g)?b:a).push(g.id));return shuffle(a).concat(shuffle(b))}
function stileHTML(g){
  const tile=g.part_display||g.shared_part||g.kanji[0],done=simIsDone(g),neu=simIsNew(g),add=new Set(simNewAdded(g));
  const stk=g.members.map(m=>{const k=esc(m.kanji);return add.has(m.kanji)?`<span class="sknew">${k}</span>`:k}).join('');
  return `<a class="stile${done?' done':''}${neu?' new':''}" href="#similar/${g.id}" data-id="${g.id}">${neu?'<span class="snew">New</span>':''}<button type="button" class="smark" aria-label="${done?'Done, tap to undo':'Mark done'}" aria-pressed="${done}">✓</button><span class="stp ja">${esc(tile)}</span><span class="stm">${esc(g.part_meaning||g.shared_label||'')}</span><span class="stk ja">${stk}</span></a>`}
function similarView(){const st=VS[cur]||{};simSync();
  if(!SIMO[NAV.k])SIMO[NAV.k]=simShuffleAll();else SIMO[NAV.k]=simPartition(SIMO[NAV.k]);saveSimo();
  let sf=st.sf||'all';
  const simAll=simAllItems();
  const simModeCard=()=>{const W=simMode()==='w',kn=simKnownCount(simAll,W),tot=simAll.length;
    return `<div class="simpcard" id="simpcard"><div class="simptop"><b>Practice Look-alike Kanji</b><span class="mut sm" id="simkn">Known ${kn} / ${tot}</span></div><div class="simpb"><i id="simpbar" style="width:${pct(kn,tot)}%"></i></div><div class="simprow"><div class="sseg" id="simmode" role="group" aria-label="Practice mode"><button type="button" data-m="r" class="${W?'':'on'}" aria-pressed="${!W}">Reading</button><button type="button" data-m="w" class="${W?'on':''}" aria-pressed="${W}">Writing</button></div><a class="btn sm primary simgo" id="simstart" href="#simdeck">Start Practice</a></div></div>`};
  app.innerHTML=`<div class="ph"><h1 class="pt">Look-alike 似た漢字</h1>${seg('sim')}</div>
  ${simModeCard()}
  <div class="search"><input type="search" id="s" placeholder="Search kanji or meaning…" value="${esc(st.q||'')}"><span class="mut sm" id="cnt"></span></div><div class="sgbar"><div class="sgfilt" role="tablist" aria-label="Filter groups">${[['all','All'],['todo','To do'],['done','Done']].map(([k,l])=>`<button type="button" class="dkchip${sf===k?' on':''}" data-sf="${k}" aria-pressed="${sf===k}">${l}</button>`).join('')}</div><button class="btn sm ghost" id="ssh" aria-label="Shuffle order">↻ Shuffle</button></div><div id="sl" class="sgrid"></div>`;
  $('#tg').onclick=()=>{store.set('kanjiMode','grid');location.hash='kanji'};$('#tc').onclick=()=>{store.set('kanjiMode','cards');location.hash='kanjicards'};
  const smEl=$('#simmode');if(smEl)smEl.onclick=e=>{const b=e.target.closest('button[data-m]');if(!b||b.dataset.m===simMode())return;store.set('simMode',b.dataset.m);const W=b.dataset.m==='w',kn=simKnownCount(simAll,W),tot=simAll.length;smEl.querySelectorAll('button[data-m]').forEach(x=>{const on=x.dataset.m===b.dataset.m;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});$('#simkn').textContent=`Known ${kn} / ${tot}`;$('#simpbar').style.width=pct(kn,tot)+'%'};
  const draw=()=>{const t=$('#s').value.trim().toLowerCase(),ord=SIMO[NAV.k],by=Object.fromEntries(SIM.map(g=>[g.id,g]));
    let f=ord.map(i=>by[i]).filter(Boolean).filter(g=>!t||[g.shared_part||'',g.shared_label||'',g.part_meaning||'',g.part_expect||'',g.difference,...g.members.flatMap(m=>[m.kanji,m.meaning_en,m.sample.word,m.sample.reading,...m.onyomi,...m.kunyomi])].join(' ').toLowerCase().includes(t));
    if(sf==='todo')f=f.filter(g=>!simIsDone(g));else if(sf==='done')f=f.filter(g=>simIsDone(g));
    const nDone=SIM.filter(simIsDone).length;
    $('#cnt').textContent=`${nDone}/${SIM.length} done`;
    $('#sl').innerHTML=f.map(stileHTML).join('')};
  $('#ssh').onclick=()=>{SIMO[NAV.k]=simShuffleAll();saveSimo();draw()};
  document.querySelectorAll('.sgfilt [data-sf]').forEach(b=>b.onclick=()=>{sf=b.dataset.sf;VS[cur]=Object.assign(VS[cur]||{},{sf});document.querySelectorAll('.sgfilt [data-sf]').forEach(x=>{const on=x.dataset.sf===sf;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});draw()});
  $('#sl').onclick=e=>{const b=e.target.closest('.smark');if(!b)return;e.preventDefault();e.stopPropagation();
    const g=SIM.find(x=>String(x.id)===String(b.closest('.stile').dataset.id));if(!g)return;
    simMark(g,!simIsDone(g));SIMO[NAV.k]=simPartition(SIMO[NAV.k]);saveSimo();draw()};
  $('#s').oninput=draw;draw()}
function simDiff(g){const t=g.difference||'',out={};
  for(const m of g.members){const k=m.kanji.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const r=t.match(new RegExp('([^,;:.()（）→]{1,24}?)\\s*(?:\\+\\s*[^,;.→]{0,12})?→\\s*'+k+'\\s*([^,;.]*)'));
    if(r)out[m.kanji]={by:r[1].replace(/^(and|or|but|with)\s+/i,'').trim(),gloss:r[2].trim()}}
  return out}
function simMean(m){return ((m.meaning_en||'').split(';')[0]||'').trim()}
function simDiffShort(d){if(!d||!d.by)return'';const k=(d.by.match(/[\u2E80-\u2FDF\u31C0-\u31EF\u3400-\u9FFF\uF900-\uFAFF]+/gu)||[])[0];return k||d.by.replace(/\s+/g,' ').trim()}
// v136: compact tell-apart key. SIM_RAD fills only when member data + mnemonic.parts have no English for the part.
const SIM_RAD={'亻':'person','人':'person','扌':'hand','手':'hand','氵':'water','水':'water','冫':'ice','木':'tree','土':'earth','火':'fire','灬':'fire','金':'metal','言':'words','糸':'thread','⺾':'grass','艹':'grass','心':'heart','忄':'heart','月':'flesh','肉':'flesh','貝':'shell','車':'vehicle','馬':'horse','食':'eat','雨':'rain','門':'gate','阝':'hill','刂':'knife','刀':'knife','力':'power','口':'mouth','日':'sun','目':'eye','石':'stone','山':'mountain','女':'woman','子':'child','辶':'movement','礻':'altar','示':'altar','彳':'going','采':'pluck','王':'king','玉':'jewel','田':'field','里':'village','衣':'clothes','衤':'clothes','方':'direction','广':'shelter','疒':'sickness','宀':'roof','冖':'cover','穴':'hole','竹':'bamboo','米':'rice','酉':'sake','頁':'head','骨':'bone','風':'wind','魚':'fish','鳥':'bird','虫':'insect','革':'leather','耳':'ear','身':'body','足':'foot','角':'horn','辛':'sharp','麦':'wheat','齿':'tooth','齒':'tooth','自':'self','至':'arrive','立':'stand','色':'colour','音':'sound','食':'eat','飠':'eat','缶':'jar','矢':'arrow','矛':'spear','戈':'spear','斤':'axe','欠':'yawn','止':'stop','比':'compare','毛':'fur','气':'steam','片':'slice','文':'pattern','方':'direction','既':'already'};
function simKeyInfo(m,d){
  const by=(d&&d.by)||m.diff_by||'';
  const ch=(by.match(/[\u2E80-\u2FDF\u31C0-\u31EF\u3400-\u9FFF\uF900-\uFAFF]+/gu)||[])[0]||'';
  let mean=by.slice(ch.length).replace(/^[\/,.\s:：()（）\-–—]+/,'').trim();
  let src='data';
  if(ch&&!mean){
    const parts=(KBY[m.kanji]&&KBY[m.kanji].mnemonic&&KBY[m.kanji].mnemonic.parts)||[];
    const hit=parts.find(p=>{const pp=(p.part||'').split('@')[0];return pp===ch||pp.includes(ch)||ch.includes(pp)});
    if(hit&&hit.meaning){mean=hit.meaning;src='mnemo'}
    else if(SIM_RAD[ch]){mean=SIM_RAD[ch];src='rad'}
  }
  if(!ch&&by)return {part:'',mean:by.replace(/\s+/g,' ').trim(),src:'data',ok:true};
  if(!ch)return {part:'',mean:'',src:'none',ok:false};
  return {part:ch,mean,src,ok:true}}
function simSoundLine(g){
  const t=g.part_expect||'';
  if(!t||!/sound|reading/i.test(t))return '';
  const hits=[];let x,re=/[ァ-ヶー]{1,12}(?:\/[ァ-ヶー]{1,12})*/g;
  while((x=re.exec(t)))for(const p of x[0].split('/'))if(!hits.includes(p))hits.push(p);
  return hits.length?'Sound '+hits.join(' · '):''}
function simKeyHTML(g,D){
  const own=store.get('mnemo',{});
  return `<div class="sgkey"><h2 class="sgkeyh">Tell apart</h2>${g.members.map(m=>{
    const info=simKeyInfo(m,D[m.kanji]),km=simMean(m),note=own[m.kanji];
    const left=info.part?`<b class="ja dp">${esc(info.part)}</b>${info.mean?' '+esc(info.mean):''}`:(info.mean?esc(info.mean):'—');
    return `<div class="sgkl" data-c="${esc(m.kanji)}"><div class="sgkline"><span class="sgkmain">${left} <span class="sgkarr">→</span> <b class="ja">${esc(m.kanji)}</b> ${esc(km)}</span><button type="button" class="sgked" aria-label="Edit my note">✏️</button></div>${note?`<p class="sgkown">${esc(note)}</p>`:''}<div class="sgkedit" hidden><textarea rows="2">${esc(note||'')}</textarea><div class="mbtns"><button type="button" class="btn sm primary sgksave">Save</button><button type="button" class="btn sm ghost sgkcancel">Cancel</button>${note?'<button type="button" class="btn sm ghost sgkreset">Reset</button>':''}</div></div></div>`}).join('')}</div>`}
function simSamples(m,limit=3){
  const c=m.kanji,out=[],seen=new Set();
  const add=(word,reading,meaning,ruby)=>{if(!word||seen.has(word)||out.length>=limit)return;seen.add(word);out.push({word,reading:reading||'',meaning_en:meaning||'',word_ruby:ruby||''})};
  const pushV=v=>{if(v)add(v.word,v.reading,v.meaning_en,v.word_ruby)};
  const kx=KBY[c];
  for(const w of (kx&&kx.common_words)||[])pushV(VW[w]);
  const rest=V.filter(v=>(v.kanji||[]).includes(c)&&!seen.has(v.word)).sort((a,b)=>a.word.length-b.word.length||(a.id||0)-(b.id||0));
  for(const v of rest)pushV(v);
  if(m.sample&&m.sample.word)add(m.sample.word,m.sample.reading,m.sample.meaning_en,m.sample.word_ruby);
  return out}
function rdHTMLRow(m){
  const on=m.onyomi||[],kun=m.kunyomi||[];
  const onH=on.length?onHTML(on,1):'';
  if(!kun.length)return onH;
  const kunH=kunHTML(kun.slice(0,1),1)+(kun.length>1?'<span class="rdmore">…</span>':'');
  return [onH,kunH].filter(Boolean).join(' ')}
function simWordHTML(v){
  const ja=v.word_ruby&&/<ruby>/.test(v.word_ruby)?v.word_ruby:esc(v.word);
  const rd=v.reading&&v.reading!==v.word?((v.word_ruby&&/<ruby>/.test(v.word_ruby))?`<span class="offuri exr">${esc(v.reading)}</span>`:`<span class="exr">${esc(v.reading)}</span>`):'';
  return `<li class="sgwi"><button type="button" class="sgwbtn"><span class="sgww ja">${ja}</span><span class="sgwmeta">${rd} <span class="mut">${esc(v.meaning_en)}</span></span></button></li>`}
function simDetail(id){const g=SIM.find(x=>String(x.id)===String(id));if(!g){app.innerHTML='<div class="card">Group not found.</div>';return}
  simSync();const fresh=simNewAdded(g);simClearNew(g);const done=simIsDone(g);
  const tile=g.part_display||g.shared_part||g.kanji[0],D0=simDiff(g),D={};g.members.forEach(m=>{D[m.kanji]=m.diff_by?{by:m.diff_by,gloss:m.diff_gloss}:D0[m.kanji]});
  const lab=g.shared_label&&g.shared_label!==tile?`<b>${esc(g.shared_label)}</b>`:'';
  const note=diffMark(g,D),sound=simSoundLine(g);
  app.innerHTML=`<div class="sgd">
   <div class="sgh"><span class="sgp ja">${esc(tile)}</span><div class="sgt">${lab}${g.part_meaning?`${lab?' ':''}<span class="mut">${lab?'· ':''}${esc(g.part_meaning)}</span>`:''}</div><button type="button" class="btn sm ghost sgdb${done?' on':''}" id="sgdone" aria-pressed="${done}">${done?'✓ Done':'Mark done'}</button></div>
   <div class="simprow sgprac"><div class="sseg" id="simmode" role="group" aria-label="Practice mode"><button type="button" data-m="r" class="${simMode()==='w'?'':'on'}" aria-pressed="${simMode()!=='w'}">Reading</button><button type="button" data-m="w" class="${simMode()==='w'?'on':''}" aria-pressed="${simMode()==='w'}">Writing</button></div><a class="btn sm primary simgo" id="sggo" href="#simdeck/${g.id}">Practice this group (${g.members.length})</a></div>
   <div class="sgcmp">${g.members.map(m=>{const d=D[m.kanji],part=simDiffShort(d),rd=rdHTMLRow(m);
     return `<button type="button" class="sgcell" data-k="${esc(m.kanji)}" aria-pressed="false"><span class="sgkc ja${fresh.includes(m.kanji)?' sknew':''}">${esc(m.kanji)}</span><span class="sgmean">${esc(simMean(m))}</span>${rd?`<span class="sgrd">${rd}</span>`:''}${part?`<span class="sgby"><b class="ja dp">${esc(part)}</b></span>`:''}</button>`}).join('')}</div>
   <div class="sgwords" hidden></div>
   <div class="sgmem">${simKeyHTML(g,D)}${sound?`<p class="sgx">${esc(sound)}</p>`:''}${note?`<details class="sgnote"><summary>Full note</summary><p class="sgdiff">${note}</p></details>`:''}</div>
  </div>`;
  const words=$('.sgwords');
  const paintWords=k=>{
    const m=g.members.find(x=>x.kanji===k);if(!m)return;
    const pill=KBY[m.kanji]?`<a class="dkchip sgkd" href="#kanji/${encodeURIComponent(m.kanji)}">Kanji details</a>`:'';
    words.innerHTML=`${pill?`<div class="sgwbar">${pill}</div>`:''}<ul>${simSamples(m,3).map(simWordHTML).join('')}</ul>`;
    words.hidden=false;words.dataset.k=k};
  const select=k=>{
    const on=k&&words.dataset.k===k;
    const next=on?'':k;
    app.querySelectorAll('.sgcell').forEach(c=>{const sel=c.dataset.k===next;c.classList.toggle('on',sel);c.setAttribute('aria-pressed',sel)});
    if(!next){words.hidden=true;words.innerHTML='';delete words.dataset.k;return}
    paintWords(next)};
  $('.sgcmp').onclick=e=>{const c=e.target.closest('.sgcell');if(c)select(c.dataset.k)};
  words.onclick=e=>{if(e.target.closest('a'))return;const row=e.target.closest('.sgwi');if(row)row.classList.toggle('open')};
  let key=$('.sgkey');
  const onKey=e=>{
    const row=e.target.closest('.sgkl');if(!row)return;
    const c=row.dataset.c,ed=row.querySelector('.sgkedit');
    if(e.target.closest('.sgked')){const open=ed.hidden;document.querySelectorAll('.sgkedit').forEach(x=>x.hidden=true);ed.hidden=!open;if(!ed.hidden){ed.querySelector('textarea').focus();ovOpen(()=>{ed.hidden=true})}else ovDrop();return}
    if(e.target.closest('.sgkcancel')){ed.hidden=true;ovDrop();return}
    if(e.target.closest('.sgksave')||e.target.closest('.sgkreset')){
      ovDrop();const o=store.get('mnemo',{});
      if(e.target.closest('.sgksave')){const v=row.querySelector('textarea').value.trim();if(v)o[c]=v;else delete o[c]}else delete o[c];
      store.set('mnemo',o);key.outerHTML=simKeyHTML(g,D);key=$('.sgkey');key.onclick=onKey}
  };
  key.onclick=onKey;
  const smEl=$('#simmode');if(smEl)smEl.onclick=e=>{const b=e.target.closest('button[data-m]');if(!b||b.dataset.m===simMode())return;store.set('simMode',b.dataset.m);smEl.querySelectorAll('button[data-m]').forEach(x=>{const on=x.dataset.m===b.dataset.m;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)})};
  $('#sgdone').onclick=()=>{simMark(g,!simIsDone(g));simDetail(id)}
}
/* ---------- v163 Look-alike Kanji Reading & Writing flashcard practice ----------
   Strictly separate SRS stores: n1_simSrs (Reading) & n1_simSrsW (Writing), keyed by kanji char.
   Never touches n1_simDone, n1_srs, n1_srsW, or n1_vocabStatus. */
const simMode=()=>store.get('simMode','r')==='w'?'w':'r';
const simSrsDB=()=>store.get('simSrs',{});
const simSrsWDB=()=>store.get('simSrsW',{});
function simGrade(k,g,isW){const key=isW?'simSrsW':'simSrs',db=store.get(key,{});db[k]=sched(db[k],g);store.set(key,db)}
let SIM_ALL=null;
function simAllItems(){if(!SIM_ALL){const seen=new Set(),out=[];for(const g of SIM){for(const m of (g.members||[])){if(!m.kanji||seen.has(m.kanji))continue;seen.add(m.kanji);out.push({kanji:m.kanji,m,g})}}SIM_ALL=out}return SIM_ALL}
function simKnownCount(items,isW){const db=isW?simSrsWDB():simSrsDB();let kn=0;for(const it of items){const e=db[it.kanji];if(e&&e.iv>=7)kn++}return kn}
function simOrder(items,isW,skipRested){
  const db=isW?simSrsWDB():simSrsDB(),act=[],rest=[];
  for(const it of items)(srsRested(db,{},it.kanji,null)?rest:act).push(it);
  rest.sort((a,b)=>srsLs(db,a.kanji)-srsLs(db,b.kanji));
  if(skipRested&&act.length)return shuffle(act);
  return [...shuffle(act),...rest]}
function simKdList(word,kanji){
  const out=[],seen=new Set();
  const add=c=>{if(c&&KBY[c]&&!seen.has(c)){seen.add(c);out.push(c)}};
  add(kanji);
  for(const ch of [...String(word||'')])add(ch);
  return out}
function simDiffMap(g){const D0=simDiff(g),D={};(g.members||[]).forEach(m=>{D[m.kanji]=m.diff_by?{by:m.diff_by,gloss:m.diff_gloss}:D0[m.kanji]});return D}
function simCueText(g,m,D){
  const info=simKeyInfo(m,D[m.kanji]),gloss=m.diff_gloss||simMean(m);
  let left='';
  if(info.part&&info.mean)left=`${info.part} ${info.mean}`;
  else if(info.part)left=info.part;
  else if(info.mean)left=info.mean;
  else left=m.kanji;
  return {left,gloss}}
function simTellApartHTML(g,curK,compact){
  const D=simDiffMap(g),tile=g.part_display||g.shared_part||g.kanji[0],sound=simSoundLine(g);
  const twins=(g.members||[]).map(x=>x.kanji).join(' · ');
  if(compact){
    const parts=(g.members||[]).map(mem=>{
      const {left,gloss}=simCueText(g,mem,D),isCur=mem.kanji===curK;
      const cue=left===mem.kanji||left.startsWith(mem.kanji+' ')?left.slice(mem.kanji.length).trim():'('+left+')';
      return `<li class="simtacitem${isCur?' cur':''}"><b class="ja">${esc(mem.kanji)}</b>${cue?' '+esc(cue):''}${gloss?' = '+esc(gloss):''}</li>`});
    // v166: Tell Apart twins as a bulleted list — 2 columns on normal phone widths (>=340px), 1 column under 340px or for a single twin
    return `<section class="simta compact"><div class="simtah"><span class="lbl">TELL APART</span><span class="simtatwins ja">TWINS ${esc(twins)}</span></div>${parts.length?`<ul class="ta-list${parts.length<2?' one':''}">${parts.join('')}</ul>`:''}</section>`}
  const rows=(g.members||[]).map(mem=>{
    const {left,gloss}=simCueText(g,mem,D),isCur=mem.kanji===curK,sp=mem.sample;
    const sub=sp&&sp.word?`${esc(sp.word)}${sp.reading?' ('+esc(sp.reading)+')':''}${sp.meaning_en?' · '+esc(sp.meaning_en):''}`:'';
    return `<div class="simtarow${isCur?' cur':''}"><span class="simtak ja">${esc(mem.kanji)}</span><div class="simtabody"><div class="simtal1"><b>${esc(left)}</b>${gloss?' — '+esc(gloss):''}</div>${sub?`<div class="simtal2">${sub}</div>`:''}</div></div>`}).join('');
  return `<section class="simta"><div class="simtah"><span class="lbl">TELL APART · ${esc(tile)} GROUP</span>${sound?`<span class="simtasnd">${esc(sound.toUpperCase())}</span>`:''}</div><div class="simtalist">${rows}</div></section>`}
function simDeck(gid){
  const g0=gid?SIM.find(x=>String(x.id)===String(gid)):null;
  if(gid&&!g0){app.innerHTML='<div class="card">Group not found.</div>';return}
  const WM=simMode()==='w';
  const rawItems=g0?(g0.members||[]).map(m=>({kanji:m.kanji,m,g:g0})):simAllItems();
  const data=simOrder(rawItems,WM,!g0);
  let idx=0,shown=false,busy=false,PAD=null,padKey=null;
  const kdAttr=on=>on?' data-kdw="1" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Kanji Details"':'';
  app.innerHTML=`<div class="dk" id="dk">
   <div class="dkbar simbar"><button type="button" class="dkib" id="dkx" aria-label="Close">${DKI.x}</button><b class="dkt">Look-alike Practice</b><span class="simbadge ja" id="simbadge"></span></div>
   <div class="dkpg"><button type="button" class="dknb" id="pv" aria-label="Previous">‹</button><div class="dkpb"><i id="dkbar"></i></div><span class="pos" id="cnt" aria-live="polite"></span><button type="button" class="dknb" id="nx" aria-label="Next">›</button></div>
   <div class="mtrow2"><div class="mtmode sseg" id="simmode" role="group" aria-label="Practice mode"><button type="button" data-m="r" class="${WM?'':'on'}" aria-pressed="${!WM}">Reading</button><button type="button" data-m="w" class="${WM?'on':''}" aria-pressed="${WM}">Writing</button></div>${WM?`<button type="button" class="wpadtog" id="wpadtog" aria-pressed="${padOn()}" aria-label="Writing scratchpad">${padOn()?'Pad On':'Pad Off'}</button>`:''}${WM?`<button type="button" class="wpadtog whira" id="whira" hidden aria-label="Hide the kanji and show ひらがな again">ひらがな</button>`:''}</div>
   ${WM?'<div class="dkscroll" id="dkscroll">':''}<div class="dkc" id="dc"></div>
   ${WM?`<div class="wpad" id="wpad"${padOn()?'':' hidden'}><canvas class="wpadcv" id="wpadcv" aria-label="Writing scratchpad: write the kanji here, then compare with the answer"></canvas><div class="wpadbar"><button type="button" class="wpadbtn" id="wpadundo">Undo</button><button type="button" class="wpadbtn" id="wpadclear">Clear</button></div></div>`:''}
   ${WM?'</div>':''}
   <div class="dktap" id="dktap"></div>
   <div class="grades dkg" id="dkg" role="group" aria-label="Grade this card"></div></div>`;
  const dc=$('#dc');
  function cardHTML(it){
    const {m,g}=it,sp=m.sample&&m.sample.word?m.sample:null;
    const word=sp?sp.word:m.kanji,rd=sp&&sp.reading?sp.reading:[...(m.onyomi||[]),...(m.kunyomi||[])].slice(0,2).join('・');
    const meanWord=sp&&sp.meaning_en?sp.meaning_en:simMean(m);
    const kd=simKdList(word,m.kanji),n=[...word].length;
    if(WM){
      if(!shown){
        // v164: hide ALL kanji of the word (like モリタン Writing): big reading + English meaning only
        const safeMean=mtMaskMean(meanWord,word+m.kanji,word+m.kanji);
        return `<div class="dkrow wtl" aria-hidden="true"></div><div class="dkw ja wtr simwrd" style="--n:${Math.max(1,[...rd].length)}">${esc(rd)}</div>
         ${safeMean?`<p class="wtmean simwfront">${safeMean}</p>`:''}`}
      return `<div class="dkw ja wtans"${kdAttr(kd.length)} style="--n:${n}">${esc(word)}</div>
       <p class="wtread ja">${esc(rd)}<span class="wtmean2">${esc(meanWord)}</span></p>
       ${simTellApartHTML(g,m.kanji,true)}
       ${kd.length?'<div class="dkrow dkl dkbot"><button type="button" class="dkpill" id="dkd">Kanji Details</button></div>':''}`}
    if(!shown){
      return `<div class="dkw ja"${kdAttr(kd.length)} style="--n:${n}">${esc(word)}</div>`}
    const meanLine=sp?`${esc(meanWord)} · ${esc(m.kanji)} (${esc(simMean(m))})`:esc(m.meaning_en||'');
    return `<div class="dkw ja"${kdAttr(kd.length)} style="--n:${n}">${esc(word)}</div>
     ${rd?`<p class="simrd ja">${esc(rd)}</p>`:''}
     ${meanLine?`<p class="simmean">${meanLine}</p>`:''}
     ${simTellApartHTML(g,m.kanji,false)}
     ${kd.length?'<div class="dkrow dkl dkbot"><button type="button" class="dkpill" id="dkd">Kanji Details</button></div>':''}`}
  // v164: unrevealed Writing card shows a non-spoiler "N twins" pill; otherwise the group's kanji (kept inside its column, never over the title)
  function paintBadge(it){const b=$('#simbadge');if(!b)return;const ks=it?(it.g.members||[]).map(x=>x.kanji):[];
    const hide=WM&&!shown;b.textContent=it?(hide?`${ks.length} twin${ks.length===1?'':'s'}`:ks.join(' · ')):'';
    b.classList.toggle('cnt',!!(it&&hide));b.hidden=!it}
  // v168: left-side ひらがな pill, shown only on a revealed Writing card
  function syncHira(){const b=$('#whira');if(b)b.hidden=!(WM&&shown&&data[idx])}
  function paint(){
    if(OV){const f=OV;ovDrop();f()}
    const it=data[idx],n=data.length;
    $('#cnt').textContent=n?`${idx+1} / ${n}`:'0';
    $('#dkbar').style.width=n?`${(idx+1)*100/n}%`:'0';
    paintBadge(it);
    dc.className='dkc';const fb=dc.querySelector('.swfb');if(fb)fb.remove();
    if(!it){dc.innerHTML='<p class="dkempty mut">No cards</p>';$('#dkg').innerHTML='';if($('#wpad'))$('#wpad').hidden=true;syncHira();return}
    dc.innerHTML=cardHTML(it);dc.classList.toggle('wmode',WM);syncHira();
    if(PAD){const wp=$('#wpad');if(wp)wp.hidden=!padOn()||!it;if(padKey!==it.kanji){padKey=it.kanji;PAD.clear()}requestAnimationFrame(PAD.size)}
    const st=(WM?simSrsWDB():simSrsDB())[it.kanji];
    $('#dkg').innerHTML=GBTNS.map(([g,l])=>`<button type="button" class="gbtn g${g}" data-g="${g}"><b>${l}</b><small>${ivLabel(sched(st,g).iv)}</small></button>`).join('')}
  const go=d=>{if(!data.length)return;shown=false;idx=(idx+d+data.length)%data.length;if(PAD)PAD.clear();paint()};
  const gradeNow=g=>{const it=data[idx];if(busy||!it||!g)return;busy=true;if(PAD)PAD.clear();
    simGrade(it.kanji,g,WM);if(window.__n1test)window.__n1test.lastDk=g;
    const next=()=>{busy=false;if(!document.body.contains(dc))return;go(1)};
    if(!reduced()){dc.classList.add(g===1?'out-d':g===2?'out-r':'out-l');setTimeout(next,180)}else next()};
  DKG=gradeNow;
  DKK=e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('.psheet'))return;
    if(e.key==='ArrowLeft'){go(-1)}else if(e.key==='ArrowRight'){go(1)}else if(/^[1-4]$/.test(e.key)){gradeNow(5-+e.key)}else return;e.preventDefault()};
  if(WM)PAD=wirePad();
  const reveal=()=>{if(!data[idx]||shown)return;shown=true;const y=dc.scrollTop;dc.innerHTML=cardHTML(data[idx]);dc.scrollTop=y;paintBadge(data[idx]);syncHira()};
  const hideToHira=()=>{if(!WM||!shown||!data[idx])return;shown=false;const y=dc.scrollTop;dc.innerHTML=cardHTML(data[idx]);dc.scrollTop=y;paintBadge(data[idx]);syncHira()};  // v168: back to the hiragana-only front; pad, index and SRS untouched
  {const hb=$('#whira');if(hb){hb.addEventListener('pointerdown',e=>e.stopPropagation());hb.onclick=e=>{e.stopPropagation();e.preventDefault();hideToHira()}}}
  dc.addEventListener('click',e=>{
    const dkw=e.target.closest('#dkd,[data-kdw]');
    if(dkw){e.stopPropagation();const it=data[idx];if(it){const sp=it.m.sample&&it.m.sample.word?it.m.sample.word:it.kanji;const kd=simKdList(sp,it.kanji);if(kd.length)kdSheet(kd,it.kanji)}return}});
  dc.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.hasAttribute&&e.target.hasAttribute('data-kdw')){e.preventDefault();e.target.click()}});
  const tap=$('#dktap');if(tap)tap.addEventListener('click',e=>{if(e.target.closest('button,a,input,textarea,select,label,.gbtn,#dkg'))return;if(WM&&shown){hideToHira();return}reveal()});  // v168: Writing — tapping the empty zone again hides back to hiragana
  $('#dkg').onclick=e=>{const b=e.target.closest('.gbtn');if(b)gradeNow(+b.dataset.g)};
  $('#simmode').onclick=e=>{const b=e.target.closest('button[data-m]');if(!b||b.dataset.m===simMode())return;store.set('simMode',b.dataset.m);simDeck(gid)};
  $('#dkx').onclick=goBack;$('#pv').onclick=()=>go(-1);$('#nx').onclick=()=>go(1);
  paint()}
const LEVELS=['all','N5','N4','N3','N2','N1','other'];
const lvl=x=>x.jlpt?'N'+x.jlpt:'other';
const gradeTxt=g=>g==null?'Non-jōyō':g<=6?'Grade '+g:g===8?'Jōyō (secondary)':'Jinmeiyō';
const lvBadge=x=>`<span class="lv lv-${lvl(x)}">${x.jlpt?'N'+x.jlpt:'—'}</span>`;
function levelBar(list){const cur=store.get('kanjiLevel','all');return `<div class="lvbar" id="lvb">${LEVELS.map(l=>{const n=l==='all'?list.length:list.filter(x=>lvl(x)===l).length;return `<button class="lvf${cur===l?' on':''}" data-l="${l}">${l==='all'?'All':l==='other'?'Other':l} <small>${n}</small></button>`}).join('')}</div>`}
const lvOk=x=>{const l=store.get('kanjiLevel','all');return l==='all'||lvl(x)===l};
function kanjiGrid(){
  store.set('kanjiMode','grid');const st=VS[cur]||{};
  app.innerHTML=`<div class="ph"><h1 class="pt">Kanji 漢字</h1>${seg(true)}<a class="btn sm primary stbtn" href="#study/kanji">▶ Study</a></div>
  <div class="search"><input type="search" id="s" placeholder="Search kanji, reading, meaning, word…" value="${esc(st.q||'')}"><span class="mut sm" id="cnt"></span></div>${levelBar(K)}<div class="kgrid" id="kg"></div>`;
  const kv=new Set(store.get('kanjiViewed',[]));
  const draw=()=>{const t=$('#s').value.trim().toLowerCase();const f=K.filter(x=>lvOk(x)).filter(x=>!t||[x.kanji,...x.onyomi,...x.kunyomi.map(r=>r.replace('.','')),x.meaning_en,...(x.common_words||[])].join(' ').toLowerCase().includes(t));
    $('#cnt').textContent=`${f.length} kanji`;
    $('#kg').innerHTML=f.map(x=>`<a class="ktile${kv.has(x.kanji)?' seen':''}" href="#kanji/${encodeURIComponent(x.kanji)}">${lvBadge(x)}<span class="kc">${esc(x.kanji)}</span><span class="km">${esc(x.meaning_en.split(';')[0])}</span></a>`).join('')};
  $('#lvb').querySelectorAll('.lvf').forEach(b=>b.onclick=()=>{store.set('kanjiLevel',b.dataset.l);$('#lvb').querySelectorAll('.lvf').forEach(x=>x.classList.toggle('on',x===b));draw()});
  {let tm;$('#s').oninput=()=>{clearTimeout(tm);tm=setTimeout(draw,90)}}$('#tc').onclick=()=>{store.set('kanjiMode','cards');location.hash='kanjicards'};wireSeg();draw();
}
function sampleWords(c,limit){const ws=V.filter(v=>(v.kanji||[]).includes(c));
  if(!ws.length)return '<p class="mut sm">No sample words</p>';
  const item=(v,i)=>`<div class="sw-item${limit&&i>=limit?' more':''}"><a class="sw-head" href="#vocab/${encodeURIComponent(v.word)}"><b class="sw-w">${F(v,'word')}</b>${RD(v,"sw-r")}<span class="sw-m">${esc(v.meaning_en)}</span><span class="wa">›</span></a>
    ${v.example_ja?`<div class="sw-ex"><div class="ja" data-exw="${v.id}">${F(v,'example_ja')}</div><div class="mut sm">${esc(v.example_en)}</div></div>`:''}</div>`;
  return `<div class="swlist${limit&&ws.length>limit?' collapsed':''}"><span class="lbl">Sample words (${ws.length})</span>${ws.map(item).join('')}${limit&&ws.length>limit?`<button class="btn sm ghost showall" type="button">Show all (${ws.length})</button>`:''}</div>`}
function wireSamples(root){root.querySelectorAll('.showall').forEach(b=>{b.onclick=e=>{e.stopPropagation();b.closest('.swlist').classList.remove('collapsed');b.remove()};b.onpointerdown=e=>e.stopPropagation()})}
function kanjiDetail(c){
  const x=K.find(k=>k.kanji===c);if(!x){app.innerHTML='<div class="card">Kanji not found.</div>';return}
  markKanji(c);const words=V.filter(v=>(v.kanji||[]).includes(c));
  app.innerHTML=`<div class="card kb">${kHead(x)}${kStats(x)}${kExtra(x)}</div>
   <div class="card">${sampleWords(c,0)}</div>${simOf(c).length?`<h2 class="sec-t">Look-alike kanji 似ている漢字</h2>${simOf(c).map(g=>simCard(g,true,c)).join('')}`:''}`;
  wireSim(app);
}

/* ---------- Flashcard deck (words & kanji) ---------- */
/* v132: slim bar (✕ · N1 WORD · search / note / save · progress), big word, tap-to-reveal reading + meaning boxes,
   SAMPLE SENTENCE card (あ furigana toggle, 🔊, tap-to-reveal English), Kanji Details sheet, grades Easy–Good–Hard–Again.
   Grades and swipes reuse the Study screen's (← Good, → Hard, ↑↓ Again, quick-flick thresholds) so the SRS data stays compatible. */
const DKI={
 x:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
 s:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
 e:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M14 8l3 3"/></svg>',
 b:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/></svg>',
 sh:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h4v4M4 20 20 4M20 16v4h-4M4 4l5 5M15 15l5 5"/></svg>',
 eye:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>'};
let DKG=null,DKK=null,DKRV=null;
// v155: swipe down (>60px) on a bottom sheet closes it: from the drag handle / header, or from anywhere when the sheet is scrolled to the top
function swipeDownClose(panel,close,heads){let y0=null,x0=0,ok=false,dy=0,wid=false;
  panel.addEventListener('touchstart',e=>{if(e.touches.length!==1){y0=null;return}const t=e.touches[0];y0=t.clientY;x0=t.clientX;dy=0;wid=panel.classList.contains('wsheet');
    const onHead=!!(e.target.closest&&e.target.closest(heads));ok=onHead||panel.scrollTop<=0;panel.style.transition=''},{passive:true});
  panel.addEventListener('touchmove',e=>{if(y0==null||!ok)return;const t=e.touches[0];dy=t.clientY-y0;const dx=t.clientX-x0;
    if(dy>0&&Math.abs(dy)>Math.abs(dx)&&panel.scrollTop<=0){panel.style.transform=(wid?'translate(-50%,':'translateY(')+dy+'px)';if(e.cancelable)e.preventDefault()}else if(dy<0){panel.style.transform=''}},{passive:false});
  const end=()=>{if(y0==null)return;const d=dy,go=ok&&d>60;y0=null;panel.style.transition='transform .18s ease';panel.style.transform='';
    if(go){panel.style.transform=(wid?'translate(-50%,':'translateY(')+'100%)';setTimeout(()=>{panel.style.transition='';panel.style.transform='';close()},160)}else setTimeout(()=>{panel.style.transition=''},200)};
  panel.addEventListener('touchend',end,{passive:true});panel.addEventListener('touchcancel',()=>{y0=null;panel.style.transform=''},{passive:true})}  // v155: DKRV saves the deck card's reveal state (Search → Back returns to the same revealed card)
// sample sentence for a word: the linked workbook question's sentence when it contains the word (it has real audio), else the word's own example (read aloud by the device voice)
function dkSample(v){if(!v)return null;
  for(const i of v.source_question_ids||[]){const q=QBY[i];if(q&&q.audio&&q.complete_sentence&&q.complete_sentence.includes(v.word)){
    const hr=String(q.answer_word)===v.word&&q.complete_sentence_hl&&q.complete_sentence_hl_ruby;
    return {html:hr?`${hr[0]}<mark class="hl">${hr[1]}</mark>${hr[2]}`:F(q,'complete_sentence'),en:q.complete_sentence_en||'',text:q.complete_sentence,audio:q.audio,ruby:hr?q.complete_sentence_hl_ruby.join(''):q.complete_sentence_ruby}}}
  return v.example_ja?{html:F(v,'example_ja'),en:v.example_en||'',text:v.example_ja,audio:'',exw:String(v.id),ruby:v.example_ja_ruby}:null}
// Kanji Details: the kanji info (look-alikes, stroke order, readings) in a sheet;  /* v153: Memory Story removed */ Back closes it (one step)
function kdSheet(list,start){if(!list.length)return;let c=start&&list.includes(start)?start:list[0];
  const el=document.createElement('div');el.className='psheet kdsheet';el.setAttribute('role','dialog');el.setAttribute('aria-label','Kanji details');
  const paint=()=>{const x=KBY[c];markKanji(c);
    el.innerHTML=`<div class="psbg"></div><div class="pspanel kdp"><div class="shgrab" aria-hidden="true"></div><div class="psh"><button type="button" class="hb icon psx" aria-label="Close">✕</button>${list.length>1?`<div class="kdtabs">${list.map(k=>`<button type="button" class="kdtab ja${k===c?' on':''}" data-c="${esc(k)}">${esc(k)}</button>`).join('')}</div>`:'<b>Kanji Details</b>'}</div>
     <div class="kb">${kHead(x)}${kStats(x)}${kExtra(x)}</div></div>`};
  paint();document.body.appendChild(el);const raw=()=>el.remove(),close=()=>{raw();ovDrop()};ovOpen(raw);const sw=()=>swipeDownClose(el.querySelector('.pspanel'),close,'.shgrab,.psh');sw();
  el.addEventListener('click',e=>{if(e.target.closest('.psbg,.psx')){close();return}const t=e.target.closest('.kdtab');if(t&&t.dataset.c!==c){c=t.dataset.c;paint();sw()}})}
  // v155: re-wire swipe after a tab re-paint
function dkNote(key,done){const cur0=store.get('srsNote',{})[key]||'';
  const el=document.createElement('div');el.className='psheet dkns';el.setAttribute('role','dialog');el.setAttribute('aria-label','My note');
  el.innerHTML=`<div class="psbg"></div><div class="pspanel"><div class="shgrab" aria-hidden="true"></div><div class="psh"><button type="button" class="hb icon psx" aria-label="Close">✕</button><b>My note</b></div>
   <textarea class="dknt" rows="4" placeholder="Write your own hint…">${esc(cur0)}</textarea><div class="mbtns"><button type="button" class="btn sm primary" data-a="s">Save</button><button type="button" class="btn sm ghost" data-a="c">Cancel</button>${cur0?'<button type="button" class="btn sm ghost" data-a="d">Delete</button>':''}</div></div>`;
  document.body.appendChild(el);const raw=()=>el.remove(),close=()=>{raw();ovDrop()};ovOpen(raw);swipeDownClose(el.querySelector('.pspanel'),close,'.shgrab,.psh');
  el.addEventListener('click',e=>{if(e.target.closest('.psbg,.psx')){close();return}const b=e.target.closest('[data-a]');if(!b)return;
    if(b.dataset.a!=='c'){const n=store.get('srsNote',{}),t=b.dataset.a==='s'?el.querySelector('textarea').value.trim():'';if(t)n[key]=t;else delete n[key];store.set('srsNote',n)}
    close();done()})}
/* ---------- v151 モリタン Writing practice (reverse card: reading -> write the kanji on paper) ----------
   Mode switch Reading | Writing in the モリタン decks (n1_moriMode). Writing uses its own SRS store n1_srsW and its own
   Day bookmark n1_moriPosW, so Reading progress (n1_srs, Day-row counts, n1_moriPos) is untouched. Kana-only words are skipped.
   The front shows the reading, the meaning and the sample sentence with the target word turned into its reading (mtWriteSent);
   the target word's kanji never appear before reveal. */
const mtHasK=w=>/[\u3400-\u9fff\uf900-\ufaff々〆]/.test(w||'');
const mtEsc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mtTok(ruby,text){const out=[];if(!ruby){if(text)out.push({t:'x',s:text});return out}
  const re=/<ruby>(?:<rb>)?([\s\S]*?)(?:<\/rb>)?<rt>([\s\S]*?)<\/rt><\/ruby>/g;let p=0,m;
  const plain=s=>s.replace(/<[^>]+>/g,'');
  while((m=re.exec(ruby))){if(m.index>p){const s=plain(ruby.slice(p,m.index));if(s)out.push({t:'x',s})}out.push({t:'r',s:plain(m[1]),r:plain(m[2])});p=re.lastIndex}
  if(p<ruby.length){const s=plain(ruby.slice(p));if(s)out.push({t:'x',s})}
  if(text&&out.map(t=>t.s).join('')!==text)return [{t:'x',s:text}];
  return out}
function mtChars(T){const C=[];T.forEach((t,ti)=>{[...t.s].forEach((c,k)=>C.push({c,ti,k,t:t.t}))});return C}
// core = headword minus leading お/ご, trailing な/の, trailing する-type る and trailing okurigana. read = the core's reading from the headword reading.
function mtCore(word,ruby,reading){const T=mtTok(ruby,word);let W=mtChars(T).map(x=>Object.assign({},x));
  let lead='';
  if(W.length>1&&/[おご]/.test(W[0].c)){lead=W[0].c;W.shift()}
  if(W.length>1&&/[なの]/.test(W[W.length-1].c)&&W.some(x=>mtHasK(x.c)))W.pop();
  let suru='';const s=W.map(x=>x.c).join(''),mm=/(する|いたす|できる|なさる)$/.exec(s);
  if(mm&&W.length>mm[1].length&&W.some(x=>mtHasK(x.c))){W=W.slice(0,W.length-mm[1].length);suru=mm[1]}
  let oku=suru;
  while(W.length>1&&W[W.length-1].t==='x'&&/[ぁ-んァ-ヶー]/.test(W[W.length-1].c)&&W.slice(0,-1).some(x=>mtHasK(x.c))){oku=W[W.length-1].c+oku;W.pop()}
  const core=W.map(x=>x.c);
  let r=(reading||'').split('/')[0].trim();
  if(lead&&r[0]===lead)r=r.slice(1);
  if(oku&&r.endsWith(oku))r=r.slice(0,-oku.length);
  return {core,read:r}}
function mtVariants(v){if(!/\//.test(v.word))return [{w:v.word,ruby:v.word_ruby,r:v.reading}];
  const ws=v.word.split('/').map(s=>s.trim()),rs=(v.reading||'').split('/');return ws.map((w,i)=>({w,ruby:null,r:(rs[i]||rs[0]||'').trim()}))}
function mtFindAll(C,pat){const res=[];if(!pat.length)return res;
  for(let i=0;i+pat.length<=C.length;i++){let ok=true;for(let j=0;j<pat.length;j++)if(C[i+j].c!==pat[j]){ok=false;break}
    if(ok){res.push([i,i+pat.length]);i+=pat.length-1}}
  return res}
const mtW=(s,cls)=>'<span class="'+cls+'">'+mtEsc(s)+'</span>';
function mtPiece(t){if(t.t!=='r')return mtEsc(t.s);return '<ruby><rb>'+mtEsc(t.s)+'</rb><rt>'+mtEsc(t.r)+'</rt></ruby>'}
// core reading with inner kana kept as plain text (長い目で見る -> なが + い + め + で + み)
function mtCoreHTML(CI){const cs=CI.core,r=CI.read;let out='',pos=0,run='';
  const flush=()=>{if(run){out+=mtW(run,'wtw');run=''}};
  for(let i=0;i<cs.length;i++){const c=cs[i];
    if(!mtHasK(c)){const j=r.indexOf(c,pos);if(j<0)return mtW(r,'wtw');run+=r.slice(pos,j);flush();out+=mtEsc(c);pos=j+1}}
  run+=r.slice(pos);flush();return out}
function mtWriteSent(text,ruby,v,form){const T=mtTok(ruby,text);if(!T.length)return null;const C=mtChars(T);
  const vars=mtVariants(v);let spans=[],CI=null;
  for(const vr of vars){const c=mtCore(vr.w,vr.ruby,vr.r);if(!c.core.some(mtHasK))continue;const f=mtFindAll(C,c.core);if(f.length){spans=f;CI=c;break}}
  const disp=form||v.word;
  const tk=new Set([...disp,...v.word].filter(ch=>mtHasK(ch)&&ch!=='々'));
  const mark=new Array(C.length).fill(0);spans.forEach(([a,b])=>{for(let i=a;i<b;i++)mark[i]=mtHasK(C[i].c)?1:3});
  let masked=0;C.forEach((x,i)=>{if(!mark[i]&&tk.has(x.c)){mark[i]=2;masked++}});
  if(!spans.length&&!masked){if(!C.some(x=>tk.has(x.c)))return {html:T.map(mtPiece).join(''),mode:'kana'};return null}
  const coreR=CI?CI.read:'';
  const tStart=[];{let c=0;T.forEach(t=>{tStart.push(c);c+=[...t.s].length})}
  const spanInfo=spans.map(([a,b])=>{const ta=C[a].ti,tb=C[b-1].ti;let exact=true;
    for(let i=tStart[ta];i<tStart[tb]+[...T[tb].s].length;i++)if(mark[i]!==1&&mark[i]!==3)exact=false;
    return {a,b,ta,tb,exact}});
  const done=new Set();let o='';
  for(let ti=0;ti<T.length;ti++){const t=T[ti],n=[...t.s].length,st=tStart[ti];
    const sp=spanInfo.find(s=>ti>=s.ta&&ti<=s.tb);
    if(sp&&sp.exact&&coreR){if(!done.has(sp)){done.add(sp);o+=mtCoreHTML(CI)}continue}
    const cs=[];for(let k=0;k<n;k++)cs.push(mark[st+k]);
    if(cs.every(c=>c===0)){o+=mtPiece(t);continue}
    if(cs.some(c=>c===1)&&t.t==='r'&&cs.some(c=>c===0)){o+=mtW(t.r,'wtw');continue}  // target inside a compound ruby (対策): show the compound reading
    if(cs.every(c=>c===1||c===3)){o+=t.t==='r'?mtW(t.r,'wtw'):mtHasK(t.s)?mtW(coreR,'wtw'):mtEsc(t.s);continue}
    if(cs.some(c=>c===2)&&t.t==='r'){o+=(cs.some(c=>c===1)?'<span class="wtw">':'')+mtEsc(t.r)+(cs.some(c=>c===1)?'</span>':'');continue}
    [...t.s].forEach((ch,k)=>{o+=cs[k]===2?'<span class="wtm">◯</span>':mtEsc(ch)})}
  return {html:o,masked,n:spans.length}}
const mtWritable=x=>!!x&&hasKanji(x.word);
const moriMode=()=>store.get('moriMode','r')==='w'?'w':'r';
const srsWDB=()=>store.get('srsW',{});
function cardGradeW(key,g){const db=srsWDB();db[key]=sched(db[key],g);store.set('srsW',db)}
const moriPosW=d=>{const o=store.get('moriPosW',{});return (o.days&&o.days[d])||null};
function moriSaveW(d,i,id){const o=store.get('moriPosW',{});o.days=o.days||{};o.days[d]={i,id};o.last=d;o.t=Date.now();store.set('moriPosW',o)}  // v155: o.last = last Writing Day (Home Resume)
function dkOrderW(src){const db=srsWDB(),a=[],b=[];for(const x of src)(srsRested(db,{},'w'+x.id,null)?b:a).push(x);
  b.sort((p,q)=>srsLs(db,'w'+p.id)-srsLs(db,'w'+q.id));return [...shuffle(a),...b]}
const mtMaskMean=(m,a,b)=>{const tk=new Set([...a,...b].filter(mtHasK));return [...String(m||'')].map(c=>tk.has(c)?'◯':esc(c)).join('')};
const mtKata=s=>String(s||'').replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
let MTKEEP=null;  // {k,mode,rnd} kept across a Reading/Writing switch (same history entry)
/* ---------- v158 モリタン Writing scratchpad (self-check freehand pad, ON by default) ----------
   Raw localStorage 'n1_writePad': '0' = off, anything else / unset = on. */
const padOn=()=>{try{return localStorage.getItem('n1_writePad')!=='0'}catch(e){return true}};
function wirePad(){
  const wrap=$('#wpad'),cv=$('#wpadcv');if(!wrap||!cv)return null;
  const ctx=cv.getContext('2d');let strokes=[],curS=null,pid=null,W=0,H=0;
  const ink=()=>getComputedStyle(document.documentElement).getPropertyValue('--ink').trim()||'#222';
  function draw(){const dpr=window.devicePixelRatio||1;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    ctx.strokeStyle=ink();ctx.lineWidth=Math.max(3,Math.min(5,W/90));ctx.lineCap='round';ctx.lineJoin='round';
    for(const st of strokes){if(!st.length)continue;ctx.beginPath();ctx.moveTo(st[0][0],st[0][1]);
      if(st.length===1)ctx.lineTo(st[0][0]+.01,st[0][1]);
      for(let i=1;i<st.length;i++){const a=st[i-1],b=st[i];ctx.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}
      if(st.length>1)ctx.lineTo(st[st.length-1][0],st[st.length-1][1]);
      ctx.stroke()}cv.dataset.strokes=strokes.length}
  function size(){if(wrap.hidden)return;const r=cv.getBoundingClientRect();if(!r.width||!r.height)return;const dpr=window.devicePixelRatio||1;
    const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);const oW=W,oH=H;W=r.width;H=r.height;if(oW&&oH&&(Math.abs(oW-W)>1||Math.abs(oH-H)>1)){const sx=W/oW,sy=H/oH;for(const st of strokes)for(const q of st){q[0]*=sx;q[1]*=sy}}if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}cv.dataset.strokes=strokes.length;draw()}
  const pt=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  const stop=e=>{e.stopPropagation();if(e.cancelable)e.preventDefault()};
  cv.addEventListener('pointerdown',e=>{stop(e);if(pid!=null)return;if(e.pointerType==='mouse'&&e.button!==0)return;pid=e.pointerId;
    try{cv.setPointerCapture(pid)}catch(x){}
    curS=[pt(e)];strokes.push(curS);draw()});
  cv.addEventListener('pointermove',e=>{if(pid==null||e.pointerId!==pid)return;stop(e);
    const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];for(const q of (evs.length?evs:[e]))curS.push(pt(q));draw()});
  const end=e=>{if(pid==null||e.pointerId!==pid)return;stop(e);pid=null;curS=null};
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);cv.addEventListener('lostpointercapture',end);
  ['touchstart','touchmove','touchend','mousedown','click','contextmenu'].forEach(t=>cv.addEventListener(t,stop,{passive:false}));
  const btn=(sel,fn)=>{const b=$(sel);if(!b)return;b.addEventListener('pointerdown',e=>e.stopPropagation());b.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
    b.onclick=e=>{e.stopPropagation();e.preventDefault();fn()}};
  btn('#wpadundo',()=>{if(strokes.length){strokes.pop();draw()}});
  btn('#wpadclear',()=>{strokes=[];draw()});
  const tog=$('#wpadtog');
  if(tog){tog.addEventListener('pointerdown',e=>e.stopPropagation());
    tog.onclick=e=>{e.stopPropagation();e.preventDefault();const on=!padOn();try{localStorage.setItem('n1_writePad',on?'1':'0')}catch(x){}
      wrap.hidden=!on;tog.textContent=on?'Pad On':'Pad Off';tog.setAttribute('aria-pressed',on);if(on)requestAnimationFrame(size)}}
  if(window.ResizeObserver){const ro=new ResizeObserver(()=>size());ro.observe(cv)}
  window.addEventListener('resize',size);
  requestAnimationFrame(size);
  return {clear(){strokes=[];pid=null;curS=null;draw()},size,count:()=>strokes.length}}

function deck(kind,focus,mt){
  const isV=kind==='vocab',WM=!!mt&&moriMode()==='w',src0=mt?mt.list:isV?V:K,src=WM?src0.filter(mtWritable):src0,okey=mt?(mt.d?'mt'+mt.d:'mtR')+(WM?'w':''):kind,dkk=NAV.k,ent=DECKS[dkk]&&DECKS[dkk].kind===okey?DECKS[dkk]:null;
  const keep=mt&&MTKEEP&&MTKEEP.k===dkk?MTKEEP:null;MTKEEP=null;
  const kOf=x=>isV?'w'+x.id:'k'+x.kanji,poolNow=()=>{if(WM){const db=srsWDB();return src.filter(x=>!srsRested(db,{},kOf(x),null))}const db=srsDB(),st=store.get('vocabStatus',{});return src.filter(x=>!srsRested(db,st,kOf(x),isV?x.id:null))};
  let caught=false,rev=false;
  if(ent){const o=ent.o.map(i=>src[i]).filter(Boolean);if(mt||o.length===src.length)ORDER[okey]=o;if(mt){caught=!!ent.caught;rev=!!ent.rev}}
  else if(mt){const a=poolNow();ORDER[okey]=mt.d||WM?a:shuffle(a);caught=!a.length}
  if(!ORDER[okey])ORDER[okey]=WM?dkOrderW(src):dkOrder(src,isV);let data=ORDER[okey];const mtBm=mt&&mt.d&&!ent?(WM?moriPosW(mt.d):moriPos(mt.d)):null,savedIdx=ent?ent.idx:mtBm?null:VS[cur]&&VS[cur].idx;
  const pos=new Map(src.map((x,i)=>[x,i])),saveOrd=()=>{DECKS[dkk]={kind:okey,o:data.map(x=>pos.get(x)),idx:(DECKS[dkk]||{}).idx||0,bm:(DECKS[dkk]||{}).bm,rnd:!!rnd,caught:!!caught,rev:!!rev};const ks=Object.keys(DECKS);if(ks.length>30)delete DECKS[ks[0]]};
  let filt=data,idx=0,rnd=!!(mt&&(mt.d||WM)&&ent&&ent.rnd),mtLive=false,onlyUnknown=isV&&store.get('wordsFilter',false),bmOnly=!!(ent&&ent.bm),busy=false,openAll=false,rvKey='';
  if(keep&&!ent){rnd=!!keep.rnd&&!!mt.d||!!(keep.rnd&&WM);if(rnd){const a=poolNow();data=ORDER[okey]=shuffle(a.length?a:src);caught=false}}
  if(!ent||(!mt&&ent.o.length!==src.length))saveOrd();
  const keyOf=kOf,rv={r:0,m:0,on:0,kun:0,e:0,fu:0,wen:0};  // v161: wen = Writing sample EN & Key words expanded
  let rvPend=ent&&ent.rv&&ent.rv.key?ent.rv:null;  // v155: same history entry (e.g. back from Search): keep the reveal state (applied when that card is shown)
  app.innerHTML=`<div class="dk" id="dk">
   <div class="dkbar"><button type="button" class="dkib" id="dkx" aria-label="Close">${DKI.x}</button><b class="dkt">${mt?(mt.d?'モリタン DAY '+mt.d:'モリタン RANDOM'):'N1 '+(isV?'WORD':'KANJI')}</b>
    <span class="dki">${mt&&mt.d?`<a class="dkq" href="#mq/${mt.d}">Quiz</a><button type="button" class="dkib dkrnd${rnd?' act':''}" id="dkrnd" aria-pressed="${rnd}" aria-label="${rnd?'Random order · tap for book order':'Book order · tap for random'}">${DKI.sh}</button>`:''}<button type="button" class="dkib" id="dks" aria-label="Search and filters" aria-expanded="false">${DKI.s}</button><button type="button" class="dkib" id="dke" aria-label="My note">${DKI.e}</button><button type="button" class="dkib" id="dkb" aria-label="Save card" aria-pressed="false">${DKI.b}</button></span></div>
   <div class="dkpg"><button type="button" class="dknb" id="pv" aria-label="Previous">‹</button><div class="dkpb"><i id="dkbar"></i></div><span class="pos" id="cnt" aria-live="polite"></span><button type="button" class="dknb" id="nx" aria-label="Next">›</button></div>
   <div class="dktools" id="dkt" hidden>
    <div class="search"><input type="search" id="s" placeholder="Search ${isV?'words':'kanji'}…" aria-label="Search ${isV?'word, reading, romaji, meaning':'kanji, reading, meaning'}"></div>
    ${isV?'':levelBar(K)}
    <div class="dkchips">${isV?`<button type="button" class="dkchip${onlyUnknown?' on':''}" id="ou" aria-pressed="${onlyUnknown}">Not known</button>`:''}<button type="button" class="dkchip${bmOnly?' on':''}" id="bmf" aria-pressed="${bmOnly}">Saved</button><button type="button" class="dkchip" id="sh">Shuffle</button><a class="dkchip pri" href="#study/${isV?'words':'kanji'}">▶ Study</a></div>
    ${isV?'':seg(false)}<p class="cprog" id="cpg"></p></div>
   ${mt?`<div class="mtrow2"><div class="mtmode sseg" id="mtmode" role="group" aria-label="Practice mode"><button type="button" data-m="r" class="${WM?'':'on'}" aria-pressed="${!WM}">Reading</button><button type="button" data-m="w" class="${WM?'on':''}" aria-pressed="${WM}">Writing</button></div>${WM?`<button type="button" class="wpadtog" id="wpadtog" aria-pressed="${padOn()}" aria-label="Writing scratchpad">${padOn()?'Pad On':'Pad Off'}</button>`:''}${WM?`<button type="button" class="wpadtog whira" id="whira" hidden aria-label="Hide the kanji and show ひらがな again">ひらがな</button>`:''}</div>`:''}
   ${WM?'<div class="dkscroll" id="dkscroll">':''}<div class="dkc" id="dc"></div>
   ${WM?`<div class="wpad" id="wpad"${padOn()?'':' hidden'}><canvas class="wpadcv" id="wpadcv" aria-label="Writing scratchpad: write the word here, then compare with the answer"></canvas><div class="wpadbar"><button type="button" class="wpadbtn" id="wpadundo">Undo</button><button type="button" class="wpadbtn" id="wpadclear">Clear</button></div></div>`:''}
   ${WM?'</div>':''}
   <div class="dktap" id="dktap"></div>
   <div class="grades dkg" id="dkg" role="group" aria-label="Grade this card"></div></div>`;
  const match=(x,t)=>!t||(isV?[x.word,x.reading,x.romaji,x.meaning_en]:[x.kanji,...x.onyomi,...x.kunyomi,x.meaning_en,...(x.common_words||[])]).join(' ').toLowerCase().includes(t);
  const vs=()=>store.get('vocabStatus',{}),dc=$('#dc');
  function apply(){const t=$('#s').value.trim().toLowerCase(),st=vs(),bm=store.get('bm',{});
    filt=data.filter(x=>(isV||lvOk(x))&&match(x,t)&&(!onlyUnknown||st[x.id]!=='know')&&(!bmOnly||bm[keyOf(x)]));idx=Math.min(idx,Math.max(0,filt.length-1));render()}
  const vsKey=cur;
  const boxH=(b,label,val,cls='')=>`<div class="tbox${rv[b]?' open':''}${cls?' '+cls:''}" role="button" tabindex="0" data-b="${b}" aria-expanded="${!!rv[b]}"><span class="tbl">${b==='e'?'':DKI.eye}<span>${label}</span></span><span class="tbv">${val}</span></div>`;
const kdAttr=on=>on?' data-kdw="1" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Kanji Details"':'';  // v157: tap the main word to open Kanji Details
  function wCardHTML(x){const s=dkSample(x),key=keyOf(x),note=store.get('srsNote',{})[key]||'',form=mt&&mt.form[x.id],word=form||x.word,shown=!!rv.w;
    const rd=mtKata(x.reading),say=`<button type="button" class="say spk dksay" data-v120="1" data-t="${esc(hasKanji(x.word)?x.reading:x.word)}" aria-label="Listen">${SPK_ICON}</button>`;
    const head=`<div class="sxh"><span class="lbl">SAMPLE SENTENCE</span><span class="sxb"><button type="button" class="sxfu${rv.fu?' on':''}" id="dkfu" aria-pressed="${!!rv.fu}" aria-label="Furigana">あ</button><button type="button" class="say spk" data-v120="1" data-t="${esc(s?s.text:'')}"${s&&s.audio?` data-a="${esc(s.audio)}"`:''} aria-label="Listen">${SPK_ICON}</button></span></div>`;
    if(!shown){let sent='';
      if(s){const R=mtWriteSent(s.text,s.ruby,x,form);const tk=[...new Set([...word,...x.word].filter(mtHasK))];sent=R?R.html:esc(s.text).split('').map(c=>tk.includes(c)?'<span class="wtm">◯</span>':esc(c)).join('')}
      return `<div class="dkrow wtl" aria-hidden="true" data-hw="${esc(word)}"></div>
     <div class="dkw ja wtr" style="--n:${[...rd].length}">${esc(rd)}</div><div class="dkspk">${say}</div>
     <p class="wtmean">${mtMaskMean(x.meaning_en,word,x.word)}</p>
     ${s?`<section class="sxs wts${rv.fu?' fu':''}">${head}<p class="sxj ja">${sent}</p></section>`:''}`}
    const kan=kOfW(x),n=[...word].length;
    return `<div class="dkw ja wtans"${kdAttr(kan.length)} style="--n:${n}">${esc(word)}</div>
     <p class="wtread ja">${esc(rd)}<span class="wtmean2">${esc(x.meaning_en)}</span></p><div class="dkspk">${say}</div>
     ${s?`<section class="sxs${rv.fu?' fu':''}${s.en&&!rv.wen?' wenc':''}">${s.en?head.replace('<span class="sxb">',`<span class="sxb"><button type="button" class="wentog${rv.wen?' on':''}" id="wentog" aria-expanded="${!!rv.wen}" aria-label="English translation and key words">EN &amp; 🗝️</button>`):head}
      <p class="sxj ja"${s.exw?' data-exw="'+s.exw+'"':''}>${s.html}</p>${s.en?boxH('e','Tap to reveal',esc(s.en),'sm')+kwSlot(s.text,x.word):''}</section>`:''}
     ${kan.length?'<div class="dkrow dkl dkbot"><button type="button" class="dkpill" id="dkd">Kanji Details</button></div>':''}${note?`<p class="dknote">${esc(note)}</p>`:''}`}
  function cardHTML(x){const kan=isV?kOfW(x):[x.kanji],s=dkSample(isV?x:sampleV(x.kanji)),key=keyOf(x),note=store.get('srsNote',{})[key]||'';
    const word=isV?(mt&&mt.form[x.id]||x.word):x.kanji,n=[...word].length;
    const say=isV?`<button type="button" class="say spk dksay" data-v120="1" data-t="${esc(hasKanji(x.word)?x.reading:x.word)}" aria-label="Listen">${SPK_ICON}</button>`:`<button type="button" class="klisten spk dksay" data-k="${esc(x.kanji)}" aria-label="Listen to readings">${SPK_ICON}</button>`;
    const boxes=isV?(hasKanji(x.word)?boxH('r','Tap for reading',`<span class="ja">${esc(x.reading)}</span>`):'')+boxH('m','Tap for meaning',esc(x.meaning_en))
      :(x.onyomi.length&&x.kunyomi.length?`<div class="dkpair">${boxH('on','Tap for 音読み',`<small class="dkl">音読み</small>${onHTML(x.onyomi)}`)}${boxH('kun','Tap for 訓読み',`<small class="dkl">訓読み</small>${kunHTML(x.kunyomi)}`)}</div>`
        :x.onyomi.length?boxH('on','Tap for 音読み',`<small class="dkl">音読み</small>${onHTML(x.onyomi)}`):x.kunyomi.length?boxH('kun','Tap for 訓読み',`<small class="dkl">訓読み</small>${kunHTML(x.kunyomi)}`):'')+boxH('m','Tap for meaning',esc(x.meaning_en));
    return `<div class="dkw ja${isV?'':' k'}"${kdAttr(kan.length)} style="--n:${n}">${esc(word)}</div><div class="dkspk">${say}</div>
     <div class="dkboxes">${boxes}</div>
     ${s?`<section class="sxs${rv.fu?' fu':''}"><div class="sxh"><span class="lbl">SAMPLE SENTENCE</span><span class="sxb"><button type="button" class="sxfu${rv.fu?' on':''}" id="dkfu" aria-pressed="${!!rv.fu}" aria-label="Furigana">あ</button><button type="button" class="say spk" data-v120="1" data-t="${esc(s.text)}"${s.audio?` data-a="${esc(s.audio)}"`:''} aria-label="Listen">${SPK_ICON}</button></span></div>
      <p class="sxj ja"${s.exw?' data-exw="'+s.exw+'"':''}>${s.html}</p>${s.en?boxH('e','Tap to reveal',esc(s.en),'sm')+kwSlot(s.text,isV?x.word:''):''}</section>`:''}
     ${kan.length?'<div class="dkrow dkl dkbot"><button type="button" class="dkpill" id="dkd">Kanji Details</button></div>':''}${note?`<p class="dknote">${esc(note)}</p>`:''}`}
  function render(){
    if(OV){const f=OV;ovDrop();f()}  // v52: card re-render removes an open sheet/popover, so drop its history step too
    VS[vsKey]=Object.assign(VS[vsKey]||{},{idx});if(DECKS[dkk])DECKS[dkk].idx=idx;
    const x=filt[idx],n=filt.length,tools=$('#dkt');
    if(mtLive&&mt&&mt.d&&!rnd&&!rev&&!caught&&x&&filt.length===data.length)(WM?moriSaveW:moriSave)(mt.d,pos.get(x),x.id);
    $('#cnt').textContent=n?`${idx+1} / ${n}`:'0';$('#dkbar').style.width=n?`${(idx+1)*100/n}%`:'0';
    $('#cpg').innerHTML=cardProg(filt,isV,!isV&&store.get('kanjiLevel','all'));
    $('#dks').classList.toggle('act',!!($('#s').value.trim()||onlyUnknown||bmOnly||(!isV&&store.get('kanjiLevel','all')!=='all')));
    dc.className='dkc';const fb=dc.querySelector('.swfb');if(fb)fb.remove();
    if(!x){if(WM&&!src.length){dc.innerHTML=`<div class="mtcu" id="mtnow"><b>No kanji words</b><span>${mt.d?'Day '+mt.d:'モリタン'} has no words with kanji to write.</span></div>`;$('#dkg').innerHTML='';$('#dkb').setAttribute('aria-pressed','false');if($('#wpad'))$('#wpad').hidden=true;syncHira();return}
    dc.innerHTML=caught&&!data.length?`<div class="mtcu"><b>All caught up</b><span>${mt.d?'Day '+mt.d:'モリタン'}</span><button type="button" class="btn primary" id="mtrev">Review anyway</button></div>`:'<p class="dkempty mut">No cards</p>';const rb=$('#mtrev');if(rb)rb.onclick=reviewAnyway;$('#dkg').innerHTML='';$('#dkb').setAttribute('aria-pressed','false');if($('#wpad'))$('#wpad').hidden=true;syncHira();return}
    const key=keyOf(x);if(rvKey!==key){rvKey=key;rv.r=rv.m=rv.on=rv.kun=rv.e=openAll?1:0;rv.fu=0;rv.w=0;rv.wen=0;if(rvPend&&rvPend.key===key){Object.assign(rv,rvPend.rv||{});rvPend=null;rv.wen=0}}
    DKRV=()=>{if(DECKS[dkk]&&document.body.contains(dc))DECKS[dkk].rv={key:rvKey,rv:{...rv}}};DKRV();
    dc.innerHTML=WM?wCardHTML(x):cardHTML(x);dc.classList.toggle('wmode',WM);syncHira();
    if(PAD){const wp=$('#wpad');if(wp)wp.hidden=!padOn()||!x;if(padKey!==key){padKey=key;PAD.clear()}requestAnimationFrame(PAD.size)}  // v158
    const st=(WM?srsWDB():srsDB())[key],bm=!!store.get('bm',{})[key],note=!!store.get('srsNote',{})[key];
    $('#dkb').setAttribute('aria-pressed',bm);$('#dkb').setAttribute('aria-label',bm?'Saved · tap to remove':'Save card');$('#dke').classList.toggle('act',note);
    $('#dkg').innerHTML=GBTNS.map(([g,l])=>`<button type="button" class="gbtn g${g}" data-g="${g}"><b>${l}</b><small>${ivLabel(sched(st,g).iv)}</small></button>`).join('');
    if(!isV)markKanji(x.kanji)}
  const go=d=>{if(!filt.length)return;openAll=false;idx=(idx+d+filt.length)%filt.length;if(PAD)PAD.clear();render()};  // v158: next/prev clears the scratchpad
  const gradeNow=g=>{const x=filt[idx];if(busy||!x||!g)return;busy=true;if(PAD)PAD.clear();
    if(WM)cardGradeW(keyOf(x),g);else cardGrade(keyOf(x),g);if(window.__n1test)window.__n1test.lastDk=g;
    if(isV&&!WM){const st=vs();if(g>=3)st[x.id]='know';else if(g===1)st[x.id]='dont';store.set('vocabStatus',st)}
    const next=()=>{busy=false;if(!document.body.contains(dc))return;if(isV&&onlyUnknown&&g>=3){openAll=false;apply()}else go(1)};
    if(!reduced()){dc.classList.add(g===1?'out-d':g===2?'out-r':'out-l');setTimeout(next,180)}else next()};
  DKG=gradeNow;
  DKK=e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('.psheet'))return;
    if(e.key==='ArrowLeft'){go(-1)}else if(e.key==='ArrowRight'){go(1)}else if(/^[1-4]$/.test(e.key)){gradeNow(5-+e.key)}else return;e.preventDefault()};
  let PAD=null,padKey=null;if(WM)PAD=wirePad();
  // v168: left-side ひらがな pill, shown only on a revealed モリタン Writing card
  function syncHira(){const b=$('#whira');if(b)b.hidden=!(WM&&rv.w&&filt[idx])}
  const hideToHira=()=>{if(!WM||!rv.w||!filt[idx])return;rv.w=0;rv.wen=0;DKRV&&DKRV();const y=dc.scrollTop;dc.innerHTML=wCardHTML(filt[idx]);dc.scrollTop=y;syncHira()};  // v168: back to the hiragana-only front; pad, index and SRS untouched
  {const hb=$('#whira');if(hb){hb.addEventListener('pointerdown',e=>e.stopPropagation());hb.onclick=e=>{e.stopPropagation();e.preventDefault();hideToHira()}}}
  const revealOrder=()=>isV?['r','m','e']:['on','kun','m','e'];
  const revealNext=()=>{if(WM){if(!filt[idx]||rv.w)return null;rv.w=1;rv.e=1;rv.wen=0;DKRV&&DKRV();const y=dc.scrollTop;dc.innerHTML=wCardHTML(filt[idx]);dc.scrollTop=y;syncHira();return 'w'}for(const k of revealOrder()){const box=dc.querySelector(`.tbox[data-b="${k}"]`);if(box&&!rv[k]){rv[k]=1;box.classList.add('open');box.setAttribute('aria-expanded','true');return k}}return null};
  dc.addEventListener('click',e=>{
    const b=e.target.closest('.tbox');if(b){const k=b.dataset.b;rv[k]=rv[k]?0:1;b.classList.toggle('open',!!rv[k]);b.setAttribute('aria-expanded',!!rv[k]);DKRV&&DKRV();return}
    const wt=e.target.closest('#wentog');if(wt){e.stopPropagation();rv.wen=rv.wen?0:1;wt.classList.toggle('on',!!rv.wen);wt.setAttribute('aria-expanded',rv.wen?'true':'false');const s=wt.closest('.sxs');if(s)s.classList.toggle('wenc',!rv.wen);DKRV&&DKRV();return}  // v161: only toggles EN & Key words; never reveals, grades or clears the pad
    const f=e.target.closest('#dkfu');if(f){rv.fu=rv.fu?0:1;f.classList.toggle('on',!!rv.fu);f.setAttribute('aria-pressed',!!rv.fu);const s=f.closest('.sxs');if(s)s.classList.toggle('fu',!!rv.fu);DKRV&&DKRV();return}
    const dkw=e.target.closest('#dkd,[data-kdw]');if(dkw){e.stopPropagation();const x=filt[idx];if(x)kdSheet(isV?kOfW(x):[x.kanji]);return}  // v157: #dkd pill or the main word
    if(e.target.closest('button,a,input,textarea,select,label,.say,.spk,.klisten,.dksay,.sxfu,.w[data-g],.gpa,.kwl'))return});
  const tap=$('#dktap');
  if(tap)tap.addEventListener('click',e=>{
    if(e.target.closest('button,a,input,textarea,select,label,.say,.spk,.klisten,.dksay,.sxfu,.w[data-g],.gpa,.gbtn,#dkg,.kwl'))return;
    if(WM&&rv.w&&filt[idx]){hideToHira();return}  // v168: モリタン Writing — tapping the empty zone again hides back to hiragana
    revealNext();DKRV&&DKRV()});
  dc.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList&&(e.target.classList.contains('tbox')||e.target.hasAttribute('data-kdw'))){e.preventDefault();e.target.click()}});
  $('#dkg').onclick=e=>{const b=e.target.closest('.gbtn');if(b)gradeNow(+b.dataset.g)};
  if($('#mtmode'))$('#mtmode').onclick=e=>{const b=e.target.closest('button[data-m]');if(!b||b.dataset.m===moriMode())return;store.set('moriMode',b.dataset.m);MTKEEP={k:dkk,rnd:!!rnd};saveOrd();deck(kind,null,mt)};
  $('#dkx').onclick=goBack;$('#pv').onclick=()=>go(-1);$('#nx').onclick=()=>go(1);
  $('#dks').onclick=()=>{const t=$('#dkt');t.hidden=!t.hidden;$('#dks').setAttribute('aria-expanded',!t.hidden)};
  $('#dke').onclick=()=>{const x=filt[idx];if(x)dkNote(keyOf(x),render)};
  $('#dkb').onclick=()=>{const x=filt[idx];if(!x)return;const bm=store.get('bm',{}),k=keyOf(x);if(bm[k])delete bm[k];else bm[k]=1;store.set('bm',bm);if(bmOnly&&!bm[k])apply();else render()};
  const reviewAnyway=()=>{const db=WM?srsWDB():srsDB();caught=false;rev=true;rnd=false;data=ORDER[okey]=src.slice().sort((p,q)=>srsLs(db,kOf(p))-srsLs(db,kOf(q)));saveOrd();idx=0;openAll=false;syncRnd();apply()};
  const syncRnd=()=>{const b=$('#dkrnd');if(!b)return;b.setAttribute('aria-pressed',rnd);b.classList.toggle('act',rnd);b.setAttribute('aria-label',rnd?'Random order · tap for book order':'Book order · tap for random')};
  if($('#dkrnd'))$('#dkrnd').onclick=()=>{rnd=!rnd;rev=false;const a=poolNow();if(rnd){data=ORDER[okey]=shuffle(a.length?a:src);idx=0;caught=false}else{data=ORDER[okey]=a;caught=!a.length;const b=(WM?moriPosW:moriPos)(mt.d);let j=b?data.findIndex(x=>x.id===b.id):-1;if(j<0&&b)j=data.findIndex(x=>pos.get(x)>b.i);idx=j>=0?j:0}saveOrd();DECKS[dkk].bm=bmOnly;openAll=false;syncRnd();apply()};
  $('#bmf').onclick=()=>{bmOnly=!bmOnly;if(DECKS[dkk])DECKS[dkk].bm=bmOnly;$('#bmf').classList.toggle('on',bmOnly);$('#bmf').setAttribute('aria-pressed',bmOnly);idx=0;openAll=false;apply()};
  $('#sh').onclick=()=>{if(mt&&mt.d){rnd=true;rev=false;syncRnd()}if(mt){const a=poolNow();data=ORDER[okey]=shuffle(a.length?a:src);caught=false}else data=ORDER[okey]=dkOrder(src,isV);saveOrd();DECKS[dkk].bm=bmOnly;idx=0;openAll=false;apply()};$('#s').oninput=()=>{idx=0;openAll=false;apply()};
  if(isV){$('#ou').onclick=()=>{onlyUnknown=!onlyUnknown;const b=$('#ou');b.classList.toggle('on',onlyUnknown);b.setAttribute('aria-pressed',onlyUnknown);store.set('wordsFilter',onlyUnknown);idx=0;openAll=false;apply()}}
  else{$('#lvb').querySelectorAll('.lvf').forEach(b=>b.onclick=()=>{store.set('kanjiLevel',b.dataset.l);$('#lvb').querySelectorAll('.lvf').forEach(x=>x.classList.toggle('on',x===b));idx=0;openAll=false;apply()});
    $('#tg').onclick=()=>{store.set('kanjiMode','grid');location.hash='kanji'};wireSeg()}
  if(VS[cur]&&VS[cur].q)$('#s').value=VS[cur].q;
  apply();
  if(VS[cur]&&VS[cur].q||onlyUnknown||bmOnly){$('#dkt').hidden=false;$('#dks').setAttribute('aria-expanded','true')}
  if(!focus&&mtBm&&filt.length){let j=filt.findIndex(x=>x.id===mtBm.id);if(j<0)j=filt.findIndex(x=>pos.get(x)>mtBm.i);idx=j>=0?j:0;render()}
  else if(!focus&&savedIdx!=null){idx=Math.min(savedIdx,Math.max(0,filt.length-1));render()}
  if(focus){const i=filt.findIndex(x=>(isV?x.word:x.kanji)===focus);const j=i>=0?i:data.findIndex(x=>(isV?x.word:x.kanji)===focus);if(i<0&&j>=0){filt=data;$('#s').value=''}if(j>=0||i>=0){idx=i>=0?i:j;openAll=true;rvKey='';render()}}
  mtLive=true;
  if(mt&&mt.d)store.set(WM?'moriLastW':'moriLast',mt.d);  // v155: last opened Day per mode for the Home Resume hero (separate keys; Day bookmarks n1_moriPos / n1_moriPosW are not written by just opening)
}
/* ---------- v146 モリタン (日本語の森 vocabulary book, Days 1–41) ----------
   Each day's words point at VOCAB ids, so a モリタン card is the same card (same 'w'+id SRS / Know state) as in Words and Study. */
const MTD=window.MORITAN||[];
function mtList(d){const x=MTD[d-1];return x?x.it.map(([id])=>VBY[id]).filter(Boolean):[]}
function mtOpt(d){const x=MTD[d-1],form={};x.it.forEach(([id,f])=>{if(f)form[id]=f});return {d,list:mtList(d),form}}
// v147: a card is RESTED (kept out of rotation) once graded Good/Easy/right: it has a future due date, or is marked Know with no SRS entry. 'ls' = last-seen time, used to put the oldest-seen first when everything is rested.
const srsRested=(db,st,key,id)=>{const e=db[key];return e?(e.iv>=1&&e.d>dn()):(id!=null&&st[id]==='know')};
const srsLs=(db,key)=>(db[key]&&db[key].ls)||0;
function dkOrder(src,isV){const db=srsDB(),st=store.get('vocabStatus',{}),a=[],b=[];for(const x of src)(srsRested(db,st,isV?'w'+x.id:'k'+x.kanji,isV?x.id:null)?b:a).push(x);
  b.sort((p,q)=>srsLs(db,isV?'w'+p.id:'k'+p.kanji)-srsLs(db,isV?'w'+q.id:'k'+q.kanji));return [...shuffle(a),...b]}
const mtActive=d=>{const db=srsDB(),st=store.get('vocabStatus',{});return mtList(d).filter(x=>!srsRested(db,st,'w'+x.id,x.id))};
const moriPos=d=>{const o=store.get('moriPos',{});return (o.days&&o.days[d])||null};
function moriSave(d,i,id){const o=store.get('moriPos',{});o.days=o.days||{};o.days[d]={i,id};o.last=d;o.t=Date.now();store.set('moriPos',o)}
let MTA=null;function mtAllOpt(){if(!MTA){const seen=new Set(),list=[],form={};MTD.forEach(x=>x.it.forEach(([id,f])=>{if(f&&!form[id])form[id]=f;if(!seen.has(id)){seen.add(id);const v=VBY[id];if(v)list.push(v)}}));MTA={d:0,list,form}}return MTA}
function mtKnownW(list){const db=srsWDB();let kn=0,le=0;for(const x of list){const e=db['w'+x.id];if(e){if(e.iv>=7)kn++;else le++}}return {kn,le}}  // v155 Writing counts (n1_srsW only)
function mtKnown(list){const db=srsDB(),st=store.get('vocabStatus',{});let kn=0,le=0;for(const x of list){const e=db['w'+x.id];if(e){if(e.iv>=7)kn++;else le++}else if(st[x.id]==='know')kn++;else if(st[x.id]==='dont')le++}return {kn,le}}
function mtCard(){if(!MTD.length)return '';const n=MTD.reduce((a,x)=>a+x.it.length,0),ids=new Set();MTD.forEach(x=>x.it.forEach(([id])=>ids.add(id)));const k=mtKnown([...ids].map(i=>VBY[i]).filter(Boolean)).kn;
  return `<div class="secwrap"><a class="seccard compact s3 mtcard" href="#mori"><span class="sg">モ</span><span class="stx"><b>モリタン</b><small>Day 1–41</small></span><span class="smeta"><span>${n}</span>${k?`<span>${pct(k,ids.size)}%</span>`:''}</span></a></div>`}
function moriDays(){
  // v155: Reading | Writing switch on the Days list (same n1_moriMode as the decks). Reading shows exactly the v154 counts; Writing shows n1_srsW over each Day's kanji words.
  const W=moriMode()==='w',bp=store.get(W?'moriPosW':'moriPos',{});
  let ld=bp.last&&bp.days&&bp.days[bp.last]?bp.last:0;if(W&&!ld){const ks=Object.keys(bp.days||{}).map(Number).filter(k=>MTD[k-1]);ld=ks.length?Math.max(...ks):0}
  const cd=ld&&bp.days[ld],act=d=>W?mtList(d).filter(mtWritable).filter(x=>!srsRested(srsWDB(),{},'w'+x.id,null)):mtActive(d);
  const cx=cd&&cd.i>0&&MTD[ld-1]&&act(ld).length?ld:0,f=n=>n.toLocaleString('en-US');
  const WL=d=>{const L=mtList(d);return W?L.filter(mtWritable):L},kn=L=>W?mtKnownW(L):mtKnown(L);
  const T=W?mtOverall(true):MTD.reduce((a,x)=>{const p=mtKnown(mtList(x.d));a.kn+=p.kn;a.le+=p.le;a.n+=x.it.length;return a},{kn:0,le:0,n:0});
  const cxL=cx?WL(cx):[],cxI=cx?(()=>{const j=cxL.findIndex(x=>x.id===cd.id);return j>=0?j:Math.min(cd.i,cxL.length-1)})():0;
  app.innerHTML=`<h1 class="pt">モリタン <small>Day 1–41</small></h1><div class="mtmode sseg" id="mtmode" role="group" aria-label="Practice mode"><button type="button" data-m="r" class="${W?'':'on'}" aria-pressed="${!W}">Reading</button><button type="button" data-m="w" class="${W?'on':''}" aria-pressed="${W}">Writing</button></div><div class="mtov" id="mtov"><span class="mtovk"><b>Known ${f(T.kn)}</b> / ${f(T.n)}</span><span class="mtovl">Learning ${f(T.le)}</span><i class="mtbar"><i class="k" style="width:${T.n?T.kn*100/T.n:0}%"></i><i class="l" style="width:${T.n?T.le*100/T.n:0}%"></i></i></div><div class="mtstrip">${cx?`<a class="mtcont" href="#mori/${cx}"><span>Continue</span> <b>Day ${cx} · ${cxI+1} / ${cxL.length}</b></a>`:''}<a class="mtrnd" href="#mori/r" aria-label="Random cards from all Days">${DKI.sh}<span>Random</span></a></div><div class="mtdays">${MTD.map(x=>{const L=WL(x.d),p=kn(L),n=L.length;
    return `<div class="mtrow"><a class="mtday" href="#mori/${x.d}"><span class="mtn">${x.d}</span><span class="mtx"><b>Day ${x.d}</b><small class="ja">${esc(x.c)}</small></span><span class="mtm"><span class="mtc">${p.kn}/${W?n:x.it.length}</span><i class="mtbar"><i class="k" style="width:${n?p.kn*100/n:0}%"></i><i class="l" style="width:${n?p.le*100/n:0}%"></i></i></span></a><a class="mtq" href="#mq/${x.d}" aria-label="Quiz Day ${x.d}">Quiz</a></div>`}).join('')}</div>`;
  $('#mtmode').onclick=e=>{const b=e.target.closest('button[data-m]');if(!b||b.dataset.m===moriMode())return;store.set('moriMode',b.dataset.m);const y=window.scrollY;moriDays();window.scrollTo(0,y)}}

/* ---------- v147 モリタン Quick Quiz ----------
   #mq/<day>: 4-choice quiz on one Day's words. Meaning = word → English meaning; Sentence = example sentence with the word blanked → Japanese word.
   Order: weak/due (shared Words SRS) → unseen → rest, shuffled inside each bucket. Answers write the same 'w'+id SRS key the flashcards use. */
let MQ=null;const MQC=new Map();
const mqPos=p=>{p=String(p||'').toLowerCase();return /verb/.test(p)?'v':/i-adj/.test(p)?'i':/na-adj/.test(p)?'na':/noun/.test(p)?'n':/adverb/.test(p)?'adv':'o'};
const mqGloss=v=>{const g=String(v.meaning_en||'').toLowerCase().replace(/\([^)]*\)/g,'').split(/[;,]/).map(s=>s.trim().replace(/^(to|a|an|the) /,'')).filter(Boolean);return g.length?g:[String(v.meaning_en||'').toLowerCase()]};
function mqForms(v){const o=[],p=mqPos(v.part_of_speech);String(v.word).split(/[\/／]/).forEach(w=>{w=w.trim();if(!w)return;o.push(w);
  if((p==='v'||p==='i')&&w.length>1&&/[るうくぐすつぬぶむい]$/.test(w))o.push(w.slice(0,-1));if(/する$/.test(w)&&w.length>3)o.push(w.slice(0,-2))});
  return [...new Set(o)].sort((a,b)=>b.length-a.length)}
function mqCloze(v){if(MQC.has(v.id))return MQC.get(v.id);let r=null;const s=dkSample(v);
  if(s&&s.text)for(const f of mqForms(v)){const i=s.text.indexOf(f);if(i>=0){r={pre:s.text.slice(0,i),m:f,post:s.text.slice(i+f.length),s};break}}
  MQC.set(v.id,r);return r}
const mqForm=(d,v)=>{const x=MTD[d-1],h=x&&x.it.find(a=>a[0]===v.id);return (h&&h[1])||v.word};
function mqOrder(d,mode,used){const db=srsDB(),st=store.get('vocabStatus',{}),wk=[],nw=[],rs=[];
  for(const v of mtList(d)){if(used.has(v.id)||!v.meaning_en||(mode==='sent'&&!mqCloze(v)))continue;const k='w'+v.id;
    if(srsRested(db,st,k,v.id))rs.push(v);else if(db[k]||st[v.id]==='dont')wk.push(v);else nw.push(v)}
  // rested (Good/Easy/right, not due) words only fill a round when too few weak/unseen words remain — oldest-seen first
  rs.sort((p,q)=>srsLs(db,'w'+p.id)-srsLs(db,'w'+q.id));return [...shuffle(wk),...shuffle(nw),...rs]}
function mqChoices(d,v,mode){const sent=mode==='sent',p=mqPos(v.part_of_speech),day=mtList(d).filter(x=>x.id!==v.id),near=[];
  for(const k of [1,-1,2,-2,3,-3])if(MTD[d-1+k])near.push(...mtList(d+k));
  const pools=[day.filter(x=>mqPos(x.part_of_speech)===p),day.filter(x=>mqPos(x.part_of_speech)!==p),near.filter(x=>mqPos(x.part_of_speech)===p),near.filter(x=>mqPos(x.part_of_speech)!==p)];
  const words=new Set(mqForms(v)),glo=new Set(mqGloss(v)),rds=new Set([v.reading]),txt=sent?mqCloze(v).s.text:'',out=[];
  for(const pool of pools){for(const x of shuffle(pool)){if(out.length>=3)break;if(!x.meaning_en)continue;
    const fs=mqForms(x),gs=mqGloss(x);
    if(fs.some(f=>words.has(f))||rds.has(x.reading)||gs.some(g=>glo.has(g)))continue;
    if(sent&&fs.some(f=>txt.includes(f)))continue;
    out.push(x);fs.forEach(f=>words.add(f));gs.forEach(g=>glo.add(g));rds.add(x.reading)}}
  return shuffle([v,...out]).map(x=>x.id)}
function mqGrade(v,ok){const key='w'+v.id,e=srsDB()[key],st=store.get('vocabStatus',{});
  if(ok){if(e&&e.d>dn()&&e.iv>=1){const db=srsDB();db[key].ls=Date.now();store.set('srs',db);return}cardGrade(key,e?3:2);if(e){st[v.id]='know';store.set('vocabStatus',st)}}
  else{cardGrade(key,1);st[v.id]='dont';store.set('vocabStatus',st)}}
function mqBegin(ids){const M=MQ;let list;
  if(ids)list=ids.map(i=>VBY[i]).filter(Boolean);else{list=mqOrder(M.d,M.mode,M.used);if(M.size)list=list.slice(0,M.size)}
  M.q=list.map(v=>v.id);M.i=0;M.res={};M.pick={};M.ch={};M.fin=!M.q.length;M.q.forEach(i=>M.used.add(i))}
function mtQuiz(d){
  const sz=store.get('mqSize',10);
  if(!MQ||MQ.k!==NAV.k||MQ.d!==d){MQ={k:NAV.k,d,mode:store.get('mqMode','mean')==='sent'?'sent':'mean',size:[10,20,0].includes(sz)?sz:10,used:new Set(),fu:false};mqBegin()}
  mqPaint(false)}
function mqPaint(keep){const M=MQ,y=window.scrollY,d=M.d,tot=M.q.length,id=M.q[M.i],v=VBY[id];
  const seg=(k,arr,cur)=>`<span class="mqg" role="group">${arr.map(([val,l])=>`<button type="button" class="dkchip${String(cur)===String(val)?' on':''}" data-${k}="${val}" aria-pressed="${String(cur)===String(val)}">${l}</button>`).join('')}</span>`;
  const top=`<div class="mqhd"><div class="dkbar"><button type="button" class="dkib" id="mqx" aria-label="Close">${DKI.x}</button><b class="dkt">モリタン DAY ${d}</b><span class="mqn" aria-live="polite">${M.fin?tot:Math.min(M.i+1,tot)} / ${tot}</span></div><div class="dkpb"><i style="width:${tot?(M.fin?100:M.i*100/tot):0}%"></i></div></div>
   <div class="mqopts">${seg('m',[['mean','Meaning'],['sent','Sentence']],M.mode)}${seg('n',[[10,'10'],[20,'20'],[0,'All']],M.size)}</div>`;
  let body='';
  if(M.fin){const ok=M.q.filter(i=>M.res[i]).length,miss=M.q.filter(i=>M.res[i]===false),left=mqOrder(d,M.mode,M.used).length;
    body=tot?`<div class="mqsum"><div class="mqscore"><b>${ok}</b> / ${tot}</div><i class="mqsb"><i class="k" style="width:${ok*100/tot}%"></i></i>
      ${miss.length?`<ul class="mqmiss">${miss.map(i=>{const x=VBY[i];return `<li><span class="ja">${esc(mqForm(d,x))}</span><small>${esc(x.meaning_en)}</small></li>`}).join('')}</ul>`:''}
      <div class="mqacts">${left?`<button type="button" class="btn primary big full" id="mqmore">Next ${M.size?Math.min(M.size,left):left}</button>`:`<button type="button" class="btn primary big full" id="mqagain">Quiz again</button>`}
      ${miss.length?`<button type="button" class="btn big full" id="mqretry">Retry misses · ${miss.length}</button>`:''}
      <button type="button" class="btn ghost big full" id="mqdays">Back to Days</button></div></div>`
      :`<p class="mqempty">No ${M.mode==='sent'?'sentence ':''}questions in this Day</p><div class="mqacts"><button type="button" class="btn ghost big full" id="mqdays">Back to Days</button></div>`}
  else{const pk=M.pick[id],ans=pk!=null,ids=M.ch[id]||(M.ch[id]=mqChoices(d,v,M.mode)),sent=M.mode==='sent',cz=sent?mqCloze(v):null,form=mqForm(d,v);
    const fu=`<button type="button" class="sxfu mqfu${M.fu?' on':''}" id="mqfu" aria-pressed="${M.fu}" aria-label="Furigana">あ</button>`;
    const q=sent?`<p class="mqs ja">${furiText(cz.pre)}${ans?`<mark class="hl mqfill">${esc(cz.m)}</mark>`:`<span class="mqb">（　　）</span>`}${furiText(cz.post)}</p>`
      :`<div class="dkw ja" style="--n:${[...form].length}">${hasKanji(form)?(form===v.word?F(v,'word'):furiText(form)):esc(form)}</div><div class="dkspk"><button type="button" class="say spk dksay" data-v120="1" data-t="${esc(hasKanji(v.word)?v.reading:v.word)}" aria-label="Listen">${SPK_ICON}</button></div>`;
    const chs=`<div class="choices mqchs">${ids.map((cid,i)=>{const x=VBY[cid],c=cid===id;
      return `<button type="button" class="choice${ans?(c?' ok':i===pk?' bad':''):''}" data-i="${i}" data-id="${cid}" ${ans?'disabled':''}><span class="ck">${i+1}</span><span class="cv${sent?' ja':''}">${sent?F(x,'word'):esc(x.meaning_en)}</span></button>`}).join('')}</div>`;
    let a='';if(ans){const s=dkSample(v);
      a=`<section class="mqa"><div class="mqah"><b class="ja mqaw">${esc(form)}</b>${hasKanji(v.word)?`<span class="ja mqar">${esc(v.reading)}</span>`:''}<button type="button" class="say spk dksay" data-v120="1" data-t="${esc(hasKanji(v.word)?v.reading:v.word)}" aria-label="Listen to word">${SPK_ICON}</button></div>
       <p class="mqam">${esc(v.meaning_en)}</p>
       ${s?`<section class="sxs" id="mqsx"><div class="sxh"><span class="lbl">SAMPLE SENTENCE</span><span class="sxb"><button type="button" class="sxfu" id="mqsfu" aria-pressed="false" aria-label="Furigana">あ</button><button type="button" class="say spk" data-v120="1" data-t="${esc(s.text)}"${s.audio?` data-a="${esc(s.audio)}"`:''} aria-label="Listen to sentence">${SPK_ICON}</button></span></div>
        <p class="sxj ja"${s.exw?' data-exw="'+s.exw+'"':''}>${s.html}</p>${s.en?`<div class="tbox sm" role="button" tabindex="0" id="mqen" aria-expanded="false"><span class="tbl">${DKI.eye}<span>Tap to reveal</span></span><span class="tbv">${esc(s.en)}</span></div>${kwSlot(s.text,v.word)}`:''}</section>`:''}</section>`}
    body=`<div class="mqc">${fu}${q}</div>${chs}${a}${ans?`<div class="nextbar"><button type="button" class="btn primary big full" id="mqnx">Next →</button></div>`:''}`}
  app.innerHTML=`<div class="mq${M.fu?' fu':''}" data-mode="${M.mode}">${top}${body}</div>`;
  const $q=s=>app.querySelector(s);
  $q('#mqx').onclick=()=>{if(NAV.d>0)history.back();else replaceTo('mori')};
  app.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{if(M.mode===b.dataset.m)return;M.mode=b.dataset.m;store.set('mqMode',M.mode);M.used=new Set();mqBegin();mqPaint(false);window.scrollTo(0,0)});
  app.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{const n=+b.dataset.n;if(M.size===n)return;M.size=n;store.set('mqSize',n);M.used=new Set();mqBegin();mqPaint(false);window.scrollTo(0,0)});
  const fb=$q('#mqfu');if(fb)fb.onclick=()=>{M.fu=!M.fu;const r=$q('.mq');r.classList.toggle('fu',M.fu);fb.classList.toggle('on',M.fu);fb.setAttribute('aria-pressed',M.fu)};
  app.querySelectorAll('.mqchs .choice').forEach(b=>b.onclick=()=>mqPick(+b.dataset.i));
  const nx=$q('#mqnx');if(nx)nx.onclick=mqNext;
  const sf=$q('#mqsfu');if(sf)sf.onclick=()=>{const s=$q('#mqsx'),on=s.classList.toggle('fu');sf.classList.toggle('on',on);sf.setAttribute('aria-pressed',on)};
  const en=$q('#mqen');if(en){const t=()=>{const o=en.classList.toggle('open');en.setAttribute('aria-expanded',o)};en.onclick=t;en.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();t()}}}
  const more=$q('#mqmore');if(more)more.onclick=()=>{mqBegin();mqPaint(false);window.scrollTo(0,0)};
  const ag=$q('#mqagain');if(ag)ag.onclick=()=>{M.used=new Set();mqBegin();mqPaint(false);window.scrollTo(0,0)};
  const rt=$q('#mqretry');if(rt)rt.onclick=()=>{mqBegin(M.q.filter(i=>M.res[i]===false));mqPaint(false);window.scrollTo(0,0)};
  const dy=$q('#mqdays');if(dy)dy.onclick=()=>replaceTo('mori');
  window.scrollTo(0,keep?y:0)}
function mqPick(i){const M=MQ;if(!M||M.fin)return;const id=M.q[M.i];if(M.pick[id]!=null)return;const ids=M.ch[id];if(!ids||i<0||i>=ids.length)return;
  M.pick[id]=i;const ok=ids[i]===id;M.res[id]=ok;mqGrade(VBY[id],ok);mqPaint(true);
  if(window.__n1test)window.__n1test.lastMq=ok}
function mqNext(){const M=MQ;if(!M||M.fin||M.pick[M.q[M.i]]==null)return;if(M.i+1>=M.q.length)M.fin=true;else M.i++;mqPaint(false)}
document.addEventListener('keydown',e=>{if(!MQ||!/^mq\//.test(cur||'')||e.metaKey||e.ctrlKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test((e.target||{}).tagName||''))return;
  if(/^[1-4]$/.test(e.key)&&!MQ.fin){mqPick(+e.key-1);return}
  if((e.key==='Enter'||e.key==='ArrowRight')&&app.querySelector('#mqnx')&&e.target.tagName!=='BUTTON'){e.preventDefault();mqNext()}});
document.addEventListener('keydown',e=>{if(DKK&&/^(vocab|kanjicards|mori\/(\d+|r))(\/|$)/.test(cur||'')&&$('#dc'))DKK(e)});

/* ---------- Shell: header, tabs, routing ---------- */
let cur='',NAV={k:0,d:0},navCtr=+sessionStorage.getItem('n1_navk')||0;
// v155: new history entries get a key that always grows (time-based), so after sessionStorage is cleared/reloaded the new keys never collide with,
// or sort below, keys of older entries still in the browser history (the 30-deck cap drops the smallest key = the oldest deck).
const newNavK=()=>{navCtr=Math.max(navCtr+1,Date.now()*1000+(navCtr%1000));return navCtr};const SCR=(()=>{try{return JSON.parse(sessionStorage.getItem('n1_scr'))||{}}catch(e){return{}}})();
function goBack(){if(OV||NAV.d>0)history.back();else if(cur!=='home')replaceTo('home')}
function replaceTo(h){delete SCR[NAV.k];delete QSESS[NAV.k];history.replaceState({k:NAV.k,d:NAV.d},'','#'+h);cur='';route()}
// v48 settings sheet (one history step; Back closes it)
let sheet=null;
function closeSheetRaw(){if(sheet){sheet.classList.remove('show');const x=sheet;sheet=null;setTimeout(()=>x.remove(),200)}}
function closeSheet(){closeSheetRaw();ovDrop()}
function seg3(id,opts,curv){return `<div class="sseg" id="${id}">${opts.map(([v,l])=>`<button type="button" data-v="${v}" class="${String(v)===String(curv)?'on':''}">${l}</button>`).join('')}</div>`}
function openSettings(){if(sheet)return;const qo=store.get('quizOpts',{}),cfg=srsCfg();
  sheet=document.createElement('div');sheet.className='ssheet';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','Settings');
  sheet.innerHTML=`<div class="ssbg"></div><div class="sspanel"><div class="ssh"><b>Settings <small>設定</small></b><button class="hb icon" id="ssx" aria-label="Close">✕</button></div>
   ${bkNeedRemind()?`<div class="sbkcta" id="bkcta"><div><b>Back up</b><small class="mut">${bkAgeDays()>=1e8?'No backup yet':'No backup for '+bkAgeDays()+' days'}</small></div><button type="button" class="btn primary sm" id="bkgo">Back up</button></div>`:''}
   <label class="srow"><span>Furigana ふりがな</span><input type="checkbox" id="hf" ${furiOn?'checked':''}></label>
   <div class="srow"><span>Theme</span>${seg3('sth',[['light','Light'],['dark','Dark'],['auto','Auto']],store.get('theme','auto'))}</div>
   <div class="srow"><span>Text size</span>${seg3('sts',[['s','S'],['m','M'],['l','L'],['xl','XL']],store.get('ts','m'))}</div>
   <label class="srow"><span>Shuffle answer choices</span><input type="checkbox" id="ssc" ${qo.sc!==false?'checked':''}></label>
   <label class="srow"><span>Focus mode <small class="mut">hide bars in quiz &amp; study</small></span><input type="checkbox" id="sfm" ${store.get('focus',false)?'checked':''}></label>
   <div class="srow"><span>Study session size</span>${seg3('sss',[[10,'10'],[20,'20'],[30,'30'],[50,'50']],cfg.ss)}</div>
   <div class="srow sraud"><span>Offline audio <small class="mut">teacher &amp; question audio</small></span><div id="aud"><span class="mut sm">…</span></div></div>
   <div class="srow"><span>Daily goal <small class="mut">active study minutes</small></span>${seg3('sgm',[[10,'10'],[20,'20'],[30,'30'],[45,'45'],[60,'60']],goalMin())}</div>
   <div class="srow"><span>JLPT exam date <small class="mut">${esc(fmtExam(examDate()))}${store.get('examDate','')?'':' · next JLPT'}</small></span><input type="date" id="sed" class="sdate" value="${examDate()}" min="${dayKey()}"></div>
   <div class="srow sbk"><span>Backup &amp; restore <small class="mut" id="bkl">${bkLastHTML()}</small></span><div class="bkbtns"><button class="btn sm" id="bkx">Export</button><label class="btn sm">Import<input type="file" id="bki" accept="application/json,.json" hidden></label></div></div>
   <p class="mut sm scred">Stroke order data: <a href="https://kanjivg.tagaini.net" target="_blank" rel="noopener">KanjiVG</a> © Ulrich Apel, <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a></p><div class="slinks2"><a href="#studyguide">How to study →</a><a href="#progress">Progress →</a></div>
   <p class="ver sver">JLPT N1 Reviewer · ${APP_VERSION} · ${Q.length} questions · ${V.length} words · ${K.length} kanji</p></div>`;
  document.body.appendChild(sheet);requestAnimationFrame(()=>sheet&&sheet.classList.add('show'));ovOpen(closeSheetRaw);
  const q=s=>sheet.querySelector(s);q('#ssx').onclick=closeSheet;q('.ssbg').onclick=closeSheet;
  q('#hf').onchange=e=>{furiOn=e.target.checked;store.set('furigana',furiOn);applyFuri()};
  const segw=(id,fn)=>q('#'+id).querySelectorAll('button').forEach(b=>b.onclick=()=>{q('#'+id).querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));fn(b.dataset.v)});
  segw('sth',v=>{store.set('theme',v);applyTheme()});
  segw('sts',v=>{store.set('ts',v);document.documentElement.dataset.ts=v;document.querySelectorAll('.aats i').forEach(i=>i.textContent=v.toUpperCase())});
  segw('sss',v=>{store.set('srsCfg',{ss:+v})});segw('sgm',v=>{store.set('goalMin',+v);if(cur==='home')home();if(cur==='progress')progress()});
  q('#ssc').onchange=e=>store.set('quizOpts',{...store.get('quizOpts',{}),sc:e.target.checked});
  q('#sfm').onchange=e=>{store.set('focus',e.target.checked);applyFocus()};offlineRow(sheet);wireBackup(sheet);q('#sed').onchange=e=>{const v=e.target.value;store.set('examDate',v&&v>=dayKey()?v:'');const sm=e.target.previousElementSibling.querySelector('small');if(sm)sm.textContent=fmtExam(examDate())+(store.get('examDate','')?'':' · next JLPT');if(cur==='today')todayView();if(cur==='home')home()}}
function applyFocus(){const on=store.get('focus',false)&&/^(quiz\/play|study\/)/.test(cur||'');document.documentElement.classList.toggle('focusm',on);document.querySelectorAll('.fmt').forEach(b=>b.setAttribute('aria-pressed',store.get('focus',false)))}
const fmBtns=()=>`<button class="aa fonly fbk" type="button" aria-label="Back">←</button><button class="aa fmt" type="button" aria-pressed="${store.get('focus',false)}" aria-label="Focus mode" title="Focus mode">⛶</button>`;
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.fbk')){goBack();return}const b=e.target.closest&&e.target.closest('.fmt');if(!b)return;store.set('focus',!store.get('focus',false));applyFocus()});
// overlays (word popover, story editor) get one history entry so Back closes them first
let OV=null,ignorePop=false;
function ovOpen(close){if(OV){OV=close;return}OV=close;history.pushState({k:NAV.k,d:NAV.d,ov:1},'',location.href)}
function ovDrop(){if(!OV)return;OV=null;ignorePop=true;history.back()}
let navAfterPop=null;
window.addEventListener('popstate',e=>{if(ignorePop){ignorePop=false;if(navAfterPop){const h=navAfterPop;navAfterPop=null;location.hash=h}return}if(OV){const f=OV;OV=null;f();return}
  if(e.state&&e.state.ov&&location.hash===('#'+cur)){ignorePop=true;history.back()}});
document.addEventListener('click',e=>{if(!OV)return;const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();e.stopPropagation();
  const f=OV;OV=null;f();const h=a.getAttribute('href');if(h===location.hash){ignorePop=true;history.back();return}navAfterPop=h;ignorePop=true;history.back()},true);  // v52: drop the overlay step, then push the link as its own step (replacing it lost a Back step)
const QBY=Object.fromEntries(Q.map(q=>[q.id,q]));
// v52: each quiz/play history entry remembers its own quiz session, so Back to an older quiz shows that quiz (not a newer one)
const QSESS=(()=>{try{return JSON.parse(sessionStorage.getItem('n1_qs'))||{}}catch(e){return{}}})();
function serS(){return S?JSON.stringify({...S,...(S.view!=null?{si:S.view,ans:(S.past||{})[S.view]||{},view:null}:{}),list:S.list.map(q=>q.id),wrong:S.wrong.map(w=>({q:w.q.id,k:w.k}))}):''}
function deserS(a){const o=JSON.parse(a);o.list=o.list.map(i=>QBY[i]).filter(Boolean);o.wrong=o.wrong.map(w=>({q:QBY[w.q],k:w.k})).filter(w=>w.q);return o}
function saveSess(){try{sessionStorage.setItem('n1_S',serS());sessionStorage.setItem('n1_qs',JSON.stringify(QSESS));sessionStorage.setItem('n1_SS',SS?JSON.stringify({...SS,view:null}):'');sessionStorage.setItem('n1_scr',JSON.stringify(SCR));sessionStorage.setItem('n1_decks',JSON.stringify(DECKS))}catch(e){}}
function loadSess(){try{const a=sessionStorage.getItem('n1_S');if(a)S=deserS(a)
  const b=sessionStorage.getItem('n1_SS');if(b)SS=JSON.parse(b)}catch(e){}}
function snap(){if(!cur)return;if(DKRV)DKRV();if(cur==='quiz/play'&&S&&S.sid){QSESS[NAV.k]=serS();const qk=Object.keys(QSESS);if(qk.length>20)delete QSESS[qk[0]]}const si=document.querySelector('#s');VS[cur]=Object.assign(VS[cur]||{},{q:si?si.value:'',y:window.scrollY});
  SCR[NAV.k]={y:window.scrollY,open:[...app.querySelectorAll('details')].map((d,i)=>d.open?i:-1).filter(i=>i>=0)};const ks=Object.keys(SCR);if(ks.length>200)delete SCR[ks[0]];saveSess()}
window.addEventListener('pagehide',snap);document.addEventListener('visibilitychange',()=>{if(document.hidden)snap()});
function resumeQuiz(){if(S.done)return results(false);const a=S.ans||{};showQ();for(const j in a){S.ans[j]=a[j];renderAnswered(+j,false)}}
function resumeStudy(){if(SS.graded){SS.i++;SS.graded=false;SS.shown=false}const sh=SS.shown;SS.shown=false;studyCard();if(sh&&SS.items[SS.i])reveal(SS.items[SS.i])}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#qend')&&confirm('End this quiz? Answers so far are saved.')){S=null;saveSess();replaceTo('quiz')}});
const TABS=[['home',ICONS.home,'Home'],['mori',ICONS.mori,'モリタン'],['quiz',ICONS.quiz,'Quiz'],['kanji',ICONS.kanji,'Kanji'],['progress',ICONS.progress,'Progress']];
// v155: the bottom bar shows only on the hub screens; active review / quiz / flashcard sessions use the full screen height
const HUBS=new Set(['home','mori','quiz','kanji','progress']);
const TITLES={home:'JLPT N1',mori:'モリタン',mq:'モリタン',quiz:'Quiz',vocab:'Words',kanji:'Kanji',kanjicards:'Kanji cards',similar:'Look-alike',simdeck:'Look-alike Practice',progress:'Progress',tips:'読解 Tips',study:'Study',studyguide:'How to study',today:'Today',mistakes:'Mistakes',recall:'Recall',mock:'Mock exam',rq:'Review',search:'Search',drills:'Drills',road:'Exam Road',drill:'Drill',gpairs:'Grammar pairs',builder:'Kanji Builder'};
function header(){const h=$('header'),root=(cur||'home').split('/')[0],showBack=NAV.d>0||root!=='home';
  h.innerHTML=`${showBack?`<button class="hb icon" id="hbk" aria-label="Back">${ICONS.back}</button>`:'<span class="hbsp"></span>'}<a href="#home" class="htl">${esc(TITLES[root]||'JLPT N1')}</a>
   <span class="hbr"><a class="hb icon" id="hsr" href="#search" aria-label="Search" title="Search"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg></a><button class="hb icon${bkNeedRemind()?' bkdot':''}" id="hs" aria-label="Settings" title="Settings">⚙</button></span>`;
  if($('#hbk'))$('#hbk').onclick=goBack;$('#hs').onclick=openSettings;
  const h0=cur||'home',tabRoot=h0==='mori'||root==='mq'?'mori':(root==='kanjicards'||root==='similar'||root==='simdeck')?'kanji':(root==='tips'||root==='study'||root==='studyguide'||['today','mistakes','rq','search','gpairs','drills','drill','recall','road','vocab'].includes(root))?'home':root;
  document.documentElement.classList.toggle('notabs',!HUBS.has(h0));
  $('#tabs').innerHTML=TABS.map(([k,i,l])=>`<a href="#${k==='kanji'&&store.get('kanjiMode','grid')==='cards'?'kanjicards':k}" data-tab="${k}" class="tab${tabRoot===k?' on':''}" ${tabRoot===k?'aria-current="page"':''}><span class="ti">${i}</span><span>${l}</span></a>`).join('');
  $('#tabs').querySelectorAll('[data-tab]').forEach(a=>a.onclick=()=>{const t=a.dataset.tab;   // entering a tab fresh → new random order
    if(t==='kanji'){ORDER.kanji=null;delete VS.kanjicards;delete VS.kanji}
    if(location.hash===a.getAttribute('href')&&(t==='vocab'||t==='kanji'))setTimeout(rerender,0)});
}
const inQuiz=()=>S&&!S.done&&(cur||'').startsWith('quiz')&&document.querySelector('.choice');
let skip=false;
function route(){if(S&&S.view!=null){S.si=S.view;S.ans={...((S.past||{})[S.view]||{})};S.view=null}if(SS&&SS.view!=null)SS.view=null;const h=location.hash.slice(1)||'home';
  snap();const prev=NAV,st=history.state;
  if(st&&st.k!=null)NAV={k:st.k,d:st.d||0};else{NAV={k:newNavK(),d:cur?prev.d+1:0};history.replaceState(NAV,'');sessionStorage.setItem('n1_navk',navCtr)}
  const fresh=!!pending||!SCR[NAV.k];
  cur=h;if(h!=='home'&&!h.startsWith('progress'))store.set('last',h);header();applyFocus();document.documentElement.dataset.r=/^(mori\/(\d+|r)|simdeck)/.test(h)?'mtdeck':h.split('/')[0];if(audio)audio.pause();
  const [p,arg]=h.split('/');const a=arg&&decodeURIComponent(arg);
  if(p==='quiz'){if(a==='play'){if(pending){const f=pending;pending=null;if(f()===false)return history.back()}else if(S||QSESS[NAV.k]){const e=QSESS[NAV.k];if(e){try{const o=deserS(e);if(!S||o.sid!==S.sid)S=o}catch(_){}}resumeQuiz()}else{pending=null;return replaceTo('quiz')}}else{pending=null;quizSetup()}}else render(p,a);
  const sv=fresh?null:SCR[NAV.k];if(sv&&sv.open){const ds=app.querySelectorAll('details');sv.open.forEach(i=>{if(ds[i])ds[i].open=true})}
  const y=sv?sv.y:(p==='quiz'||p==='study'?0:(VS[h]||{}).y||0);window.scrollTo(0,y);requestAnimationFrame(()=>window.scrollTo(0,y));saveSess();
}
function render(p,a){if(p==='vocab')deck('vocab',a);else if(p==='mori'){if(a==='r')deck('vocab',null,mtAllOpt());else if(a&&MTD[+a-1])deck('vocab',null,mtOpt(+a));else moriDays()}else if(p==='mq'){if(a&&MTD[+a-1])mtQuiz(+a);else moriDays()}else if(p==='kanji'){if(a)kanjiDetail(a);else kanjiGrid()}else if(p==='kanjicards')deck('kanji',a);else if(p==='similar'){if(a)simDetail(a);else similarView()}else if(p==='simdeck')simDeck(a);else if(p==='tips')tipsView();else if(p==='study'){if(a){if(SS&&SS.mode===a&&SS.items&&SS.i<SS.items.length)resumeStudy();else studyStart(a)}else studyHome()}else if(p==='studyguide')studyGuide();else if(p==='progress')progress();else if(p==='mistakes')mistakesView();else if(p==='recall')recallView(a);else if(p==='drills')drillsView();else if(p==='drill')drillDetail(a);else if(p==='road'){if(a==='play')roadPlay();else if(a==='res')roadRes();else if(a!=null&&a!=='')roadStage(a);else roadView()}else if(p==='mock'){if(a==='play')mockPlay();else if(a==='res')mockRes();else mockView()}else if(p==='rq')reviewQ(a);else if(p==='search')searchView();else if(p==='listen'){try{localStorage.removeItem('n1_listen')}catch(e){}replaceTo('home');return}else if(p==='gpairs')gpairsView(a);else if(p==='today')todayView();else if(p==='builder'){if(window.KB)KB.render();else home()}else home()}
function rerender(){const y=window.scrollY;
  if(S&&!S.done&&document.querySelector('.choice')){const a=S.ans||{};showQ();for(const j in a){S.ans[j]=a[j];renderAnswered(+j,false)}}
  else if(S&&S.done)results(false);
  else if((cur||'').startsWith('study/')&&SS&&SS.items[SS.i]){const sh=SS.shown,gr=SS.graded;SS.shown=false;studyCard();if(sh&&!gr)reveal(SS.items[SS.i])}
  else{const si=document.querySelector('#s');VS[cur]=Object.assign(VS[cur]||{},{q:si?si.value:'',y});const [p,arg]=(cur||'home').split('/');if(p==='quiz')quizSetup();else render(p,arg&&decodeURIComponent(arg))}
  window.scrollTo(0,y)}
/* ---------- Study (v33): spaced repetition + active recall ---------- */
const DAYMS=864e5,dn=()=>{const t=new Date();return Math.floor((t.getTime()-t.getTimezoneOffset()*6e4)/DAYMS)};
const KSET=new Set(K.map(x=>x.kanji)),KBY=Object.fromEntries(K.map(x=>[x.kanji,x])),VBY=Object.fromEntries(V.map(x=>[x.id,x])),VW={};V.forEach(v=>{if(!VW[v.word])VW[v.word]=v});
const kOfW=v=>(v.kanji||[]).filter(c=>KSET.has(c));
const hira=s=>String(s||'').replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s　・.]/g,'');
/* v119: speak at natural speed (rate 1.0, was 0.9) with the best Japanese voice available (iOS: Kyoko/O-ren, enhanced first) */
let JAV=null;const jaVoice=()=>{try{const vs=speechSynthesis.getVoices().filter(v=>/^ja[-_]?JP?/i.test(v.lang)||/^ja$/i.test(v.lang));if(!vs.length)return null;
  const sc=v=>(/enhanced|premium|拡張|高品質/i.test(v.name)?4:0)+(/kyoko|o-?ren|nanami|google|siri/i.test(v.name)?2:0)+(/ja[-_]JP/i.test(v.lang)?1:0)+(v.localService?.5:0);return vs.sort((a,b)=>sc(b)-sc(a))[0]}catch(e){return null}};
if(window.speechSynthesis){JAV=jaVoice();speechSynthesis.onvoiceschanged=()=>{JAV=jaVoice()}}
const SAY_RATE=1;
const say=window.__say=t=>{try{if(!window.speechSynthesis||!t)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';if(!JAV)JAV=jaVoice();if(JAV)u.voice=JAV;u.rate=SAY_RATE;u.pitch=1;window.__lastUtt=u;speechSynthesis.speak(u)}catch(e){}};
// v94: kanji back enhancements — key word, stroke order (KanjiVG), tappable parts, look-alike strip, progress, listen
function kHead(x){const v=sampleV(x.kanji);
  return `<div class="khead"><button type="button" class="kbig kstroke ja" data-k="${esc(x.kanji)}" aria-label="Play stroke order for ${esc(x.kanji)}" title="Tap to see stroke order">${esc(x.kanji)}</button><div><div class="kmean">${esc(x.meaning_en)}</div>
   ${v?`<div class="kkw"><a href="#vocab/${encodeURIComponent(v.word)}" class="ja">${esc(v.word)}</a> <span class="ja mut">${esc(v.reading)}</span> <span class="mut">${esc(v.meaning_en.split(';')[0])}</span></div>`:''}
   <div class="kbrow">${kBadges(x)}<button type="button" class="klisten" data-k="${esc(x.kanji)}" aria-label="Listen to readings">🔈</button></div></div></div>`}
function kProg(c){const e=srsDB()['k'+c],t=dn(),out=[];
  if(e){out.push(`Seen ${e.seen||0}×`);const d=(e.d||t)-t;out.push(d<=0?'review due now':`next review in ${ivLabel(d)}`)}
  const ms=store.get('missed',[]).filter(id=>{const q=QBY&&QBY[id];return q&&((q.answer_word||'')+(q.complete_sentence||'')).includes(c)}).slice(0,3);
  if(ms.length)out.push('missed in '+ms.map(id=>`<a href="#rq/${id}">Q${id}</a>`).join(', '));
  return out.length?out.join(' · '):'Not studied yet'}
function kExtra(x){const c=x.kanji,gs=simOf(c);
  const strip=gs.length?`<div class="klk"><span class="lbl">Look-alike</span><div class="klkr">${gs.flatMap(g=>g.members).filter((m,i,a)=>a.findIndex(y=>y.kanji===m.kanji)===i).map(m=>{const inK=KBY[m.kanji],cur=m.kanji===c;const dif=(m.diff_by||'').split(' ')[0];
    const body=`<b class="ja">${esc(m.kanji)}</b><small class="ja dp">${esc(dif)}</small>`;return cur?`<span class="klm cur">${body}</span>`:inK?`<a class="klm" href="#kanji/${encodeURIComponent(m.kanji)}">${body}</a>`:`<span class="klm">${body}</span>`}).join('')}</div></div>`:'';
  return `<p class="kprog">${kProg(c)}</p>${strip}`}
const KVG={};
function kvgLoad(c){const h=c.codePointAt(0).toString(16).padStart(5,'0');if(!KVG[c])KVG[c]=fetch('kvg/'+h+'.txt').then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>t.split('\n').filter(Boolean)).catch(()=>{delete KVG[c];return null});return KVG[c]}
let KCOMP=null;const kcompLoad=()=>KCOMP||(KCOMP=fetch('kvg/comp.json').then(r=>r.json()).catch(()=>{KCOMP=null;return {}}));
async function playStroke(b){const c=b.dataset.k,ds=await kvgLoad(c);if(!ds){b.classList.add('nokvg');setTimeout(()=>b.classList.remove('nokvg'),600);return}
  const red=matchMedia('(prefers-reduced-motion: reduce)').matches;
  b.innerHTML=`<svg viewBox="0 0 109 109" class="kvgsvg" aria-hidden="true">${ds.map(d=>`<path d="${d}" class="ghost"/>`).join('')}${ds.map((d,i)=>`<path d="${d}" class="ink" data-i="${i}"/>`).join('')}</svg>`;b.classList.add('drawing');
  const ps=[...b.querySelectorAll('path.ink')];let t=0;
  ps.forEach(p=>{const L=p.getTotalLength();p.style.strokeDasharray=L;p.style.strokeDashoffset=0;const dur=red?0:Math.max(250,L/90*1000);
    if(!red&&p.animate){p.animate([{strokeDashoffset:L},{strokeDashoffset:0}],{duration:dur,delay:t,fill:'backwards',easing:'linear'});t+=dur+80}});t/=1000;
  clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('drawing'),t*1000+50)}
function partsSheet(p){kcompLoad().then(cm=>{const hits=K.filter(k=>k.kanji!==p&&(cm[k.kanji]||[]).includes(p)).slice(0,60);
  const el=document.createElement('div');el.className='psheet';el.setAttribute('role','dialog');el.setAttribute('aria-label','Kanji containing '+p);
  el.innerHTML=`<div class="psbg"></div><div class="pspanel"><div class="psh"><b><span class="ja">${esc(p)}</span> appears in</b><button class="hb icon psx" aria-label="Close">✕</button></div>${hits.length?`<div class="psl">${hits.map(k=>`<a href="#kanji/${encodeURIComponent(k.kanji)}" class="psk"><b class="ja">${esc(k.kanji)}</b><small>${esc(k.meaning_en.split(';')[0])}</small></a>`).join('')}</div>`:'<p class="mut sm">No bank kanji use this part.</p>'}</div>`;
  document.body.appendChild(el);const raw=()=>el.remove();ovOpen(raw);const close=()=>{raw();ovDrop()};el.querySelector('.psbg').onclick=close;el.querySelector('.psx').onclick=close;
  el.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setTimeout(raw,0)))})}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.kstroke,.klisten,.mpc[data-p]');if(!t)return;e.preventDefault();e.stopPropagation();
  if(t.classList.contains('kstroke'))return playStroke(t);
  if(t.classList.contains('klisten')){const x=KBY[t.dataset.k];if(!x)return;const v=sampleV(x.kanji);const kun=(x.kunyomi||[]).map(r=>r.replace(/[.\-]/g,''));
    window.__say([x.kanji,x.onyomi.length?'音読み、'+x.onyomi.join('、'):'',kun.length?'訓読み、'+kun.join('、'):'',v?v.word:''].filter(Boolean).join('。'));return}
  const p=t.dataset.p,mn=t.closest('.mnemo'),own=mn&&mn.dataset.c;if(KBY[p]&&p!==own){location.hash='kanji/'+encodeURIComponent(p);return}partsSheet(p)},true);
document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('.kstroke,.klisten,.mpc[data-p]'))e.stopPropagation()},true);
const srsDB=()=>store.get('srs',{}),srsCfg=()=>{const c=store.get('srsCfg',{});return {ss:[10,20,30,50].includes(c.ss)?c.ss:20}};
const simGroup=c=>SIM.find(g=>g.kanji.includes(c)&&g.kanji.length>=2);
const sampleV=c=>V.find(v=>(v.kanji||[]).includes(c)&&v.word.length>1)||V.find(v=>(v.kanji||[]).includes(c));
function sched(st,g){st=Object.assign({ef:2.5,iv:0,reps:0,lap:0,seen:0},st||{});const t=dn();let iv;
  if(g===1){if(st.reps)st.lap++;st.ef=Math.max(1.3,st.ef-.2);iv=0}
  else if(st.iv<1)iv={2:1,3:1,4:3}[g];
  else{const b=st.iv;iv=g===2?Math.max(b+1,Math.round(b*1.2)):g===3?Math.max(b+2,Math.round(b*st.ef)):Math.max(b+3,Math.round(b*st.ef*1.3))}
  if(g===2)st.ef=Math.max(1.3,st.ef-.15);if(g===4)st.ef=Math.min(2.8,st.ef+.15);
  if(g===4)iv=Math.max(iv,14);
  if(g>1)st.reps++;st.seen++;st.iv=Math.min(3650,iv);st.d=t+st.iv;st.last=t;st.ls=Date.now();return st}
// v90: grade from Cards view into the same SRS store Study uses (Again=1, Unsure=2, Know=3)
function cardGrade(key,g){const db=srsDB(),was=db[key];db[key]=sched(was,g);store.set('srs',db);const d=dn();
  if(!was){const n=store.get('srsNew',{});n[d]=n[d]||{w:0,k:0};n[d][key[0]]++;for(const k in n)if(+k<d-30)delete n[k];store.set('srsNew',n);if(key[0]==='w')store.set('srsPri',store.get('srsPri',[]).filter(k=>k!==key))}
  const lg=store.get('srsLog',{});lg[d]=lg[d]||{r:0,ok:0,n:0};if(was&&was.iv>=1){lg[d].r++;if(g>1)lg[d].ok++}else lg[d].n++;store.set('srsLog',lg);logActivity()}
// known = SRS interval >= 7 days (or Words marked Know with no SRS entry); learning = in SRS below that, or marked Don't know; new = never graded
function cardProg(list,isV,lv){const db=srsDB(),st=isV?store.get('vocabStatus',{}):{};let kn=0,le=0,nw=0;
  for(const x of list){const e=db[isV?'w'+x.id:'k'+x.kanji];if(e){if(e.iv>=7)kn++;else le++}else if(isV&&st[x.id]==='know')kn++;else if(isV&&st[x.id]==='dont')le++;else nw++}
  const lab=isV?'Words':(lv&&lv!=='all'?String(lv).toUpperCase():'All');
  return `<span class="cpl">${esc(lab)}:</span> <b>${kn}</b> known · <b>${le}</b> learning · <b>${nw}</b> new`}
const ivLabel=d=>d<1?'<10m':d<31?d+'d':d<365?(d/30).toFixed(d<60?1:0)+'mo':(d/365).toFixed(1)+'y';
function newToday(){const n=store.get('srsNew',{})[dn()]||{w:0,k:0};return n}
function buildQueue(mode){const db=srsDB(),t=dn(),cfg=srsCfg(),nt=newToday(),wantW=mode!=='kanji',wantK=mode!=='words';
  const due=Object.keys(db).filter(k=>db[k].d<=t&&(k[0]==='w'?wantW:wantK)&&(k[0]==='w'?VBY[+k.slice(1)]:KBY[k.slice(1)])).sort((a,b)=>db[a].d-db[b].d);
  const pri=store.get('srsPri',[]).filter(k=>!db[k]&&VBY[+k.slice(1)]),priSet=new Set(pri);
  const nw=wantW?[...pri.slice(0,15),...V.map(v=>'w'+v.id).filter(k=>!db[k]&&!priSet.has(k))]:[];
  const kWanted=[];if(wantK){const seen=new Set();for(const k of [...due,...nw])if(k[0]==='w')for(const c of kOfW(VBY[+k.slice(1)]))if(!db['k'+c]&&!seen.has(c)){seen.add(c);kWanted.push('k'+c)}
    for(const v of V)for(const c of kOfW(v))if(!db['k'+c]&&!seen.has(c)){seen.add(c);kWanted.push('k'+c)}}
  const nk=kWanted;
  // interleave: each word followed by its (queued) kanji
  const weave=(words,kan)=>{const pool=new Set(kan),out=[];let n=0;for(const w of words){out.push(w);for(const c of kOfW(VBY[+w.slice(1)]))if(pool.has('k'+c)){pool.delete('k'+c);out.push('k'+c)}
     if(++n%3===0&&pool.size&&mode==='mixed'){const f=[...pool][0];pool.delete(f);out.push(f)}}return out.concat([...pool])};
  const dueW=due.filter(k=>k[0]==='w'),dueK=due.filter(k=>k[0]==='k');
  const batch=weave(nw,nk).slice(0,cfg.ss),bw=batch.filter(k=>k[0]==='w').length;
  return {items:[...weave(dueW,dueK),...batch],due:due.length,nw:bw,nk:batch.length-bw,avail:nw.length+nk.length,pri:Math.min(15,pri.length)}}
// v100: no 'type the reading' card when the headword has no kanji (e.g. あせる)
const hasKanji=w=>/[\u3400-\u9fff\uf900-\ufaff々]/.test(w||'');
function wordTypes(v){const t=hasKanji(v.word)?['wr','mw','ty']:['wr','mw'];if(v.example_ja&&v.example_ja.includes(v.word))t.splice(2,0,'cz');return t}
window.__n1test={mq:()=>MQ,mqChoices,mqCloze,mqOrder,mqForm,hasKanji,wordTypes:v=>wordTypes(v),words:()=>V,mc:()=>SS&&SS.items[SS.i]&&SS.items[SS.i].mc,forceK:(c,t)=>{if(!SS||!KBY[c])return false;SS.items[SS.i]={key:'k'+c,type:t};SS.shown=false;SS.known=null;SS.graded=false;studyCard();return true},wd:(w,cz)=>{const v=V.find(x=>x.word===w);return v?wordDistractors(v,cz).map(x=>x.word):null},rd:w=>{const v=V.find(x=>x.word===w);return v?readingDistractors(v.word,v.reading,v.kanji):null},force:(w,t)=>{const v=V.find(x=>x.word===w);if(!SS||!v)return false;SS.items[SS.i]={key:'w'+v.id,type:t};SS.known=null;SS.shown=false;SS.known=null;SS.graded=false;studyCard();return true}};
function kanjiTypes(c){const t=['km'];if(sampleV(c))t.push('kw');if(simGroup(c)&&sampleV(c))t.push('ks');return t}
function pickType(key,st){const ts=key[0]==='w'?wordTypes(VBY[+key.slice(1)]):kanjiTypes(key.slice(1));if(!st||!st.seen)return ts[0];return ts[(st.seen+key.length)%ts.length]}
// v126: multiple-choice recall. mw/cz -> pick the word; wr (kanji) & kw -> pick the reading; wr (kana) -> pick the meaning.
// Distractors: shared / look-alike kanji, similar readings, same part of speech; never a duplicate or another right answer.
const MC_T={mw:1,cz:1,wr:1,kw:1};
const posKey=p=>String(p||'').split(/[\/;(]/)[0].trim();
function lev(a,b){a=[...a];b=[...b];const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return d[b.length]}
const MCS={},mcSim=c=>MCS[c]||(MCS[c]=[...new Set(SIM.filter(g=>g.kanji.includes(c)).flatMap(g=>g.kanji))].filter(x=>x!==c));
const mnorm=s=>String(s||'').toLowerCase().replace(/\(.*?\)/g,'').split(/[;,]/).map(x=>x.trim().replace(/^(to|a|an|the) /,'')).filter(Boolean);
function sameMeaning(a,b){const A=mnorm(a),B=new Set(mnorm(b));return A.some(x=>B.has(x))}
function wordScore(v,w){const vk=v.kanji||[],wk=w.kanji||[];let s=0;
  for(const c of wk){if(vk.includes(c))s+=3;else if(vk.some(k=>mcSim(k).includes(c)))s+=3}
  const ld=lev(hira(v.reading),hira(w.reading));if(ld<=1)s+=3;else if(ld<=2)s+=1.5;
  if(hira(w.reading)[0]===hira(v.reading)[0])s+=.5;
  if(posKey(w.part_of_speech)===posKey(v.part_of_speech))s+=2;
  if(hasKanji(w.word)===hasKanji(v.word))s+=.5;if(Math.abs(w.word.length-v.word.length)<=1)s+=.5;
  return s+Math.random()*.9}
function pickTop(c,n){const out=[];for(const x of c.sort((a,b)=>b.s-a.s)){if(out.length>=n)break;out.push(x.v)}return out}
function wordDistractors(v,cloze){const r=hira(v.reading),cand=[];
  for(const w of V){if(w.id===v.id||w.word===v.word||hira(w.reading)===r||sameMeaning(w.meaning_en,v.meaning_en))continue;
    if(cloze&&(w.word.includes(v.word)||v.word.includes(w.word)||(v.example_ja||'').includes(w.word)))continue;
    cand.push({v:w,s:wordScore(v,w)})}
  const top=pickTop(cand,8),out=[];for(const w of shuffle(top.slice(0,6)).concat(top.slice(6)))if(out.length<3&&!out.some(o=>o.word===w.word))out.push(w);return out}
const DK='かがきぎくぐけげこごさざしじすずせぜそぞただちぢつづてでとどはばひびふぶへべほぼ';
function readVariants(r){const out=new Set(),A=[...r],add=a=>{const s=a.join('');if(s&&s!==r)out.add(s)};
  const vowel=ch=>{const i='あいうえおかきくけこがぎぐげごさしすせそざじずぜぞたちつてとだぢづでどなにぬねのはひふへほばびぶべぼぱぴぷぺぽまみむめもやゆよらりるれろわ'.indexOf(ch);return i<0?(/[ゃ]/.test(ch)?'a':/[ゅ]/.test(ch)?'u':/[ょ]/.test(ch)?'o':''):'aiueo'[i%5]};
  A.forEach((ch,i)=>{const nx=A[i+1];
    if(ch==='う'&&i>0&&/[ou]/.test(vowel(A[i-1])))add(A.slice(0,i).concat(A.slice(i+1)));
    else if(/[ou]/.test(vowel(ch))&&nx!=='う'&&!/[ゃゅょ]/.test(nx||''))add(A.slice(0,i+1).concat('う',A.slice(i+1)));
    if(ch==='っ')add(A.slice(0,i).concat(A.slice(i+1)));
    else if(i>0&&/[かきくけこさしすせそたちつてとぱぴぷぺぽ]/.test(ch)&&A[i-1]!=='っ'&&A[i-1]!=='ん'&&!/[ゃゅょ]/.test(A[i-1]))add(A.slice(0,i).concat('っ',A.slice(i)));
    const d=DK.indexOf(ch);if(d>=0){const b=A.slice();b[i]=DK[d%2?d-1:d+1];add(b)}
    if(/[ゃゅょ]/.test(ch))for(const y of 'ゃゅょ')if(y!==ch){const b=A.slice();b[i]=y;add(b)}
    if(ch==='ん'&&i>0)add(A.slice(0,i).concat(A.slice(i+1)))});
  return [...out]}
// on'yomi swaps: split the reading into per-kanji on'yomi, then swap one part for another reading of that kanji or a look-alike's
const onsOf=c=>{const x=KBY[c];return x?[...new Set((x.onyomi||[]).map(o=>hira(o.replace(/[.\-]/g,''))))]:[]};
function onSwaps(word,r){const ks=[...word];if(!ks.length||ks.some(c=>!KBY[c]))return[];const out=new Set();
  const go=(i,pos,parts)=>{if(i===ks.length){if(pos===r.length)parts.forEach((pt,j)=>{const alts=[...onsOf(ks[j]),...mcSim(ks[j]).flatMap(onsOf)];
      for(const a of alts){for(const v of [a,a.replace(/[つくきち]$/,'っ')])if(v!==pt)out.add(parts.map((q,m)=>m===j?v:q).join(''))}});return}
    for(const o of onsOf(ks[i]))for(const v of [o,o.replace(/[つくきち]$/,'っ')])if(r.startsWith(v,pos))go(i+1,pos+v.length,parts.concat(v))};
  go(0,0,[]);out.delete(r);return [...out]}
function readingDistractors(word,reading,kj){const r=hira(reading),bad=new Set([r,...V.filter(w=>w.word===word).map(w=>hira(w.reading))]);
  const real=V.filter(w=>w.word!==word&&(w.kanji||[]).some(c=>(kj||[]).includes(c)||(kj||[]).some(k=>mcSim(k).includes(c)))).map(w=>hira(w.reading)).filter(x=>Math.abs(x.length-r.length)<=1&&lev(x,r)<=2);
  const on=shuffle(onSwaps(word,r)),syn=shuffle(readVariants(r)).sort((a,b)=>lev(a,r)-lev(b,r));const out=[];
  for(const x of on.slice(0,2).concat(shuffle(real).slice(0,1),syn,on,real))if(out.length<3&&!bad.has(x)&&!out.includes(x))out.push(x);
  if(out.length<3)for(const w of shuffle(V))if(out.length<3){const x=hira(w.reading);if(!bad.has(x)&&!out.includes(x)&&Math.abs(x.length-r.length)<=1)out.push(x)}
  return out}
function meaningDistractors(v){const cand=V.filter(w=>w.id!==v.id&&!sameMeaning(w.meaning_en,v.meaning_en)&&w.meaning_en!==v.meaning_en).map(w=>({v:w,s:wordScore(v,w)}));
  const out=[];for(const w of pickTop(cand,10))if(out.length<3&&!out.some(o=>o.meaning_en===w.meaning_en))out.push(w);return out.map(w=>w.meaning_en)}
const rubyOf=w=>{const x=VW[w];return x&&hasKanji(w)&&x.word_ruby?x.word_ruby:esc(w)};
// it.mc = {kind:'w'|'r'|'m', ans, opts:[...]} ; built once per card so resume/re-render keeps the same order
function mcBuild(it){if(it.mc)return it.mc;const k=it.key,t=it.type;let mc=null;
  if(k[0]==='w'){const v=VBY[+k.slice(1)];
    if(t==='mw'||t==='cz')mc={kind:'w',ans:v.word,opts:shuffle([v.word,...wordDistractors(v,t==='cz').map(w=>w.word)])};
    else if(t==='wr')mc=hasKanji(v.word)?{kind:'r',ans:hira(v.reading),opts:shuffle([hira(v.reading),...readingDistractors(v.word,v.reading,v.kanji)])}:{kind:'m',ans:v.meaning_en,opts:shuffle([v.meaning_en,...meaningDistractors(v)])}}
  else if(t==='kw'){const c=k.slice(1),sv=sampleV(c);mc={kind:'r',ans:hira(sv.reading),opts:shuffle([hira(sv.reading),...readingDistractors(sv.word,sv.reading,sv.kanji||[c])])}}
  if(mc&&mc.opts.length<2)mc=null;it.mc=mc;return mc}
function mcHTML(mc){return `<div class="mcq${mc.kind==='m'?' mcm':''}">${mc.opts.map((o,i)=>`<button type="button" class="mcopt${mc.kind==='m'?'':' ja'}" data-i="${i}"><span class="ck">${i+1}</span><span class="cv">${mc.kind==='w'?rubyOf(o):esc(o)}</span></button>`).join('')}</div>`}
function mcPick(it,i){if(!SS||SS.shown||SS.graded)return;const mc=it.mc,ai=mc.opts.indexOf(mc.ans),right=i===ai;
  app.querySelectorAll('.mcopt').forEach(o=>{const j=+o.dataset.i;o.disabled=true;if(j===ai)o.classList.add('ok');else if(j===i)o.classList.add('bad')});
  setTimeout(()=>autoGrade(it,right?3:1,i<0?'idk':right),reduced()?0:450)}
// auto-grade: record the grade (wrong / don't know = Again, the same as before), flip to the back, then Next →; Change / Undo stay available
function autoGrade(it,g,how){if(!SS||SS.graded)return;const keys=['srs','srsNew','srsLog','srsPri'],snap={};keys.forEach(k=>snap[k]=localStorage.getItem('n1_'+k));
  const ss={i:SS.i,res:{...SS.res},again:{...SS.again},items:SS.items.slice()},was=srsDB()[it.key];grade(it,g,true);
  const restore=()=>{keys.forEach(k=>snap[k]==null?localStorage.removeItem('n1_'+k):localStorage.setItem('n1_'+k,snap[k]));delete it.g;Object.assign(SS,ss,{graded:false})};
  SS.known={it,restore,was,g,how};reveal(it);knownBar(it,false)}
let SS=null;
function studyHome(){const q=buildQueue('mixed'),qw=buildQueue('words'),qk=buildQueue('kanji'),cfg=srsCfg();
  app.innerHTML=`<div class="ph"><h1 class="pt">Study 学習</h1><a class="btn sm ghost" href="#studyguide">How to study</a></div>
  ${todayCard(q,false)}
  <div class="card stmodes"><button class="btn primary full" id="sm">▶ Mixed session <small>${q.items.length} cards</small></button>
   <div class="two"><button class="btn" id="sw">語 Words only <small>${qw.items.length}</small></button><button class="btn" id="sk">漢 Kanji only <small>${qk.items.length}</small></button></div></div>
  <div class="card"><h3>Session size</h3><div class="lim ssz">${[10,20,30,50].map(n=>`<button class="btn sm${cfg.ss===n?' primary':' ghost'}" data-n="${n}">${n}</button>`).join('')}</div>
   </div>`;
  $('#sm').onclick=()=>location.hash='study/mixed';$('#sw').onclick=()=>location.hash='study/words';$('#sk').onclick=()=>location.hash='study/kanji';
  app.querySelectorAll('.ssz button').forEach(b=>b.onclick=()=>{store.set('srsCfg',{ss:+b.dataset.n});studyHome()})}
function todayCard(q,cta=true){const mins=Math.max(1,Math.ceil((q.due*10+(q.nw+q.nk)*25)/60)),sk=streak();
  return `<div class="card today"><div class="td-h"><span class="td-k">今日</span><div><b>Today's study</b></div></div>
   <div class="td-n"><div><b>${q.due}</b><small>due</small></div><div><b>${q.avail}</b><small>new avail.</small></div><div><b>${sk}🔥</b><small>streak</small></div><div><b>~${q.items.length?mins:0}</b><small>min</small></div></div>
   ${q.pri?`<p class="sm td-p">🎯 ${q.pri} word${q.pri>1?'s':''} from quiz mistakes queued</p>`:''}
   ${cta?`<div class="td-a"><a class="btn primary" id="tdgo" href="#study/mixed">${q.items.length?'▶ Start':'✓ All done — study more'}</a><a class="btn ghost" href="#study">Options</a></div>`:''}</div>`}
function studyStart(mode){const q=buildQueue(mode);const tn=store.get('swTips',0);if(tn<3)store.set('swTips',tn+1);SS={tip:tn<3,mode,items:mode==='due'?q.items.slice(0,q.due):mode==='new'?q.items.slice(q.due):q.items.slice(),i:0,done:0,again:{},res:{1:0,2:0,3:0,4:0}};if(!SS.items.length)return studyDone();studyCard()}
function studyDone(){const r=SS?SS.res:{1:0,2:0,3:0,4:0},n=r[1]+r[2]+r[3]+r[4];
  app.innerHTML=`<div class="card sdone"><div class="dseal" aria-hidden="true">${n?'済':'<span class="dck">✓</span>'}</div><div class="dpill">${n?'お疲れさま':'今日は完了'}</div><h2>${n?`Session complete · ${n} cards`:'Nothing due right now'}</h2>
   ${n?`<p class="mut">Again ${r[1]} · Hard ${r[2]} · Good ${r[3]} · Easy ${r[4]}</p>`:'<p class="mut">Every card has been seen and no reviews are due. Come back later for reviews.</p>'}
   ${(()=>{const nq=buildQueue(SS?SS.mode:'mixed');return nq.items.length?`<p class="sm">${nq.due?nq.due+' due · ':''}${nq.avail} new cards still available</p><div class="td-a"><button class="btn primary" id="kgo">Keep going → next ${Math.min(nq.items.length,nq.due+srsCfg().ss)}</button></div>`:''})()}
   ${tdAfterStudy(SS&&SS.mode,n)}<div class="td-a"><a class="btn${n?'':' primary'}" href="#home">Home</a><a class="btn" href="#study">Study options</a></div></div>`;
  const kg=$('#kgo');if(kg)kg.onclick=()=>studyStart(SS?SS.mode:'mixed')}
function pkHint(){return ''}
function pkWord(v,mean){const hk=hasKanji(v.word),r=hk?`<span class="ja">${esc(v.reading)}</span>`:'',m=mean?`<span class="pkm">${hk?' · ':''}${esc(v.meaning_en)}</span>`:'';return `${pkHint()}<div class="speek" id="pk" hidden aria-live="polite"><div class="pkw ja">${hk&&v.word_ruby?v.word_ruby:esc(v.word)}</div>${r||m?`<p class="pkr">${r}${m}</p>`:''}</div>`}
function frontHTML(it){const k=it.key,isW=k[0]==='w',t=it.type;
  if(isW){const v=VBY[+k.slice(1)];
    if(t==='wr'&&it.mc)return it.mc.kind==='r'?`<p class="sp">Choose the <b>reading</b></p><div class="sbig ja">${esc(v.word)}</div>${mcHTML(it.mc)}`:`<p class="sp">Choose the <b>meaning</b></p><div class="sbig ja">${esc(v.word)}</div>${mcHTML(it.mc)}`;
    if(t==='wr')return `<p class="sp">${hasKanji(v.word)?'Read it — recall the <b>reading</b> and <b>meaning</b>':'Recall the <b>meaning</b>'}</p><div class="sbig ja">${esc(v.word)}</div>${pkHint()}<div class="speek" id="pk" hidden aria-live="polite"><p class="pkr"><span class="ja">${esc(v.reading)}</span><span class="pkm"> · ${esc(v.meaning_en)}</span></p>${v.example_ja?`<p class="pkx ja" data-exw="${v.id}">${furi&&v.example_ja_ruby?v.example_ja_ruby:esc(v.example_ja)}</p><p class="pke mut sm">${esc(v.example_en||'')}</p>`:''}</div>`;
    if(t==='mw'&&it.mc)return `<div class="smean">${esc(v.meaning_en)}</div>${v.part_of_speech?`<p class="mut sm">${esc(v.part_of_speech)}</p>`:''}${mcHTML(it.mc)}`;
    if(t==='cz'&&it.mc)return `<div class="scloze ja">${esc(v.example_ja).replace(esc(v.word),'<b class="blank">＿＿＿</b>')}</div>${v.example_en?`<p class="mut sm">${esc(v.example_en)}</p>`:''}${mcHTML(it.mc)}`;
    if(t==='mw')return `<p class="sp">Recall the <b>Japanese word</b></p><div class="smean">${esc(v.meaning_en)}</div><p class="mut sm">${esc(v.part_of_speech||'')}</p>${pkWord(v,0)}`;
    if(t==='cz')return `<p class="sp">Fill the blank — recall the <b>word</b></p><div class="scloze ja">${esc(v.example_ja).replace(esc(v.word),'<b class="blank">＿＿＿</b>')}</div><p class="mut sm">${esc(v.example_en)}</p>${pkWord(v,1)}`;
    return `<p class="sp">Type the <b>reading</b> in kana</p><div class="sbig ja">${esc(v.word)}</div><div class="tyw"><input id="ty" lang="ja" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ひらがなで…"><button class="btn primary" id="tyc">Check</button></div>`}
  const c=k.slice(1),x=KBY[c],sv=sampleV(c);
  if(t==='km')return `<p class="sp">Recall the <b>meaning</b> and <b>on/kun</b> readings</p><div class="sbig kj">${esc(c)}</div>${pkHint()}<div class="speek kpeek" id="pk" hidden aria-live="polite"><p class="pkr"><span class="pkm">${esc(x.meaning_en)}</span></p><p class="pkk">${x.onyomi.length?onHTML(x.onyomi,1):''} ${x.kunyomi.length?kunHTML(x.kunyomi,1):''}</p></div>`;
  if(t==='kw'&&it.mc)return `<p class="sp">Choose the <b>reading</b></p><div class="sbig ja">${esc(sv.word).replace(esc(c),`<span class="kh">${esc(c)}</span>`)}</div>${mcHTML(it.mc)}`;
  if(t==='kw'){const v=V.find(w=>w.word===sv.word)||sv;  // v57: kanji-card peek
    return `<p class="sp">Read this word — focus on <b>${esc(c)}</b></p><div class="sbig ja">${esc(sv.word).replace(esc(c),`<span class="kh">${esc(c)}</span>`)}</div>${pkHint()}<div class="speek kpeek" id="pk" hidden aria-live="polite"><p class="pkr"><span class="ja">${esc(v.reading||sv.reading||'')}</span><span class="pkm"> · ${esc(v.meaning_en||sv.meaning_en||'')}</span></p><p class="pkk"><b class="ja">${esc(c)}</b> ${x.onyomi.length?onHTML(x.onyomi,1):''} ${x.kunyomi.length?kunHTML(x.kunyomi,1):''}</p>${v.example_ja?`<p class="pkx ja" data-exw="${v.id}">${furi&&v.example_ja_ruby?v.example_ja_ruby:esc(v.example_ja)}</p><p class="pke mut sm">${esc(v.example_en||'')}</p>`:''}</div>`}
  const g=simGroup(c);return `<p class="sp">Which kanji completes the word?</p><div class="sbig ja">${esc(sv.word).replace(esc(c),'<span class="kq">◯</span>')}</div><p class="mut">${esc(sv.reading)} · ${esc(sv.meaning_en)}</p>
   <div class="kopts">${shuffle(g.kanji).map(o=>`<button class="kopt" data-c="${esc(o)}">${esc(o)}</button>`).join('')}</div>`}
function mnemo(cs){return cs.map(c=>{const x=KBY[c];if(!x)return'';return `<li><b class="ja">${esc(c)}</b> ${esc((x.meaning_en||'').split(';')[0])} — radical <b class="ja">${esc(x.radical||'?')}</b>${x.stroke_count?` · ${x.stroke_count} strokes`:''}${x.onyomi&&x.onyomi.length?` · 音 ${esc(x.onyomi.join('、'))}`:''}</li>`}).join('')}
function backHTML(it){const k=it.key,isW=k[0]==='w',st=srsDB()[k]||{},leech=(st.lap||0)>=4,note=store.get('srsNote',{})[k]||'';
  const lb=leech?`<div class="leech"><b>🩹 Leech</b> — missed ${st.lap} times. ${(()=>{const cs=isW?kOfW(VBY[+k.slice(1)]):[k.slice(1)];
   return cs.length?`Break it down:<ul>${mnemo(cs)}</ul>`:''})()}<textarea id="mn" rows="2" placeholder="Write your own mnemonic…">${esc(note)}</textarea></div>`:'';
  if(isW){const v=VBY[+k.slice(1)];
    const hk=hasKanji(v.word),sayW=`<button class="say" data-t="${esc(v.word)}" aria-label="Say word">🔊</button>`;
    return `<div class="sans"><div class="sbig ja">${hk&&v.word_ruby?(furi?v.word_ruby:esc(v.word)):esc(v.word)}${hk?'':' '+sayW}</div>${hk?`<div class="srd">${esc(v.reading)} ${sayW}</div>`:''}
     <div class="smean">${esc(v.meaning_en)}${v.part_of_speech?` <span class="spos">${esc(v.part_of_speech)}</span>`:''}</div>
     ${v.example_ja?`<div class="sex"><div class="ja"><span data-exw="${v.id}">${furi&&v.example_ja_ruby?v.example_ja_ruby:esc(v.example_ja)}</span> <button class="say" data-t="${esc(v.example_ja)}" aria-label="Say example">🔊</button></div><div class="mut sm">${esc(v.example_en)}</div></div>`:''}
     <div class="slinks">${kOfW(v).map(c=>`<a class="chip ja" href="#kanji/${encodeURIComponent(c)}">${esc(c)}</a>`).join('')}<a class="sm" href="#vocab/${encodeURIComponent(v.word)}">Open card →</a></div>${lb}</div>`}
  const c=k.slice(1),x=KBY[c],g=simGroup(c),sw=V.filter(v=>(v.kanji||[]).includes(c)).slice(0,3);
  return `<div class="sans"><div class="sbig kj">${esc(c)}</div><div class="smean">${esc(x.meaning_en)}</div>
   <div class="kread"><span class="lbl rlon">音</span> ${onHTML(x.onyomi)}</div><div class="kread"><span class="lbl rlkun">訓</span> ${kunHTML(x.kunyomi)}</div>
   ${sw.length?`<ul class="ksw exl">${sw.map(v=>`<li><span class="ja">${furi&&v.word_ruby?v.word_ruby:esc(v.word)}</span> <span class="exr sm">${esc(v.reading)}</span> <span class="mut sm">${esc(v.meaning_en)}</span> <button class="say" data-t="${esc(v.word)}" aria-label="Say">🔊</button></li>`).join('')}</ul>`:''}
   <div class="slinks"><a class="sm" href="#kanji/${encodeURIComponent(c)}">Open card →</a></div>${lb}</div>`}
function studyCard(){const it0=SS.items[SS.i];if(!it0)return studyDone();
  const it=typeof it0==='string'?{key:it0}:it0;SS.items[SS.i]=it;const db=srsDB();if(!it.type)it.type=pickType(it.key,db[it.key]);
  if(it.type==='ty'&&it.key[0]==='w'&&!hasKanji((VBY[+it.key.slice(1)]||{}).word))it.type=pickType(it.key,db[it.key]);
  if(MC_T[it.type])mcBuild(it);
  const st=db[it.key],isNew=!st,tot=SS.items.length,isMC=!!it.mc;
  app.innerHTML=`<div class="qtop">${fmBtns()}<div class="qprog"><div style="width:${SS.i*100/tot}%"></div></div><span class="mut sm">${SS.i+1}/${tot}</span>${aaBtn()}</div>
  <div class="scard" id="sc"><div class="stag"><span class="pill${it.key[0]==='w'?'':' sub'}">${it.key[0]==='w'?'語 word':'漢 kanji'}</span>${isNew?'<span class="pill n">new</span>':''}${st&&st.lap>=4?'<span class="pill red">leech</span>':''}${it.re?'<span class="pill sub">again</span>':''}</div>
   <div class="sfront">${frontHTML(it)}</div><div class="sback"></div></div>
  <div class="stbar" id="sbar">${isMC?'<div class="frow mcbar"><button class="btn ghost sm" id="idk" type="button">I don’t know</button></div>':'<div class="frow"><button class="btn knw" id="knw" type="button">I know this ✓</button><button class="btn primary" id="rv">Show answer</button></div>'}</div>`;
  if(isMC){app.querySelectorAll('.mcopt').forEach(b=>b.onclick=()=>mcPick(it,+b.dataset.i));$('#idk').onclick=()=>mcPick(it,-1)}else{
  $('#knw').onclick=()=>knowIt(SS.items[SS.i]);
  if($('#pk'))$('#sc').addEventListener('click',e=>{if(SS.shown||e.target.closest('a,button,input,.say,rt'))return;togglePeek()});
  $('#rv').onclick=()=>reveal(it);}
  const ty=$('#ty');if(ty){const v=VBY[+it.key.slice(1)],ok=()=>hira(ty.value)===hira(v.reading);let comp=false;ty.focus({preventScroll:true});
    ty.addEventListener('compositionstart',()=>comp=true);ty.addEventListener('compositionend',()=>{comp=false;if(ok())reveal(it,true)});
    ty.oninput=e=>{if(!comp&&!e.isComposing&&ok())reveal(it,true)};$('#tyc').onclick=()=>reveal(it,ok());
    ty.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();reveal(it,ok())}}}
  app.querySelectorAll('.kopt').forEach(b=>b.onclick=()=>{const right=b.dataset.c===it.key.slice(1);app.querySelectorAll('.kopt').forEach(o=>{o.disabled=true;if(o.dataset.c===it.key.slice(1))o.classList.add('ok');else if(o===b)o.classList.add('bad')});setTimeout(()=>reveal(it,right),reduced()?0:450)})}
// v50 peek (word→reading/meaning front): tap blank card area toggles reading + example; one history step; never grades
function peekRaw(){const p=document.getElementById('pk');if(p){p.hidden=true;const sc=document.getElementById('sc');if(sc)sc.classList.remove('peeking')}}
function closePeek(){const p=document.getElementById('pk');if(p&&!p.hidden){peekRaw();ovDrop()}}
function togglePeek(){const p=document.getElementById('pk');if(!p)return;if(p.hidden){p.hidden=false;store.set('peekSeen',1);$('#sc').classList.add('peeking');ovOpen(peekRaw)}else closePeek()}
const GBTNS=[[4,'Easy'],[3,'Good'],[2,'Hard'],[1,'Again']];
function reveal(it,auto){if(SS.shown)return;closePeek();SS.shown=true;{const t=document.activeElement;if(t&&t.id==='ty')t.blur()}requestAnimationFrame(()=>{if(window.scrollY>0&&$('#sc'))window.scrollTo(0,0)});const db=srsDB(),st=db[it.key];
  const sc=$('#sc');sc.classList.add('revealed');sc.querySelector('.sback').innerHTML=(auto===true?'<p class="verd ok">✓ Correct</p>':auto===false?'<p class="verd bad">✕ Not quite</p>':'')+backHTML(it);
  const sug=auto===true?3:auto===false?1:0;
  $('#sbar').innerHTML=`<div class="grades">${GBTNS.map(([g,l])=>`<button class="gbtn g${g}${sug===g?' sug':''}" data-g="${g}"><b>${l}</b><small>${ivLabel(sched(st,g).iv)}</small></button>`).join('')}</div>`;
  if(SS.tip)SS.tip=false;
  app.querySelectorAll('.gbtn').forEach(b=>b.onclick=()=>grade(it,+b.dataset.g));
  const mn=$('#mn');if(mn)mn.onchange=()=>{const n=store.get('srsNote',{});n[it.key]=mn.value;store.set('srsNote',n)};
  if(it.key[0]==='w'&&store.get('srsSpeak',false))say(VBY[+it.key.slice(1)].word);
}
function grade(it,g,stay){if(!SS||SS.graded)return;SS.graded=true;const db=srsDB(),was=db[it.key];db[it.key]=sched(was,g);store.set('srs',db);
  if(!was){const n=store.get('srsNew',{}),d=dn();n[d]=n[d]||{w:0,k:0};n[d][it.key[0]]++;for(const k in n)if(+k<d-30)delete n[k];store.set('srsNew',n);
    if(it.key[0]==='w')store.set('srsPri',store.get('srsPri',[]).filter(k=>k!==it.key))}
  const lg=store.get('srsLog',{}),d=dn();lg[d]=lg[d]||{r:0,ok:0,n:0};if(was&&was.iv>=1){lg[d].r++;if(g>1)lg[d].ok++}else lg[d].n++;store.set('srsLog',lg);
  logActivity();SS.res[g]++;it.g=g;
  if(g===1&&(SS.again[it.key]||0)<3){SS.again[it.key]=(SS.again[it.key]||0)+1;SS.items.splice(Math.min(SS.items.length,SS.i+5),0,{key:it.key,re:true})}
  if(stay)return;
  const sc=$('#sc');const next=()=>{SS.i++;SS.shown=false;SS.graded=false;SS.known=null;studyCard();window.scrollTo(0,0)};
  if(sc&&!reduced()){sc.classList.add(g===1?'out-d':g===2?'out-r':'out-l');setTimeout(next,180)}else next()}
document.addEventListener('keydown',e=>{if(!SS||SS.view!=null||!(cur||'').startsWith('study/')||e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')return;
  if(SS.known){if(e.key===' '||e.key==='Enter'||e.key==='ArrowRight'){e.preventDefault();knownNext()}else if(/^[1-4]$/.test(e.key)){const b=document.querySelector('.kg.g'+e.key);if(b)b.click()}return}
  if(!SS.shown&&(e.key===' '||e.key==='Enter')){e.preventDefault();const it=SS.items[SS.i];if(it&&!$('#ty')&&!$('.kopt')&&!$('.mcopt'))reveal(it)}else if(!SS.shown&&/^[1-4]$/.test(e.key)&&$('.mcopt')){const b=document.querySelectorAll('.mcopt')[+e.key-1];if(b)b.click()}else if(SS.shown&&/^[1-4]$/.test(e.key))grade(SS.items[SS.i],+e.key);else if(!SS.shown&&/^[kK]$/.test(e.key)&&SS.items[SS.i]&&$('#knw'))knowIt(SS.items[SS.i]);else if(!SS.shown&&/^[pP]$/.test(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&$('#pk')){e.preventDefault();togglePeek()}});
// v45: "I know this" — new card → first interval 21d (high ease) as a one-time check; review card → Easy. Undo restores everything.
function knowIt(it_){closePeek();return knowIt0(it_)}
// v100: "I know this" records the know grade, then shows the back (like Show answer) with Next →; Undo or change the grade from there.
function knowIt0(it){if(!SS||SS.graded||!it)return;const keys=['srs','srsNew','srsLog','srsPri'],snap={};keys.forEach(k=>snap[k]=localStorage.getItem('n1_'+k));
  const ss={i:SS.i,res:{...SS.res},again:{...SS.again},items:SS.items.slice()},was=srsDB()[it.key],isNew=!was||!(was.iv>=1);
  grade(it,4,true);if(isNew){const db=srsDB(),t=dn(),st=db[it.key];Object.assign(st,{ef:2.8,iv:21,d:t+21,known:1});db[it.key]=st;store.set('srs',db)}
  const restore=()=>{keys.forEach(k=>snap[k]==null?localStorage.removeItem('n1_'+k):localStorage.setItem('n1_'+k,snap[k]));delete it.g;Object.assign(SS,ss,{graded:false})};
  SS.known={it,restore,was};reveal(it);knownBar(it,isNew)}
function knownBar(it,isNew){const K=SS.known;if(!K)return;
  $('#sbar').innerHTML=`<div class="kbar"><p class="kmsg${K.how!=null&&K.how!==true?' bad':''}"><span>${K.how!=null?(K.how===true?'✓ Correct · '+ivLabel(sched(K.was,K.g).iv):K.how==='idk'?'Again · back soon':'✕ Again · back soon'):`✓ Marked as known · ${isNew?'back in 21 days':'Easy'}`}</span><button type="button" class="klink" id="kundo">Undo</button></p>
  <div class="kchg" role="group" aria-label="Change grade"><span class="mut sm">Change:</span>${GBTNS.filter(([g])=>K.how!=null?g!==K.g:g<4).map(([g,l])=>`<button type="button" class="kg g${g}" data-g="${g}">${l} <small>${ivLabel(sched(K.was,g).iv)}</small></button>`).join('')}</div>
  <button type="button" class="btn primary knext" id="knext">Next →</button></div>`;
  $('#knext').onclick=knownNext;
  $('#kundo').onclick=()=>{K.restore();SS.known=null;SS.shown=false;studyCard()};
  app.querySelectorAll('.kg').forEach(b=>b.onclick=()=>{K.restore();SS.known=null;grade(it,+b.dataset.g)})}
function knownNext(){if(!SS||!SS.known)return;SS.known=null;const sc=$('#sc'),next=()=>{SS.i++;SS.shown=false;SS.graded=false;studyCard();window.scrollTo(0,0)};
  if(sc&&!reduced()){sc.classList.add('out-r');setTimeout(next,180)}else next()}
function toast(msg,act,fn){let t=document.querySelector('.toast');if(t)t.remove();t=document.createElement('div');t.className='toast';t.setAttribute('role','status');
  t.innerHTML=`<span>${esc(msg)}</span>${act?`<button type="button">${esc(act)}</button>`:''}`;document.body.appendChild(t);requestAnimationFrame(()=>t.classList.add('show'));
  const kill=()=>{t.classList.remove('show');setTimeout(()=>t.remove(),250)};const tm=setTimeout(kill,4000);if(act)t.querySelector('button').onclick=()=>{clearTimeout(tm);kill();fn()}}
/* v153: the Memory Story section (heading, edit pencil, parts row, story, sound cue, look-alike note) was removed everywhere, as Jun asked. */
function srsMiss(q){const add=[q.answer_word,...Object.values(q.choices||{})].map(w=>VW[w]).filter(Boolean).map(v=>'w'+v.id);if(!add.length)return;
  const p=store.get('srsPri',[]),db=srsDB();for(const k of add){if(db[k]){if(db[k].d>dn()+1){db[k].d=dn()+1}}else if(!p.includes(k))p.push(k)}store.set('srsPri',p.slice(-60));store.set('srs',db)}
function srsStatsHTML(){const db=srsDB(),t=dn(),ks=Object.keys(db),lg=store.get('srsLog',{});let r=0,ok=0;for(const d in lg)if(+d>t-30){r+=lg[d].r;ok+=lg[d].ok}
  const fc=[...Array(7)].map((_,i)=>ks.filter(k=>i===0?db[k].d<=t:db[k].d===t+i).length),mx=Math.max(5,...fc);
  const m=p=>ks.filter(k=>k[0]===p&&db[k].iv>=21).length,l=p=>ks.filter(k=>k[0]===p).length,leech=ks.filter(k=>(db[k].lap||0)>=4).length;
  return `<div class="card"><h3>Study (spaced repetition)</h3><div class="totals">${[['Retention 30d',r?pct(ok,r)+'%':'—'],['Words learning',`${l('w')}/${V.length}`],['Words mastered',m('w')],['Kanji learning',`${l('k')}/${K.length}`],['Kanji mastered',m('k')],['Leeches',leech]].map(([a,b])=>`<div class="tot"><b>${b}</b><span>${a}</span></div>`).join('')}</div>
   <h3 class="sm">Reviews due · next 7 days</h3><div class="chart">${fc.map((n,i)=>{const dd=new Date(Date.now()+i*DAYMS);return `<div class="bar-c"><span class="bv">${n||''}</span><div class="bar" style="height:${n?Math.max(6,n*100/mx):2}%"></div><span class="bl">${i?'日月火水木金土'[dd.getDay()]:'今'}</span></div>`}).join('')}</div>
   <p class="mut sm">Mastered = interval ≥ 21 days. Retention = reviews answered Hard/Good/Easy.</p>
   <div class="two"><button class="btn sm" id="bkx">⬇ Export backup</button><label class="btn sm">⬆ Import backup<input type="file" id="bki" accept="application/json,.json" hidden></label></div></div>`}
/* v110 backup & restore: every n1_* localStorage key -> dated json; import validates, then Merge or Replace */
const BK_APP='jlpt-n1-reviewer';
function bkCollect(){const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('n1_'))o[k]=localStorage.getItem(k)}return o}
function bkJSON(){const at=new Date().toISOString();return {name:`n1-backup-${dayKey()}.json`,text:JSON.stringify({app:BK_APP,v:APP_VERSION,at,data:bkCollect()},null,1)}}
async function bkExport(){const {name,text}=bkJSON();let shared=false;
  try{const f=new File([text],name,{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[f]})&&/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)){await navigator.share({files:[f],title:'JLPT N1 Reviewer backup'});shared=true}}catch(e){if(e&&e.name==='AbortError')return false}
  if(!shared){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
  store.set('lastBackup',new Date().toISOString());toast('Backup saved · '+name);return true}
// returns {ok,err,info} ; info = {at,v,keys,answered}
function bkParse(t){let j;try{j=JSON.parse(t)}catch(e){return{ok:false,err:'This file isn’t valid JSON.'}}
  if(!j||j.app!==BK_APP||!j.data||typeof j.data!=='object')return{ok:false,err:'This isn’t a JLPT N1 Reviewer backup.'};
  const ks=Object.keys(j.data).filter(k=>k.startsWith('n1_'));if(!ks.length)return{ok:false,err:'The backup is empty.'};
  for(const k of ks){if(typeof j.data[k]!=='string')return{ok:false,err:'The backup is damaged ('+k+').'};try{JSON.parse(j.data[k])}catch(e){return{ok:false,err:'The backup is damaged ('+k+').'}}}
  let ans=0;try{ans=(JSON.parse(j.data.n1_stats||'{}').answered)||0}catch(e){}
  return{ok:true,j,info:{at:j.at||'',v:j.v||'',keys:ks.length,answered:ans}}}
const bkIsObj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const bkRec=x=>bkIsObj(x)&&('d' in x||'iv' in x||'s' in x)&&!Object.values(x).some(bkIsObj);
const bkW=x=>(x.reps||0)+(x.seen||0)+(x.n||0)+(x.lap||0);
// merge: union of keys; numbers -> max; arrays -> union; schedule records (srs/mistakes/recall) -> the more-practised one; other scalars -> keep this device
function bkMergeVal(a,b){if(a===undefined)return b;if(b===undefined)return a;
  if(typeof a==='number'&&typeof b==='number')return Math.max(a,b);
  if(Array.isArray(a)&&Array.isArray(b)){const seen=new Set(a.map(x=>JSON.stringify(x)));return a.concat(b.filter(x=>!seen.has(JSON.stringify(x))))}
  if(bkRec(a)&&bkRec(b))return bkW(b)>bkW(a)||(bkW(b)===bkW(a)&&(b.d||0)>(a.d||0))?b:a;
  if(bkIsObj(a)&&bkIsObj(b)){const o={...a};for(const k in b)o[k]=bkMergeVal(a[k],b[k]);return o}
  return a}
const BK_KEEP=new Set(['n1_moriMode','n1_theme','n1_ts','n1_furigana','n1_focus','n1_schema']);
function bkApply(j,mode){const d=j.data;
  if(mode==='replace'){Object.keys(localStorage).filter(k=>k.startsWith('n1_')).forEach(k=>localStorage.removeItem(k));for(const k in d)if(k.startsWith('n1_'))localStorage.setItem(k,d[k]);return}
  for(const k in d){if(!k.startsWith('n1_'))continue;const cur=localStorage.getItem(k);if(cur==null){localStorage.setItem(k,d[k]);continue}if(BK_KEEP.has(k))continue;
    if(k==='n1_moriPos'||k==='n1_moriPosW'){try{if((JSON.parse(d[k]).t||0)>(JSON.parse(cur).t||0))localStorage.setItem(k,d[k])}catch(e){}continue}
    if(k==='n1_qLast'){try{const a=JSON.parse(cur),b=JSON.parse(d[k]),o={...a};for(const i in b)if(!o[i]||(b[i][0]||0)>(o[i][0]||0))o[i]=b[i];localStorage.setItem(k,JSON.stringify(o))}catch(e){}continue}
    try{localStorage.setItem(k,JSON.stringify(bkMergeVal(JSON.parse(cur),JSON.parse(d[k]))))}catch(e){}}}
function bkImportFile(f){if(!f)return;f.text().then(t=>{const r=bkParse(t);if(!r.ok){alert(r.err);return}bkConfirm(r)})}
function bkConfirm(r){const old=document.querySelector('.bksheet');if(old)old.remove();const el=document.createElement('div');el.className='ssheet bksheet show';el.setAttribute('role','dialog');el.setAttribute('aria-label','Restore backup');
  const at=r.info.at?new Date(r.info.at):null;
  el.innerHTML=`<div class="ssbg"></div><div class="sspanel"><div class="ssh"><b>Restore backup 復元</b><button class="hb icon" data-a="x" aria-label="Close">✕</button></div>
   <p class="bkinfo">Backup from <b>${at&&!isNaN(at)?esc(at.toLocaleString()):'unknown date'}</b><br><span class="mut sm">${esc(r.info.v||'')} · ${r.info.keys} items · ${r.info.answered} answers</span></p>
   <div class="bkopt"><button class="btn" data-a="merge"><b>Merge</b><small class="mut">Combine with this device: keeps the more-practised record of each card and mistake</small></button>
   <button class="btn" data-a="replace"><b>Replace</b><small class="mut">Erase this device’s progress and use the backup</small></button>
   <button class="btn ghost" data-a="x">Cancel</button></div></div>`;
  document.body.appendChild(el);const close=()=>el.remove();
  el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=b.dataset.a;if(a==='x')return close();if(a==='replace'&&!confirm('Replace all progress on this device with the backup?'))return;bkApply(r.j,a);close();location.reload()});
  el.querySelector('.ssbg').onclick=close;return el}
function bkLastHTML(){const l=store.get('lastBackup','');if(!l)return 'Never backed up';const d=new Date(l);return 'Last backup '+d.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'})}
function bkAgeDays(){const l=store.get('lastBackup','');return l?Math.floor((Date.now()-new Date(l))/864e5):1e9}
function bkNeedRemind(){const st=store.get('stats',{answered:0});if(!(st.answered>0)&&!Object.keys(store.get('srs',{})).length)return false;
  if(bkAgeDays()<7)return false;const sn=store.get('bkSnooze',0);return !(sn&&Date.now()<sn)}
function paintBkDot(){const hs=document.getElementById('hs');if(hs)hs.classList.toggle('bkdot',bkNeedRemind())}
function wireBackup(root=document){const after=ok=>{if(!ok)return;const l=root.querySelector('#bkl');if(l)l.textContent=bkLastHTML();paintBkDot();const cta=root.querySelector('#bkcta');if(cta&&!bkNeedRemind())cta.remove()};
  const x=root.querySelector('#bkx');if(x)x.onclick=()=>bkExport().then(after);
  const go=root.querySelector('#bkgo');if(go)go.onclick=()=>bkExport().then(after);
  const i=root.querySelector('#bki');if(i)i.onchange=e=>{bkImportFile(e.target.files[0]);e.target.value=''}}
function studyGuide(){app.innerHTML=`<div class="ph"><h1 class="pt">How to study 学習法</h1></div>
 <div class="card guidec"><h3>Why this works</h3><p><b>Active recall</b> — trying to pull the answer out of memory <i>before</i> you see it strengthens memory far more than re-reading. Every card asks you to produce something: a reading, a meaning, a word, the right kanji.</p>
 <p><b>Spaced repetition</b> — each card comes back just as you're about to forget it. Good answers push it further out (1d → 3d → 8d → 3 weeks…); Again brings it back today. A few minutes a day beats hours of cramming.</p>
 <p><b>Variety</b> — the same word is tested in different ways (read it, write it from English, fill a blank, type the kana), and kanji are shown right after the words that use them, so knowledge connects instead of staying isolated.</p></div>
 <div class="card guidec"><h3>Daily routine · ~15 min</h3><ol><li><b>Reviews first</b> — clear everything due. Don't skip days; reviews pile up.</li><li><b>New cards</b> — no daily limit. They come in batches (session size, default 20); tap “Keep going” for more. Remember: every new card means reviews in the coming days, so add more only if your reviews stay under ~15 min.</li><li><b>Quiz mistakes</b> — words from questions you miss are queued automatically as priority cards.</li><li>Finish with a short quiz or one 読解 passage to see words in context.</li><li><b>Shortcuts</b> — swipe left = next (an unanswered card is skipped and comes back later, no grade), swipe right = look at the previous card (read-only); tap the empty part of the card front to peek at the hidden word, reading or meaning (tap again to hide; peeking never grades); after the answer is showing, swipe left = Good (I know it), swipe right = Hard (not sure), swipe up or down = Again (don’t know); Back still goes one step; on a keyboard, P peeks, Space shows the answer and 1–4 grade (1 Again, 4 Easy).</li></ol></div>
 <div class="card guidec"><h3>Grading honestly</h3><ul><li><b>Again</b> — you didn't recall it (or only after seeing it).</li><li><b>Hard</b> — recalled with real effort or partly wrong.</li><li><b>Good</b> — recalled after a moment's thought. Most answers.</li><li><b>Easy</b> — instant, effortless.</li></ul><p class="mut sm">Swipe left = Good (I know it), right = Hard (not sure), up or down = Again (don’t know). Say the word out loud — 🔊 plays it.</p></div>
 <div class="card guidec"><h3>Tips</h3><ul><li>Say readings aloud and picture the kanji before revealing.</li><li>Cards missed 4+ times become <b>leeches</b>: read the kanji breakdown and write your own mnemonic in the box.</li><li>Look-alike kanji cards train you to spot the difference — study the 👀 note.</li><li>Back up your progress from Progress → Export backup now and then.</li></ul></div>
 <a class="btn primary full" href="#study/mixed">▶ Start today's session</a>`}

/* ===================== v73 features ===================== */
const loadJS=(src,key)=>new Promise((ok,no)=>{if(window[key])return ok(window[key]);const sc=document.createElement('script');sc.src=src;sc.onload=()=>ok(window[key]);sc.onerror=no;document.head.appendChild(sc)});
/* v148: vocabulary example sentences become tap-a-word (same .w[data-g] spans + glossary sheet as everywhere else).
   The tappable html lives in exw.js (lazy, cached by the SW); elements carry data-exw=<vocab id | sentence> and are swapped in place, so there is no layout change. */
let exwP=null;const loadEXW=()=>exwP||(exwP=loadJS('exw.js?v='+APP_VERSION.slice(1),'EXW').catch(e=>{exwP=null;throw e}));
/* v150: Key words under the revealed English of SAMPLE SENTENCE cards (Words / Kanji / モリタン decks, Quick Quiz answer card).
   Data in kw.js (lazy, built by tools/build_keywords.py): KWW=[word, reading, meaning], KW={sentence: [ids]}. The slot sits right after the
   reveal box and CSS hides it until that box is .open, so nothing shows before reveal. The card's own headword is left out. */
function kwSlot(t,hw){return `<div class="kwl" data-kw="${esc(t)}" data-hw="${esc(hw||'')}" aria-label="Key words"></div>`}
let kwP=null;const loadKW=()=>kwP||(kwP=loadJS('kw.js?v='+APP_VERSION.slice(1),'KW').catch(e=>{kwP=null;throw e}));
function kwHTML(t,hw){const ids=window.KW&&window.KW[t];if(!ids)return '';const it=ids.map(i=>window.KWW[i]).filter(x=>x&&x[0]!==hw&&x[0].replace(/^〜/,'')!==hw);if(!it.length)return '';
  return `<div class="kwh">Key words</div><ul>${it.map(([w,r,g])=>`<li><span class="kww ja">${kwRuby(w,r)}</span><span class="kwg">${esc(g)}</span></li>`).join('')}</ul>`}
/* v152: Key words show furigana ABOVE the kanji (replaces the grey reading beside the word). The reading comes only from kw.js.
   Kanji runs get their reading by matching the kana of the word against the reading (katakana/hiragana treated as equal; 〜 ignored).
   A multi-kanji run that cannot be split keeps the whole run's reading (運転→うんてん). If alignment fails, the reading goes over the whole word.
   Kana-only words (no reading in kw.js) get no ruby. */
const KW_KJ=/[\u3400-\u9fff々〆]/,KW_MK=/[〜～~]/;
const kwK2H=c=>/[\u30a1-\u30f6]/.test(c)?String.fromCharCode(c.charCodeAt(0)-96):c,kwH2K=c=>/[\u3041-\u3096]/.test(c)?String.fromCharCode(c.charCodeAt(0)+96):c;
function kwAlign(w,r){const ps=[];for(const c of w){const ty=KW_MK.test(c)?'m':KW_KJ.test(c)?'k':'o',p=ps[ps.length-1];if(p&&p.ty===ty&&ty!=='m')p.t+=c;else ps.push({ty,t:c})}
  let pat='^';const ks=[];
  for(const p of ps){if(p.ty==='m')pat+='[〜～~]?';else if(p.ty==='k'){pat+='(.+?)';ks.push(p)}else for(const c of p.t){const a=kwK2H(c),b=kwH2K(c);pat+=a===b?(a==='ー'?'ー':a.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')):'['+a+b+']'}}
  let m;try{m=new RegExp(pat+'$').exec(r)}catch(e){return null}if(!m)return null;ks.forEach((p,i)=>p.r=m[i+1]);return ps}
function kwRuby(w,r){w=String(w||'');r=String(r||'');if(!r||r===w||![...w].some(c=>KW_KJ.test(c)))return esc(w);
  const ps=kwAlign(w,r);if(!ps||!ps.some(p=>p.ty==='k'&&p.r))return `<ruby data-fb="1">${esc(w)}<rt>${esc(r)}</rt></ruby>`;
  return ps.map(p=>p.ty==='k'&&p.r?`<ruby>${esc(p.t)}<rt>${esc(p.r)}</rt></ruby>`:esc(p.t)).join('')}
function kwUp(){const els=[...document.querySelectorAll('.kwl[data-kw]')];if(!els.length)return;
  const go=()=>els.forEach(el=>{if(!el.hasAttribute('data-kw'))return;const t=el.getAttribute('data-kw'),hw=el.getAttribute('data-hw');el.removeAttribute('data-kw');const h=kwHTML(t,hw);if(h)el.innerHTML=h;else el.classList.add('none')});
  if(window.KW)go();else loadKW().then(go).catch(()=>{})}
let exwQ=0;function exwUp(){exwQ=0;kwUp();if(!document.querySelector('[data-exw]'))return;
  const go=()=>document.querySelectorAll('[data-exw]').forEach(el=>{const h=window.EXW[el.getAttribute('data-exw')];el.removeAttribute('data-exw');if(h)el.innerHTML=h});
  if(window.EXW)go();else loadEXW().then(go).catch(()=>{})}
if(typeof window!=='undefined'&&window.MutationObserver)new MutationObserver(()=>{if(!exwQ){exwQ=1;requestAnimationFrame(exwUp)}}).observe(document.body,{childList:true,subtree:true});
let gpP=null;const loadGP=()=>gpP||(gpP=loadJS('gpairs.js?v='+APP_VERSION.slice(1),'GPAIRS').catch(e=>{gpP=null;throw e}));
const secGlyph=q=>SEC_INFO[secOf(q)].glyph;
/* v116 furiText: adds furigana (常用 readings only) to Japanese words inside plain text, from the bank's reading data
   (word list + tap-a-word glossary). Words with a non-常用 kanji, ambiguous readings or single bare kanji get none. Respects the toggle. */
const JOYO=new Set('亜哀愛挨悪握圧扱宛安暗案闇以位依偉囲委威尉意慰易椅為畏異移維緯胃萎衣違遺医井域育一壱逸稲茨芋印咽員因姻引飲淫院陰隠韻右宇羽雨臼渦唄浦運雲餌営影映栄永泳英衛詠鋭液疫益駅悦謁越閲円園宴延怨援沿演炎煙猿縁艶遠鉛塩汚凹央奥往応押旺横欧殴王翁黄岡沖億屋憶臆乙俺卸恩温穏音下化仮何価佳加可夏嫁家寡科暇果架歌河火禍稼箇花苛荷華菓課貨過蚊我牙画芽賀雅餓介会解回塊壊快怪悔懐戒拐改械海灰界皆絵開階貝劾外害崖慨概涯蓋街該骸垣柿嚇各拡格核殻獲確穫覚角較郭閣隔革学岳楽額顎掛潟割喝括活渇滑葛褐轄且株釜鎌刈瓦乾冠寒刊勘勧巻喚堪完官寛干幹患感慣憾換敢棺款歓汗漢環甘監看管簡緩缶肝艦観貫還鑑間閑関陥韓館丸含岸玩眼岩頑顔願企伎危喜器基奇寄岐希幾忌揮机旗既期棋棄機帰気汽畿祈季紀規記貴起軌輝飢騎鬼亀偽儀宜戯技擬欺犠疑義議菊吉喫詰却客脚虐逆丘久休及吸宮弓急救朽求泣球究窮級糾給旧牛去居巨拒拠挙虚許距漁魚享京供競共凶協叫境峡強恐恭挟教橋況狂狭矯胸脅興郷鏡響驚仰凝暁業局曲極玉僅勤均巾錦斤琴禁筋緊菌襟謹近金吟銀九句区苦駆駒具愚虞空偶遇隅串屈掘窟靴熊繰桑勲君薫訓群軍郡係傾刑兄啓型契形径恵慶憩掲携敬景渓稽系経継茎蛍計詣警軽鶏芸迎鯨劇撃激隙桁傑欠決潔穴結血月件倹健兼券剣圏堅嫌建憲懸拳検権犬献研絹県肩見謙賢軒遣鍵険顕験元原厳幻弦減源玄現舷言限個古呼固孤己庫弧戸故枯湖股虎誇雇顧鼓五互午呉娯後御悟碁語誤護乞交侯候光公功効勾厚口向后喉坑好孔孝工巧幸広康恒慌抗拘控攻更校梗構江洪港溝甲皇硬稿紅絞綱耕考肯航荒行衡講貢購郊酵鉱鋼降項香高剛号合拷豪克刻告国穀酷黒獄腰骨込頃今困墾婚恨懇昆根混痕紺魂佐唆左差査沙砂詐鎖座挫債催再最塞妻宰彩才採栽歳済災采砕祭斎細菜裁載際剤在材罪財坂阪咲崎埼作削搾昨柵策索錯桜冊刷察拶撮擦札殺雑皿三傘参山惨散桟産算蚕賛酸斬暫残仕伺使刺司史嗣四士始姉姿子市師志思指支施旨枝止死氏祉私糸紙紫肢脂至視詞詩試誌諮資賜雌飼歯事似侍児字寺慈持時次滋治璽磁示耳自辞鹿式識軸七執失嫉室湿漆疾質実芝舎写射捨赦斜煮社者謝車遮蛇邪借尺爵酌釈若寂弱主取守手朱殊狩珠種腫趣酒首儒受呪寿授樹需囚収周宗就州修愁拾秀秋終習臭舟衆襲蹴週酬集醜住充十従柔汁渋獣縦重銃叔宿淑祝縮粛塾熟出術述俊春瞬准循旬殉準潤盾純巡遵順処初所暑庶緒署書諸助叙女序徐除傷償勝匠升召商唱奨宵将小少尚床彰承抄招掌昇昭晶松沼消渉焼焦照症省硝礁祥称章笑粧紹肖衝訟証詔詳象賞鐘障上丈乗冗剰城場壌嬢常情条浄状畳蒸譲醸錠嘱飾拭植殖織職色触食辱尻伸信侵唇娠寝審心慎振新森浸深申真神紳臣芯薪親診身辛進針震人仁刃尋甚尽腎迅陣須酢図吹垂帥推水炊睡粋衰遂酔随髄崇数枢据杉裾澄寸世瀬畝是凄制勢姓征性成政整星晴正清牲生盛精聖声製西誠誓請逝醒青静斉税隻席惜戚斥昔析石積籍績脊責赤跡切拙接摂折設窃節説雪絶舌仙先千占宣専川戦扇栓泉浅洗染潜煎旋線繊羨腺船薦詮践選遷銭鮮前善漸然全禅繕膳塑措曽狙疎礎祖租粗素組訴阻遡僧創双倉喪壮奏爽層想捜掃挿操早曹巣槽燥争痩相窓総草荘葬藻装走送遭霜騒像増憎臓蔵贈造促側則即息捉束測足速俗属賊族続卒袖存孫尊損村遜他多太汰唾堕妥惰打駄体堆対耐帯待怠態戴替泰滞胎袋貸退逮隊代台大第題滝卓宅択拓沢濯託濁諾但達奪脱棚谷誰丹単嘆担探旦淡炭短端綻胆誕鍛団壇弾断暖段男談値知地恥池痴稚置致遅築畜竹蓄逐秩窒茶嫡着中仲宙忠抽昼柱注虫衷酎鋳駐著貯丁兆帳庁弔張彫徴懲挑朝潮町眺聴腸調超跳長頂鳥勅捗直朕沈珍賃鎮陳津墜椎追痛通塚漬潰坪爪釣鶴亭低停偵貞呈堤定帝底庭廷弟抵提程締艇訂諦逓邸泥摘敵滴的笛適溺哲徹撤迭鉄典天展店添貼転点伝殿田電吐塗妬徒斗渡登賭途都努度土奴怒倒党冬凍刀唐塔島悼投搭東桃棟盗湯灯当痘等答筒糖統到藤討謄豆踏逃透陶頭騰闘働動同堂導憧洞瞳童胴道銅峠匿得徳特督篤毒独読栃凸突届屯豚頓曇鈍奈那内謎鍋縄南軟難二尼弐匂肉虹日乳入如尿任妊忍認寧猫熱年念捻燃粘悩濃納能脳農把覇波派破婆罵馬俳廃拝排敗杯背肺輩配倍培媒梅買売賠陪伯博拍泊白舶薄迫漠爆縛麦箱箸肌畑八鉢発髪伐罰抜閥伴判半反帆搬斑板氾汎版犯班畔繁般藩販範煩頒飯晩番盤蛮卑否妃彼悲扉批披比泌疲皮碑秘罷肥被費避非飛備尾微眉美鼻匹膝肘必筆姫媛百俵標氷漂票表評描病秒苗品浜貧賓頻敏瓶不付夫婦富布府怖扶敷普浮父符腐膚譜負賦赴阜附侮武舞部封風伏副復幅服福腹複覆払沸仏物分噴墳憤奮粉紛雰文聞丙併兵塀幣平弊柄並蔽閉陛米壁癖別蔑偏変片編辺返遍便勉弁保舗捕歩補穂募墓慕暮母簿倣俸包報奉宝峰崩抱放方法泡砲縫胞芳蜂褒訪豊邦飽乏亡傍剖坊妨帽忘忙房暴望某棒冒紡肪膨謀貌貿防北僕墨撲朴牧睦勃没堀奔本翻凡盆摩磨魔麻埋妹昧枚毎幕膜枕又抹末繭万慢満漫味未魅岬密蜜脈妙民眠務夢無矛霧婿娘冥名命明盟迷銘鳴滅免綿面麺模茂妄毛猛盲網耗木黙目餅戻問紋門冶夜野弥矢厄役約薬訳躍柳愉油癒諭輸唯優勇友幽悠憂有湧猶由裕誘遊郵雄融夕予余与誉預幼妖容庸揚揺擁曜様洋溶用窯羊葉要謡踊陽養抑欲沃浴翌翼羅裸来頼雷絡落酪乱卵嵐欄濫藍覧利吏履梨理璃痢裏里離陸律率立略流留硫粒隆竜侶慮旅虜了僚両寮料涼猟療瞭糧良量陵領力緑倫厘林臨輪隣瑠塁涙累類令例冷励礼鈴隷零霊麗齢暦歴列劣烈裂廉恋練連錬呂炉賂路露労廊弄朗楼浪漏老郎六麓録論和話賄脇惑枠湾腕丼傲刹哺喩嗅嘲毀彙恣惧慄憬拉摯曖楷鬱璧瘍箋籠緻羞訃諧貪踪辣錮塡頰𠮟剝');
const FT_AMB=new Set(['今日','明日','一日','昨日','大家','上手','下手','人気','生物','最中','大事','色紙','風車','上方','下手','十分','一行','市場','工夫','気配','分別','目下','見物','心中','後生','大勢','一言','初日','強力','変化','今年','日本','大分','仮名','一人','二人','何人','生花','国境','文字']);
// readings for grammar-pattern kanji that the glossary stores without a reading
const FT_ADD={'始末':'しまつ','相まって':'あいまって','次第':'しだい','皮切り':'かわきり','最後':'さいご','否や':'いなや','末に':'すえに','末の':'すえの','機に':'きに','得ない':'えない','早いか':'はやいか','禁じ得ない':'きんじえない','踏まえて':'ふまえて'};
let FTD=null,FTN=0;
function ftAlign(w,r){const re=new RegExp('^'+[...w].reduce((a,c)=>{const k=/[\u3400-\u9fff々]/.test(c);if(k){if(a.length&&a[a.length-1].k)a[a.length-1].t+=c;else a.push({k:1,t:c})}else a.push({k:0,t:c});return a},[]).map(p=>p.k?'(.+?)':p.t.replace(/[\u30a1-\u30f6]/g,m=>String.fromCharCode(m.charCodeAt(0)-96))).join('')+'$');
  const m=re.exec(r);if(!m)return null;let i=1;const segs=[];let cur=null;for(const c of w){if(/[\u3400-\u9fff々]/.test(c)){if(cur&&cur.k)cur.t+=c;else{cur={k:1,t:c};segs.push(cur)}}else{cur={k:0,t:c};segs.push(cur)}}
  segs.forEach(s=>{if(s.k)s.r=m[i++]});return segs}
function ftDict(){const n=(window.GLOSS||[]).length+V.length;if(FTD&&FTN===n)return FTD;const R={},add=(w,r)=>{if(!w||!r||!/[\u3400-\u9fff]/.test(w)||/[\u3400-\u9fff]/.test(r))return;(R[w]=R[w]||new Set()).add(r)};
  V.forEach(v=>add(v.word,v.reading));for(const w in FT_ADD)add(w,FT_ADD[w]);(window.GLOSS||[]).forEach(g=>add(g[0],g[1]));const vw=new Set(V.map(v=>v.word));const D=new Map();
  for(const w in R){if(R[w].size>1&&!vw.has(w))continue;if(FT_AMB.has(w))continue;if(/^[\u3400-\u9fff]$/.test(w))continue;if([...w].some(c=>/[\u3400-\u9fff]/.test(c)&&!JOYO.has(c)))continue;
    const r=vw.has(w)?V.find(v=>v.word===w).reading:[...R[w]][0],segs=ftAlign(w,r);if(!segs)continue;
    const lk=segs.map(s=>s.k).lastIndexOf(1),stem=segs.slice(0,lk+1),tail=segs.slice(lk+1).map(s=>s.t).join('');
    const key=stem.map(s=>s.t).join(''),need=tail.length===1&&/[うくぐすつぬぶむる]/.test(tail)?'':tail.slice(0,1);
    const e={segs:stem,need,len:key.length,rf:r};const L=D.get(key[0])||[];L.push({key,...e});D.set(key[0],L)}
  for(const L of D.values())L.sort((a,b)=>b.len-a.len||b.need.length-a.need.length);FTD=D;FTN=n;return D}
function furiText(t){t=String(t==null?'':t);if(!furi||!/[\u3400-\u9fff]/.test(t))return esc(t);const D=ftDict();let out='',i=0;
  while(i<t.length){const c=t[i],L=/[\u3400-\u9fff]/.test(c)&&!/[\u3400-\u9fff]/.test(t[i-1]||'')?D.get(c):null;let hit=null;
    if(L)for(const e of L){if(t.startsWith(e.key,i)){const nx=t[i+e.key.length]||'';if(/[\u3400-\u9fff]/.test(nx))continue;if(e.need&&nx!==e.need)continue;hit=e;break}}
    if(hit&&hit.rf.length>=2&&t.includes(hit.rf)){out+=esc(hit.key);i+=hit.key.length;continue}  // reading already written out in this text
    if(hit){out+=hit.segs.map(s=>s.k?`<ruby>${esc(s.t)}<rt>${esc(s.r)}</rt></ruby>`:esc(s.t)).join('');i+=hit.key.length}else{out+=esc(c);i++}}
  return out}
if(typeof window!=='undefined')setTimeout(()=>{if(furi)loadGloss().then(()=>{FTD=null;if(typeof rerender==='function'&&/^(mistakes|drills|drill|recall|gpairs|search|kanji|similar)/.test(cur||''))rerender()}).catch(()=>{})},1200);
const qSnip=(q,n=46)=>{const t=secOf(q)==='読解'?q.question:(q.complete_sentence||q.question||'');return t.length>n?t.slice(0,n)+'…':t};

/* ---- Mistake notebook: n1_mist = {id:{n:misses,l:lastOk(0/1),s:okStreak,t:time}} ---- */
function mistDB(){let m=store.get('mist',null);if(!m){m={};store.get('missed',[]).forEach(id=>{if(QBY[id])m[id]={n:1,l:0,s:0,t:Date.now()}})}
  let ch=!store.get('mist',null);for(const id in m){const e=m[id];if(e.d==null){e.s=Math.min(e.s||0,2);e.d=dn();ch=true}}if(ch)store.set('mist',m);return m}
const mistDue=()=>{const m=mistDB(),t=dn();return Object.keys(m).filter(id=>QBY[id]&&m[id].d<=t).map(id=>QBY[id])};
function mistRec(q,ok){const m=mistDB(),e=m[q.id];if(e&&e.d<=dn())dlog('mr');
  if(ok){if(!e)return;e.l=1;e.t=Date.now();if(e.d<=dn()){e.s=(e.s||0)+1;if(e.s>=RIV.length){delete m[q.id];store.set('mist',m);store.set('missed',store.get('missed',[]).filter(x=>x!==q.id));toast('Mastered · removed from Mistakes');return}e.d=dn()+RIV[e.s]}}
  else m[q.id]={n:(e?e.n:0)+1,l:0,s:0,t:Date.now(),d:dn()+RIV[0]};store.set('mist',m)}
function mistRemove(id){const m=mistDB();delete m[id];store.set('mist',m);store.set('missed',store.get('missed',[]).filter(x=>x!==+id))}
function mistakesView(){const m=mistDB(),f=store.get('mistF','');
  const rows=Object.keys(m).map(id=>QBY[id]).filter(q=>q&&(!f||secOf(q)===f)).sort((a,b)=>m[b.id].t-m[a.id].t);
  const all=Object.keys(m).filter(id=>QBY[id]).length;
  app.innerHTML=`<div class="ph"><h1 class="pt">Mistakes 間違いノート</h1></div>
  <div class="mfil">${seg3('mf',[['','All'],...SECTIONS.map(s=>[s,s===MORI?'森 用法':SEC_INFO[s].glyph+' '+s])],f)}</div>
  ${(()=>{const t=dn(),due=rows.filter(q=>m[q.id].d<=t).length;return (due?`<button class="btn primary full" id="mdv">↺ Review due <small>${due}</small></button>`:'')+(rows.length?`<button class="btn ${due?'ghost':'primary'} full" id="mrv">Review all <small>${rows.length}</small></button>`:'')})()}
  ${(()=>{const a=rcAll().length,d=rcDue().length;return a?`<a class="hrow rcrow" href="#recall"><span>思</span><b>Recall cards</b><small class="mut">${d?d+' due · ':''}${a} scheduled</small><span class="chev">${ICONS.chev}</span></a>`:''})()}
  <a class="hrow rcrow" href="#drills"><span>弱</span><b>Weak-point drills</b><span class="chev">${ICONS.chev}</span></a>
  <p class="mut sm mhint">${all?`${all} question${all>1?'s':''} · reviewed after 1 · 3 · 7 days, then removed`:'No mistakes yet. Questions you answer wrong appear here.'}</p>
  <div class="mlist">${rows.map(q=>{const e=m[q.id];return `<div class="mrow"><a class="mra" href="#rq/${q.id}"><span class="mg ja">${secGlyph(q)}</span><span class="mtx"><span class="ja">${furiText(qSnip(q))}</span><small class="mut">${esc(q.category)} · 正解 <span class="ja">${furiText(q.answer_word)}</span></small></span>
    <span class="mst"><span class="${e.l?'t-ok':'t-bad'}">${e.l?'✓':'✕'}</span><small class="mut">${e.d<=dn()?'<b class="mdue">due</b>':'in '+(e.d-dn())+'d'} · ×${e.n}</small></span></a><button class="mrm" data-id="${q.id}" aria-label="Remove from notebook" title="Remove">✕</button></div>`}).join('')}</div>`;
  $('#mf').querySelectorAll('button').forEach(b=>b.onclick=()=>{store.set('mistF',b.dataset.v);mistakesView()});
  if($('#mdv'))$('#mdv').onclick=()=>{const o=store.get('quizOpts',{}),t=dn();nav('quiz/play',()=>start(shuffle(rows.filter(q=>m[q.id].d<=t)),{...o,autoplay:false},true))};
  if($('#mrv'))$('#mrv').onclick=()=>{const o=store.get('quizOpts',{});nav('quiz/play',()=>start(shuffle(rows),{...o,autoplay:false},true))};
  app.querySelectorAll('.mrm').forEach(b=>b.onclick=e=>{e.preventDefault();const id=b.dataset.id;mistRemove(id);mistakesView();toast('Removed from Mistakes','Undo',()=>{const m=mistDB();m[id]={n:1,l:0,s:0,t:Date.now(),d:dn()+1};store.set('mist',m);if(cur==='mistakes')mistakesView()})})}
// ---- v84 recall cards: a wrong choice schedules a mini meaning card for that distractor on the 1/3/7-day schedule
/* v111 weak-point drills: per-question [answered, correct] in n1_qRes (older history estimated from qAtt and the Mistakes count) */
function qResAdd(q,ok){if((store.get('qAtt',{})[q.id]||0)<=1)dlog('nq');const r=store.get('qRes',{}),e=r[q.id]||qResOld(q.id);e[0]++;if(ok)e[1]++;r[q.id]=e;store.set('qRes',r);
  const L=store.get('qLast',{});L[q.id]=[Date.now(),ok?1:0];store.set('qLast',L)}
/* v143 ONE shared question-priority rule (regular quizzes, Quick quiz, Sections, Road, Mock):
   tier 0 due mistake · 1 never seen · 2 weak (<70%) and not resting · 3 everything else · 4 resting.
   Resting = the LAST answer (any mode) was correct less than 14 days ago; resting units are used only after every other
   candidate, oldest-rested first. n1_qLast = {id:[ms,ok]}, written by qResAdd (the single recorder for quiz, mock and road).
   A passage group is ranked by its most urgent member (lowest tier); it rests only when every member rests. */
const Q_REST_MS=14*864e5;
function qLastAll(){const L=store.get('qLast',{}),m=store.get('mist',{}),o={};for(const id in m){const e=m[id];if(e&&e.t)o[id]=[e.t,e.l?1:0]}for(const id in L)o[id]=L[id];return o}
function qCtx(){return {R_:qResAll(),m:mistDB(),L:qLastAll(),t:dn(),now:Date.now()}}
function qIdTier(id,c){const mm=c.m[id];if(mm&&mm.d<=c.t)return 0;const l=c.L[id];if(l&&l[1]&&c.now-l[0]<Q_REST_MS)return 4;
  const e=c.R_[id];if(!e||!e[0])return 1;return e[1]/e[0]<.7?2:3}
function qUnitTier(u,c){return Math.min(...u.map(q=>qIdTier(q.id,c)))}
function qPriority(units,bump){const c=qCtx();
  return units.map(u=>{const tr=qUnitTier(u,c);return {u,tr,k:tr+(bump&&tr<4?bump(u):0),ts:tr===4?Math.max(...u.map(q=>(c.L[q.id]||[0])[0])):0,x:Math.random()}})
    .sort((a,b)=>(a.tr===4)-(b.tr===4)||a.k-b.k||a.ts-b.ts||a.x-b.x)}
function seenCount(){return Object.keys(qResAll()).filter(i=>QBY[i]).length}
const seenLine=()=>`<p class="mut sm seenl" id="seenl">Seen ${seenCount()}/${Q.length}</p>`;
function qResOld(id){const a=store.get('qAtt',{})[id]||0,m=(store.get('mist',{})[id]||{}).n||0;return [a,Math.max(0,a-m)]}
function qResAll(){const r=store.get('qRes',{}),a=store.get('qAtt',{}),m=store.get('mist',{}),o={};for(const id in a){o[id]=r[id]?r[id].slice():[a[id],Math.max(0,a[id]-((m[id]||{}).n||0))]}for(const id in r)if(!o[id])o[id]=r[id].slice();return o}
const DR_T={g:'Grammar',s:'Look-alike',c:'Category',x:'Section'};
function drSpots(){const G=window.GPAIRS||[],out=[];
  G.forEach(g=>g.patterns.forEach(p=>{const qs=(p.q||[]).filter(i=>QBY[i]);if(qs.length)out.push({key:'g:'+g.id+':'+p.p,t:'g',name:p.p,sub:g.title,qs,gid:g.id})}));
  const ak=q=>[...String(q.answer_word||'')].filter(c=>KBY[c]);
  SIM.filter(g=>g.kanji.length>=2).forEach(g=>{const qs=Q.filter(q=>ak(q).some(c=>g.kanji.includes(c))).map(q=>q.id);if(qs.length)out.push({key:'s:'+g.id,t:'s',name:g.kanji.join('・'),sub:'look-alike kanji',qs,sid:g.id})});
  [...new Set(Q.map(q=>q.category))].forEach(c=>out.push({key:'c:'+c,t:'c',name:c,sub:secOf(Q.find(q=>q.category===c)),qs:Q.filter(q=>q.category===c).map(q=>q.id)}));
  SECTIONS.forEach(x=>out.push({key:'x:'+x,t:'x',name:x,sub:SEC_INFO[x].en,qs:Q.filter(q=>secOf(q)===x).map(q=>q.id)}));return out}
function drRank(){const R_=qResAll(),m=mistDB(),t=dn();return drSpots().map(sp=>{let a=0,c=0,due=0;for(const id of sp.qs){const e=R_[id];if(e){a+=e[0];c+=e[1]}if(m[id]&&m[id].d<=t)due++}
   return {...sp,a,c,w:a-c,due,acc:a?c/a:null,score:(c+1)/(a+2)}}).filter(x=>x.w>0).sort((x,y)=>x.score-y.score||y.w-x.w||x.qs.length-y.qs.length)}
function drPick(sp,n=10){const R_=qResAll(),m=mistDB(),t=dn(),seenR=new Set((rounds().all||{s:[]}).s),pri=id=>{const e=R_[id],mm=m[id];return mm&&mm.d<=t?0:e&&e[1]<e[0]?1:!seenR.has(+id)&&!e?2:3};
  const ord=ids=>shuffle(ids.slice()).sort((a,b)=>pri(a)-pri(b)||((R_[a]||[0])[0]-(R_[b]||[0])[0]));let ids=ord(sp.qs);
  if(ids.length<n&&sp.t==='g'){const g=(window.GPAIRS||[]).find(x=>x.id===sp.gid);if(g){const more=g.patterns.flatMap(p=>p.q||[]).filter(i=>QBY[i]&&!ids.includes(i));ids=ids.concat(ord([...new Set(more)]))}}
  if(ids.length<n&&sp.t!=='x'){const cats=new Set(sp.qs.map(i=>QBY[i].category)),more=Q.filter(q=>cats.has(q.category)&&!ids.includes(q.id)).map(q=>q.id);ids=ids.concat(ord(more))}
  return ids.map(i=>QBY[i]).filter(Boolean)}
// recall cards for a spot: distractor cards of its questions + grammar-pattern cards (patterns of its pair group that you have not met in a question yet)
function drRecall(sp){const ids=[];for(const id of sp.qs){const q=QBY[id];if(q&&q.rc)for(const k in q.rc)ids.push(q.id+'_'+k)}
  if(sp.t==='g'){const g=(window.GPAIRS||[]).find(x=>x.id===sp.gid),att=store.get('qAtt',{});if(g)g.patterns.forEach((p,i)=>{if(!(p.q||[]).some(q=>att[q]))ids.push('g'+g.id+'_'+i)})}return ids}
function drUntested(sp){if(sp.t!=='g')return[];const g=(window.GPAIRS||[]).find(x=>x.id===sp.gid),att=store.get('qAtt',{});return g?g.patterns.filter(p=>!(p.q||[]).some(q=>att[q])):[]}
const drAcc=x=>x.acc==null?'—':Math.round(x.acc*100)+'%';
function drillsView(){app.innerHTML='<p class="mut">Loading…</p>';loadGP().catch(()=>{}).then(()=>{const L=drRank(),f=store.get('drF','');const rows=L.filter(x=>!f||x.t===f).slice(0,12);
  app.innerHTML=`<div class="ph"><h1 class="pt">Drills 弱点練習</h1></div>
  <div class="mfil">${seg3('drf',[['','All'],['g','Grammar'],['s','Kanji'],['c','Type'],['x','Section']],f)}</div>
  <p class="mut sm mhint">${L.length?'Your weakest spots from your answers and mistakes. Each drill is 10 questions; results go into your Mistakes schedule.':'No weak spots yet. Answer some questions and the spots you miss most show up here.'}</p>
  <div class="mlist">${rows.map(x=>`<a class="mrow drow" href="#drill/${encodeURIComponent(x.key)}"><span class="mra"><span class="mg drt">${DR_T[x.t][0]}</span><span class="mtx"><span class="ja">${furiText(x.name)}</span><small class="mut">${esc(DR_T[x.t])} · ${furiText(x.sub||'')}</small></span>
   <span class="mst"><b class="${x.acc!=null&&x.acc<.6?'t-bad':''}">${drAcc(x)}</b><small class="mut">${x.c}/${x.a}${x.due?' · '+x.due+' due':''}</small></span></span></a>`).join('')}</div>`;
  $('#drf').querySelectorAll('button').forEach(b=>b.onclick=()=>{store.set('drF',b.dataset.v);drillsView()})})}
function drillDetail(key){app.innerHTML='<p class="mut">Loading…</p>';loadGP().catch(()=>{}).then(()=>{key=decodeURIComponent(key||'');const sp=drRank().find(x=>x.key===key)||(()=>{const s0=drSpots().find(x=>x.key===key);return s0&&{...s0,a:0,c:0,w:0,due:0,acc:null}})();
  if(!sp){app.innerHTML='<div class="card">Drill not found. <a href="#drills">All drills</a></div>';return}
  const rc=drRecall(sp),un=drUntested(sp),g=sp.t==='g'?(window.GPAIRS||[]).find(x=>x.id===sp.gid):null;
  app.innerHTML=`<div class="ph"><h1 class="pt ja">${furiText(sp.name)}</h1></div>
  <div class="card drcard"><p class="mut sm">${esc(DR_T[sp.t])} · ${furiText(sp.sub||'')}</p>
   <div class="totals">${[['Accuracy',drAcc(sp)],['Answered',sp.a],['Missed',sp.w],['Questions',sp.qs.length]].map(([a,b])=>`<div class="tot"><b>${b}</b><span>${a}</span></div>`).join('')}</div>
   <button class="btn primary big full" id="drgo">Start drill · 10 questions</button>
   ${rc.length?`<button class="btn ghost full" id="drrc">Recall cards <small class="mut">${rc.length}</small></button>`:''}
   ${g?`<a class="hrow" href="#gpairs/${g.id}"><span class="ja">文</span><b>Grammar pair</b><small class="mut">${furiText(g.title)}</small><span class="chev">${ICONS.chev}</span></a>`:''}
   ${sp.t==='s'?`<a class="hrow" href="#similar/${sp.sid}"><span class="ja">似</span><b>Look-alike group</b><small class="mut">${esc(sp.name)}</small><span class="chev">${ICONS.chev}</span></a>`:''}
   ${un.length?`<p class="mut sm">Not yet tested in a question: ${un.map(p=>`<span class="pill ja">${furiText(p.p)}</span>`).join('')}</p>`:''}</div>`;
  $('#drgo').onclick=()=>{const o=store.get('quizOpts',{}),L=drPick(sp,10);nav('quiz/play',()=>{start(L,{...o,autoplay:false,shuffle:true},false,10);S.drill=sp.key})};
  if($('#drrc'))$('#drrc').onclick=()=>{DRRC=shuffle(rc);location.hash='recall/drill'}})}
let DRRC=null;
function gcCard(id){const m=/^g(\d+)_(\d+)$/.exec(id);if(!m||!window.GPAIRS)return null;const G=window.GPAIRS,g=G.find(x=>x.id===+m[1]),p=g&&g.patterns[+m[2]];if(!p)return null;
  const pool=[...g.patterns.filter(x=>x!==p),...shuffle(G.flatMap(x=>x.patterns)).slice(0,12)].map(x=>x.en).filter((e,i,a)=>e&&e!==p.en&&a.indexOf(e)===i).slice(0,3);
  return {q:null,g,k:m[2],c:{w:p.p,r:p.form,m:p.en,o:pool,ex:p.ex,exh:p.ex_w?p.ex_w[1]:'',en:p.exen}}}
const rcDB=()=>store.get('rc',{});
const rcCard=id=>{if(String(id)[0]==='g')return gcCard(String(id));const[qi,k]=String(id).split('_'),q=QBY[qi];return q&&q.rc&&q.rc[k]?{q,k,c:q.rc[k]}:null};
function rcAdd(q,k){if(!q.rc||!q.rc[k])return;const r=rcDB(),id=q.id+'_'+k,e=r[id];r[id]={s:0,d:dn()+RIV[0],n:(e?e.n:0)+1};store.set('rc',r)}
function rcDue(){const r=rcDB(),t=dn();return Object.keys(r).filter(id=>rcCard(id)&&r[id].d<=t)}
const rcAll=()=>Object.keys(rcDB()).filter(id=>rcCard(id));
function rcRec(id,ok){const r=rcDB();let e=r[id];if(!e){if(ok)return;e=r[id]={s:0,d:dn()+RIV[0],n:0}}if(!ok){e.s=0;e.d=dn()+RIV[0];e.n=(e.n||0)+1}else if(e.d<=dn()){e.s=(e.s||0)+1;if(e.s>=RIV.length)delete r[id];else e.d=dn()+RIV[e.s]}store.set('rc',r)}
const RCS={};
function recallView(a){if(!window.GPAIRS&&(a==='drill'||Object.keys(rcDB()).some(k=>k[0]==='g'))){app.innerHTML='<p class="mut">Loading…</p>';loadGP().then(()=>{if((cur||'').startsWith('recall'))recallView(a)}).catch(()=>{window.GPAIRS=window.GPAIRS||[];recallView(a)});return}
  let R_=RCS[NAV.k];if(!R_)R_=RCS[NAV.k]={q:a==='drill'&&DRRC?DRRC:shuffle(rcDue()),i:0,ok:0,a:null,o:null};
  const tot=R_.q.length,hd=`<div class="ph"><h1 class="pt">Recall 思い出す</h1>${tot&&R_.i<tot?`<span class="mut sm rcn">${R_.i+1} / ${tot}</span>`:''}</div>`;
  if(!tot){app.innerHTML=hd+`<div class="card center rce"><p>No recall cards due.</p><p class="mut sm">When you pick a wrong choice, a mini card for that word comes back after 1 · 3 · 7 days.</p>${rcAll().length?`<p class="mut sm">${rcAll().length} scheduled</p>`:''}</div>`;return}
  if(R_.i>=tot){app.innerHTML=hd+`<div class="card center rce"><p class="rcd">${R_.ok} / ${tot}</p><p class="mut sm">Correct cards move to the next step (1 → 3 → 7 days); missed ones start again tomorrow.</p><div class="row center"><a class="btn ghost" href="#mistakes">Mistakes</a><a class="btn primary" href="#home">Home</a></div></div>`;return}
  const id=R_.q[R_.i],x=rcCard(id);if(!x){R_.i++;return recallView()}const c=x.c,A=R_.a;
  if(!R_.o||R_.o.id!==id)R_.o={id,o:shuffle([c.m,...c.o])};
  app.innerHTML=hd+`<div class="card rcc"><p class="mut sm">What does this mean?</p><p class="rcw ja">${furiText(c.w)}</p><p class="rcr">${A!=null&&c.r&&!/<rt>/.test(furiText(c.w))?esc(c.r):'&nbsp;'}</p>
  <div class="choices">${R_.o.o.map((m,i)=>`<button class="choice${A!=null?' dis'+(m===c.m?' ok':i===A?' bad':''):''}" data-i="${i}"><span class="cv">${esc(m)}</span></button>`).join('')}</div>
  ${A!=null?`<div class="rcx">${c.ex?`<div class="ja"${c.exh?'':' data-exw="'+esc(c.ex)+'"'}>${c.exh||furiText(c.ex)}</div><div class="mut sm">${esc(c.en)}</div>`:''}${x.q?`<a class="mut sm" href="#rq/${x.q.id}">From Q${x.q.id} ›</a>`:`<a class="mut sm" href="#gpairs/${x.g.id}">Grammar pair ›</a>`}</div><button class="btn primary big full" id="rcnx">${R_.i+1<tot?'Next →':'Finish'}</button>`:''}</div>`;
  if(A==null)app.querySelectorAll('.rcc .choice').forEach(b=>b.onclick=()=>{const i=+b.dataset.i,ok=R_.o.o[i]===c.m;R_.a=i;if(ok)R_.ok++;rcRec(id,ok);recallView()});
  else $('#rcnx').onclick=()=>{R_.i++;R_.a=null;R_.o=null;recallView();window.scrollTo(0,0)}}
// ---- v85 mock exam: N1 言語知識・読解 proportions, time scaled from 110 min / 70 items, no feedback until the end
const MOCK_T=[['漢字読み',6,q=>q.category.startsWith('kanji reading')],['文脈規定',7,q=>/^(vocabulary|kanji \(|idioms|set phrases)/.test(q.category)],['言い換え',6,q=>q.category.startsWith('paraphrase')],['用法',6,q=>q.category.startsWith('usage')],
  ['文法形式',10,q=>q.category.startsWith('grammar')],['組み立て',5,q=>q.category.startsWith('sentence order')],['文章の文法',5,q=>q.category.startsWith('text grammar')],['内容理解',21,q=>q.category.startsWith('reading comprehension')],['統合理解',2,q=>q.category.startsWith('integrated')],['情報検索',2,q=>q.category.startsWith('information')]];
const MOCK_N=70,MSECS=['文字・語彙','文法','読解'];
let M=(()=>{try{return JSON.parse(sessionStorage.getItem('n1_mock'))}catch(e){return null}})(),MT=0;
const mSave=()=>sessionStorage.setItem('n1_mock',JSON.stringify(M));
function mockPick(full){const out=[],used=new Set();
  for(const[,n,f] of MOCK_T){const need=full?n:Math.max(1,Math.round(n/2)),gs=new Set(),units=[];
    for(const q of Q.filter(f)){if(used.has(q.id))continue;const g=q.passage_group;if(g){if(gs.has(g))continue;gs.add(g);units.push(Q.filter(x=>x.passage_group===g).sort((a,b)=>a.id-b.id))}else units.push([q])}
    let c=0;for(const o of qPriority(units)){if(c>=need)break;o.u.forEach(q=>used.add(q.id));out.push(...o.u);c+=o.u.length}}
  return out}
function mSteps(L){const st=[];for(let i=0;i<L.length;){const g=L[i].passage_group;let j=i+1;if(g)while(j<L.length&&L[j].passage_group===g)j++;st.push([i,j-i]);i=j}return st}
const mFmt=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function mockView(){clearInterval(MT);const H=store.get('mocks',[]);
  app.innerHTML=`<div class="ph"><h1 class="pt">Mock exam 模試</h1></div>
  ${M&&!M.done?`<a class="btn primary big full" href="#mock/play">▶ Resume mock · ${mFmt((M.end-Date.now())/1000)} left</a>`:''}
  ${seenLine()}
  <div class="card mkc"><p class="mut sm">言語知識（文字・語彙・文法）・読解 · N1 question-type proportions · no feedback until the end. 聴解 is not included.</p>
  <button class="mko" data-f="1"><b>Full mock</b><small>~${MOCK_N} questions · ${Math.round(110*MOCK_N/MOCK_N)} min</small></button>
  <button class="mko" data-f="0"><b>Mini mock</b><small>~${MOCK_T.reduce((a,[,n])=>a+Math.max(1,Math.round(n/2)),0)} questions · ~${Math.round(110*MOCK_T.reduce((a,[,n])=>a+Math.max(1,Math.round(n/2)),0)/MOCK_N)} min</small></button>
</div>
  ${H.length?`<h2 class="sec-t">History</h2><div class="card">${mockChart(H)}<div class="mkh">${H.slice(-6).reverse().map(h=>`<div class="mkhr"><span>${esc(h.d)}</span><span class="mut sm">${h.full?'Full':'Mini'}</span><b>${h.tot}<small>/120</small></b></div>`).join('')}</div></div>`:''}`;
  app.querySelectorAll('.mko').forEach(b=>b.onclick=()=>{if(M&&!M.done&&!confirm('Discard the unfinished mock?'))return;const full=b.dataset.f==='1',L=mockPick(full);
    M={full,ids:L.map(q=>q.id),ans:{},si:0,secs:Math.round(110*60*L.length/MOCK_N),done:false};M.end=Date.now()+M.secs*1000;mSave();location.hash='mock/play'})}
function mockChart(H){const h=H.slice(-12),W=300,Hh=120,bw=W/Math.max(h.length,6),pass=Math.round(120*100/180);
  return `<svg class="mkch" viewBox="0 0 ${W} ${Hh+18}" role="img" aria-label="Mock score history"><line x1="0" x2="${W}" y1="${Hh-Hh*pass/120}" y2="${Hh-Hh*pass/120}" class="mkpl"/><text x="${W-2}" y="${Hh-Hh*pass/120-3}" text-anchor="end" class="mkpt">pass pace ${pass}/120</text>
  ${h.map((x,i)=>`<rect x="${i*bw+bw*.2}" y="${Hh-Hh*x.tot/120}" width="${bw*.6}" height="${Hh*x.tot/120}" rx="3" class="mkb${x.tot>=pass?' ok':''}"/><text x="${i*bw+bw/2}" y="${Hh+13}" text-anchor="middle" class="mkpt">${x.tot}</text>`).join('')}</svg>`}
function mockPlay(){clearInterval(MT);if(!M)return replaceTo('mock');if(M.done)return replaceTo('mock/res');
  const L=M.ids.map(i=>QBY[i]),ST=mSteps(L),[st,n]=ST[M.si],qs=L.slice(st,st+n),q0=qs[0],na=Object.keys(M.ans).length;
  app.innerHTML=`<div class="qtop mkt"><span class="mktm" id="mtm">${mFmt((M.end-Date.now())/1000)}</span><div class="qprog"><div style="width:${na*100/L.length}%"></div></div><span class="mut sm">${M.si+1}/${ST.length}</span>${aaBtn()}</div>
  ${n>1?`<div class="card qcardq gpass"><p class="qmeta">${esc(secOf(q0))} · ${n} questions</p>${passageHTML(q0,true)}</div>`:''}
  ${qs.map((q,j)=>`<div class="gq"><div class="card qcardq"><p class="qmeta">Q${st+j+1} · ${esc(secOf(q))}</p>${n>1?'':passageHTML(q)}${questionHTML(q)}</div>
  <div class="choices${isLongQ(q)?' usage long':''}">${corder(q).map(k=>`<button class="choice${M.ans[q.id]===String(k)?' sel':''}" data-q="${q.id}" data-k="${esc(k)}" aria-pressed="${M.ans[q.id]===String(k)}"><span class="ck">${esc(dk(q,k))}</span><span class="cv">${choiceHTML(q,k,false)}</span></button>`).join('')}</div></div>`).join('')}
  <div class="nextbar mknav"><button class="btn ghost" id="mpv" ${M.si?'':'disabled'}>← Prev</button><button class="btn ghost" id="mfin">Finish</button><button class="btn primary" id="mnx">${M.si+1<ST.length?'Next →':'Review end'}</button></div>`;
  app.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{const id=b.dataset.q;M.ans[id]=M.ans[id]===b.dataset.k?undefined:b.dataset.k;if(M.ans[id]===undefined)delete M.ans[id];mSave();
    app.querySelectorAll(`.choice[data-q="${id}"]`).forEach(c=>{const on=M.ans[id]===c.dataset.k;c.classList.toggle('sel',on);c.setAttribute('aria-pressed',on)});$('.qprog div').style.width=Object.keys(M.ans).length*100/L.length+'%'});
  $('#mpv').onclick=()=>{M.si--;mSave();mockPlay();window.scrollTo(0,0)};
  $('#mnx').onclick=()=>{if(M.si+1<ST.length){M.si++;mSave();mockPlay();window.scrollTo(0,0)}else $('#mfin').click()};
  $('#mfin').onclick=()=>{const left=L.length-Object.keys(M.ans).length;if(confirm(left?`${left} unanswered. Finish and score now?`:'Finish and score now?'))mockFinish()};
  const tick=()=>{const r=(M.end-Date.now())/1000,e=$('#mtm');if(!e||cur!=='mock/play'){clearInterval(MT);return}e.textContent=mFmt(r);e.classList.toggle('low',r<300);if(r<=0){clearInterval(MT);toast('Time is up');mockFinish()}};MT=setInterval(tick,1000)}
function mockFinish(){if(!M||M.done)return;clearInterval(MT);const L=M.ids.map(i=>QBY[i]),sc={};MSECS.forEach(s=>sc[s]={c:0,t:0});
  for(const q of L){const k=M.ans[q.id],ok=k===String(q.answer),s=sc[exSec(q)];s.t++;if(ok)s.c++;
    if(k!=null){const qa=store.get('qAtt',{});qa[q.id]=(qa[q.id]||0)+1;store.set('qAtt',qa);qResAdd(q,ok);mistRec(q,ok);if(!ok){srsMiss(q);rcAdd(q,k)}}}
  const s60=s=>s.t?Math.round(60*s.c/s.t):0,lk=(sc['文字・語彙'].t+sc['文法'].t)?Math.round(60*(sc['文字・語彙'].c+sc['文法'].c)/(sc['文字・語彙'].t+sc['文法'].t)):0,rd=s60(sc['読解']);
  M.done=true;M.res={sc,lk,rd,tot:lk+rd,used:Math.round((M.secs*1000-(M.end-Date.now()))/60000)};mSave();
  const H=store.get('mocks',[]);H.push({d:dayKey(),full:M.full,v:s60(sc['文字・語彙']),g:s60(sc['文法']),r:rd,lk,rd,tot:lk+rd});store.set('mocks',H.slice(-50));logActivity();replaceTo('mock/res')}
function mockRes(){clearInterval(MT);if(!M||!M.done)return replaceTo('mock');const L=M.ids.map(i=>QBY[i]),R_=M.res,s60=s=>s.t?Math.round(60*s.c/s.t):0;
  const bar=(lab,v,sub)=>`<div class="mkr"><div class="mkrl"><b>${lab}</b><span class="mut sm">${sub}</span></div><div class="mkrb"><i style="width:${100*v/60}%" class="${v>=19?'ok':'bad'}"></i><s style="left:${100*19/60}%"></s></div><b class="mkrv">${v}<small>/60</small></b></div>`;
  const wrong=L.filter(q=>M.ans[q.id]!==String(q.answer));
  app.innerHTML=`<div class="ph"><h1 class="pt">Mock result 結果</h1><span class="mut sm">${M.full?'Full':'Mini'} · ${R_.used} min</span></div>
  <div class="card mkres"><p class="mkest">Estimated · scaled 0–60 from % correct</p>
  ${MSECS.map(s=>bar(s,s60(R_.sc[s]),`${R_.sc[s].c}/${R_.sc[s].t}`)).join('')}
  <hr class="mkhr0"><p class="mut sm">JLPT-style sections (estimated)</p>
  ${bar('言語知識',R_.lk,'文字・語彙・文法')}${bar('読解',R_.rd,'')}
  <div class="mktot"><b>${R_.tot}</b><span>/120 estimated</span></div>
  <p class="mut sm">Pass mark: each section ≥ 19 and total ≥ 100 / 180. 聴解 (0–60) isn't included here, so you'd need ${Math.max(19,100-R_.tot)}+ in listening${R_.tot+60<100?' (out of reach on this estimate)':''}. ${R_.lk>=19&&R_.rd>=19?'Both sections clear the 19 minimum.':'A section is below the 19 minimum.'}</p></div>
  <div class="row center"><a class="btn primary" href="#mock">Mock home</a><a class="btn ghost" href="#home">Home</a></div>
  ${wrong.length?`<h2 class="sec-t">Review (${wrong.length})</h2><div class="mlist">${wrong.map(q=>`<a class="mrow mra" href="#rq/${q.id}"><span class="mg ja">${secGlyph(q)}</span><span class="mtx"><span class="ja">${esc(qSnip(q))}</span><small class="mut">${M.ans[q.id]!=null?'Your answer '+esc(String(q.choices[M.ans[q.id]]).slice(0,20)):'Unanswered'} · 正解 ${esc(String(q.answer_word).slice(0,20))}</small></span></a>`).join('')}</div>`:''}`}
/* ===== v117 Exam Road 合格への道: a self-contained game mode. Weekly stages from the start date to the exam date, each ending in a
   ~15-question checkpoint. Answers still go to the normal history + Mistakes schedule; the mode never changes study settings.
   Own keys: n1_roadStart, n1_road (cleared stages), n1_roadAtt (attempts), n1_roadMute, n1_roadLast (last question ids). ===== */
const RD_NAMES={v:['文字の森','語彙の谷','漢字の峠','言葉の泉','表記の野'],g:['文法の川','文型の橋','敬語の里','接続の渡し','構文の坂'],r:['読解の山','長文の峰','速読の関','情報の宿','論理の尾根']};
const RD_N=15,RD_PASS=.7,RD_ITEM=Math.round(110*60/70);  // non-reading items use the real paper's pace (110 min / ~70 items, ~94 s); 読解 uses PACE_T
const dAdd=(d,n)=>{const [y,m,dd]=d.split('-').map(Number),x=new Date(y,m-1,dd);x.setDate(x.getDate()+n);return dayKey(x)};
const dDiff=(a,b)=>{const p=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};return Math.round((p(b)-p(a))/864e5)};
function rdMix(t,final){if(final)return{v:6,g:5,r:4};const g=Math.round(3+5*Math.sin(Math.PI*t)),rest=RD_N-g,r=Math.round(rest*(.1+.8*t));return{v:rest-r,g,r}}
function roadPlan(){let start=store.get('roadStart','');if(!start){start=dayKey();store.set('roadStart',start)}
  const ex=examDate(),C=store.get('road',{}),done=Object.values(C).sort((a,b)=>a.start<b.start?-1:1);
  let cur=start;if(done.length){const e=dAdd(done[done.length-1].end,1);if(e>cur)cur=e}
  const plan=[];if(cur<=ex){const len=dDiff(cur,ex)+1;let n=Math.max(1,Math.ceil(len/7));const last=len-7*(n-1);if(n>1&&last<4)n--;
    for(let i=0;i<n;i++){const s=dAdd(cur,7*i),e=i===n-1?ex:dAdd(s,6);plan.push({id:'r'+s,start:s,end:e})}}
  const all=[...done.map(d=>({...d,cleared:true})),...plan],N=all.length,cnt={v:0,g:0,r:0};
  all.forEach((s,i)=>{const t=N>1?i/(N-1):1,final=i===N-1&&!s.cleared&&s.end===ex;s.final=final||s.name==='合格城';s.no=i+1;s.mix=s.mix||rdMix(t,s.final);s.ph=s.mix.v>=s.mix.g&&s.mix.v>=s.mix.r?'v':s.mix.g>=s.mix.r?'g':'r';
    if(!s.name){s.name=s.final?'合格城':RD_NAMES[s.ph][cnt[s.ph]++%RD_NAMES[s.ph].length]}else cnt[s.ph]++;s.mix=s.mix||rdMix(t,s.final);s.label=s.final?'本番':'第'+(i+1)+'関'});
  const today=dayKey(),ci=all.findIndex(s=>s.start<=today&&today<=s.end),curI=ci<0?(all.length&&today<all[0].start?0:all.length-1):ci;
  all.forEach((s,i)=>{s.open=s.cleared||s.start<=today||(i===curI+1&&all[curI]&&all[curI].cleared)||(i<=curI);s.early=!s.cleared&&s.start>today&&s.open});
  const here=all.findIndex(s=>!s.cleared);
  return{all,curI,here:here<0?all.length:here,ex,start}}
function rdLimit(L){return L.reduce((a,q)=>a+(secOf(q)==='読解'?PACE_T(q):RD_ITEM),0)}
function rdPick(st){const last=new Set(store.get('roadLast',[])),want={'文字・語彙':st.mix.v,'文法':st.mix.g,'読解':st.mix.r},out=[];
  for(const sec of SECTIONS){const need=want[sec];if(!need)continue;const gs=new Set(),units=[];
    for(const q of Q){if(exSec(q)!==sec)continue;const g=q.passage_group;if(g){if(gs.has(g))continue;gs.add(g);units.push(Q.filter(x=>x.passage_group===g).sort((a,b)=>a.id-b.id))}else units.push([q])}
    let c=0;for(const u of qPriority(units,u=>last.has(u[0].id)?.9:0).map(o=>o.u)){if(c>=need)break;if(sec==='読解'&&c+u.length>need+1&&c>0)continue;out.push(...u);c+=u.length}}
  store.set('roadLast',out.map(q=>q.id));return out}
let RS=(()=>{try{return JSON.parse(sessionStorage.getItem('n1_roadS'))}catch(e){return null}})(),RT=0;
const rsSave=()=>sessionStorage.setItem('n1_roadS',JSON.stringify(RS));
function rdChime(){if(store.get('roadMute',false))return;try{const A=window.__rdAC||(window.__rdAC=new (window.AudioContext||window.webkitAudioContext)()),t=A.currentTime;
  [[659.3,0],[987.8,.12]].forEach(([f,d])=>{const o=A.createOscillator(),g=A.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.12,t+d+.02);g.gain.exponentialRampToValueAtTime(.001,t+d+.9);o.connect(g).connect(A.destination);o.start(t+d);o.stop(t+d+1)});window.__rdChimed=(window.__rdChimed||0)+1}catch(e){}}
const fmtD=d=>{const [y,m,dd]=d.split('-').map(Number);return `${m}/${dd}`};
const starsHTML=(n,max=3)=>`<span class="rdst" aria-label="${n} of ${max} stars">${[...Array(max)].map((_,i)=>`<i class="${i<n?'on':''}">★</i>`).join('')}</span>`;
function roadView(){clearInterval(RT);const P=roadPlan(),A=P.all,today=dayKey(),stars=A.reduce((a,s)=>a+(s.stars||0),0),nx=A[P.here];
  const W=340,GAP=118,H=60+GAP*A.length,X=i=>W/2+Math.sin(i*1.15)*95,Y=i=>40+GAP*(A.length-1-i);   // exam at the top, today at the bottom
  let d=`M${X(0)},${Y(0)+40}`;for(let i=0;i<A.length;i++){const x=X(i),y=Y(i);if(i===0)d+=` L${x},${y}`;else{const px=X(i-1),py=Y(i-1),my=(py+y)/2;d+=` C${px},${my} ${x},${my} ${x},${y}`}}
  const hi=Math.min(P.here,A.length-1);
  app.innerHTML=`<div class="ph rdph"><h1 class="pt">合格への道 <small class="mut">Exam Road</small></h1><button class="aa" id="rdmu" aria-pressed="${!store.get('roadMute',false)}" aria-label="Chime ${store.get('roadMute',false)?'off':'on'}" title="Clear chime">${store.get('roadMute',false)?'🔇':'🔔'}</button></div>
  <div class="rdsum"><div><b>${Math.max(0,daysLeft())}</b><small>days left</small></div><div><b>${stars}<span class="mut">/${A.length*3}</span></b><small>stars</small></div><div><b>${nx?fmtD(nx.end):'—'}</b><small>${nx?'next checkpoint':'all cleared'}</small></div></div>
  ${seenLine()}
  <p class="rdhere mut sm">${nx?`You are here · <b>${esc(nx.label)} ${esc(nx.name)}</b>${nx.start>today?' · opens '+fmtD(nx.start):''}`:'All stages cleared · 合格城 reached 🎉'}</p>
  <div class="rdmap"><svg viewBox="0 0 ${W} ${H}" class="rdsvg" aria-hidden="true"><path d="${d}" class="rdpath"/>
   ${A.map((s,i)=>`<circle cx="${X(i)}" cy="${Y(i)}" r="${s.final?17:13}" class="rdn${s.cleared?' clr':''}${i===P.here?' cur':''}${!s.open?' lock':''}"/>${s.cleared?`<text x="${X(i)}" y="${Y(i)+5}" text-anchor="middle" class="rdnt">✓</text>`:s.final?`<text x="${X(i)}" y="${Y(i)+5}" text-anchor="middle" class="rdnt ja">城</text>`:''}`).join('')}
   ${A.length?`<g class="rdme" style="transform:translate(${X(hi)}px,${Y(hi)}px)"><circle r="23" class="rdhalo"/></g>`:''}</svg>
   ${A.map((s,i)=>`<a class="rdlab${X(i)>W/2?' l':' r'}${!s.open?' lock':''}${i===P.here?' cur':''}" style="top:${Y(i)/H*100}%;${X(i)>W/2?`right:${(1-(X(i)-24)/W)*100}%`:`left:${(X(i)+24)/W*100}%`}" href="#road/${i}"><b class="ja">${esc(s.label)} ${esc(s.name)}</b><small class="mut">${fmtD(s.start)}–${fmtD(s.end)}${s.cleared?' · '+starsHTML(s.stars):!s.open?' · 🔒':s.early?' · early':''}</small></a>`).join('')}
  </div>
  <p class="mut sm rdfoot">Start ${fmtD(P.start)} · exam ${esc(fmtExam(P.ex))}. Each checkpoint: ~${RD_N} questions, pass at 70%. Answers also count in your normal history and Mistakes.</p>`;
  $('#rdmu').onclick=()=>{store.set('roadMute',!store.get('roadMute',false));roadView()};
  const me=app.querySelector('.rdlab.cur')||app.querySelector('.rdlab:last-child');if(me&&!reduced())setTimeout(()=>me.scrollIntoView({block:'center'}),50)}
function roadStage(i){const P=roadPlan(),s=P.all[+i];if(!s){app.innerHTML='<div class="card">Stage not found. <a href="#road">Map</a></div>';return}const att=store.get('roadAtt',{})[s.id]||0,today=dayKey();
  const mixT=`語彙 ${s.mix.v} · 文法 ${s.mix.g} · 読解 ${s.mix.r}`,foc={v:'Vocabulary-heavy: kanji readings, words, paraphrase',g:'Grammar focus: 文法形式, sentence order, text grammar',r:'Reading and pace: 内容理解, 統合理解, 情報検索'}[s.final?'r':s.ph];
  app.innerHTML=`<div class="ph"><h1 class="pt ja">${esc(s.label)} ${esc(s.name)}</h1></div>
  <div class="card rdst-c"><p class="mut sm">${fmtD(s.start)}–${fmtD(s.end)}${s.final?' · exam week':''}</p><p>${esc(s.final?'Final checkpoint: a balanced mini paper':foc)}</p><p class="mut sm">${mixT} · pass 70% · stars for score and time</p>
   ${s.cleared?`<p>Cleared ${starsHTML(s.stars)} <span class="mut sm">best ${s.best}% · ${fmtT(s.sec)}</span></p>`:''}
   ${s.open?`<button class="btn primary big full" id="rdgo">${s.cleared?'Play again':att?'Retry checkpoint':s.early?'Early challenge':'Start checkpoint'} · ${RD_N} questions</button>`:`<p class="mut">🔒 Opens ${fmtD(s.start)}${P.all[P.curI]&&!P.all[P.curI].cleared?' — or clear this week’s checkpoint for an early challenge':''}.</p>`}
   ${att?`<p class="mut sm">${att} attempt${att>1?'s':''}</p>`:''}</div>`;
  if($('#rdgo'))$('#rdgo').onclick=()=>{if(RS&&!RS.done&&!confirm('Discard the unfinished checkpoint?'))return;rdStart(+i,false)}}
function rdStart(i,rep){const s=roadPlan().all[i];if(!s||!s.open)return replaceTo('road');const L=rdPick(s),secs=rdLimit(L);
  RS={stage:s.id,i,ids:L.map(q=>q.id),ans:{},si:0,secs,t0:Date.now(),end:Date.now()+secs*1000,done:false,perm:{}};L.forEach(q=>{if(!isOrderQ(q))RS.perm[q.id]=shuffle(Object.keys(q.choices))});rsSave();if(rep)replaceTo('road/play');else location.hash='road/play'}
function roadPlay(){clearInterval(RT);if(!RS)return replaceTo('road');if(RS.done)return replaceTo('road/res');const L=RS.ids.map(i=>QBY[i]).filter(Boolean),ST=mSteps(L),[st,n]=ST[RS.si],qs=L.slice(st,st+n),q0=qs[0],na=Object.keys(RS.ans).length;
  const S0=S;S={perm:RS.perm};const co=q=>corder(q),dkr=(q,k)=>dk(q,k);
  app.innerHTML=`<div class="qtop mkt rdq"><span class="mktm" id="rtm">${mFmt((RS.end-Date.now())/1000)}</span><div class="qprog"><div style="width:${na*100/L.length}%"></div></div><span class="mut sm">${RS.si+1}/${ST.length}</span>${aaBtn()}</div>
  ${n>1?`<div class="card qcardq gpass"><p class="qmeta">${esc(secOf(q0))} · ${n} questions</p>${passageHTML(q0,true)}</div>`:''}
  ${qs.map((q,j)=>`<div class="gq"><div class="card qcardq"><p class="qmeta">Q${st+j+1} · ${esc(secOf(q))}</p>${n>1?'':passageHTML(q)}${questionHTML(q)}</div>
  <div class="choices${isLongQ(q)?' usage long':''}">${co(q).map(k=>`<button class="choice${RS.ans[q.id]===String(k)?' sel':''}" data-q="${q.id}" data-k="${esc(k)}" aria-pressed="${RS.ans[q.id]===String(k)}"><span class="ck">${esc(dkr(q,k))}</span><span class="cv">${choiceHTML(q,k,false)}</span></button>`).join('')}</div></div>`).join('')}
  <div class="nextbar mknav"><button class="btn ghost" id="rpv" ${RS.si?'':'disabled'}>← Prev</button><button class="btn ghost" id="rfin">Finish</button><button class="btn primary" id="rnx">${RS.si+1<ST.length?'Next →':'Finish'}</button></div>`;
  S=S0;
  app.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{const id=b.dataset.q;RS.ans[id]=RS.ans[id]===b.dataset.k?undefined:b.dataset.k;if(RS.ans[id]===undefined)delete RS.ans[id];rsSave();
    app.querySelectorAll(`.choice[data-q="${id}"]`).forEach(c=>{const on=RS.ans[id]===c.dataset.k;c.classList.toggle('sel',on);c.setAttribute('aria-pressed',on)});$('.qprog div').style.width=Object.keys(RS.ans).length*100/L.length+'%'});
  $('#rpv').onclick=()=>{RS.si--;rsSave();roadPlay();window.scrollTo(0,0)};
  $('#rnx').onclick=()=>{if(RS.si+1<ST.length){RS.si++;rsSave();roadPlay();window.scrollTo(0,0)}else $('#rfin').click()};
  $('#rfin').onclick=()=>{const left=L.length-Object.keys(RS.ans).length;if(confirm(left?`${left} unanswered. Finish now?`:'Finish and score now?'))roadFinish()};
  RT=setInterval(()=>{const r=(RS.end-Date.now())/1000,e=$('#rtm');if(!e||cur!=='road/play'){clearInterval(RT);return}e.textContent=mFmt(r);e.classList.toggle('low',r<60);if(r<=0){clearInterval(RT);toast('Time is up');roadFinish()}},1000)}
function roadFinish(){if(!RS||RS.done)return;clearInterval(RT);const L=RS.ids.map(i=>QBY[i]).filter(Boolean);let c=0;
  for(const q of L){const k=RS.ans[q.id],ok=k===String(q.answer);if(ok)c++;if(k!=null){const qa=store.get('qAtt',{});qa[q.id]=(qa[q.id]||0)+1;store.set('qAtt',qa);qResAdd(q,ok);mistRec(q,ok);if(!ok){srsMiss(q);rcAdd(q,k)}}}
  const sec=Math.min(RS.secs,Math.round((Date.now()-RS.t0)/1000)),pc=L.length?Math.round(100*c/L.length):0,pass=pc>=RD_PASS*100,stars=pass?1+(pc>=85?1:0)+(sec<=RS.secs*.75?1:0):0;
  const A=store.get('roadAtt',{});A[RS.stage]=(A[RS.stage]||0)+1;store.set('roadAtt',A);
  let first=false;if(pass){const P=roadPlan(),s=P.all.find(x=>x.id===RS.stage),C=store.get('road',{}),old=C[RS.stage];first=!old;
    if(s)C[RS.stage]={id:s.id,name:s.name,start:s.start,end:s.end,mix:s.mix,stars:Math.max(stars,old?old.stars:0),best:Math.max(pc,old?old.best:0),sec:old&&old.best>pc?old.sec:sec,at:dayKey()};store.set('road',C)}
  RS.done=true;RS.res={c,n:L.length,pc,pass,stars,sec,first};rsSave();logActivity();replaceTo('road/res')}
function roadRes(){clearInterval(RT);if(!RS||!RS.done)return replaceTo('road');const r=RS.res,P=roadPlan(),s=P.all.find(x=>x.id===RS.stage)||{label:'',name:''},nx=P.all[P.here];
  const L=RS.ids.map(i=>QBY[i]).filter(Boolean),wrong=L.filter(q=>RS.ans[q.id]!==String(q.answer));
  app.innerHTML=`<div class="card rdres ${r.pass?'pass':'fail'}"><p class="mut sm ja">${esc(s.label)} ${esc(s.name)}</p>
   <h1 class="rdrh">${r.pass?'突破！ Stage cleared':'もう一度 · Not yet'}</h1>
   ${r.pass?`<div class="rdbig">${starsHTML(r.stars)}</div>`:''}
   <div class="rdnum"><b>${r.pc}%</b><span class="mut">${r.c}/${r.n} correct · ${fmtT(r.sec)} / ${fmtT(RS.secs)}</span></div>
   <p class="mut sm">${r.pass?(r.stars<3?`★ for passing · ★ for 85%+ · ★ for finishing within 75% of the time.`:'Perfect run.'):'You need 70% to clear. Retry any time; the questions change each attempt.'}</p>
   <div class="row center">${r.pass?(nx?`<a class="btn primary" href="#road">Map · next: ${esc(nx.name)}</a>`:`<a class="btn primary" href="#road">Map</a>`):`<button class="btn primary" id="rdre">Retry</button><a class="btn ghost" href="#road">Map</a>`}</div></div>
  ${wrong.length?`<h2 class="sec-t">Review (${wrong.length})</h2><div class="mlist">${wrong.map(q=>`<a class="mrow mra" href="#rq/${q.id}"><span class="mg ja">${secGlyph(q)}</span><span class="mtx"><span class="ja">${furiText(qSnip(q))}</span><small class="mut">${RS.ans[q.id]!=null?'Your answer '+esc(String(q.choices[RS.ans[q.id]]).slice(0,20)):'Unanswered'} · 正解 <span class="ja">${furiText(String(q.answer_word).slice(0,20))}</span></small></span></a>`).join('')}</div>`:''}`;
  if(r.pass&&!RS.chimed){RS.chimed=1;rsSave();rdChime();if(!reduced())app.querySelector('.rdbig')?.classList.add('pop')}
  if($('#rdre'))$('#rdre').onclick=()=>rdStart(RS.i,true)}

// review one question (answerable; teacher audio after answering). Uses a throw-away quiz state so a running quiz is untouched.
function reviewQ(id){const q=QBY[+id];if(!q){app.innerHTML='<div class="card">Question not found.</div>';return}
  const e=mistDB()[q.id];
  app.innerHTML=`<div class="qprog" hidden><div></div></div><div class="gq" id="gq0"><div class="card qcardq"><p class="qmeta">${esc(secOf(q))} · ${esc(q.category)} · review${e?` · missed ×${e.n}`:''}</p>${passageHTML(q,true)}${questionHTML(q)}</div>
  <div class="choices${isLongQ(q)?' usage long':''}">${Object.keys(q.choices).map(k=>`<button class="choice" data-k="${esc(k)}"><span class="ck">${esc(k)}</span><span class="cv">${choiceHTML(q,k,false)}</span></button>`).join('')}</div><div class="fbw"></div></div><div id="nxw"></div>
  <div class="rqbar">${e?`<button class="btn ghost" id="rqrm">Remove from Mistakes</button>`:''}<a class="btn ghost" href="#mistakes">Mistakes</a></div>`;
  const run=k=>{const keep=S;S={list:[q],steps:[[0,1]],si:0,i:0,ans:{0:k},perm:{},opts:{},wrong:[],score:0,past:{}};
    try{renderAnswered(0,true)}finally{S=keep}$('#nxw').innerHTML='';
    const ok=k===String(q.answer),st=store.get('stats',{answered:0,correct:0});st.answered++;if(ok)st.correct++;store.set('stats',st);logActivity();mistRec(q,ok);
    const rr=store.get('rqAns',{});rr[NAV.k]=k;const ks=Object.keys(rr);if(ks.length>30)delete rr[ks[0]];store.set('rqAns',rr)};
  app.querySelectorAll('.choice').forEach(b=>b.onclick=()=>{if(!b.classList.contains('dis'))run(b.dataset.k)});
  const prev=store.get('rqAns',{})[NAV.k];if(prev!=null){const keep=S;S={list:[q],steps:[[0,1]],si:0,i:0,ans:{0:prev},perm:{},opts:{},wrong:[],score:0};try{renderAnswered(0,false)}finally{S=keep}$('#nxw').innerHTML=''}
  if($('#rqrm'))$('#rqrm').onclick=()=>{mistRemove(q.id);$('#rqrm').remove();toast('Removed from Mistakes')}}

/* ---- Today: reviews → quiz (10, 60% least-tried) → new cards ---- */
function tdState(){let t=store.get('today',null);if(!t||t.d!==dayKey())t={d:dayKey(),step:0,r:{rev:0,quiz:null,nw:0}};return t}
const tdSave=t=>store.set('today',t);
/* v112 exam countdown + daily plan. Default exam = next JLPT (first Sunday of July / December). */
function dlog(k,n=1){const L=store.get('dayLog',{}),d=dayKey();L[d]=L[d]||{};L[d][k]=(L[d][k]||0)+n;const ks=Object.keys(L).sort();while(ks.length>120)delete L[ks.shift()];store.set('dayLog',L)}
function firstSunday(y,m){const d=new Date(y,m,1);d.setDate(1+(7-d.getDay())%7);return d}
function nextJLPT(now=new Date()){const t=new Date(now.getFullYear(),now.getMonth(),now.getDate());for(let y=t.getFullYear();;y++)for(const m of [6,11]){const d=firstSunday(y,m);if(d>=t)return dayKey(d)}}
const examDate=()=>{const e=store.get('examDate','');return /^\d{4}-\d{2}-\d{2}$/.test(e)&&e>=dayKey()?e:nextJLPT()};
function daysLeft(){const [y,m,d]=examDate().split('-').map(Number),t=new Date(),a=new Date(t.getFullYear(),t.getMonth(),t.getDate());return Math.round((new Date(y,m-1,d)-a)/864e5)}
// plan: unseen questions and unseen cards spread over the days left, keeping the final week for review; reviews = everything due today
function dayPlan(){const D=daysLeft(),Dn=Math.max(1,D>14?D-7:D),att=store.get('qAtt',{}),db=srsDB(),t=dn(),L=store.get('dayLog',{})[dayKey()]||{},lg=store.get('srsLog',{})[t]||{r:0,n:0};
  const unseenQ=Q.filter(q=>!att[q.id]).length,unseenC=V.filter(v=>!db['w'+v.id]).length+K.filter(k=>!db['k'+k.kanji]).length;
  const dueC=Object.keys(db).filter(k=>db[k].d<=t).length,dueM=mistDue().length,dueR=rcDue().length;
  const doneQ=L.nq||0,doneC=lg.n||0,doneR=(lg.r||0)+(L.mr||0);
  const tQ=unseenQ+doneQ?Math.ceil((unseenQ+doneQ)/Dn):0,tC=unseenC+doneC?Math.ceil((unseenC+doneC)/Dn):0,tR=doneR+dueC+dueM;
  return {D,date:examDate(),unseenQ,unseenC,dueR,rows:[['New questions','新しい問題',doneQ,tQ],['Reviews','復習',doneR,tR],['New cards','新しいカード',doneC,tC]]}}
function fmtExam(d){const [y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})}
function planHTML(){const p=dayPlan();return `<div class="card plan"><div class="plh"><b class="pld">${p.D<=0?'Exam day':p.D}</b><span>${p.D<=0?'がんばって！':`day${p.D===1?'':'s'} left`}<small class="mut">JLPT N1 · ${esc(fmtExam(p.date))}</small></span></div>
  <div class="plr">${p.rows.map(([en,ja,d,t])=>{const ok=d>=t;return `<div class="pli${ok?' ok':''}"><span class="plk">${ok?'✓':''}</span><span class="plt">${en} <small class="mut ja">${ja}</small></span><span class="pln">${d}<small class="mut"> / ${t}</small></span><span class="plb"><i style="width:${t?Math.min(100,d*100/t):100}%"></i></span></div>`}).join('')}</div>
</div>`}
const TD_STEPS=[['Reviews','復習'],['Quiz','問題'],['New cards','新しい']];
function tdDots(step){return `<span class="tdots" aria-label="Step ${Math.min(step+1,3)} of 3">${[0,1,2].map(i=>`<i class="${i<step?'done':i===step?'on':''}"></i>`).join('')}</span>`}
function minsBar(n,g){const met=n>=g,pc=g?Math.min(100,n*100/g):0;
  return `<span class="hmrow"><span class="hmbar${met?' met':''}" role="progressbar" aria-valuemin="0" aria-valuemax="${g}" aria-valuenow="${n}" aria-label="${n} of ${g} minutes today"><i style="width:${pc}%"></i></span><span class="hmmin">${n} / ${g} min</span></span>`}
function todayBtn(){const t=tdState(),q=buildQueue('mixed'),nw=q.items.length-q.due,g=goalMin(),n=minsOn();
  const lbl=t.step>=3?'Today complete ✓':t.step===0?'Start today':'Continue today';
  const days=Math.max(0,daysLeft());
  return `<a class="hhero${n>=g?' met':''}" href="#today"><b>${lbl}</b><small class="hcounts">${q.due} review${q.due===1?'':'s'} · 10 quiz · ${nw} new</small>${minsBar(n,g)}<small class="hdays">${days} day${days===1?'':'s'} to N1</small></a>`}
function todayView(){const t=tdState(),q=buildQueue('mixed'),nw=q.items.length-q.due;
  if(t.step===0&&q.due===0){t.step=1;tdSave(t)}
  const cnt=[`${q.due} due`,(()=>{const k=mistDue().length;return k?`10 questions · ${Math.min(k,10)} mistake${k>1?'s':''} due`:'10 questions'})(),`${nw} cards`],res=[t.r.rev?`${t.r.rev} reviewed`:'',t.r.quiz?`${t.r.quiz.s}/${t.r.quiz.n} correct`:'',t.r.nw?`${t.r.nw} learned`:''];
  const sum=t.step>=3;
  app.innerHTML=`<div class="ph"><h1 class="pt">Today 今日</h1>${tdDots(t.step)}</div>${planHTML()}
  <div class="card tdsteps">${TD_STEPS.map(([en,ja],i)=>`<div class="tds${i<t.step?' done':i===t.step?' on':''}"><span class="tdn">${i<t.step?'✓':i+1}</span><span class="tdt"><b>${en}</b> <span class="mut ja">${ja}</span><small class="mut">${i<t.step?(res[i]||(i===0&&q.due===0?'none due':'skipped')):cnt[i]}</small></span></div>`).join('')}</div>
  ${sum?`<div class="card res tdsum"><h2>お疲れさま · Today's summary</h2><div class="totals">${[['Reviewed',t.r.rev],['Quiz',t.r.quiz?`${t.r.quiz.s}/${t.r.quiz.n}`:'—'],['New learned',t.r.nw],['Streak',streak()+'🔥']].map(([l,v])=>`<div class="tot"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
    <div class="row center">${nw?`<button class="btn primary" id="tdk">Keep going · ${Math.min(nw,srsCfg().ss)} new</button>`:''}<a class="btn ghost" href="#home">Home</a></div></div>`
   :`<button class="btn primary big full" id="tdgo">${['▶ Start reviews','▶ Start quiz','▶ Start new cards'][t.step]}</button><button class="btn ghost full" id="tdskip">Skip this step</button>`}`;
  {const rn=rcDue().length;if(rn)app.insertAdjacentHTML('beforeend',`<a class="hrow rcrow" href="#recall"><span>思</span><b>Recall cards</b><small class="mut">${rn} due · 1 · 3 · 7 days</small><span class="chev">${ICONS.chev}</span></a>`)}
  const go=()=>{const t2=tdState();if(t2.step===0)location.hash='study/due';else if(t2.step===1){const o=store.get('quizOpts',{});nav('quiz/play',()=>{const md=shuffle(mistDue()).slice(0,10),ids=new Set(md.map(q=>q.id)),fill=md.length<10?roundPick(Q.filter(q=>!ids.has(q.id)),10-md.length,'all'):[];start([...md,...fill],{...o,shuffle:false,autoplay:false},false);S.today=1})}else location.hash='study/new'};
  if($('#tdgo'))$('#tdgo').onclick=go;
  if($('#tdskip'))$('#tdskip').onclick=()=>{const t2=tdState();t2.step++;tdSave(t2);todayView()};
  if($('#tdk'))$('#tdk').onclick=()=>{location.hash='study/new'}}
function tdAfterStudy(mode,n){if(mode!=='due'&&mode!=='new')return'';const t=tdState();
  if(SS&&!SS.tdRec){SS.tdRec=1;if(mode==='due'){t.r.rev+=n;if(t.step===0)t.step=1}else{t.r.nw+=n;if(t.step===2)t.step=3}tdSave(t)}
  return mode==='due'?`<div class="td-a"><a class="btn primary" href="#today">Next: Quiz →</a></div>`:`<div class="td-a"><a class="btn${t.step>=3?' primary':''}" href="#today">Today's summary →</a></div>`}
function tdAfterQuiz(){if(!S||!S.today)return'';const t=tdState();if(!S.tdRec){S.tdRec=1;t.r.quiz={s:S.score,n:S.list.length};if(t.step<=1)t.step=2;tdSave(t)}
  return `<div class="row center"><a class="btn primary" href="#today">Next: New cards →</a></div>`}

/* ---- Search ---- */
const KJ=/[\u3400-\u9fff々]/;
const stemQ=s=>{const t=s.replace(/[ぁ-ゖ]+$/,'');return KJ.test(t)?t:s};
let SIDX=null;
function sIdx(){if(SIDX)return SIDX;const n=x=>hira(String(x||'')).toLowerCase();
  SIDX={q:Q.map(q=>({q,t:n([q.complete_sentence,q.question,q.answer_word,q.target_word,...Object.values(q.choices)].join(' ')),r:n(q.answer_romaji),e:n(q.complete_sentence_en)})),
   v:V.map(v=>({v,t:n(v.word),r:n(v.reading),e:n(v.meaning_en)})),
   k:K.map(k=>({k,r:[...(k.onyomi||[]),...(k.kunyomi||[])].map(x=>n(x).replace(/[.\-]/g,'')),e:String(k.meaning_en||'').toLowerCase()}))};return SIDX}
function doSearch(raw){const q0=raw.trim();if(!q0)return null;const x=sIdx(),nq=hira(q0).toLowerCase(),st=stemQ(nq),lat=/^[a-z0-9 '\-]+$/i.test(q0),kana=/^[ぁ-ゖー]+$/.test(nq);
  const has=t=>t.includes(st);const out={};
  out.g=(window.GPAIRS||[]).flatMap(g=>g.patterns.filter(p=>{const pp=hira(p.p).replace(/[〜～]/g,'');return pp.includes(nq.replace(/[〜～]/g,''))||(nq.length>=2&&nq.includes(pp))||(lat&&(hira(p.en||'').toLowerCase().includes(nq)||hira(g.en||'').toLowerCase().includes(nq)||hira(g.title||'').toLowerCase().includes(nq)))}).map(p=>({g,p})));
  out.v=x.v.filter(o=>has(o.t)||(kana&&o.r.includes(nq))||(lat&&o.e.includes(nq))).map(o=>o.v);
  out.k=[...new Set([...q0].filter(c=>KBY[c]))].map(c=>KBY[c]).concat(x.k.filter(o=>!q0.includes(o.k.kanji)&&((kana&&nq.length>=2&&o.r.some(r=>r===nq||(nq.length>=3&&r.startsWith(nq))))||(lat&&nq.length>=3&&o.e.includes(nq)))).map(o=>o.k));
  const ks=new Set([...q0].filter(c=>KJ.test(c)));out.s=SIM.filter(g=>g.kanji.some(c=>ks.has(c)));
  out.q=x.q.filter(o=>has(o.t)||(lat&&nq.length>=3&&(o.e.includes(nq)||o.r.includes(nq)))).map(o=>o.q);
  return out}
function searchView(){const st=VS[cur]||{};const EXP=new Set(st.exp||[]);
  app.innerHTML=`<div class="search sbx"><input type="search" id="s" placeholder="Kanji, word, reading or grammar (e.g. がてら)" value="${esc(st.q||'')}" autocomplete="off" lang="ja" enterkeyhint="search"></div><div id="sr"></div>`;
  const G=[['g','Grammar 文法',r=>`<a class="sres" href="#gpairs/${r.g.id}"><b class="ja">${furiText(r.p.p)}</b><span class="mut sm">${furiText(r.p.ja)} · ${esc(r.p.en)}</span></a>`],
   ['q','Questions 問題',q=>`<a class="sres" href="#rq/${q.id}"><span class="mg ja">${secGlyph(q)}</span><span><span class="ja">${furiText(qSnip(q,40))}</span><small class="mut"> · <span class="ja">${furiText(q.answer_word)}</span></small></span></a>`],
   ['v','Words 語',v=>`<a class="sres" href="#vocab/${encodeURIComponent(v.word)}"><b class="ja">${esc(v.word)}</b><span class="mut sm">${esc(v.reading)} · ${esc(v.meaning_en)}</span></a>`],
   ['k','Kanji 漢字',k=>`<a class="sres" href="#kanji/${encodeURIComponent(k.kanji)}"><b class="ja kbig">${esc(k.kanji)}</b><span class="mut sm">${esc((k.onyomi||[]).concat(k.kunyomi||[]).slice(0,4).join('・'))} · ${esc((k.meaning_en||'').split(';')[0])}</span></a>`],
   ['s','Look-alikes 似た漢字',g=>`<a class="sres" href="#similar/${g.id}"><b class="ja">${g.members.map(m=>esc(m.kanji)).join(' ')}</b><span class="mut sm">${esc(g.part_meaning||g.shared_label||'')}</span></a>`]];
  const draw=()=>{const v=$('#s').value,r=doSearch(v),el=$('#sr');if(!r){el.innerHTML='<p class="mut sm shint">Search kanji (控), words (控える / 控え), kana readings (ひかえる), English, or grammar patterns (がてら). Works offline.</p>';return}
    const tot=G.reduce((a,[k])=>a+r[k].length,0);
    el.innerHTML=tot?G.filter(([k])=>r[k].length).map(([k,t,f])=>{const L=r[k],sh=EXP.has(k)?L:L.slice(0,6);return `<section class="sgrp"><h3 class="sgh2">${t} <small class="mut">${L.length}</small></h3>${sh.map(f).join('')}${L.length>sh.length?`<button class="btn sm ghost smore" data-k="${k}">Show all ${L.length}</button>`:''}</section>`}).join(''):'<p class="mut">No results.</p>';
    el.querySelectorAll('.smore').forEach(b=>b.onclick=()=>{EXP.add(b.dataset.k);VS[cur]=Object.assign(VS[cur]||{},{exp:[...EXP]});draw()})};
  let tm;$('#s').oninput=()=>{clearTimeout(tm);tm=setTimeout(draw,90)};draw();
  loadGP().then(()=>{if(cur==='search')draw()}).catch(()=>{});
  if(!st.q)setTimeout(()=>{const i=$('#s');if(i)i.focus()},50)}

/* ---- Grammar look-alike pairs ---- */
const TW=(o,f)=>{const w=o[f+'_w'];return w?w[1]:esc(o[f])};
let GPJ=null;const gpSec=p=>document.getElementById('gp'+(cur||'').split('/')[1]+'-'+p);
function gpJump(p){const t=gpSec(p);if(t)t.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'start'})}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('#app a.gpa');if(!a)return;const g=a.getAttribute('href').split('/')[1];
  if((cur||'')==='gpairs/'+g){e.preventDefault();gpJump(a.dataset.gp)}else GPJ=a.dataset.gp});
function gpairsView(id){app.innerHTML='<p class="mut">Loading…</p>';loadGP().then(GP=>{if(!(cur||'').startsWith('gpairs'))return;
  if(id){const g=GP.find(x=>String(x.id)===String(id));if(!g){app.innerHTML='<div class="card">Group not found.</div>';return}
    app.innerHTML=`<div class="gpd"><div class="gph0"><h1 class="gpt ja">${TW(g,'title')}</h1><p class="gpsub">${esc(g.en)}</p>
     <nav class="gpk ja" aria-label="Patterns">${g.patterns.map(p=>`<a href="#gp${g.id}-${esc(p.p)}">${esc(p.p)}</a>`).join('<span class="gpdot" aria-hidden="true">·</span>')}</nav></div>
     ${g.patterns.map(p=>`<section class="gpp" id="gp${g.id}-${esc(p.p)}"><h2 class="gpn ja">${esc(p.p)}</h2><p class="gpf ja">${esc(p.form)}</p>
      <p class="gpm"><span class="ja">${TW(p,'ja')}</span><span class="gpe">${esc(p.en)}</span></p>
      <p class="gpu"><span class="gpl">Point</span><span class="ja">${TW(p,'nu')}</span></p>
      <div class="gpx"><div class="ja">${TW(p,'ex')}</div><div class="gpxe">${esc(p.exen)}</div></div>
      ${p.q.length?`<p class="gpq">Related: ${p.q.map(i=>`<a href="#rq/${i}">Q${i} ›</a>`).join(' ')}</p>`:''}</section>`).join('')}</div>`;
    if(GPJ){const p=GPJ;GPJ=null;setTimeout(()=>{const t=gpSec(p);if(t)t.scrollIntoView({block:'start'})},80)}
    app.querySelectorAll('.gpk a').forEach(a=>a.onclick=e=>{e.preventDefault();const t=document.getElementById(a.getAttribute('href').slice(1));if(t)t.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'start'})});
    return}
  const st=VS[cur]||{};
  app.innerHTML=`<div class="ph"><h1 class="pt">Grammar pairs 似た文法</h1></div><div class="search"><input type="search" id="s" placeholder="Search patterns…" value="${esc(st.q||'')}"><span class="mut sm" id="cnt"></span></div><div id="sl" class="sgrid"></div>`;
  const draw=()=>{const t=hira($('#s').value.trim()).toLowerCase();const f=GP.filter(g=>!t||hira([g.title,g.en,...g.patterns.flatMap(p=>[p.p,p.ja,p.en])].join(' ')).toLowerCase().includes(t));$('#cnt').textContent=`${f.length} groups`;
    $('#sl').innerHTML=f.map(g=>`<a class="stile gtile" href="#gpairs/${g.id}"><span class="stp ja gtp">${furiText(g.patterns[0].p)}</span><span class="stm">${furiText(g.title)}</span>${g.en?`<span class="gten">${esc(g.en)}</span>`:''}<span class="stk ja">${g.patterns.slice(1).map(p=>furiText(p.p)).join('・')}</span></a>`).join('')};
  $('#s').oninput=draw;draw();const y=(SCR[NAV.k]||{}).y;if(y)window.scrollTo(0,y)}).catch(()=>{app.innerHTML='<div class="card">Could not load grammar pairs (offline?).</div>'})}

/* ---- Offline audio (service worker + Cache API) ---- */
const AUDIO_CACHE='n1-audio';
let SWOK=false;
if('serviceWorker' in navigator&&(location.hostname!=='127.0.0.1'||/[?&]sw\b/.test(location.search))&&!/[?&]nosw\b/.test(location.search)){navigator.serviceWorker.register('sw.js').then(reg=>{SWOK=true;
   // v119: check for a new version when the app comes back to the foreground and every 30 min
   const chk=()=>reg.update().catch(()=>{});document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()});setInterval(chk,30*60e3)}).catch(()=>{});
  const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)swToast()})}
/* v119: a new service worker took over → this page still runs the old code. Offer a one-tap reload (auto-reload when idle on Home). */
function swToast(){if(document.getElementById('swup'))return;const b=document.createElement('button');b.id='swup';b.className='swup';b.type='button';b.innerHTML='New version · <b>tap to update</b>';
  b.onclick=()=>{sessionStorage.setItem('n1_swReloaded',String(Date.now()));location.reload()};document.body.appendChild(b);
  if((cur===''||cur==='home')&&!S&&Date.now()-(+sessionStorage.getItem('n1_swReloaded')||0)>60e3)setTimeout(()=>{if(document.getElementById('swup')&&(cur===''||cur==='home'))b.click()},1500)}
window.__swToast=swToast;
/* v120 inline speaker buttons: one compact .say button beside every Japanese sentence/word that can be heard.
   mp3 (question sentence, speed 1.0) when the block carries data-a, otherwise speechSynthesis (rate 1.0, best ja-JP voice).
   Text = the Japanese only: ruby <rt>/<rp>, English lines and buttons are stripped. One plays at a time; teacher audio stops it and vice versa. */
const SPK_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor"/><path class="w1" d="M15.5 9a4 4 0 0 1 0 6" /><path class="w2" d="M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
const SPK_SEL=['.asent .sent','.fb .ex .ja','.oex .ja','#fbk .ex>.ja','.sw-ex>.ja','.gpx>.ja','.gpm>.ja','.rcx>.ja','.simw>.ja:first-child','.wsheet .ws','.passage>.ptext','.card>p.ja:first-child','.sex>.ja'];
const jaText=el=>{const c=el.cloneNode(true);c.querySelectorAll('rt,rp,button,.say,.mut,.oen,.gpxe,.gpe,small').forEach(x=>x.remove());return c.textContent.replace(/［\d+］/g,'').replace(/\s+/g,' ').trim()};
function spkDecorate(root){(root||document).querySelectorAll('.say:not([data-v120])').forEach(b=>{b.dataset.v120=1;b.innerHTML=SPK_ICON;b.classList.add('spk');b.title='Listen'});(root||document).querySelectorAll(SPK_SEL.join(',')).forEach(el=>{
  let b=el.querySelector(':scope>.say')||el.parentElement.querySelector(':scope>.say');
  if(b){if(!b.dataset.v120){b.dataset.v120=1;b.innerHTML=SPK_ICON;b.classList.add('spk');b.title='Listen'}return}
  const t=jaText(el);if(!t||!/[\u3040-\u30ff\u3400-\u9fff]/.test(t))return;
  const holder=el.closest('[data-a]'),src=holder&&el.matches('.asent .sent')?holder.dataset.a:'';
  b=document.createElement('button');b.type='button';b.className='say spk';b.dataset.v120=1;b.dataset.t=t;if(src)b.dataset.a=src;b.setAttribute('aria-label','Listen');b.title='Listen';b.innerHTML=SPK_ICON;
  if(el.matches('.passage>.ptext')){b.classList.add('spk-p');el.prepend(b)}else el.append(b)})}
function spkStop(){try{if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}if(audio&&audio.__spk){audio.pause();audio=null}document.querySelectorAll('.say.playing').forEach(b=>{b.classList.remove('playing');b.setAttribute('aria-pressed','false')})}
document.addEventListener('click',e=>{const b=e.target.closest('.say');if(!b)return;e.stopPropagation();e.preventDefault();
  const was=b.classList.contains('playing');spkStop();if(audio)audio.pause();if(typeof TCH!=='undefined'&&TCH)TCH.pause();if(was)return;
  const t=b.dataset.t||jaText(b.parentElement),done=()=>{b.classList.remove('playing');b.setAttribute('aria-pressed','false')};b.classList.add('playing');b.setAttribute('aria-pressed','true');window.__spkLast={t,a:b.dataset.a||''};
  if(b.dataset.a){play(b.dataset.a);audio.__spk=1;audio.onended=audio.onpause=done;audio.onerror=()=>{done();say(t)}}
  else{say(t);const u=window.__lastUtt;if(u){u.onend=u.onerror=done}else done()}},true);
new MutationObserver(()=>{if(spkDecorate.p)return;spkDecorate.p=requestAnimationFrame(()=>{spkDecorate.p=0;spkDecorate()})}).observe(document.body,{childList:true,subtree:true});
window.__spk={decorate:spkDecorate,stop:spkStop,text:jaText};
let AMAN=null;const audioManifest=()=>AMAN||(AMAN=fetch('audio/manifest.json?v='+APP_VERSION.slice(1)).then(r=>r.json()).catch(e=>{AMAN=null;throw e}));
const mb=b=>(b/1e6).toFixed(b<1e7?1:0)+' MB';
async function audioStatus(){if(!window.caches)return null;const m=await audioManifest(),c=await caches.open(AUDIO_CACHE),ks=new Set((await c.keys()).map(r=>new URL(r.url).pathname.replace(/^.*?\/audio\//,'audio/')));
  let have=0,hb=0,tot=0;for(const [p,b] of m.files){tot+=b;if(ks.has(p)){have++;hb+=b}}return {have,hb,tot,n:m.files.length,m}}
let ADL=null;
async function audioDownload(upd){if(ADL)return;ADL={stop:false};const st=await audioStatus(),c=await caches.open(AUDIO_CACHE),base=new URL('.',location.href);
  const ks=new Set((await c.keys()).map(r=>new URL(r.url).pathname));let done=st.have,i=0;const todo=st.m.files.filter(([p])=>!ks.has(new URL(p,base).pathname));
  const worker=async()=>{while(i<todo.length&&!ADL.stop){const [p]=todo[i++];try{const r=await fetch(new URL(p,base));if(r.ok){await c.put(new URL(p,base).href,r);done++;upd(done,st.n)}}catch(e){ADL.stop=true;upd(done,st.n,'Stopped — network error')}}};
  await Promise.all([worker(),worker(),worker(),worker()]);ADL=null;upd(done,st.n,null,true)}
async function audioClear(){if(window.caches)await caches.delete(AUDIO_CACHE)}
function offlineRow(root){const box=root.querySelector('#aud');if(!box)return;
  const paint=()=>audioStatus().then(s=>{if(!s){box.innerHTML='<span class="mut sm">Not supported in this browser</span>';return}
    box.innerHTML=`<div class="audst"><span class="sm">${s.have}/${s.n} files · ${mb(s.hb)} of ${mb(s.tot)}</span><div class="two"><button class="btn sm" id="adl"${s.have>=s.n?' disabled':''}>⬇ Download all (${mb(s.tot-s.hb)})</button><button class="btn sm ghost" id="acl"${s.have?'':' disabled'}>Clear</button></div></div>`;
    box.querySelector('#adl').onclick=()=>{box.querySelector('#adl').disabled=true;audioDownload((d,n,err,fin)=>{const t=box.querySelector('.audst span');if(t)t.textContent=fin?'Done':err||`Downloading ${d}/${n}…`;if(fin)paint()})};
    box.querySelector('#acl').onclick=()=>{if(confirm('Remove all downloaded audio from this device?'))audioClear().then(paint)}}).catch(()=>{box.innerHTML='<span class="mut sm">Audio list unavailable offline</span>'});
  paint()}

window.addEventListener('hashchange',route);
window.__n1q=Q;window.__sim=SIM;window.__simDiff=simDiff;window.__n1={qp:{tier:(ids)=>{const c=qCtx();return Math.min(...ids.map(i=>qIdTier(i,c)))},prio:(ids)=>qPriority(ids.map(i=>[QBY[i]])).map(o=>o.u[0].id),seen:seenCount,mock:mockPick,round:roundPick},road:{plan:roadPlan,pick:rdPick,limit:rdLimit,finish:()=>roadFinish(),rs:()=>RS,chimes:()=>window.__rdChimed||0},furi:furiText,lemma:lemmaSplit,goal:{add:gmAdd,tick:gmTick,line:goalLine,streak:goalStreak,mins:minsOn,idle:()=>gmLast},pace:{tgt:PACE_T,now:()=>PT&&{...PT,ms:ptNow()}},plan:{next:nextJLPT,exam:examDate,left:daysLeft,day:dayPlan},dr:{rank:drRank,pick:drPick,recall:drRecall,spots:drSpots},bk:{collect:bkCollect,json:bkJSON,parse:bkParse,apply:bkApply,confirm:bkConfirm,remind:bkNeedRemind},kt:kanjiTypes,pick:smartPick,nav:()=>NAV,ss:()=>SS,state:()=>S,start:(ids)=>nav('quiz/play',()=>start(Q.filter(q=>ids.includes(q.id)),store.get("quizOpts",{}),false)),sim:{key:simKey,mems:simMems,part:simPart,mark:simMark,isDone:simIsDone,isNew:simIsNew,added:simNewAdded,sync:simSync,clearNew:simClearNew,order:()=>SIMO[NAV.k],shuffle:simShuffleAll,partition:simPartition,data:()=>({done:store.get('simDone',{}),neu:store.get('simNew',{})}),samples:simSamples,keyInfo:simKeyInfo,sound:simSoundLine,keyHTML:simKeyHTML,allItems:simAllItems,srs:simSrsDB,srsW:simSrsWDB}};
// ---- v129 swipe: Study grade cards ← Good, → Hard, ↑↓ Again (quick flick). Quiz play keeps ← next, → previous. Ignores left-edge (system back), slow vertical scrolls, h-scrollable areas, inputs.
const SWX=24,SWT=72,SWTM=40,SWTV=.5,SWAX=1.6,SWVD=96,SWVM=56,SWVV=.7,SWVF=1.2,SWVY=1.8,SWVS=24;
if(window.__n1test)window.__n1test.sw={SWT,SWTM,SWTV,SWVD,SWVM,SWVV,SWVF};
function hScrollable(t){for(let n=t;n&&n!==app&&n.nodeType===1;n=n.parentElement){const o=getComputedStyle(n).overflowX;if((o==='auto'||o==='scroll')&&n.scrollWidth>n.clientWidth+2)return true}return false}
function dkOn(){return /^(vocab|kanjicards|mori\/(\d+|r)|simdeck)(\/|$)/.test(cur||'')&&!!$('#dc')}
function swEl(){return (cur||'').startsWith('study/')?$('#sc'):(cur||'')==='quiz/play'?app:dkOn()?$('#dc'):null}
function studyGradeSwipe(){return ((cur||'').startsWith('study/')&&SS&&SS.view==null&&(SS.shown||SS.known))||(dkOn()&&!OV&&!!DKG)}
function swFb(kind){const el=$('#sc,#dc');if(!el)return;el.classList.remove('sw-good','sw-hard','sw-again');let t=el.querySelector('.swfb');
  if(!kind){if(t)t.remove();return}el.classList.add('sw-'+kind);if(!t){t=document.createElement('div');t.className='swfb';t.setAttribute('aria-hidden','true');el.appendChild(t)}
  t.dataset.k=kind;t.textContent=kind==='good'?'Know':kind==='hard'?'Not sure':'Don’t know'}
function swClear(s){if(s&&s.el){s.el.style.transition='';s.el.style.transform=''}swFb(null)}
function swScroll(s){return Math.abs(window.scrollY-s.sx)+Math.abs((($('#sc')&&$('#sc').scrollTop)||0)-s.cs)}
function swFlickY(s,dx,dy,dt){const vy=dy/Math.max(1,dt);return s.lock==='y'&&s.onCard&&Math.abs(dy)>=Math.abs(dx)*SWVY&&Math.abs(vy)>=.55}
function swHit(s,dx,dy,dt){const vx=dx/Math.max(1,dt),vy=dy/Math.max(1,dt);
  if(s.lock==='x'&&s.x>=SWX&&Math.abs(dx)>=Math.abs(dy)*SWAX&&(Math.abs(dx)>=SWT||(Math.abs(dx)>=SWTM&&Math.abs(vx)>=SWTV)))return dx<0?3:2;
  if(swFlickY(s,dx,dy,dt)&&((Math.abs(dy)>=SWVD&&Math.abs(vy)>=SWVV)||(Math.abs(dy)>=SWVM&&Math.abs(vy)>=SWVF))&&(swScroll(s)<=SWVS||Math.abs(vy)>=SWVF))return 1;
  return 0}
function swDragFb(s,dx,dy,now){const el=s.el,dt=Math.max(1,now-s.t),vx=dx/dt,vy=dy/dt;let kind=null;
  if(s.lock==='x'&&s.x>=SWX&&(Math.abs(dx)>=40||Math.abs(vx)>=.35))kind=dx<0?'good':'hard';
  else if(swFlickY(s,dx,dy,dt)&&Math.abs(dy)>=40)kind='again';
  if(el&&s.lock==='x'&&s.x>=SWX&&!reduced()){el.style.transition='none';el.style.transform=`translateX(${dx*.3}px)`}
  swFb(kind)}
function applySwipeGrade(g){if(dkOn()&&DKG){if(g)DKG(g);return}if(!SS||SS.view!=null||!g)return;const it=SS.items[SS.i];if(!it)return;
  if(SS.known){SS.known.restore();SS.known=null}if(SS.shown)grade(it,g)}
let SW=null;
function swStart(x,y,target,isTouch){SW=null;if(!swEl())return;
  if(!target||!target.closest||!target.closest('#app')||target.closest('input,textarea,select,button,a,.kopts,.mcopt,.wsheet,.ssheet,.toast,.dktools')||hScrollable(target))return;
  if(document.querySelector('.wsheet.show,.ssheet'))return;
  const onCard=!!target.closest('#sc,#dc,#dktap'),sg=studyGradeSwipe();
  if(sg&&!onCard)return;if(!sg&&x<SWX)return;
  SW={x,y,t:performance.now(),lock:null,el:swEl(),onCard,sg,sx:window.scrollY,cs:($('#sc')&&$('#sc').scrollTop)||0,touch:isTouch}}
function swMove(x,y){if(!SW)return;const dx=x-SW.x,dy=y-SW.y;
  if(!SW.lock&&(Math.abs(dx)>10||Math.abs(dy)>10))SW.lock=Math.abs(dx)>Math.abs(dy)*SWAX?'x':Math.abs(dy)>Math.abs(dx)*SWVY?'y':'?';
  if(SW.sg)swDragFb(SW,dx,dy,performance.now());
  else if(SW.lock==='x'&&!reduced()&&SW.el){SW.el.style.transition='none';SW.el.style.transform=`translateX(${dx*.3}px)`}}
let swClickT=0;function swSuppressClick(){swClickT=Date.now()}
document.addEventListener('click',e=>{if(swClickT&&Date.now()-swClickT<700){swClickT=0;e.preventDefault();e.stopPropagation()}},true);
function swEnd(x,y){if(!SW)return;const s=SW;SW=null;const dx=x-s.x,dy=y-s.y,dt=performance.now()-s.t;swClear(s);
  if(s.sg){const g=swHit(s,dx,dy,dt);if(g)swSuppressClick();applySwipeGrade(g);return}
  if(s.lock!=='x'||Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.6||s.x<SWX)return;swSuppressClick();swipeGo(dx<0?'next':'prev')}
document.addEventListener('touchstart',e=>{if(e.touches.length!==1){SW=null;return}swStart(e.touches[0].clientX,e.touches[0].clientY,e.target,true)},{passive:true});
document.addEventListener('touchmove',e=>{if(!SW||!e.touches[0])return;const t=e.touches[0];swMove(t.clientX,t.clientY);
  if(SW&&SW.sg&&swFlickY(SW,t.clientX-SW.x,t.clientY-SW.y,performance.now()-SW.t))e.preventDefault()},{passive:false});
document.addEventListener('touchend',e=>{if(!SW)return;const t=e.changedTouches[0];swEnd(t?t.clientX:SW.x,t?t.clientY:SW.y)},{passive:true});
document.addEventListener('touchcancel',()=>{if(SW)swClear(SW);SW=null},{passive:true});
document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button!==0)return;swStart(e.clientX,e.clientY,e.target,false)});
document.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'&&SW&&!SW.touch)swMove(e.clientX,e.clientY)});
document.addEventListener('pointerup',e=>{if(e.pointerType!=='touch'&&SW&&!SW.touch)swEnd(e.clientX,e.clientY)});
document.addEventListener('pointercancel',e=>{if(e.pointerType!=='touch'&&SW){swClear(SW);SW=null}});
function slideIn(el,dir){if(!el||reduced())return;el.classList.remove('sin-l','sin-r');void el.offsetWidth;el.classList.add(dir==='next'?'sin-r':'sin-l')}
function swipeGo(dir){const r=cur||'';
  if(r.startsWith('study/')&&SS)return studySwipe(dir);
  if(r==='quiz/play'&&S)return quizSwipe(dir)}
window.__swipe=swipeGo;
// Study: next on current = defer (no grading) to the end of the queue; prev = read-only view of earlier graded cards
function studySwipe(dir){if(typeof closePeek==='function')closePeek();
  if(SS.view!=null){if(dir==='prev'){if(SS.view>0){SS.view--;studyView(dir)}else nudge()}else{SS.view++;if(SS.view>=SS.i){SS.view=null;studyCard();slideIn($('#sc'),dir)}else studyView(dir)}return}
  if(dir==='prev'){if(SS.i>0){SS.view=SS.i-1;studyView(dir)}else nudge();return}
  if(SS.graded)return;const rest=SS.items.length-SS.i;if(rest<=1){nudge();toast('Last card in this batch');return}
  const it=SS.items.splice(SS.i,1)[0];SS.items.push(typeof it==='string'?{key:it}:it);SS.shown=false;studyCard();slideIn($('#sc'),dir);toast('Skipped · it comes back later')}
function nudge(){const el=swEl();if(!el||reduced())return;el.classList.remove('nudge');void el.offsetWidth;el.classList.add('nudge')}
const GNAME={1:'Again',2:'Hard',3:'Good',4:'Easy'};
function studyView(dir){const it0=SS.items[SS.view],it=typeof it0==='string'?{key:it0}:it0,tot=SS.items.length;
  app.innerHTML=`<div class="qtop">${fmBtns()}<div class="qprog"><div style="width:${SS.i*100/tot}%"></div></div><span class="mut sm">${SS.view+1}/${tot}</span>${aaBtn()}</div>
  <div class="scard revealed ro" id="sc"><div class="stag"><span class="pill${it.key[0]==='w'?'':' sub'}">${it.key[0]==='w'?'語 word':'漢 kanji'}</span><span class="pill sub">earlier card</span></div>
   <div class="sback">${backHTML(it)}</div></div>
  <div class="stbar" id="sbar"><div class="frow rov"><span class="mut sm">${it.g?`Graded: <b>${GNAME[it.g]||'—'}</b>`:'Not graded'}</span><button class="btn primary" id="rtc" type="button">Back to current →</button></div></div>`;
  $('#rtc').onclick=()=>{SS.view=null;studyCard();slideIn($('#sc'),'next')};
  slideIn($('#sc'),dir);window.scrollTo(0,0)}
// Quiz: next = Next button once the step is answered; prev = read-only view of earlier steps
function quizSwipe(dir){
  if(dir==='next'){if(S.view!=null){const t=S.si+1;if(t>=S.view){const c=S.view;S.view=null;S.si=c;showQ();restoreStep(c);slideIn(app,dir);window.scrollTo(0,0)}else{S.si=t;viewStep();slideIn(app,dir)}return}
    const nx=$('#nx');if(nx){nx.click();slideIn(app,dir)}else nudge();return}
  const base=S.view!=null?S.si:S.si;if(base<=0){nudge();return}
  if(S.view==null)S.view=S.si;S.si=base-1;viewStep();slideIn(app,dir)}
function restoreStep(si){const p=(S.past||{})[si];if(!p)return;S.ans={...p};Object.keys(p).forEach(j=>renderAnswered(+j,false))}
function viewStep(){showQ();restoreStep(S.si);const w=$('#nxw');if(w)w.innerHTML=`<div class="nextbar rov"><span class="mut sm">Earlier question · read-only</span><button class="btn primary" id="rtq" type="button">Back to current →</button></div>`;
  app.querySelectorAll('.choice').forEach(b=>{b.classList.add('dis');b.setAttribute('aria-disabled','true');b.onclick=null});
  const r=$('#rtq');if(r)r.onclick=()=>{const c=S.view;S.view=null;S.si=c;showQ();restoreStep(c);slideIn(app,'next');window.scrollTo(0,0)};window.scrollTo(0,0)}
loadSess();route();
})();


// v89: size the flash card to the visible viewport (minus header, toolbar, controls, tab bar, safe areas) so it never hides behind the tab bar
function fitCard(){const st=document.getElementById('stage'),fc=document.getElementById('fc');if(!st||!fc)return;
  const vh=(window.visualViewport&&visualViewport.height)||innerHeight,top=st.getBoundingClientRect().top+scrollY-((window.visualViewport&&visualViewport.offsetTop)||0);
  const hdr=document.querySelector('header'),hh=hdr?hdr.getBoundingClientRect().height:0;
  const th=document.querySelector('.cgrade'),ct=document.querySelector('.cnav'),cp=document.querySelector('.cprog'),tb=document.getElementById('tabs');
  const mb=el=>{if(!el)return 0;const c=getComputedStyle(el);return el.getBoundingClientRect().height+parseFloat(c.marginTop)+parseFloat(c.marginBottom)};
  let tab=0;if(tb&&getComputedStyle(tb).display!=='none'){const r=tb.getBoundingClientRect();if(r.width<innerWidth*0.5&&innerWidth>=1000)tab=0;else tab=Math.max(0,innerHeight-r.top)}
  const sm=parseFloat(getComputedStyle(st).marginBottom)||0;
  // the page scrolls so the stage sits just below the sticky header; card fills the rest
  const avail=vh-top-mb(th)-mb(ct)-mb(cp)-tab-sm-8,h=Math.round(Math.max(100,Math.min(560,avail)));
  if(fc.style.getPropertyValue('--cardh')!==h+'px')fc.style.setProperty('--cardh',h+'px');
  window.__fitTop=top-hh-8}
(()=>{let r=0;const go=()=>{cancelAnimationFrame(r);r=requestAnimationFrame(fitCard)};addEventListener('resize',go);addEventListener('orientationchange',go);
  if(window.visualViewport)visualViewport.addEventListener('resize',go);if(window.ResizeObserver)new ResizeObserver(go).observe(document.documentElement);
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.aats,.seg3,#sts'))setTimeout(go,30)})})();
