'use strict';
// Web-Version von Structure Tool. Regeln wie in StrukturModel.swift / StrukturViews.swift.
const SP=['de','en','fr'];
const lies=(k,v)=>{try{const x=localStorage.getItem('st-'+k);return x===null?v:JSON.parse(x)}catch{return v}};
const nav=(navigator.language||'de').slice(0,2);
const Z={sprache:lies('sprache',SP.includes(nav)?nav:'en'),temp:lies('temp',-5),feuchte:lies('feuchte',1),art:lies('art',.4),schneeart:lies('schneeart',-1),
  set:lies('set','worldcup'),comfort:lies('comfort',1),geraet:lies('geraet','hsg2'),eigene:lies('eigene',[]),
  ansicht:lies('ansicht','einfach'),hinweise:lies('hinweise',true)};
let tab='guide',filter='Alle',thema='';
const setze=(k,v)=>{Z[k]=v;try{localStorage.setItem('st-'+k,JSON.stringify(v))}catch{}};
const t=(...a)=>a[SP.indexOf(Z.sprache)];
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const md=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
const NB='\u00a0';
const grad=v=>v===0?`0${NB}°C`:`−${-v}${NB}°C`;

// ---------- Modell
const KAT=['linear','V/X-Cut','Screws','Special'];
const FARBE={linear:'#d43d3d','V/X-Cut':'#3b7dc8',Screws:'#358a42',Special:'#a87c00'};
const WERT=[.12,.37,.62,.88];
const FEUCHTE=()=>t(['trocken','leicht feucht','feucht','nass'],['dry','slightly moist','moist','wet'],['sèche','légèrement humide','humide','mouillée']);
const KURZ=()=>t(['trocken','leicht','feucht','nass'],['dry','slight','moist','wet'],['sèche','légère','humide','mouillée']);
const FHINWEIS=()=>t(['Luftfeuchtigkeit unter 50 %','Luftfeuchtigkeit 50–70 %','Luftfeuchtigkeit über 70 %','sichtbares Wasser im Schnee, Regen'],
  ['Air humidity below 50 %','Air humidity 50–70 %','Air humidity above 70 %','visible water in the snow, rain'],
  ["Humidité de l'air inférieure à 50 %","Humidité de l'air 50–70 %","Humidité de l'air supérieure à 70 %",'eau visible dans la neige, pluie']);
const ARTEN=()=>[
  [.1,t('Neuschnee','New snow','Neige fraîche'),t('frische, scharfe Kristalle','fresh, sharp crystals','cristaux frais et anguleux')],
  [.4,t('feinkörnig','Fine-grained','Grain fin'),t('kleine, leicht umgewandelte Körner','small, slightly transformed grains','petits grains, légèrement transformés')],
  [.6,t('Kunstschnee','Artificial','Neige de culture'),t('runde, harte Körner, oft verschmutzt','round, hard grains, often dirty','grains ronds et durs, souvent sale')],
  [.72,t('Altschnee','Old snow','Neige ancienne'),t('umgewandelte, abgerundete Körner','transformed, rounded grains','grains transformés et arrondis')],
  [.92,t('grobkörnig','Coarse','Gros grains'),t('grosse, runde Körner (Firn, Sulz)','large, round grains (corn snow, slush)','gros grains ronds (neige de printemps, soupe)')]];
// gewählte Schneeart; stellt den Regler «Korngrösse» ein, der danach von Hand anpassbar ist
const gewaehlt=()=>ARTEN().find(a=>a[0]===Z.schneeart)||ARTEN().reduce((x,y)=>Math.abs(y[0]-Z.art)<Math.abs(x[0]-Z.art)?y:x);
const hatDaten=r=>r.t.length&&r.m.length&&r.k.length;
const brauchtAntrieb=r=>['chev','dia','diag','dash'].includes(r.p);
const katName=c=>({linear:t(c,c,'linéaire'),'V/X-Cut':t(c,c,'V/X'),Screws:t('Schraube','Screw','Vis'),Special:t(c,c,'Spécial')})[c];
const etikette=r=>r.c!=='V/X-Cut'?katName(r.c):r.p==='dia'?t('X-Cut','X-Cut','X'):t('V-Cut','V-Cut','V');
const bild=r=>r.n.replace(/\+/g,'plus').replace(/[^A-Za-z0-9]/g,'');
const antrieb=r=>['lin','var','zone'].includes(r.p)?t('ohne Antrieb','without drive','sans entraînement')
  :['drop','band','mix'].includes(r.p)?''
  :r.p==='screw'?t('ohne Antrieb, 2 Strukturrollen','without drive, 2 structure rollers','sans entraînement, 2 rouleaux de structuration')
  :t('HSG 2: mit Antrieb','HSG 2: with drive','HSG 2 : avec entraînement');
