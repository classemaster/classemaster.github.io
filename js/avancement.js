/* Fiches d'état d'avancement du programme (v157). Gardées sur cet appareil. */
(function(){
var KEY="cm-fiches-avancement",M=["Septembre","Octobre","Novembre","Décembre","Janvier","Février","Mars","Avril","Mai","Juin"];
var F=[],i=0,el=document.getElementById("fa");
try{F=JSON.parse(localStorage.getItem(KEY))||[];}catch(e){}
var P=[];try{P=JSON.parse(localStorage.getItem("cm-fiches-prog"))||[];}catch(e){}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function neuve(){var d=new Date(),y=d.getFullYear()-(d.getMonth()<8?1:0);return{nom:"",prenoms:"",annee:y+"-"+(y+1),niveau:"",discipline:"",m:{}};}
if(!F.length)F.push(neuve());
var K0=-1;try{var q=new URLSearchParams(location.search).get("c");P.forEach(function(c,k){if(c.id===q)K0=k;});}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(F));}catch(e){alert("Enregistrement impossible sur cet appareil.");}}
function num(v){return v===""||v==null?null:Math.max(0,parseInt(v,10)||0);}
function champ(k,l){return'<label>'+l+'<input data-h="'+k+'" value="'+esc(F[i][k])+'"></label>';}
function cell(m,k,v,l){return'<td><input type="number" min="0" inputmode="numeric" data-m="'+m+'" data-k="'+k+'" value="'+esc(v)+'" aria-label="'+l+' '+M[m]+'"></td>';}
function calc(){
  var f=F[i],T={cp:0,cv:0,sp:0,sv:0},bad=[];
  M.forEach(function(n,m){
    var r=f.m[m]||{};
    ["c","s"].forEach(function(x){
      var p=num(r[x+"p"]),v=num(r[x+"v"]),ok=p!==null&&v!==null;
      document.getElementById(x+m).textContent=ok?p-v:"";
      if(ok){T[x+"p"]+=p;T[x+"v"]+=v;if(v>p&&bad.indexOf(n)<0)bad.push(n);}
    });
  });
  ["c","s"].forEach(function(x){
    var p=T[x+"p"],v=T[x+"v"];
    function pc(n){return p?(Math.round(n/p*10000)/100).toLocaleString("fr-FR")+" %":"";}
    document.getElementById(x+"P").textContent=pc(p);
    document.getElementById(x+"V").textContent=pc(v);
    document.getElementById(x+"N").textContent=pc(p-v);
  });
  document.getElementById("err").textContent=bad.length?"Vérifiez "+bad.join(", ")+" : il y a plus de « vus » que de « prévus ».":"";
}
function draw(){
  var f=F[i];
  el.innerHTML='<button class="btn ghost back" id="back">← Retour</button><h1>Fiche d’état d’avancement du programme</h1>'+
  '<div class="bar pan"><span class="pt">Fiche</span><select id="sel" aria-label="Choisir une fiche">'+F.map(function(x,k){return'<option value="'+k+'"'+(k===i?" selected":"")+'>'+esc([x.niveau,x.discipline,x.nom].filter(Boolean).join(", ")||"Fiche "+(k+1))+'</option>';}).join("")+'</select>'+
  '<div class="acts"><button class="btn" id="new">Nouvelle fiche</button><button class="btn ghost" id="print">Imprimer ou PDF</button><button class="btn ghost" id="del">Supprimer</button></div></div>'+
  (P.length?'<div class="bar pan"><span class="pt">Remplir depuis le programme</span><select id="cls" aria-label="Classe">'+P.map(function(c,k){return'<option value="'+k+'"'+(k===K0?" selected":"")+'>'+esc([c.n,c.s].filter(Boolean).join(", "))+'</option>';}).join("")+'</select><select id="col" aria-label="Colonnes à remplir"><option value="c">Colonnes C.S.E</option><option value="s">Colonnes S.E</option></select><select id="dl" aria-label="Dernière leçon"><option value="man">Dernière leçon : je la saisis</option><option value="auto"'+(f.dl==="auto"?" selected":"")+'>Dernière leçon : automatique</option></select><button class="btn" id="imp">Remplir depuis le programme</button></div>':'<p class="sub pan">Pour remplir depuis le programme, ouvrez d’abord l’accueil de l’application.</p>')+
  '<div class="hd pan2">'+champ("nom","Nom")+champ("prenoms","Prénoms")+champ("annee","Année scolaire")+champ("niveau","Niveau")+champ("discipline","Discipline")+'</div>'+
  '<div class="sc"><table><thead><tr><th>Période</th><th>C.S.E prévus</th><th>C.S.E vus</th><th>C.S.E non vus</th><th>S.E prévus</th><th>S.E vus</th><th>S.E non vus</th><th>Titre de la dernière leçon</th></tr></thead><tbody>'+
  M.map(function(n,m){var r=f.m[m]||{};return'<tr><th>'+n+'</th>'+cell(m,"cp",r.cp,"CSE prévus")+cell(m,"cv",r.cv,"CSE vus")+'<td id="c'+m+'"></td>'+cell(m,"sp",r.sp,"SE prévus")+cell(m,"sv",r.sv,"SE vus")+'<td id="s'+m+'"></td><td class="t"><input data-m="'+m+'" data-k="t" value="'+esc(r.t)+'" aria-label="Dernière leçon '+n+'"></td></tr>';}).join("")+
  '<tr><th>Pourcentage</th><td id="cP"></td><td id="cV"></td><td id="cN"></td><td id="sP"></td><td id="sV"></td><td id="sN"></td><td></td></tr></tbody></table></div><p class="err" id="err" role="status"></p>';
  calc();
}
el.addEventListener("input",function(e){
  var t=e.target,d=t.dataset;
  if(d.h)F[i][d.h]=t.value;else if(d.k){(F[i].m[d.m]=F[i].m[d.m]||{})[d.k]=t.value;calc();}else return;
  save();
});
el.addEventListener("change",function(e){if(e.target.id==="dl"){F[i].dl=e.target.value;save();}else if(e.target.id==="sel"){i=+e.target.value;draw();}else if(e.target.dataset.h)draw();});
el.addEventListener("click",function(e){
  var id=e.target.id;
  if(id==="back"){if(history.length>1)history.back();else location.href="index.html";}
  if(id==="imp"){
    var c=P[+document.getElementById("cls").value],x=document.getElementById("col").value,f=F[i];
    if(!Object.keys(c.m).length){alert("Aucune leçon avec un mois prévu dans cette classe.");return;}
    Object.keys(c.m).forEach(function(k){var r=f.m[k]=f.m[k]||{},s=c.m[k];r[x+"p"]=String(s.p);r[x+"v"]=String(s.v);if(f.dl==="auto"&&s.t)r.t=s.t;});
    if(!f.niveau)f.niveau=c.n;if(!f.discipline)f.discipline=c.s;
    save();draw();
  }
  if(id==="print")window.print();
  if(id==="new"){F.push(neuve());i=F.length-1;save();draw();}
  if(id==="del"&&confirm("Supprimer cette fiche ?")){F.splice(i,1);if(!F.length)F.push(neuve());i=0;save();draw();}
});
draw();
})();
