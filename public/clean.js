// Shared safe-HTML cleaner: keeps only simple article tags and https links. Used by the site and the admin editor.
(function(){
 const OK=/^(H2|H3|H4|P|BR|B|STRONG|I|EM|U|UL|OL|LI|BLOCKQUOTE|A|HR)$/,DROP=/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|NOSCRIPT|TEMPLATE)$/,MAP={DIV:'P'};
 function walk(n,out){n.childNodes.forEach(c=>{
  if(c.nodeType===3){out.append(c.cloneNode())}
  else if(c.nodeType===1){const tn=MAP[c.tagName]||c.tagName;
   if(OK.test(tn)){const e=document.createElement(tn);
    if(tn==='A'){const u=c.getAttribute('href')||'';if(!/^https:\/\//i.test(u)){walk(c,out);return}e.href=u;e.target='_blank';e.rel='noopener noreferrer'}
    walk(c,e);out.append(e)}
   else if(!DROP.test(tn))walk(c,out)}})}
 window.cleanHTML=function(html){const t=document.createElement('template');t.innerHTML=html||'';const f=document.createDocumentFragment();walk(t.content,f);return f};
})();