const tempText=r=>{
  const g=v=>{const c=Math.round(v*20);return c===0?'0':'−'+c};
  return t('Schnee ','Snow ','Neige ')+[...r.t].sort((a,b)=>b[1]-a[1])
    .map(b=>`${g(b[1])} ${t('bis','to','à')} ${g(b[0])}${NB}°C`).join(t(' und ',' and ',' et '))};
const abstand=(v,b)=>Math.min(...b.map(([x,y])=>v<x?x-v:v>y?v-y:0));
const rand=(v,b)=>Math.min(...b.map(([x,y])=>{const h=(y-x)/2;return h>0?Math.min(Math.abs(v-(x+h))/h,1):1}));
const sortiert=()=>{
  const T=-Z.temp/20,M=WERT[Z.feuchte],K=Z.art;
  return ROLLEN.filter(hatDaten).map(r=>({r,a:abstand(M,r.m)+abstand(K,r.k)+abstand(T,r.t),breite:Math.round([...r.m,...r.k,...r.t].reduce((s,b)=>s+b[1]-b[0],0)*100)/100,rand:(rand(M,r.m)+rand(K,r.k)+rand(T,r.t))/3}))
    .sort((x,y)=>Math.abs(x.a-y.a)>1e-9?x.a-y.a:x.breite!==y.breite?x.breite-y.breite:x.rand-y.rand)};
const COMFORT=[['LF+','LM','LM-HZ','LG-HZ','V602'],['V612','V613','V614','V615','V602'],['V741','V742','V743','V744','V602'],['V802','V803','V804','V805','V602']];
const CNAME=['Comfort L (linear)','Comfort 6 (V612–V615)','Comfort 7 (V741–V744)','Comfort 8 (V802–V805)'];
const SETS={starter:['LM-HZ','V612','V602'],
  premium:['LF+','LM','V602','LM-HZ','LG-HZ','V612','V615','V743','V744','V804','V501','V502'],
  worldcup:['LF+','LM','V602','LM-HZ','LG-HZ','LEG','LEGV','LMV','LGV','V612','V613','V614','V615','V741','V742','V743','V744','V802','V803','V804','V805','LFX+','LMX','V501','V502']};
const setName=s=>({starter:'Starter (HSG 1)',comfort:'Comfort (HSG 2)',premium:'Premium (HSG 2)',
  worldcup:t('Weltcup','World Cup','World Cup')+' (HSG 1 + HSG 2)',eigene:t('Eigene Auswahl','Custom selection','Sélection personnelle')}[s]);
const geraet=()=>({starter:'hsg1',comfort:'hsg2',premium:'hsg2',worldcup:'beide',eigene:Z.geraet}[Z.set]);
const inhalt=()=>Z.set==='comfort'?COMFORT[Z.comfort]:SETS[Z.set];
const teile=r=>r.n.split(' / ');
const hat=r=>Z.set==='eigene'?Z.eigene.includes(r.n):teile(r).some(n=>inhalt().includes(n));
const moeglich=r=>geraet()!=='hsg1'||!brauchtAntrieb(r);
const nutzbar=r=>hat(r)&&moeglich(r);
const setNamen=()=>Z.set==='eigene'?ROLLEN.filter(hat).map(r=>r.n):ROLLEN.flatMap(teile).filter(n=>inhalt().includes(n));
const kleinstes=r=>{const d=l=>teile(r).some(n=>l.includes(n));
  return d(SETS.starter)?'starter':COMFORT.some(d)?'comfort':d(SETS.premium)?'premium':d(SETS.worldcup)?'worldcup':null};
function suche(){
  const ganz=sortiert(),alle=ganz.filter(x=>moeglich(x.r));
  const liste=alle.slice(0,Math.min(Math.max(alle.filter(x=>x.a===0).length,3),6));
  const ausSet=liste.some(x=>hat(x.r))?null:alle.find(x=>hat(x.r));
  const top=ganz[0],eig=ganz.find(x=>nutzbar(x.r));
  const besser=nutzbar(top.r)?null:!eig?top:(top.a<eig.a-1e-9||(top.a<=eig.a+1e-9&&top.breite<eig.breite-.295))?top:null;
  return{liste,ausSet,besser}}
