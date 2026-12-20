/* Boîtes de dialogue habillées (v164) : listes de choix en feuille du bas, messages « alert » en carte.
   Les <select> restent dans la page (valeur, « change », formulaires) : seule leur fenêtre change. */
(function(){
"use strict";
var cur=null,lastFocus=null,queue=[],msgBox=null;
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function titleOf(s){
  var t=s.getAttribute("aria-label");
  if(!t&&s.id){var l=document.querySelector('label[for="'+s.id+'"]');if(l)t=l.textContent;}
  if(!t&&s.closest("label")){var c=s.closest("label").cloneNode(true);[].forEach.call(c.querySelectorAll("select,input,textarea"),function(n){n.remove();});t=c.textContent;}
  return (t||"").replace(/\s+/g," ").trim()||"Choisir";
}
function lock(on){document.documentElement.classList.toggle("dlg-lock",on);}
function closeSheet(refocus){
  if(!cur)return;var c=cur;cur=null;
  c.bd.classList.remove("on");lock(false);
  setTimeout(function(){c.bd.remove();},180);
  document.removeEventListener("keydown",c.key,true);
  if(refocus&&lastFocus&&lastFocus.focus){try{lastFocus.focus({preventScroll:true});}catch(e){}}
}
function openSheet(sel){
  if(cur)return;
  lastFocus=sel;
  var opts=[].slice.call(sel.options).filter(function(o){return !o.hidden;});
  var bd=el("div","dlg-bd"),sh=el("div","dlg-sh");
  sh.setAttribute("role","dialog");sh.setAttribute("aria-modal","true");sh.setAttribute("aria-label",titleOf(sel));
  sh.appendChild(el("div","dlg-grab"));
  var hd=el("div","dlg-hd");hd.appendChild(el("h2","dlg-t",titleOf(sel)));
  var x=el("button","dlg-x","×");x.type="button";x.setAttribute("aria-label","Fermer");hd.appendChild(x);sh.appendChild(hd);
  var q=null;
  if(opts.length>8){q=el("input","dlg-q");q.type="search";q.placeholder="Rechercher";q.setAttribute("aria-label","Rechercher");q.autocomplete="off";sh.appendChild(q);}
  var ls=el("div","dlg-ls");ls.setAttribute("role","listbox");sh.appendChild(ls);
  var rows=opts.map(function(o){
    var b=el("button","dlg-o");b.type="button";b.setAttribute("role","option");
    var on=o.index===sel.selectedIndex;b.setAttribute("aria-selected",on?"true":"false");
    if(on)b.classList.add("on");if(o.disabled)b.disabled=true;
    b.appendChild(el("span","dlg-l",o.textContent));b.appendChild(el("i","dlg-r"));
    b.addEventListener("click",function(){
      sel.selectedIndex=o.index;
      sel.dispatchEvent(new Event("input",{bubbles:true}));
      sel.dispatchEvent(new Event("change",{bubbles:true}));
      closeSheet(true);
    });
    ls.appendChild(b);return{b:b,t:o.textContent.toLowerCase()};
  });
  if(q)q.addEventListener("input",function(){
    var v=q.value.trim().toLowerCase();
    rows.forEach(function(r){r.b.hidden=!!v&&r.t.indexOf(v)<0;});
  });
  x.addEventListener("click",function(){closeSheet(true);});
  bd.addEventListener("mousedown",function(e){if(e.target===bd)closeSheet(true);});
  bd.addEventListener("touchstart",function(e){if(e.target===bd)closeSheet(true);},{passive:true});
  var key=function(e){
    if(e.key==="Escape"){e.preventDefault();e.stopPropagation();closeSheet(true);}
    else if(e.key==="Tab"){
      var f=[].slice.call(sh.querySelectorAll("button:not([disabled]),input")).filter(function(n){return !n.hidden&&n.offsetParent!==null;});
      if(!f.length)return;var a=f[0],z=f[f.length-1];
      if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}
      else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}
    }
  };
  document.addEventListener("keydown",key,true);
  bd.appendChild(sh);document.body.appendChild(bd);lock(true);
  cur={bd:bd,key:key};
  requestAnimationFrame(function(){
    bd.classList.add("on");
    var s=ls.querySelector(".on");
    if(s){ls.scrollTop=Math.max(0,s.offsetTop-ls.clientHeight/2+s.offsetHeight/2);}
    if(!q&&s)s.focus({preventScroll:true});
  });
}
function mine(e){
  var s=e.target&&e.target.closest?e.target.closest("select"):null;
  if(!s||s.disabled||s.multiple||s.size>1||s.hasAttribute("data-native"))return null;
  return s;
}
document.addEventListener("mousedown",function(e){if(mine(e))e.preventDefault();},true);
document.addEventListener("click",function(e){var s=mine(e);if(s){e.preventDefault();openSheet(s);}},true);
document.addEventListener("keydown",function(e){
  if(cur)return;var s=mine(e);if(!s)return;
  if(e.key==="Enter"||e.key===" "||e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();openSheet(s);}
},true);

/* alert() : carte centrée, sans bloquer la page */
function showMsg(){
  if(msgBox||!queue.length)return;
  var m=queue.shift(),bd=el("div","dlg-bd dlg-c"),cd=el("div","dlg-card");
  cd.setAttribute("role","alertdialog");cd.setAttribute("aria-modal","true");
  var p=el("p","dlg-m",m);cd.appendChild(p);
  var ok=el("button","dlg-ok","OK");ok.type="button";cd.appendChild(ok);
  bd.appendChild(cd);document.body.appendChild(bd);lock(true);
  msgBox=bd;
  var prev=document.activeElement;
  function done(){bd.classList.remove("on");setTimeout(function(){bd.remove();msgBox=null;lock(!!cur);if(prev&&prev.focus){try{prev.focus({preventScroll:true});}catch(e){}}showMsg();},160);document.removeEventListener("keydown",kk,true);}
  function kk(e){if(e.key==="Escape"||e.key==="Enter"){e.preventDefault();e.stopPropagation();done();}}
  document.addEventListener("keydown",kk,true);
  ok.addEventListener("click",done);
  requestAnimationFrame(function(){bd.classList.add("on");ok.focus({preventScroll:true});});
}
window.alert=function(m){
  var go=function(){queue.push(String(m==null?"":m));showMsg();};
  if(document.body)go();else document.addEventListener("DOMContentLoaded",go);
};
})();
