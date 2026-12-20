/* Classes reçues du chef d'établissement (v88).
   (v154 : le chef qui s'affecte des classes les reçoit aussi sur son appareil, sans rien verrouiller.)
   Un enseignant rattaché à un établissement ne crée plus ses classes : son chef les lui donne (avec la matière).
   Elles apparaissent ici avec leurs élèves, sans rien à saisir. Les classes déjà présentes sur l'appareil sont conservées :
   une classe de même nom est simplement reliée à celle du chef (aucune note, aucun appel n'est touché).
   Côté serveur : supabase/parcours-enseignant-v88.sql. Sans ce script, l'application fonctionne comme avant (rien n'est verrouillé). */
var RECU={ok:false,loaded:false,list:[],busy:false,at:0};
function recuReset(){RECU.ok=false;RECU.loaded=false;RECU.list=[];RECU.busy=false;RECU.at=0;}

/* Verrou : un enseignant (pas le chef) d'un établissement dont le serveur gère les classes reçues */
function recuLocked(){
  var e=typeof etabCur==="function"?etabCur():null;
  return!!(RECU.ok&&ME&&!GUEST&&e&&e.role!=="admin");
}

/* Relie les classes reçues à celles de l'appareil. Renvoie true si quelque chose a changé (noSave : l'appelant enregistre lui-même). */
function recuApply(noSave){
  if(!RECU.ok||typeof D==="undefined"||!D||!D.classes)return false;
  var ch=false,now=Date.now();
  RECU.list.forEach(function(rc){
    if(!rc||!rc.classe_id)return;
    var c=D.classes.find(function(x){return x.ca===rc.classe_id&&!isArch(x);});
    if(!c)c=D.classes.find(function(x){return(!x.ca||!RECU.list.some(function(r){return r.classe_id===x.ca;}))&&!isArch(x)&&(!x.et||x.et===rc.etab_id)&&nrm(x.name)===nrm(rc.classe);});
    var fresh=false,touched=false;
    if(!c){c={id:uid(),name:String(rc.classe),students:[],records:{},notes:{},et:rc.etab_id,ca:rc.classe_id};D.classes.push(c);fresh=true;touched=true;}
    if(c.ca!==rc.classe_id){c.ca=rc.classe_id;touched=true;}
    var subj=(rc.matieres||[]).join(", ");
    if(subj&&!c.subj){c.subj=subj;touched=true;}
    /* élèves : on ajoute ceux qui manquent, on lie ceux qui ont le même nom ; on ne retire jamais personne */
    var used={},byKey={};
    c.students.forEach(function(s){if(s.ref)used[s.ref]=1;else{var k=shNameKey(s.name);(byKey[k]=byKey[k]||[]).push(s);}});
    (rc.eleves||[]).forEach(function(x){
      if(!x||!x.ref||!x.name)return;
      var rf=shRefNorm(x.ref);
      if(rf.length<SH_RMIN||used[rf])return;
      var m=byKey[shNameKey(x.name)];
      if(m&&m.length){var s=m.shift();s.ref=rf;if(!s.sh)s.sh=shTok();}
      else c.students.push({id:uid(),name:String(x.name),ref:rf,sh:shTok()});
      used[rf]=1;touched=true;
    });
    if(touched){dirty[c.id]=now;ch=true;}
  });
  /* la classe vide « Ma classe » créée automatiquement au premier lancement n'a plus de raison d'être */
  if(RECU.list.length){
    var keep=D.classes.filter(function(c){return!(c.name==="Ma classe"&&!c.ca&&!(c.students||[]).length&&!Object.keys(c.records||{}).length);});
    if(keep.length!==D.classes.length){D.classes=keep;ch=true;}
    if(!D.classes.some(function(c){return c.id===D.cur;})){var lv=liveCls();if(lv.length)D.cur=lv[0].id;}
  }
  if(ch&&!noSave&&typeof save==="function")save();
  return ch;
}

