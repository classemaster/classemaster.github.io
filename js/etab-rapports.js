/* Page « Rapports » de l'établissement (v156) : les rapports que le chef d'établissement renseigne puis imprime.
   Le premier est le Rapport de rentrée du CEG (js/rapport-rentree.js). Chaque rapport est une simple description (titres, tableaux, zones de texte) rangée dans window.RAPPORTS :
   cette page sait l'afficher en formulaire, l'enregistrer, le sauvegarder dans un fichier, le restaurer et l'imprimer (A4 paysage, comme le modèle Word).
   Adresses : etab-rapports.html (liste des rapports), #rentree (le Rapport de rentrée), et ainsi de suite pour les suivants.
   Enregistrement : sur cet appareil seulement (localStorage), un brouillon par rapport et par établissement, aucun envoi au serveur, aucun code secret.
   Hors ligne : la saisie et l'impression restent possibles (rien n'est demandé au serveur). */
(function(){
  var E=Etab,esc=E.esc,LS="cm-rapport:",cur=null,D=null,inited=false,saveT=0,openSec={0:true};

  function list(){return window.RAPPORTS||[];}
  function def(id){return list().filter(function(r){return r.id===id;})[0]||null;}
  function fromHash(){var h=String(location.hash||"").slice(1);return def(h)?h:null;}
  function key(id){return LS+(E.ET?E.ET.id:"")+":"+id;}
  function nz(v){return /\S/.test(v==null?"":String(v));}

  /* ---------- Données : { f : textes par identifiant, t : tableaux par identifiant (lignes de cellules modifiables), at : dernière modification } ---------- */
  function hasFirst(b){return!!(b.lab||b.num);}
  function ncols(b){return b.head.length-(hasFirst(b)?1:0);}
  function emptyRow(b){var r=[],i;for(i=0;i<ncols(b);i++)r.push("");return r;}
  function rowsInit(b){var n=b.lab?b.lab.length:(b.num||b.n||1),a=[],i;for(i=0;i<n;i++)a.push(emptyRow(b));return a;}
  function blank(r){var o={f:{},t:{}};r.blocs.forEach(function(b){if(b.k==="tbl")o.t[b.id]=rowsInit(b);});return o;}
  /* « CEG de Matoto », « CEG Matoto » et « CEG d'Almamya » donnent le nom seul ; un autre nom reste tel quel */
  function nomCeg(n){return String(n||"").replace(/^\s*c\.?e\.?g\.?(?=\s|$)\s*(?:de\s+|d['’]\s*)?/i,"").trim();}
  function today(){var t=E.todayS();return E.fd(t)+"/"+t.slice(0,4);}
  function fresh(r){var o=blank(r);o.f.annee=E.schoolYear();o.f.nom=nomCeg(E.ET&&E.ET.nom);o.f.date=today();return o;}
  /* Remet des données reçues (stockage ou fichier) dans la forme attendue par le modèle : tout ce qui est inconnu ou mal formé est ignoré */
  function norm(r,o){
    var x=blank(r),k;
    if(!o||typeof o!=="object")return x;
    if(o.f&&typeof o.f==="object")for(k in o.f)if(Object.prototype.hasOwnProperty.call(o.f,k)&&typeof o.f[k]==="string")x.f[k]=o.f[k].slice(0,20000);
    r.blocs.forEach(function(b){
      if(b.k!=="tbl")return;
      var src=o.t&&o.t[b.id];if(!Array.isArray(src))return;
      var n=b.lab?b.lab.length:Math.min(Math.max(src.length,1),200),a=[],i,j,c=ncols(b),v;
      for(i=0;i<n;i++){var row=[];for(j=0;j<c;j++){v=src[i]&&src[i][j];row.push(typeof v==="string"?v.slice(0,2000):typeof v==="number"?String(v):"");}a.push(row);}
      x.t[b.id]=a;
    });
    x.at=+o.at||0;
    return x;
  }
  function readSaved(id){try{var s=localStorage.getItem(key(id));return s?JSON.parse(s):null;}catch(e){return null;}}
  function loadData(r){var o=readSaved(r.id);return o?norm(r,o):fresh(r);}
  function persist(){
    if(!cur||!D)return true;
    try{D.at=Date.now();localStorage.setItem(key(cur),JSON.stringify(D));return true;}catch(e){return false;}
  }
  function stamp(){var d=new Date();return("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2);}
  function status(t){var e=document.getElementById("rpst");if(e)e.textContent=t;}
  function changed(){
    status("Enregistrement…");
    clearTimeout(saveT);
    saveT=setTimeout(function(){saveT=0;status(persist()?"Enregistré sur cet appareil à "+stamp()+".":"Enregistrement impossible : l’espace de cet appareil est plein ou bloqué. Sauvegardez le rapport dans un fichier.");},400);
  }
  function flush(){if(saveT){clearTimeout(saveT);saveT=0;persist();}}
  window.addEventListener("pagehide",flush);
  document.addEventListener("visibilitychange",function(){if(document.visibilityState==="hidden")flush();});

  /* ---------- Navigation : la liste, ou un rapport (#identifiant) ---------- */
  function init(){
    if(inited&&E.ET)return;
    inited=true;cur=fromHash();D=cur?loadData(def(cur)):null;
  }
  function go(){
    var n=fromHash();
    if(n===cur&&inited)return;
    flush();inited=true;cur=n;D=cur?loadData(def(cur)):null;openSec={0:true};
    E.render();window.scrollTo(0,0);
  }
  window.addEventListener("hashchange",function(){if(E.ET)go();});

  /* ---------- Page : liste des rapports ---------- */
  function fdate(t){var d=new Date(t);return E.fd(E.dstrOf(t))+"/"+d.getFullYear();}
  function listView(){
    var rs=list();
    var h='<section class="card"><h2>Rapports</h2><p class="sub">Choisissez un rapport, renseignez-le, puis imprimez-le. Ce qui est saisi est enregistré tout seul sur cet appareil. D’autres rapports seront ajoutés ici avec le temps.</p>';
    if(!rs.length)h+='<p class="sub" style="margin-top:10px">Aucun rapport n’est disponible pour le moment.</p>';
    rs.forEach(function(r){
      var s=readSaved(r.id),at=s&&+s.at;
      h+=E.dr(r.titre,r.sous||"","\u00A0"+(at?"Modifié le "+fdate(at):"À remplir"),"#"+r.id);
    });
    return h+'</section>';
  }

  /* ---------- Page : un rapport en formulaire ---------- */
  function fv(id){return D.f[id]||"";}
  function inp(id,label,ph,max){return'<label for="rp-'+id+'">'+esc(label)+'</label><input id="rp-'+id+'" data-rp data-f="'+id+'" type="text" maxlength="'+(max||200)+'" autocomplete="off"'+(ph?' placeholder="'+esc(ph)+'"':"")+' value="'+esc(fv(id))+'">';}
  function area(id,rows,aria,ph){return'<textarea id="rp-'+id+'" data-rp data-f="'+id+'" rows="'+rows+'" maxlength="20000" aria-label="'+esc(aria)+'"'+(ph?' placeholder="'+esc(ph)+'"':"")+'>\n'+esc(fv(id))+'</textarea>';}
  function tblForm(b,ctx){
    var rows=D.t[b.id],lab=b.lab,num=!!b.num,first=hasFirst(b),hd=b.head;
    var cls="rp-t"+(hd.length<=3?" rp-s":"")+(hd.length>16?" rp-w":"");
    var h='<div class="rp-scroll" role="region" aria-label="Tableau : '+esc(ctx)+'" tabindex="0"><table class="'+cls+'"><thead><tr>'+hd.map(function(x,i){return'<th scope="col"'+(i===0&&first?' class="rp-l"':"")+'>'+esc(x)+'</th>';}).join("")+'</tr></thead><tbody>';
    rows.forEach(function(r,ri){
      var rn=lab?lab[ri]:"ligne "+(ri+1);
      h+='<tr>'+(lab?'<th scope="row" class="rp-l">'+esc(lab[ri])+'</th>':num?'<th scope="row" class="rp-l">'+(ri+1)+'</th>':"");
      r.forEach(function(v,ci){
        var col=first?ci+1:ci;
        h+='<td><input data-rp data-t="'+b.id+'" data-r="'+ri+'" data-c="'+ci+'" type="text" maxlength="2000" autocomplete="off" aria-label="'+esc(rn+(hd[col]?" – "+hd[col]:""))+'" value="'+esc(v)+'"></td>';
      });
      h+='</tr>';
    });
    h+='</tbody></table></div>';
    if(b.grow)h+='<div class="bs"><button type="button" class="btn ghost" data-rp data-act="add" data-t="'+b.id+'">Ajouter une ligne</button>'+(rows.length>1?'<button type="button" class="btn ghost" data-rp data-act="del" data-t="'+b.id+'">Retirer la dernière ligne</button>':"")+'</div>';
    return h;
  }
  function form(r){
    var h='',open=false,si=-1,ctx=r.titre;
    r.blocs.forEach(function(b){
      switch(b.k){
        case"h1":
          if(open)h+='</details>';
          si++;open=true;ctx=b.t;
          h+='<details class="card rp-sec" data-sec="'+si+'"'+(openSec[si]?" open":"")+'><summary>'+esc(b.t)+'</summary>';break;
        case"h2":
          if(b.ed){ctx="Rubrique "+b.n.trim();h+='<div class="rp-ed"><span>'+esc(b.n)+'</span><input data-rp data-f="'+b.ed+'" type="text" maxlength="120" autocomplete="off" aria-label="Titre de la rubrique '+esc(b.n.trim())+'" placeholder="'+esc(b.ph||"")+'" value="'+esc(fv(b.ed))+'"></div>';}
          else{ctx=b.t;h+='<h3 class="rp-h2">'+esc(b.t)+'</h3>';}break;
        case"h3":ctx=b.t;h+='<h4 class="rp-h3">'+esc(b.t)+'</h4>';break;
        case"sub":ctx=b.t;h+='<p class="rp-sub">'+esc(b.t)+'</p>';break;
        case"text":h+=area(b.id,b.r||4,ctx);break;
        case"com":h+='<label for="rp-'+b.id+'">Commentaire</label>'+area(b.id,3,"Commentaire – "+ctx);break;
        case"list":h+=area(b.id,4,ctx,"Un point par ligne : chaque ligne sera imprimée avec un tiret.");break;
        case"fields":h+=b.items.map(function(it){return inp(it.id,it.l);}).join("");break;
        case"tbl":h+=tblForm(b,ctx);break;
        case"sig":h+=inp("lieu","Fait à")+inp("date","Le")+inp("chef","Nom du chef d’établissement (imprimé avant « signature et cachet »)");break;
      }
    });
    if(open)h+='</details>';
    return h;
  }
  function reportView(r){
    var h='<a class="back" href="#">← Tous les rapports</a>';
    h+='<section class="card"><h2>'+esc(r.titre)+'</h2><p class="sub">Remplissez les rubriques ci-dessous (touchez un titre pour l’ouvrir). Dans les tableaux, faites défiler vers la droite pour voir toutes les colonnes. T = total, DF = dont filles. À l’impression, les cases et les lignes laissées vides ne sont pas reprises.</p>';
    h+=(r.entete||[]).map(function(x){return inp(x.id,x.l,x.ph,100);}).join("");
    h+='<div class="bs"><button type="button" class="btn" data-rp data-act="print">Imprimer</button><button type="button" class="btn ghost" data-rp data-act="blank">Imprimer le modèle vierge</button></div>';
    h+='<div class="bs"><button type="button" class="btn ghost" data-rp data-act="save">Sauvegarder dans un fichier</button><button type="button" class="btn ghost" data-rp data-act="load">Restaurer un fichier</button><button type="button" class="btn warn" data-rp data-act="reset">Recommencer à zéro</button></div>';
    h+='<input type="file" id="rpf" data-rp accept=".json,application/json" hidden>';
    h+='<p class="sub" id="rpst" role="status" style="margin-top:8px">'+(D.at?"Dernier enregistrement sur cet appareil : "+esc(fdate(D.at))+" à "+esc(timeOf(D.at))+".":"Enregistré sur cet appareil dès la première saisie.")+'</p></section>';
    return h+form(r);
  }
  function timeOf(t){var d=new Date(t);return("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2);}

  /* ---------- Impression : A4 paysage, mise en page du modèle Word ---------- */
  function br(s){return esc(s).replace(/\r?\n/g,"<br>");}
  function tblPrint(b,o,bl){
    var rows=o.t[b.id],idx=[],lab=b.lab,first=hasFirst(b),hd=b.head;
    rows.forEach(function(r,i){if(lab||bl||r.some(nz))idx.push(i);});
    if(!idx.length)idx=[0];
    var n=hd.length,cls="rpd-t"+(n>=20?" xl":n>=13?" l":"")+(bl?" bl":"");
    var h='<table class="'+cls+'"><thead><tr>'+hd.map(function(x){return'<th>'+esc(x)+'</th>';}).join("")+'</tr></thead><tbody>';
    idx.forEach(function(i,p){
      h+='<tr>'+(lab?'<td>'+esc(lab[i])+'</td>':b.num?'<td>'+(p+1)+'</td>':"")+rows[i].map(function(v){return'<td>'+br(v)+'</td>';}).join("")+'</tr>';
    });
    return h+'</tbody></table>';
  }
  function printDoc(r,o,bl){
    var h='<div class="rpd"><h1 class="rpd-title">'+esc(r.doc(bl?{}:o.f))+'</h1>';
    h+='<h2 class="rpd-h1">Sommaire</h2>'+(r.sommaire||[]).map(function(s){return'<p class="rpd-p">'+esc(s)+'</p>';}).join("");
    var B=r.blocs,i,b,v,skip;
    for(i=0;i<B.length;i++){
      b=B[i];
      switch(b.k){
        case"h1":h+='<h2 class="rpd-h1">'+esc(b.t)+'</h2>';break;
        case"h2":
          if(b.ed){
            v=bl?"":(o.f[b.ed]||"");
            skip=!bl&&!nz(v)&&B[i+1]&&B[i+1].k==="text"&&!nz(o.f[B[i+1].id]);
            if(skip){i++;break;}
            h+='<h3 class="rpd-h2">'+esc(b.n+(nz(v)?v.trim():(b.ph||"…")))+'</h3>';
          }else h+='<h3 class="rpd-h2">'+esc(b.t)+'</h3>';
          break;
        case"h3":h+='<h4 class="rpd-h3">'+esc(b.t)+'</h4>';break;
        case"sub":h+='<p class="rpd-p"><b>'+esc(b.t)+'</b></p>';break;
        case"text":
          v=bl?"":o.f[b.id];
          if(bl)h+='<div class="rpd-lines" style="height:'+((b.r||4)*5.5)+'mm"></div>';
          else if(nz(v))h+='<p class="rpd-p">'+br(v)+'</p>';
          break;
        case"com":
          v=bl?"":o.f[b.id];
          if(bl)h+='<p class="rpd-p"><b>Commentaire : </b></p><div class="rpd-lines" style="height:11mm"></div>';
          else if(nz(v))h+='<p class="rpd-p"><b>Commentaire : </b>'+br(v)+'</p>';
          break;
        case"fields":
          b.items.forEach(function(it){var x=bl?"":o.f[it.id];if(bl||nz(x))h+='<p class="rpd-p">– '+esc(it.l)+' : '+(bl?"":br(x))+'</p>';});
          break;
        case"list":
          v=bl?"":o.f[b.id];
          if(bl)h+='<p class="rpd-p">–</p><p class="rpd-p">–</p><p class="rpd-p">–</p>';
          else String(v||"").split(/\r?\n/).forEach(function(l){l=l.replace(/^\s*[–\-•]\s*/,"");if(nz(l))h+='<p class="rpd-p">– '+esc(l.trim())+'</p>';});
          break;
        case"tbl":h+=tblPrint(b,o,bl);break;
        case"sig":
          h+='<p class="rpd-p rpd-sig">Fait à '+(bl||!nz(o.f.lieu)?"…………":esc(o.f.lieu))+', le '+(bl||!nz(o.f.date)?"…………":esc(o.f.date))+'</p>';
          h+='<p class="rpd-p">Le Chef d\'Établissement, '+(bl||!nz(o.f.chef)?"……………":esc(o.f.chef))+' (signature et cachet)</p>';
          break;
      }
    }
    return h+'</div>';
  }
  function print(bl){
    var r=def(cur),pr=document.getElementById("pr");
    if(!r||!D)return;
    if(!pr){E.say("L’impression n’est pas disponible sur cette page.");return;}
    flush();
    pr.innerHTML=printDoc(r,bl?blank(r):D,bl);
    E.say("Rapport prêt : choisissez « Enregistrer en PDF » ou votre imprimante dans la fenêtre d’impression (format A4 paysage).");
    setTimeout(function(){window.print();},150);
  }

  /* ---------- Actions : lignes de tableau, sauvegarde en fichier, restauration, remise à zéro ---------- */
  function fname(r){return(r.fichier||"rapport")+"-"+(String(D.f.annee||"").replace(/[^0-9A-Za-z]+/g,"-").replace(/^-|-$/g,"")||"sans-annee")+".json";}
  function saveFile(r){
    if(typeof cmSave!=="function"){E.say("Le téléchargement n’est pas disponible sur cette page.");return;}
    flush();
    cmSave(fname(r),JSON.stringify({rapport:r.id,version:1,f:D.f,t:D.t}),"application/json",function(m){E.say(m);});
  }
  function loadFile(r,file){
    if(!file)return;
    var fr=new FileReader();
    fr.onload=function(){
      var o=null;try{o=JSON.parse(String(fr.result||""));}catch(e){}
      if(!o||o.rapport!==r.id||typeof o.f!=="object"||typeof o.t!=="object"){E.say("Ce fichier n’est pas une sauvegarde de « "+r.titre+" ».");return;}
      if(!confirm("Remplacer le rapport actuel par celui du fichier ? Ce qui est saisi maintenant sera perdu."))return;
      D=norm(r,o);persist();E.render();E.say("Rapport restauré depuis le fichier.");
    };
    fr.onerror=function(){E.say("Impossible de lire ce fichier.");};
    fr.readAsText(file);
  }
  function act(a,tid){
    var r=def(cur),b,rows;
    if(!r||!D)return;
    if(a==="print"){print(false);return;}
    if(a==="blank"){print(true);return;}
    if(a==="save"){saveFile(r);return;}
    if(a==="load"){var f=document.getElementById("rpf");if(f){f.value="";f.click();}return;}
    if(a==="reset"){
      if(!confirm("Effacer tout ce rapport et recommencer à zéro ? Si vous voulez le garder, sauvegardez-le d’abord dans un fichier."))return;
      D=fresh(r);openSec={0:true};persist();E.render();window.scrollTo(0,0);E.say("Rapport remis à zéro.");return;
    }
    b=r.blocs.filter(function(x){return x.k==="tbl"&&x.id===tid;})[0];rows=b&&D.t[tid];
    if(!b||!rows)return;
    if(a==="add"){if(rows.length>=200){E.say("200 lignes au plus.");return;}rows.push(emptyRow(b));persist();E.render();return;}
    if(a==="del"){
      if(rows.length<=1)return;
      if(rows[rows.length-1].some(nz)&&!confirm("La dernière ligne contient des informations. La retirer ?"))return;
      rows.pop();persist();E.render();
    }
  }

  /* ---------- Branchement sur le socle commun ---------- */
  function render(){
    init();
    var r=cur?def(cur):null;
    if(!r||!D)return listView();
    return reportView(r);
  }
  function after(v){
    v.oninput=function(e){
      var x=e.target;
      if(!x||!x.getAttribute||x.getAttribute("data-rp")===null||!D)return;
      var f=x.getAttribute("data-f"),t=x.getAttribute("data-t");
      if(f!==null)D.f[f]=x.value;
      else if(t!==null&&D.t[t]){var row=D.t[t][+x.getAttribute("data-r")];if(row)row[+x.getAttribute("data-c")]=x.value;}
      else return;
      changed();
    };
    v.onclick=function(e){
      var x=e.target&&e.target.closest?e.target.closest("[data-act]"):null;
      if(x)act(x.getAttribute("data-act"),x.getAttribute("data-t"));
    };
    v.onchange=function(e){var x=e.target;if(x&&x.id==="rpf"&&x.files)loadFile(def(cur),x.files[0]);};
    Array.prototype.forEach.call(v.querySelectorAll("details.rp-sec"),function(d){
      d.addEventListener("toggle",function(){openSec[d.getAttribute("data-sec")]=d.open;});
    });
  }
  E.start({page:"rapports",render:render,after:after,reset:function(){flush();inited=false;cur=null;D=null;}});
})();
