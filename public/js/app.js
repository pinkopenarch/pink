const $=s=>document.querySelector(s);
const el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c);return e};
const slug=s=>s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'');
let I=[],popM=null,loaded=false;
let P={};
let SITE={name:'Pink Archive',footer:'Images are shown with the permission of their owners. No adult content.',lic:'Shared with permission of the owner'};
function applySite(){$('#siteName').textContent=SITE.name;$('#fName').textContent=SITE.name;$('#fText').textContent=SITE.footer;$('#fCopy').textContent='© '+new Date().getFullYear()+' '+SITE.name;route()}
/* only bold, italic, breaks and https links are shown */
function cleanFrag(html){const d=new DOMParser().parseFromString(html||'','text/html');
 const walk=n=>{const f=document.createDocumentFragment();n.childNodes.forEach(c=>{
  if(c.nodeType===3){f.append(c.textContent);return}if(c.nodeType!==1)return;
  const t=c.tagName.toLowerCase(),k=walk(c);
  if(t==='b'||t==='strong')f.append(el('b',{},k));else if(t==='i'||t==='em')f.append(el('i',{},k));
  else if(t==='br')f.append(el('br'));
  else if(t==='a'){const h=c.getAttribute('href')||'';f.append(/^https:\/\//i.test(h)?el('a',{href:h,target:'_blank',rel:'noopener noreferrer'},k):k)}
  else if(t==='div'||t==='p')f.append(k,el('br'));else f.append(k)});return f};
 return walk(d.body)}
function route(){const h=location.hash.slice(1),m=null,cn=h.startsWith('c-')?catName(h):null;
 const sub=!!m||cn!==null;$('#home').hidden=sub;$('#page').hidden=!sub;
 if(m)drawPage(m);else if(cn!==null)drawCat(cn);else{drawHome()}document.title=m?m.title+' – '+SITE.name:cn!==null?cn+' – '+SITE.name:SITE.name}
const catHash=c=>'c-'+encodeURIComponent(c);
const catTarget=c=>catHash(c);
function catName(h){try{return decodeURIComponent(h.slice(2))}catch(e){return h.slice(2)}}
const ICONS={"instagram": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"5\"/><circle cx=\"12\" cy=\"12\" r=\"4\"/><circle cx=\"17.5\" cy=\"6.5\" r=\"1\" fill=\"currentColor\"/></svg>", "youtube": "<svg viewBox=\"0 0 24 24\"><rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"4.5\" fill=\"currentColor\"/><path d=\"M10 9l5 3-5 3z\" fill=\"#000\"/></svg>", "x": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 5l14 14M19 5L5 19\"/></svg>", "facebook": "<svg viewBox=\"0 0 24 24\"><path d=\"M14 8h3V4.5h-3A4 4 0 0 0 10 8.5V11H7v3.5h3V21h3.5v-6.5H17l.5-3.5h-4V8.8c0-.5.2-.8.5-.8z\" fill=\"currentColor\"/></svg>", "tiktok": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2 4.2 5 4.4\"/></svg>", "website": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18\"/></svg>"},NAMES={instagram:'Instagram',youtube:'YouTube',x:'X',facebook:'Facebook',tiktok:'TikTok',website:'Website'};
function socials(c){const L=(P[c]||{}).links||{},k=Object.keys(NAMES).filter(n=>/^https:\/\//i.test(L[n]||''));
 return k.length?[el('div',{className:'soc'},...k.map(n=>el('a',{href:L[n],target:'_blank',rel:'noopener noreferrer',title:NAMES[n],ariaLabel:NAMES[n]+' – '+c,innerHTML:ICONS[n]})))]:[]}
function article(c){const body=cleanHTML(noSample((P[c]||{}).article));if(!body.textContent.trim())return[];return[el('section',{className:'wiki'},el('h2',{textContent:'About '+c}),body)]}
/* IMDb / IAFD icons: shown only when the admin has saved that link for this person */
const DBS=[['imdb','IMDb','imdb.com'],['iafd','IAFD','iafd.com']];
function dbLinks(c){const p=P[c]||{};return DBS.filter(([k])=>/^https:\/\//i.test(p[k]||'')).map(([k,label,host])=>{
 const icon=el('img',{src:'https://www.google.com/s2/favicons?domain='+host+'&sz=64',alt:'',width:28,height:28});
 icon.onerror=()=>icon.replaceWith(label);
 return el('a',{className:'db',href:p[k],target:'_blank',rel:'noopener noreferrer',title:label,ariaLabel:label+' – '+c},icon)})}
const summaryHead=c=>el('h2',{className:'shead'},'Summary',...(c?dbLinks(c):[]));
function summary(c){const p=P[c]||{},rows=(p.summary||[]).filter(r=>r.k||r.v),text=noSample(p.summaryText);
 if(!rows.length&&!text)return null;
 return[summaryHead(c),...(rows.length?[el('table',{className:'meta'},...rows.map(r=>el('tr',{},el('th',{textContent:r.k}),el('td',{textContent:r.v}))))]:[]),...(text?[el('p',{className:'intro',textContent:text})]:[])]}
function detail(m,after,showTitle,person){const img=el('img',{className:'big',src:m.url,alt:m.title});
 const secs=(m.blocks||[]).map(b=>el('div',{className:'sec'},b.h?el('h2',{textContent:b.h}):'',el('p',{},cleanFrag(b.html))));
 const when=m.added?new Date(m.added).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):'Not recorded';
 const rows=[['File name',(slug(m.title)||m.id)+'.'+m.ext],['Date added',when],['Format',m.ext.toUpperCase()],['License',m.lic||SITE.lic]];
 const cs=m.cats||[];
 return el('div',{className:'dtl fullitem'},...(showTitle?[el('h1',{textContent:m.title})]:[]),img,...(after?[after]:[]),
  ...(person?(summary(person)||(dbLinks(person).length?[summaryHead(person)]:[])):[summaryHead(),el('table',{className:'meta'},...rows.map(r=>el('tr',{},el('th',{textContent:r[0]}),el('td',{textContent:r[1]}))))]),
  ...(secs.length?[el('h2',{textContent:'Description'}),...secs]:[]),
  el('div',{className:'cats'},el('strong',{textContent:'Categories:'}),...(cs.length?cs.map(c=>el('a',{href:'#'+catHash(c),textContent:c,onclick:()=>{$('#pop').close()}})):['none'])))}
function drawCat(c){const l=I.filter(m=>(m.cats||[]).includes(c)).sort((a,b)=>(b.added||0)-(a.added||0));
 const back=el('p',{},el('a',{className:'back',href:'#all',textContent:'← All images'})),h=el('h1',{},c+' ',flag(c));
 if(!l.length){window.reportProblem&&reportProblem('link',location.hash,'Link opens a page with no images');$('#page').replaceChildren(back,h,...socials(c),...intro(c),...(summary(c)||(dbLinks(c).length?[summaryHead(c)]:[])),el('p',{textContent:'No images in this category yet.'}));return}
 const main=el('div',{className:'cmain'}),thumbs=el('div',{className:'thumbs',ariaLabel:'All images of '+c});
 const sel=m=>{main.replaceChildren(detail(m,thumbs,false,c));thumbs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-current',String(b.dataset.id===m.id)))};
 l.forEach(m=>thumbs.append(el('button',{type:'button',title:m.title,ariaLabel:'Show '+m.title,onclick:()=>{const t=thumbs.getBoundingClientRect().top;sel(m);scrollBy(0,thumbs.getBoundingClientRect().top-t)}},el('img',{src:m.thumb||m.url,alt:m.title,loading:'lazy'}))));
 thumbs.querySelectorAll('button').forEach((b,i)=>b.dataset.id=l[i].id);
 $('#page').replaceChildren(back,h,...socials(c),...intro(c),el('div',{className:'cpage'},main),...article(c));sel(l[0])}
const flag=c=>{const k=countryCode((P[c]||{}).country);if(!k)return'';const name=new Intl.DisplayNames(['en'],{type:'region'}).of(k);return el('img',{className:'flag',src:'https://flagcdn.com/'+k.toLowerCase()+'.svg',alt:name+' flag',title:name})};
/* one card per person; its picture changes randomly */
const shown=new Map(),pick=l=>l[Math.random()*l.length|0],newest=(a,b)=>(b.added||0)-(a.added||0);
function groups(){const g=new Map();I.forEach(m=>{const cs=(m.cats||[]).length?[...new Set(m.cats)]:[null];
  cs.forEach(c=>{const key=c===null?'\0'+m.id:c;if(!g.has(key))g.set(key,{key,person:c,imgs:[]});g.get(key).imgs.push(m)})});
 const l=[...g.values()];l.forEach(x=>x.imgs.sort(newest));return l.sort((a,b)=>newest(a.imgs[0],b.imgs[0]))}
function card({key,person,imgs}){const m=imgs.find(x=>x.id===shown.get(key))||pick(imgs),name=person||m.title,tagEls=[];shown.set(key,m.id);
 if(imgs[0].added&&Date.now()-imgs[0].added<7*864e5)tagEls.push(el('span',{className:'tag new',textContent:'New'}));
 if(imgs.some(x=>x.popular))tagEls.push(el('span',{className:'tag popular',textContent:'Popular'}));
 const tm=imgs.find(x=>x.tag),short=(imgs.find(x=>x.short)||{}).short;
 if(tm){const t=el('span',{className:'tag',textContent:tm.tag}),c=/^#[0-9a-f]{6}$/i.test(tm.tagColor)?tm.tagColor:'#d9146a',n=parseInt(c.slice(1),16);t.style.background=c;t.style.color=(n>>16)*.299+(n>>8&255)*.587+(n&255)*.114>150?'#111':'#fff';tagEls.push(t)}
 const f=person?flag(person):'',pic=el('img',{src:m.thumb||m.url,alt:m.title,loading:'lazy',decoding:'async'});
 const box=el('div',{className:'card',onclick:()=>{if(!person)return pop(imgs.find(x=>x.id===shown.get(key))||m);{location.hash=catHash(person);scrollTo(0,0)}}},el('div',{className:'ph'},el('button',{className:'thumb',type:'button',ariaLabel:person?'Open page of '+person:'Preview '+m.title},pic),el('div',{className:'tags'},...tagEls)),
  el('div',{className:'inf'},el('div',{},el('b',{textContent:name,title:name}),short?el('div',{className:'d',textContent:short}):''),f?el('button',{className:'open',type:'button',ariaLabel:'Open page of '+person},f):''));
 if(imgs.length>1)box.rotate={key,imgs,pic,next:Date.now()+2000+Math.random()*4000};
 return box}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(()=>{if(document.hidden)return;
 document.querySelectorAll('#grid .card').forEach(box=>{const r=box.rotate;if(!r||Date.now()<r.next)return;r.next=Date.now()+3000+Math.random()*4000;
  const m=pick(r.imgs.filter(x=>x.id!==shown.get(r.key))),src=m&&(m.thumb||m.url),pre=new Image();if(!src)return;
  pre.onload=()=>{shown.set(r.key,m.id);r.pic.src=src;r.pic.alt=m.title;r.pic.animate([{opacity:.3},{opacity:1}],400)};pre.src=src})},500);
function intro(c){const t=noSample((P[c]||{}).intro);return t?[el('p',{className:'intro',textContent:t})]:[]}
function drawHome(){const q=$('#q').value.toLowerCase(),all=[...new Set(I.flatMap(m=>m.cats||[]))].sort();
 $('#catbar').replaceChildren(el('h3',{textContent:'Categories'}),el('a',{className:'all',href:'#all',textContent:'All'}),...all.map(c=>el('button',{className:'cat',type:'button',textContent:c,onclick:()=>{location.hash=catTarget(c)}})));
 const list=groups().filter(g=>g.imgs.some(m=>(m.title+' '+(m.short||'')+' '+(m.tag||'')+' '+(g.person||'')).toLowerCase().includes(q)));
 $('#grid').replaceChildren(...list.map(card));
 $('#empty').textContent=list.length?'':loaded?'No images yet.':'Loading images…'}
$('#q').oninput=drawHome;addEventListener('hashchange',route);
function pop(m){popM=m;$('#card').replaceChildren(detail(m,null,true));$('#pop').showModal()}
$('#x').onclick=e=>{e.stopPropagation();$('#pop').close()};$('#pop').onclick=e=>{if(e.target.id==='pop')$('#pop').close()};
const EXAMPLES=[];
const fallback=()=>fetch('data/data.json').then(r=>r.json()).then(d=>{I=(d.images||[]).length?d.images:EXAMPLES}).catch(()=>{I=EXAMPLES}).finally(()=>{loaded=true;route()});
(async()=>{const cfg=window.FIREBASE_CONFIG;
 if(cfg&&cfg.projectId){try{
  const {initializeApp}=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),{getFirestore,collection,doc,onSnapshot}=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');
  const db=getFirestore(initializeApp(cfg));let first=true;onSnapshot(collection(db,'people'),s=>{P={};s.docs.forEach(d=>{const v=d.data();if(v.name)P[v.name]=v});route()},()=>{});onSnapshot(doc(db,'site','settings'),d=>{if(d.exists()){SITE={...SITE,...d.data()};applySite()}});
  onSnapshot(collection(db,'images'),s=>{first=false;I=s.docs.map(d=>d.data());if(!I.length)I=EXAMPLES;loaded=true;route()},e=>{window.reportProblem&&reportProblem('firebase','images',e&&e.message);if(first)fallback()});return}catch(e){window.reportProblem&&reportProblem('firebase','setup',e&&e.message)}}
 fallback()})();
