const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s),cfg=window.FIREBASE_CONFIG;
const el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c);return e};
if(!cfg||!cfg.projectId){$('#login').hidden=false;$('#lf').hidden=true;$('#lerr').textContent='Add your Firebase keys in firebase-config.js first (see README.txt).';throw new Error('no config')}
const V='https://www.gstatic.com/firebasejs/10.12.2/';
const [{initializeApp},A,F]=await Promise.all([import(V+'firebase-app.js'),import(V+'firebase-auth.js'),import(V+'firebase-firestore.js')]);
const app=initializeApp(cfg),auth=A.getAuth(app),db=F.getFirestore(app);
const msg=(t,bad)=>{$('#msg').textContent=t;$('#msg').className=bad?'bad':'ok'};
const direct=u=>{u=u.trim();const g=u.match(/drive\.google\.com\/file\/d\/([^/?]+)/)||u.match(/drive\.google\.com\/open\?id=([^&]+)/);
 if(g)return'https://drive.google.com/uc?export=view&id='+g[1];
 if(/dropbox\.com/.test(u))return u.replace(/www\.dropbox\.com/,'dl.dropboxusercontent.com').replace(/[?&]dl=0/,'');return u};
const nameOf=u=>{try{return decodeURIComponent(new URL(u).pathname.split('/').pop()||'').replace(/\.[a-z0-9]+$/i,'').replace(/[-_]+/g,' ').trim()}catch(e){return''}};
const extOf=u=>{const m=u.split('?')[0].match(/\.(jpe?g|png|gif|webp|avif|svg)$/i);return m?m[1].toLowerCase().replace('jpeg','jpg'):'jpg'};
const list=t=>t.split(',').map(x=>x.trim()).filter(Boolean);
const toBlocks=t=>t.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean).map(x=>{const h=x.match(/^#\s*(.+)\n?/);return{h:h?h[1]:'',html:(h?x.slice(h[0].length):x).trim().replace(/\n/g,'<br>')}});
const fromBlocks=b=>(b||[]).map(x=>(x.h?'# '+x.h+'\n':'')+(x.html||'').replace(/<br\s*\/?>/gi,'\n')).join('\n\n');
A.onAuthStateChanged(auth,u=>{$('#login').hidden=!!u;$('#panel').hidden=!u;$('#who').textContent=u?u.email:''});
$('#lf').onsubmit=async e=>{e.preventDefault();$('#lerr').textContent='';try{await A.signInWithEmailAndPassword(auth,$('#em').value.trim(),$('#pw').value)}catch(x){$('#lerr').textContent='Wrong email or password.'}};
$('#out').onclick=()=>A.signOut(auth);
$$('.tabs button').forEach(b=>b.onclick=()=>{$$('.tabs button').forEach(x=>x.setAttribute('aria-pressed',x===b));['add','images','people','site'].forEach(k=>$('#t-'+k)?$('#t-'+k).hidden=k!==b.dataset.t:$('#site').hidden=k!==b.dataset.t);msg('')});
$('#addBtn').onclick=async()=>{const urls=[...new Set($('#links').value.split(/\s+/).filter(Boolean).map(direct))].filter(u=>/^https:\/\//i.test(u));
 if(!urls.length)return msg('Paste at least one https image link.',1);
 const cats=list($('#cats').value);$('#addBtn').disabled=true;
 try{await Promise.all(urls.map((u,i)=>{const r=F.doc(F.collection(db,'images'));return F.setDoc(r,{id:r.id,url:u,thumb:u,ext:extOf(u),title:nameOf(u)||'Untitled',cats,blocks:[],popular:false,lic:'',added:Date.now()+i})}));
  $('#links').value='';msg(urls.length+' image(s) added and live now.')}catch(e){msg('Could not save: '+e.message,1)}$('#addBtn').disabled=false};
let items=[];
F.onSnapshot(F.collection(db,'images'),s=>{items=s.docs.map(d=>d.data()).sort((a,b)=>(b.added||0)-(a.added||0));if(!$('#list').contains(document.activeElement))draw();if(!$('#plist').contains(document.activeElement))drawPeople()});
$('#flt').oninput=draw;
function draw(){const q=$('#flt').value.toLowerCase(),l=items.filter(m=>((m.title||'')+' '+(m.cats||[]).join(' ')).toLowerCase().includes(q));
 $('#list').replaceChildren(...(l.length?l.map(row):[el('p',{textContent:'No images yet. Add some with the “Add by link” tab.'})]))}
function row(m){const lab=(s,x)=>el('label',{},s,x),note=el('small');
 const t=el('input',{value:m.title||''}),u=el('input',{value:m.url||''}),c=el('input',{value:(m.cats||[]).join(', ')}),l=el('input',{value:m.lic||'',placeholder:'Leave empty to use the default'}),
 p=el('input',{type:'checkbox',checked:!!m.popular}),d=el('textarea',{rows:4,value:fromBlocks(m.blocks),placeholder:'# Heading\nText…\n\n# Next heading\nMore text'});
 const save=el('button',{className:'go',type:'button',textContent:'Save changes',onclick:async()=>{try{const v=direct(u.value);await F.updateDoc(F.doc(db,'images',m.id),{title:t.value.trim(),url:v,thumb:v,ext:extOf(v),cats:list(c.value),lic:l.value.trim(),popular:p.checked,blocks:toBlocks(d.value)});note.textContent='Saved. Live now.'}catch(e){note.textContent='Could not save: '+e.message}}});
 const del=el('button',{type:'button',textContent:'Delete',onclick:async()=>{if(!del.dataset.s){del.dataset.s=1;del.textContent='Click again to delete';setTimeout(()=>{delete del.dataset.s;del.textContent='Delete'},3000);return}
  try{await F.deleteDoc(F.doc(db,'images',m.id));del.closest('.arow').remove()}catch(e){note.textContent='Could not delete: '+e.message}}});
 return el('div',{className:'arow'},el('img',{src:m.thumb||m.url,alt:''}),el('div',{},lab('Title',t),lab('Image link',u),lab('Categories (comma separated)',c),lab('License',l),el('label',{className:'chk'},p,'Show the “Popular” tag'),lab('Description (# starts a heading)',d),el('div',{className:'ab'},save,del,note)))}
F.onSnapshot(F.doc(db,'site','settings'),d=>{const v=d.data()||{};if(!$('#site').contains(document.activeElement))for(const k of['name','footer','lic'])$('#s-'+k).value=v[k]||''});
$('#site').onsubmit=async e=>{e.preventDefault();try{await F.setDoc(F.doc(db,'site','settings'),{name:$('#s-name').value.trim()||'Pink Archive',footer:$('#s-footer').value.trim(),lic:$('#s-lic').value.trim()},{merge:true});msg('Site text saved. Live now.')}catch(x){msg('Could not save: '+x.message,1)}};

const PF=[['instagram','Instagram'],['youtube','YouTube'],['x','X (Twitter)'],['facebook','Facebook'],['tiktok','TikTok'],['website','Website']],pid=n=>encodeURIComponent(n).replace(/%/g,'_').slice(0,150);
let P={};F.onSnapshot(F.collection(db,'people'),s=>{P={};s.docs.forEach(d=>{const v=d.data();if(v.name)P[v.name]=v});if(!$('#plist').contains(document.activeElement))drawPeople()});
function drawPeople(){const names=[...new Set(items.flatMap(m=>m.cats||[]))].sort();
 $('#plist').replaceChildren(...(names.length?names.map(prow):[el('p',{textContent:'Add images with a category first.'})]))}
function prow(n){const L=(P[n]||{}).links||{},note=el('small'),ins=PF.map(([k,l])=>[k,l,el('input',{type:'url',value:L[k]||'',placeholder:'https://'})]);
 const [bar,ed]=editor((P[n]||{}).article),html=()=>{const d=el('div');d.append(cleanHTML(ed.innerHTML));return d.innerHTML};
 const save=el('button',{className:'go',type:'button',textContent:'Save page',onclick:async()=>{const links={};
  for(const [k,l,i] of ins){const v=i.value.trim();if(v&&!/^https:\/\//i.test(v)){note.textContent=l+': the link must start with https://';return}if(v)links[k]=v}
  try{await F.setDoc(F.doc(db,'people',pid(n)),{name:n,links,article:html()},{mergeFields:['name','links','article']});note.textContent='Saved. Live now.'}catch(e){note.textContent='Could not save: '+e.message}}});
 return el('div',{className:'prow'},el('h3',{textContent:n}),el('p',{className:'lbl',textContent:'Article (shown on their page)'}),bar,ed,el('p',{className:'lbl',textContent:'Social links'}),...ins.map(([k,l,i])=>el('label',{},l,i)),el('div',{className:'ab'},save,note))}

document.execCommand('defaultParagraphSeparator',false,'p');
const TB=[['B','Bold','bold'],['I','Italic','italic'],['U','Underline','underline'],['Heading','Heading','formatBlock','H2'],['Subheading','Subheading','formatBlock','H3'],['Text','Normal paragraph','formatBlock','P'],['• List','Bullet list','insertUnorderedList'],['1. List','Numbered list','insertOrderedList'],['Quote','Quote','formatBlock','BLOCKQUOTE'],['Link','Add link','link'],['Unlink','Remove link','unlink'],['Clear','Clear formatting','removeFormat'],['Undo','Undo','undo'],['Redo','Redo','redo']];
function editor(h){const ed=el('div',{className:'ed wiki',contentEditable:'true',spellcheck:true,role:'textbox',ariaMultiline:'true'}),bar=el('div',{className:'etb',role:'toolbar'});
 ed.append(cleanHTML(h||''));
 ed.onpaste=e=>{e.preventDefault();const t=e.clipboardData.getData('text/html')||e.clipboardData.getData('text/plain').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/\n/g,'<br>'),d=el('div');d.append(cleanHTML(t));document.execCommand('insertHTML',false,d.innerHTML)};
 TB.forEach(([l,t,c,v])=>bar.append(el('button',{type:'button',textContent:l,title:t,onmousedown:e=>e.preventDefault(),onclick:()=>{ed.focus();
  if(c==='link'){const u=prompt('Link address (https://…)');if(u&&/^https:\/\//i.test(u.trim()))document.execCommand('createLink',false,u.trim())}else document.execCommand(c,false,v||null)}})));
 return[bar,ed]}