const grund=r=>{const g=[];
  if(brauchtAntrieb(r)&&geraet()==='hsg1')g.push(t('braucht HSG 2 (mit Antrieb)','needs HSG 2 (with drive)','nécessite le HSG 2 (avec entraînement)'));
  if(!hat(r)){const s=kleinstes(r);g.push(s?t('im Set ','in the set ','dans le set ')+setName(s):t('einzeln erhältlich','available separately','disponible séparément'))}
  return g.join(' · ')};

// ---------- Zeichnungen
const svg=(d,k='',b=24)=>`<svg class="${k}" viewBox="0 0 ${b} ${b}" aria-hidden="true">${d}</svg>`;
const kreise=l=>l.map(([x,y,r=3.6])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
function korn(v){
  let d='';
  if(v===.1)for(let a=0;a<6;a++)d+=`<path transform="rotate(${a*60} 24 24)" d="M24 24V5M24 15l5-4M24 15l-5-4M24 10l4-3.2M24 10l-4-3.2"/>`;
  else if(v===.4)d=['8,10 15,8 13,15','22,6 29,9 25,14 20,11','36,8 42,13 35,15','9,24 16,20 18,27 11,29','24,20 31,22 27,29','37,23 43,26 38,31 34,27','7,37 13,34 15,41','20,34 27,33 26,41 19,40','33,36 41,35 38,42'].map(p=>`<polygon points="${p}"/>`).join('');
  else if(v===.6)d=kreise([[9,9],[19,9],[29,9],[39,9],[14,19],[24,19],[34,19],[9,29],[19,29],[29,29],[39,29],[14,39],[24,39],[34,39]]);
  else if(v===.72)d=kreise([[12,12,6],[25,10,5],[37,14,6],[10,27,5.5],[23,24,6.5],[37,28,5],[14,39,5.5],[27,37,6],[39,40,4.5]]);
  else d=kreise([[14,16,9],[33,15,8],[16,34,8.5],[33,33,9]]);
  return svg(d,'',48)}
const K='<circle cx="12" cy="12" r="9.5"',H='<path d="M7.5 12.5l3 3 6-7"';
const JA=svg(K+' fill="currentColor"/>'+H+' stroke="var(--karte)" stroke-width="2.4"/>','zeichen ja'),
  KNAPP=svg(K+'/>'+H+'/>','zeichen knapp'),FEHLT=svg(K+'/><path d="M7.5 12h9"/>','zeichen');
const THERMO='<path d="M10 4.5a2 2 0 0 1 4 0V14a4 4 0 1 1-4 0z"/><path d="M12 9v8"/>';
const SYMBOL={'checkmark.circle.fill':JA,'checkmark.circle':KNAPP,'minus.circle':FEHLT,'thermometer.medium':svg(THERMO),
  'thermometer.snowflake':svg('<g transform="translate(-5 0)">'+THERMO+'</g><path d="M18 5v8M14.5 7l7 4M21.5 7l-7 4"/>'),
  humidity:svg('<path d="M9 4s5 5.5 5 9a5 5 0 0 1-10 0c0-3.500 5-9 5-9zM17 8h4M17 12h4M17 16h4"/>'),
  drop:svg('<path d="M12 3s6.500 7 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 10 12 3 12 3z"/>'),
  lightbulb:svg('<path d="M9 17c0-2-3-3.500-3-7a6 6 0 0 1 12 0c0 3.500-3 5-3 7zM9.500 20.500h5"/>')};
const KACHEL={schnee:'<path d="M12 2.500v19M3.800 7.250l16.400 9.500M20.200 7.250l-16.400 9.500M9.500 4L12 6.500 14.500 4M9.500 20l2.500-2.500 2.500 2.500"/>',
  rollen:'<path d="M10 6h10M10 12h10M10 18h10M4 5l1.500-1v4M4 11h2l-2 3h2M4 16.500h2L5 18l1 1.500H4"/>',
  pflege:'<path d="M10 4l1.800 5.200L17 11l-5.200 1.800L10 18l-1.800-5.200L3 11l5.200-1.800zM18.500 15l.8 2.200 2.200.8-2.200.8-.8 2.200-.8-2.200-2.200-.8 2.200-.8z"/>',
  warum:'<path d="M8 8.500a4 4 0 1 1 6 3.500c-1.500.9-2 1.700-2 3.200M12 19.500v.1"/>',
  geraet:'<path d="M14.500 6.500a4.200 4.200 0 0 1 5.300-3l-2.600 2.600 1 2.200 2.300.9 1.500-2.500a4.200 4.200 0 0 1-6 4.300L7 20a2.100 2.100 0 0 1-3-3l9-9"/>',
  app:'<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>',
  tipps:'<path d="M9 17.500c0-2-3-3.500-3-7.500a6 6 0 0 1 12 0c0 4-3 5.500-3 7.500zM9.500 21h5"/>',
  bemerkungen:STIFT};
const TABS={guide:['Guide','Guide','Guide','<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>'],
  rollen:['Rollen','Rollers','Rouleaux','<path d="M4 7h16M7 12h10M10 17h4"/>'],
  anleitung:['Anleitung','How to',"Mode d'emploi",'<path d="M12 6c-2-1.500-5-2-9-1.500V18c4-.5 7 0 9 1.500 2-1.500 5-2 9-1.500V4.500c-4-.5-7 0-9 1.500zM12 6v13.500"/>'],
  einstellungen:['Einstellungen','Settings','Réglages','<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>']};

// ---------- Bausteine
const bereich=(b,w,l,r,f,spiegel)=>{
  if(spiegel){b=b.map(([x,y])=>[1-y,1-x]);if(w!=null)w=1-w}
  return`<div><div class="spur">${b.map(([x,y])=>`<i style="left:${x*100}%;width:${(y-x)*100}%;background:var(--${f})"></i>`).join('')}${w==null?'':`<b style="left:${w*100}%"></b>`}</div><div class="enden"><span>${l}</span><span>${r}</span></div></div>`};
// V501 / V502: gleiches Muster, die zweite Rolle ist spiegelverkehrt geneigt
const muster=(r,b)=>teile(r).length<2?`<img class="muster" src="bilder/Muster_${b}.webp" alt="" loading="lazy">`:`<div class="paar">${teile(r).map(n=>`<span><i style="background-image:url(bilder/Muster_${b}.webp)"></i>${n}</span>`).join('')}</div>`;
function karte(r,{passt=null,wahl=false,pro=true,da=true,kl=''}={}){
  const w=wahl?[-Z.temp/20,WERT[Z.feuchte],Z.art]:[],nicht=t('Nicht im Set','Not in set','Pas dans le set');
  const z=!da?FEHLT:passt==null?'':passt?JA:KNAPP,b=bild(r);
  const zt=!da||passt==null?'':passt?t('Passt','Match','Adapté'):t('Passt knapp','Close match','Presque adapté');
  return`<article class="rolle ${pro?'':'einfach'} ${da?'':'grau'} ${kl}"><div class="rk"><img class="foto" src="bilder/Rolle_${b}.webp" alt="" loading="lazy">${muster(r,b)}
  <div class="rt"><div><span class="pille" style="background:${FARBE[r.c]}">${etikette(r).toUpperCase()}</span><span title="${zt}">${z}</span></div>
  <div class="name">${r.n}</div><div class="mass">${r.d?`${r.d} · ${r.a}`:t('Tropfen','Drops','Gouttes')}</div>${da?'':`<strong>${nicht}</strong>`}
  ${pro?`${antrieb(r)?`<div>${antrieb(r)}</div>`:''}<div class="${hatDaten(r)?'t':''}">${hatDaten(r)?tempText(r):t('Einsatzbereich nicht angegeben, wird unter «Guide» nicht vorgeschlagen.','Range not given, not suggested under «Guide».','Plage non indiquée, pas proposé dans «Guide».')}</div>`:''}</div></div>
  ${pro&&hatDaten(r)?`<div class="balken">${bereich(r.t,w[0],grad(-20),grad(0),'temp',true)}${bereich(r.m,w[1],t('TROCKEN','DRY','SÈCHE'),t('NASS','WET','MOUILLÉE'),'feuchte')}${bereich(r.k,w[2],t('FEIN','FINE','FIN'),t('GROB','COARSE','GROS'),'art')}</div>`:''}${Z.ansicht==='pro'?notizKnopf(r,wahl):''}</article>`}
const abschnitt=(titel,zeilen,fuss='')=>`<section>${titel?`<h3>${titel}</h3>`:'<br>'}<div class="liste">${zeilen}</div>${fuss?`<p class="fuss" style="margin:7px 16px">${fuss}</p>`:''}</section>`;
const rollenZahl=n=>n===1?t('1 Rolle','1 roller','1 rouleau'):`${n} ${t('Rollen','rollers','rouleaux')}`;

// ---------- Seiten
function ergebnisse(){
  const{liste,ausSet,besser}=suche(),h=Z.hinweise;
  return`<h2>${t('PASSENDE ROLLEN','BEST ROLLERS','ROULEAUX CONSEILLÉS')}</h2>
  ${h?`<p class="fuss">${t('Alle passenden Rollen. Zuoberst die mit den schmalsten Balken: Sie sind am genauesten für diese Bedingungen.','All matching rollers. First those with the narrowest bars: they are the most specific for these conditions.','Tous les rouleaux adaptés. En premier ceux aux barres les plus étroites : ce sont les plus précis pour ces conditions.')}</p>
  <div class="legende"><span class="ja">${JA}${t('passt','match','adapté')}</span><span class="knapp">${KNAPP}${t('knapp','close','presque')}</span><span>${FEHLT}${t('nicht im Set','not in set','pas dans le set')}</span></div>`:''}
  <div class="raster">${liste.filter(x=>x!==besser&&x.r!==besser?.r).map(x=>karte(x.r,{passt:x.a===0,wahl:true,da:nutzbar(x.r)})).join('')}</div>
  ${ausSet?`<h2>${t('BESTE AUS DEINEM SET','BEST FROM YOUR SET','MEILLEUR DE TON SET')}</h2>${h?`<p class="fuss">${t('Keine der vorgeschlagenen Rollen ist in deinem Set. Diese passt von deinen Rollen am besten.','None of the suggested rollers is in your set. This one fits best among your rollers.',"Aucun des rouleaux proposés n'est dans ton set. Celui-ci est le mieux adapté parmi les tiens.")}</p>`:''}<div class="raster">${karte(ausSet.r,{passt:ausSet.a===0,wahl:true})}</div>`:''}
  ${besser?`<h2>✨ ${t('NOCH BESSER','EVEN BETTER','ENCORE MIEUX')}</h2><p class="fuss">${t('Mit dieser Rolle ginge es noch besser: ','This roller would be an even better match: ','Ce rouleau serait encore mieux adapté : ')}${besser.r.n} – ${grund(besser.r)}.</p><div class="raster">${karte(besser.r,{passt:besser.a===0,wahl:true,da:false,kl:'besser'})}</div>`:''}
  ${h?`<p class="fuss" style="margin-top:12px">${t('Farbiger Balken = Einsatzbereich der Rolle<br>Schwarzer Strich = deine Schneebedingungen','Coloured bar = range of the roller<br>Black line = your snow conditions',"Barre colorée = plage d'utilisation du rouleau<br>Trait noir = tes conditions de neige")}</p>`:''}`}
const SEITEN={
guide(){
  const s=gewaehlt(),kg=t('Korngrösse','Grain size','Taille des grains'),tt=t('Schneetemperatur','Snow temperature','Température de la neige');
  return`<h1>${t('Struktur-Guide','Structure Guide','Guide des structures')}</h1><div class="oben">
  <div class="karte"><div class="kopf"><span>${tt}</span><b id="grad">${grad(Z.temp)}</b></div><div class="schieber"><span>${grad(-20)}</span><input id="temp" type="range" min="-20" max="0" step="1" value="${Z.temp}" style="--p:${(Z.temp+20)*5}%" aria-label="${tt}" aria-valuetext="${grad(Z.temp)}"><span>${grad(0)}</span></div></div>
  <div class="karte"><div class="kopf"><span>${t('Schneefeuchte','Snow moisture','Humidité de la neige')}</span><b>${FEUCHTE()[Z.feuchte]}</b></div><div class="segment">${KURZ().map((n,i)=>`<button data-feuchte="${i}" aria-pressed="${i===Z.feuchte}">${n}</button>`).join('')}</div>${Z.hinweise?`<p class="fuss">${FHINWEIS()[Z.feuchte]}</p>`:''}</div>
  <div class="karte"><div class="kopf"><span>${t('Schneeart','Snow type','Type de neige')}</span></div><div class="arten">${ARTEN().map(a=>`<button data-art="${a[0]}" aria-pressed="${a[0]===s[0]}">${korn(a[0])}${a[1]}</button>`).join('')}</div>${Z.hinweise?`<p class="fuss">${s[1]}: ${s[2]}</p>`:''}<div class="kopf korn"><span>${kg}</span></div><div class="schieber"><span>${t('fein','fine','fin')}</span><input id="korn" type="range" min="0" max="1" step="0.01" value="${Z.art}" style="--p:${Z.art*100}%" aria-label="${kg}"><span>${t('grob','coarse','gros')}</span></div></div></div>
  <div id="ergebnis">${ergebnisse()}</div>`},
rollen(){
  const l=ROLLEN.filter(r=>filter==='Alle'||r.c===filter);
  return`<div class="titelzeile"><h1>${t('Alle Rollen','All rollers','Tous les rouleaux')}</h1>${Z.ansicht==='pro'?`<button data-notiz="alle" title="${t('Alle Bemerkungen','All notes','Toutes les remarques')}" aria-label="${t('Alle Bemerkungen','All notes','Toutes les remarques')}">${svg(STIFT)}</button>`:''}</div><div class="filter">${['Alle',...KAT].map(c=>`<button data-filter="${c}" aria-pressed="${c===filter}" style="${FARBE[c]?`--f:${FARBE[c]}`:''}">${c==='Alle'?t('Alle','All','Tous'):katName(c)}</button>`).join('')}</div>
  <div class="zeile"><span>${rollenZahl(l.length)} · ${l.filter(nutzbar).length} ${t('im ausgewählten Set','in selected set','dans le set choisi')}</span>${Z.hinweise?`<span class="legende" style="margin:0"><span>${FEHLT}${t('nicht im Set','not in set','pas dans le set')}</span></span>`:''}</div>
  <div class="raster">${l.map(r=>karte(r,{pro:Z.ansicht==='pro',da:nutzbar(r)})).join('')}</div>`},
anleitung(){
  const zeile=(z,i,alle)=>{
    const x=z.t?md(t(...z.t)):'',p=(vorn,k='')=>`<div class="${k}">${vorn}<div class="txt">${x}</div></div>`;
    switch(z.art){
      case'Bild':return`<div><img class="breit" src="bilder/${z.x}.webp" alt="${esc(t(...z.t))}"></div>`;
      case'Punkt':return p('<i class="punkt"></i>',i?'ohne':'');
      case'Richtung':return`<div class="richtung"><div><div class="pfeil">${x}<svg viewBox="0 0 136 26" aria-hidden="true"><path d="M133 13H3M13 3L3 13l10 10"/></svg></div><img src="bilder/GeraetSeite.webp" alt=""><p>${md(t(...z.u))}</p></div></div>`;
      case'Familie':return`<div style="box-shadow:inset 5px 0 ${FARBE[z.x]}"><div class="txt">${x}</div></div>`;
      case'Schritt':return p(`<span class="nr">${z.x}</span>`);
      case'Legende':return p(`<span class="nr gelb">${z.x}</span>`);
      case'Korn':return p(korn(+z.x));
      case'Symbol':case'Messung':return p(SYMBOL[z.x]||'');
      default:return`<div class="${z.klein?'klein':''}"><div class="txt">${x}</div></div>`}};
  const th=THEMEN.flat().find(x=>x.id===thema);
  if(th)return`<button class="zurueck" data-thema="">${svg('<path d="M15 5l-7 7 7 7"/>')}${t('Anleitung','How to',"Mode d'emploi")}</button><h1>${t(...th.titel)}</h1>${ANLEITUNG.filter(a=>a.thema===thema).map(a=>abschnitt(t(...a.titel),a.zeilen.map(zeile).join(''))).join('')}`;
  const g=[t('Schritt für Schritt','Step by step','Étape par étape'),t('Gut zu wissen','Good to know','Bon à savoir')];
  return`<h1>${t('Anleitung','How to',"Mode d'emploi")}</h1>${THEMEN.map((l,i)=>abschnitt(g[i],l.map(x=>`<button class="thema" data-thema="${x.id}"><span class="kachel">${svg(KACHEL[x.id])}</span><span class="txt"><strong>${t(...x.titel)}</strong></span>${svg('<path d="M9 5l7 7-7 7"/>','weiter')}</button>`).join(''))).join('')}`},
einstellungen(){
  const n=setNamen(),wahl=(k,o,a)=>o.map(([v,x])=>`<label>${x}<input type="radio" name="${k}" data-wahl="${k}" value="${v}" ${v===a?'checked':''}></label>`).join('');
  const liste=(k,titel,o,a)=>`<label>${titel}<select data-wahl="${k}">${o.map(([v,x])=>`<option value="${v}" ${v===a?'selected':''}>${x}</option>`).join('')}</select></label>`;
  const alle=Z.eigene.length>=ROLLEN.length;
  return`<h1>${t('Einstellungen','Settings','Réglages')}</h1>
  ${abschnitt(t('Sprache','Language','Langue'),wahl('sprache',[['de','Deutsch'],['en','English'],['fr','Français']],Z.sprache))}
  ${abschnitt(t('Mein Set','My set','Mon set'),liste('set',t('Mein Set','My set','Mon set'),['starter','comfort','premium','worldcup','eigene'].map(s=>[s,setName(s)]),Z.set)
    +(Z.set==='comfort'?liste('comfort',t('Ausführung','Configuration','Configuration'),CNAME.map((c,i)=>[i,c]),Z.comfort):'')
    +(Z.set==='eigene'?liste('geraet',t('Gerät','Tool','Outil'),[['hsg1','HSG 1'],['hsg2','HSG 2'],['beide','HSG 1 + HSG 2']],Z.geraet):'')
    +`<div class="klein"><div class="txt"><strong>${n.length?rollenZahl(n.length):t('Noch keine Rolle ausgewählt','No rollers selected yet','Aucun rouleau choisi')}</strong>${n.length?'\n'+n.join(', '):''}</div></div>`,
    geraet()==='hsg1'?t('Rollen, die nicht im Set sind oder mit dem HSG 1 nicht möglich sind (V/X-Cut und einige Specials brauchen den Antrieb des HSG 2), erscheinen unter «Guide» und «Rollen» grau.','Rollers not in your set or not possible with the HSG 1 (V/X-Cut and some specials need the drive of the HSG 2) are shown in grey under «Guide» and «Rollers».',"Les rouleaux absents du set ou impossibles avec le HSG 1 (les V/X et certains rouleaux spéciaux nécessitent l'entraînement du HSG 2) apparaissent en gris dans «Guide» et «Rouleaux».")
    :t('Rollen, die nicht im Set sind, erscheinen unter «Guide» und «Rollen» grau.','Rollers not in your set are shown in grey under «Guide» and «Rollers».','Les rouleaux absents du set apparaissent en gris dans «Guide» et «Rouleaux».'))}
  ${Z.set==='eigene'?abschnitt(t('Meine Rollen','My rollers','Mes rouleaux'),`<div><button class="knopf" data-alle="${alle?0:1}">${alle?t('Keine auswählen','Select none','Aucun'):t('Alle auswählen','Select all','Tous')}</button></div>`
    +ROLLEN.map(r=>`<label><span class="wahl"><img class="mini" src="bilder/Rolle_${bild(r)}.webp" alt="" loading="lazy">${r.n}</span><input type="checkbox" data-rolle="${r.n}" ${Z.eigene.includes(r.n)?'checked':''}></label>`).join('')):''}
  ${abschnitt(t('Rollen-Ansicht','Roller view','Affichage des rouleaux'),`<label>${t('Pro-Ansicht','Pro view','Affichage Pro')}<input type="checkbox" class="schalter" role="switch" data-pro ${Z.ansicht==='pro'?'checked':''}></label>`,t('Aus: Foto, Muster, Name und Masse.<br>Ein: zusätzlich Antrieb, Temperaturbereich, Einsatzbalken und eigene Bemerkungen zu jeder Rolle.','Off: photo, pattern, name and dimensions.<br>On: also drive, temperature range, range bars and your own notes on each roller.',"Désactivé : photo, motif, nom et dimensions.<br>Activé : en plus entraînement, plage de température, barres d'utilisation et remarques personnelles sur chaque rouleau."))}
  ${Z.ansicht==='pro'?notizEinstellungen():''}
  ${abschnitt(t('Hinweise','Hints','Aides'),`<label>${t('Hinweise anzeigen','Show hints','Afficher les aides')}<input type="checkbox" class="schalter" role="switch" data-hinweise ${Z.hinweise?'checked':''}></label>`,t('Kurze graue Erklärungen unter «Guide» und «Rollen», z. B. Legende und Schnee-Beschreibung.','Short grey explanations under «Guide» and «Rollers», e.g. legend and snow description.','Courtes explications grises dans «Guide» et «Rouleaux», p. ex. légende et description de la neige.'))}
  ${abschnitt(t('Hersteller der Rollen','Roller manufacturer','Fabricant des rouleaux'),`<div class="logo"><img src="bilder/LogoSRB.webp" alt="SRB"></div><div><div class="txt"><strong>SRB Skiroller GmbH</strong>\nTalstraße 66\n98544 Zella-Mehlis\n${t('Deutschland','Germany','Allemagne')}</div></div><div><a href="https://ski-roller.de" target="_blank" rel="noopener noreferrer">ski-roller.de</a></div>`)}
  ${abschnitt(t('Datenschutz','Privacy','Confidentialité'),[t('Kein Konto','No account','Pas de compte'),t('Keine Cookies, kein Tracking, keine Werbung','No cookies, no tracking, no ads','Pas de cookies, pas de suivi, pas de publicité'),t('Einstellungen und Bemerkungen werden nur lokal im Browser gespeichert','Settings and notes are stored only locally in the browser','Les réglages et remarques sont enregistrés uniquement dans le navigateur')].map(x=>`<div>${x}</div>`).join(''))}
  ${abschnitt(t('Über die App','About','À propos'),`<div>${t('Testversion fürs Web','Web test version','Version de test web')} 1.0</div><div>${t('Entwickler','Developer','Développeur')}: AxlKray</div>`)}`}};

// ---------- Ablauf
const $=s=>document.querySelector(s);
function zeige(oben){
  const a=document.activeElement,m=a?.dataset&&Object.entries(a.dataset)[0],wert=a?.type==='radio'?a.value:null;
  document.documentElement.lang=Z.sprache;
  $('#seite').className=['anleitung','einstellungen'].includes(tab)?'schmal':'';
  $('#seite').innerHTML=SEITEN[tab]();
  $('#tabs').innerHTML=Object.entries(TABS).map(([k,v])=>`<button data-tab="${k}" ${k===tab?'aria-current="page"':''}>${svg(v[3])}${t(...v)}</button>`).join('');
  if(oben)scrollTo(0,0);
  if(m)[...document.querySelectorAll(`[data-${m[0]}]`)].find(e=>e.dataset[m[0]]===m[1]&&(wert===null||e.value===wert))?.focus({preventScroll:true})}
document.addEventListener('input',e=>{
  if(e.target.type==='range')e.target.style.setProperty('--p',(e.target.value-e.target.min)/(e.target.max-e.target.min)*100+'%');
  if(e.target.id==='korn'){setze('schneeart',gewaehlt()[0]);setze('art',+e.target.value);$('#ergebnis').innerHTML=ergebnisse();return}
  if(e.target.id!=='temp')return;
  setze('temp',+e.target.value);$('#grad').textContent=grad(Z.temp);e.target.setAttribute('aria-valuetext',grad(Z.temp));$('#ergebnis').innerHTML=ergebnisse()});
document.addEventListener('change',e=>{
  const d=e.target.dataset;
  if(d.wahl)setze(d.wahl,d.wahl==='comfort'?+e.target.value:e.target.value);
  else if('pro'in d)setze('ansicht',e.target.checked?'pro':'einfach');
  else if('hinweise'in d)setze('hinweise',e.target.checked);
  else if(d.rolle)setze('eigene',ROLLEN.map(r=>r.n).filter(n=>n===d.rolle?e.target.checked:Z.eigene.includes(n)));
  else return;
  zeige()});
document.addEventListener('click',e=>{
  const g=e.target.closest('.rolle.grau');
  if(g){g.classList.add('hell');clearTimeout(g.uhr);g.uhr=setTimeout(()=>g.classList.remove('hell'),3000)}
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.tab){tab=d.tab;thema='';zeige(true);history.replaceState(null,'','#'+tab);return}
  if('thema'in d){thema=d.thema;zeige(true);history.pushState(null,'','#anleitung'+(thema?'/'+thema:''));return}
  if(d.feuchte)setze('feuchte',+d.feuchte);
  else if(d.art){setze('schneeart',+d.art);setze('art',+d.art)}
  else if(d.filter)filter=d.filter;
  else if(d.alle)setze('eigene',d.alle==='1'?ROLLEN.map(r=>r.n):[]);
  else return;
  zeige()});
function adresse(){const[a,b='']=location.hash.slice(1).split('/');if(SEITEN[a])tab=a;thema=a==='anleitung'&&THEMEN.flat().some(x=>x.id===b)?b:''}
addEventListener('popstate',()=>{adresse();zeige(true)});
adresse();zeige();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