/* Doublons (v160) : même nom, même établissement, même matière et au moins la moitié des élèves en commun (ou une classe sans élève) */
function dupSame(a,b){
  if(nrm(a.name)!==nrm(b.name))return false;
  if(a.et&&b.et&&a.et!==b.et)return false;
  if(a.subj&&b.subj&&nrm(a.subj)!==nrm(b.subj))return false;
  if(a.ca&&b.ca&&a.ca!==b.ca&&RECU.list.some(function(r){return r.classe_id===a.ca;})&&RECU.list.some(function(r){return r.classe_id===b.ca;}))return false;
  var x=a.students||[],y=b.students||[];
  if(!x.length||!y.length)return true;
  var k={},n=0;x.forEach(function(s){k[shNameKey(s.name)]=1;});y.forEach(function(s){if(k[shNameKey(s.name)])n++;});
  return n*2>=Math.min(x.length,y.length);
}
/* Groupes de doublons ; la première classe de chaque groupe est celle qu'on garde */
function dupGroups(){
  var done={},out=[];
  function poids(c){return Object.keys(c.records||{}).length*1000+Object.keys(c.notes||{}).length*100+(c.ca?10:0)+(c.students||[]).length/1000;}
  var l=liveCls().slice().sort(function(a,b){return poids(b)-poids(a);});
  l.forEach(function(a){
    if(done[a.id])return;
    var g=[a];l.forEach(function(b){if(b!==a&&!done[b.id]&&dupSame(a,b)){g.push(b);done[b.id]=1;}});
    if(g.length>1)out.push(g);
  });
  return out;
}
/* Réunit b dans a : les appels et les notes de b suivent les élèves ; en cas de valeurs différentes, celle de a est gardée */
function dupMerge(a,b){
  var map={},free=a.students.slice();
  (b.students||[]).forEach(function(s){
    var i=free.findIndex(function(x){return s.ref&&x.ref===s.ref;});
    if(i<0)i=free.findIndex(function(x){return shNameKey(x.name)===shNameKey(s.name);});
    if(i>=0){map[s.id]=free[i].id;free.splice(i,1);}
  });
  function re(v){
    if(typeof v==="string")return map.hasOwnProperty(v)?map[v]:v;
    if(Array.isArray(v))return v.map(re);
    if(v&&typeof v==="object"){var o={};Object.keys(v).forEach(function(k){o[map.hasOwnProperty(k)?map[k]:k]=re(v[k]);});return o;}
    return v;
  }
  var m=m3(undefined,JSON.parse(JSON.stringify(a)),re(JSON.parse(JSON.stringify(b))));
  m.id=a.id;m.name=a.name;
  if(b.ca&&RECU.list.some(function(r){return r.classe_id===b.ca;})&&!RECU.list.some(function(r){return r.classe_id===a.ca;}))m.ca=b.ca;
  return m;
}
function dupRun(){
  var gs=dupGroups();if(!gs.length)return;
  if(!confirm("Réunir les classes en double ? Les appels et les notes sont regroupés. Une sauvegarde est enregistrée d’abord."))return;
  try{saveFile("avant-reunion-doublons.json",JSON.stringify({app:"appel-matin",version:1,classes:D.classes}),"application/json",function(){});}catch(e){}
  var now=Date.now();
  gs.forEach(function(g){
    var k=g[0];
    g.slice(1).forEach(function(b){
      k=dupMerge(k,b);trashAdd("cls",b.name,b.id,b);
      D.classes=D.classes.filter(function(c){return c.id!==b.id;});dirty[b.id]=now;
      if(D.cur===b.id)D.cur=k.id;
    });
    D.classes=D.classes.map(function(c){return c.id===k.id?k:c;});dirty[k.id]=now;
  });
  save();render();toast("Doublons réunis.");
}
function dupCard(){
  if(SYNC_WAIT)return"";
  var gs=dupGroups();if(!gs.length)return"";
  return'<section class="hm-card"><h2 class="hm-h">Classes en double</h2><p class="sub" style="margin:0 0 10px">'+esc(gs.map(function(g){return g[0].name;}).join(", "))+'</p><button class="btn" data-dup="1">Réunir les doublons</button></section>';
}

function recuLoad(cb){
  var e=typeof etabCur==="function"?etabCur():null;
  if(!sb||!ME||GUEST||!navigator.onLine||!e||RECU.busy){if(cb)cb();return;}
  var mine=ME.id;RECU.busy=true;
  sb.rpc("mes_classes_recues").then(function(r){
    RECU.busy=false;
    if(!ME||ME.id!==mine)return;
    RECU.loaded=true;
    if(r.error||!Array.isArray(r.data)){RECU.ok=false;if(cb)cb();return;}   /* script SQL v88 pas encore exécuté : l'appli fonctionne comme avant */
    RECU.ok=true;RECU.list=r.data;RECU.at=Date.now();
    if(!SYNC_WAIT)recuApply();   /* sinon finSync le fera, après la lecture des classes en ligne (v160) */
    if(typeof render==="function"&&/^(home|classe|eleves|etab)$/.test(view))render();
    if(cb)cb();
  },function(){RECU.busy=false;if(cb)cb();});
}

/* Message d'accueil tant que l'enseignant n'a rien reçu */
function recuCard(){
  if(!recuLocked())return"";
  var e=etabCur(),t,p;
  if(typeof etabMembreAttente==="function"&&etabMembreAttente(e)){
    t="En attente de validation";
    p="Votre chef d’établissement doit d’abord accepter votre demande. Ensuite il vous donnera vos classes et vos matières : elles apparaîtront ici avec leurs élèves.";
  }else if(!RECU.list.length){
    t="Aucune classe pour le moment";
    p="Votre chef d’établissement doit vous donner vos classes et vos matières. Elles apparaîtront ici avec leurs élèves, sans rien à saisir.";
  }else return"";
  return'<section class="hm-card"><h2 class="hm-h">'+esc(t)+'</h2><p class="sub" style="margin:0 0 10px">'+esc(p)+'</p><button class="btn ghost" data-recu="1">Actualiser</button></section>';
}

/* Bouton « Actualiser mes classes » (v154) : visible dès que le serveur gère les classes reçues, pour l'enseignant comme pour le chef.
   Quand la carte d'accueil « Aucune classe pour le moment » est affichée, c'est elle qui porte déjà le bouton. */
function recuRefresh(){
  if(!RECU.ok||!ME||GUEST||typeof etabCur!=="function"||!etabCur())return"";
  if(recuCard())return"";
  return'<div style="text-align:right;margin:0 0 8px"><button class="btn ghost" data-recu="1" style="min-height:36px;padding:6px 12px">Actualiser mes classes</button></div>';
}

function recuNotice(){if(typeof toast==="function")toast("Vos classes sont données par votre chef d’établissement.");}

document.getElementById("view").addEventListener("click",function(e){
  if(e.target.closest("[data-dup]")){dupRun();return;}
  if(!e.target.closest("[data-recu]"))return;
  if(!navigator.onLine){if(typeof toast==="function")toast("Pas de connexion internet.");return;}
  RECU.busy=false;
  recuLoad(function(){if(typeof toast==="function")toast(RECU.list.length?"Classes mises à jour.":"Rien de nouveau pour le moment.");});
});
/* Mise à jour au retour sur l'application ou d'internet : au plus une fois par minute */
function recuSoon(){if(RECU.ok&&Date.now()-RECU.at>60000)recuLoad();}
window.addEventListener("online",recuSoon);
document.addEventListener("visibilitychange",function(){if(!document.hidden)recuSoon();});
