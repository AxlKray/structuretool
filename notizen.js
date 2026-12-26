'use strict';
// Bemerkungen zu den Rollen (nur Pro-Ansicht), wie Notizen.swift. Gespeichert nur in diesem Browser.
// Gleiches Dateiformat wie die iOS-App: Datum = Sekunden seit 1.1.2001 (UTC).
const N_ORT='st-notizen',N_NULL=978307200,UUID=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const N_FELDER=['ort','rennen','ski','wachs','text'];
const jetzt=()=>Date.now()/1000-N_NULL,alsDatum=s=>new Date((s+N_NULL)*1000);
const neueId=()=>{const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;
  return[...b].map((x,i)=>([4,6,8,10].includes(i)?'-':'')+x.toString(16).padStart(2,'0')).join('').toUpperCase()};

/// Prüft eine Datei streng wie die App: ein falscher Eintrag, und nichts wird übernommen.
function nPruefen(liste){
  if(!Array.isArray(liste))throw Error('keine Liste');
  const zahl=x=>typeof x==='number'&&isFinite(x);
  return liste.map(n=>{
    if(!n||typeof n!=='object'||!UUID.test(n.id)||typeof n.rolle!=='string'||!zahl(n.datum)||isNaN(alsDatum(n.datum))||!['skating','klassisch'].includes(n.stil)
      ||N_FELDER.some(f=>typeof n[f]!=='string')||(n.geaendert!=null&&!zahl(n.geaendert)))throw Error('kein Eintrag');
    const s=n.schnee,r={id:n.id.toUpperCase(),rolle:n.rolle,datum:n.datum,stil:n.stil};
    N_FELDER.forEach(f=>r[f]=n[f]);
    if(s!=null){
      if(!Number.isInteger(s.temp)||!Number.isInteger(s.feuchte)||!zahl(s.art)||(s.typ!=null&&!zahl(s.typ)))throw Error('Schnee');
      r.schnee={temp:s.temp,feuchte:s.feuchte,art:s.art};if(s.typ!=null)r.schnee.typ=s.typ}
    if(n.geaendert!=null)r.geaendert=n.geaendert;
    return r})}
/// null = gespeicherte Daten nicht lesbar, dann nichts überschreiben.
function nLesen(){try{const x=localStorage.getItem(N_ORT);return x===null?[]:nPruefen(JSON.parse(x))}catch{return null}}
function nSchreiben(l){try{localStorage.setItem(N_ORT,JSON.stringify(l));navigator.storage?.persist?.().catch(()=>{});return true}catch{return false}}
const nFuer=r=>(nLesen()||[]).filter(n=>!r||n.rolle===r).sort((a,b)=>b.datum-a.datum);
function nSichern(n){const l=nLesen();if(!l)return false;
  n={...n,geaendert:jetzt()};const i=l.findIndex(x=>x.id===n.id);if(i<0)l.push(n);else l[i]=n;return nSchreiben(l)}
function nLoeschen(id){const l=nLesen();return!!l&&nSchreiben(l.filter(n=>n.id!==id))}
function nImportieren(text){
  const fremde=nPruefen(JSON.parse(text)),l=nLesen();if(!l)throw Error('Speicher');
  let neu=0,akt=0;
  for(const n of fremde){const i=l.findIndex(x=>x.id===n.id);
    if(i<0){l.push(n);neu++}else if((n.geaendert??-Infinity)>(l[i].geaendert??-Infinity)){l[i]=n;akt++}}
  if(neu+akt&&!nSchreiben(l))throw Error('Speicher');
  return{neu,akt}}

// ---------- Texte
const nTitel=()=>t('Bemerkungen','Notes','Remarques');
const nDatum=n=>new Intl.DateTimeFormat(t('de-CH','en-GB','fr-CH'),{dateStyle:'medium',timeStyle:'short'}).format(alsDatum(n.datum));
const nArt=s=>ARTEN().find(a=>a[0]===s.typ)||ARTEN().reduce((x,y)=>Math.abs(y[0]-s.art)<Math.abs(x[0]-s.art)?y:x);
const nSchnee=s=>[grad(Math.min(s.temp,0)),FEUCHTE()[Math.min(Math.max(s.feuchte,0),3)],nArt(s)[1]].join(' · ');
const nStil=s=>s==='skating'?'Skating':t('Klassisch','Classic','Classique');
const nAngaben=n=>[[t('Ort','Place','Lieu'),n.ort],[t('Stil','Style','Style'),nStil(n.stil)],[t('Rennen','Race','Course'),n.rennen],['Ski',n.ski],
  [t('Wachs','Wax','Fart'),n.wachs],[t('Schnee','Snow','Neige'),n.schnee?nSchnee(n.schnee):'']].filter(a=>a[1]);
const nGruppen=l=>{const da=new Set(l.map(n=>n.rolle)),b=ROLLEN.map(r=>r.n);return[...b.filter(x=>da.has(x)),...[...da].filter(x=>!b.includes(x)).sort()]};
const nEintrag=n=>`<strong>${esc(nDatum(n))}</strong><span class="grau">${nAngaben(n).map(([k,w])=>`${k}: ${esc(w)}`).join('\n')}</span>${n.text?`<span>${esc(n.text)}</span>`:''}`;

// ---------- Knopf auf der Karte, Abschnitt in den Einstellungen
const STIFT='<path d="M20 12.500V19a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 19V5.500A1.500 1.500 0 0 1 5 4h6.500M9 15l.7-3L18 3.700a1.600 1.600 0 0 1 2.300 2.300L12 14.300z"/>';
const notizKnopf=(r,ausGuide)=>{const n=nFuer(r.n).length;
  return`<button class="notiz" data-notizen="${esc(r.n)}" data-ausguide="${ausGuide?1:''}" aria-label="${nTitel()} ${esc(r.n)}, ${n}">${svg(STIFT)}<span>${nTitel()}</span>${n?`<small>${n}</small>`:''}${svg('<path d="M9 5l7 7-7 7"/>','weiter')}</button>`};
const notizEinstellungen=()=>{const leer=!nFuer().length?'disabled':'';
  return abschnitt(nTitel(),[['alle',t('Alle Bemerkungen anzeigen','Show all notes','Afficher toutes les remarques'),''],
    ['pdf',t('Alle Bemerkungen als PDF','All notes as PDF','Toutes les remarques en PDF'),leer],
    ['datei',t('Bemerkungen weitergeben (Datei)','Share notes (file)','Transmettre les remarques (fichier)'),leer],
    ['import',t('Bemerkungen importieren','Import notes','Importer des remarques'),'']].map(([k,x,d])=>`<button class="zeilenknopf" data-notiz="${k}" ${d}>${x}</button>`).join(''),
    t('Die Bemerkungen sind nur in diesem Browser gespeichert. Werden die Browser-Daten gelöscht, sind sie weg: Darum ab und zu als Datei sichern. Mit der Datei kommen sie auch auf ein anderes Gerät, in die iPhone-App oder zu anderen Personen. Beim Import werden sie zu den vorhandenen hinzugefügt.',
      'Your notes are stored only in this browser. If the browser data is deleted, they are gone, so save them as a file from time to time. The file also moves them to another device, to the iPhone app or to other people. Importing adds them to the existing ones.',
      "Les remarques sont enregistrées uniquement dans ce navigateur. Si les données du navigateur sont effacées, elles sont perdues : enregistre-les de temps en temps dans un fichier. Le fichier permet aussi de les transférer vers un autre appareil, vers l'app iPhone ou à d'autres personnes. L'importation les ajoute aux remarques existantes."))};

// ---------- Fenster: Liste und Formular
let nRolle=null,nAusGuide=false,nOffen=null,nStand='';
const nFenster=()=>{let d=document.querySelector('#notizen');
  if(!d){d=document.createElement('dialog');d.id='notizen';document.body.append(d);
    d.addEventListener('cancel',e=>{e.preventDefault();nZurueck()});
    d.addEventListener('close',()=>zeige())}
  return d};
const nWerte=()=>{const f=document.querySelector('#nform');return f?JSON.stringify([...new FormData(f)]):''};
const nGeaendert=()=>!!nOffen&&nWerte()!==nStand;
const nVerwerfen=()=>!nGeaendert()||confirm(t('Änderungen verwerfen?','Discard changes?','Abandonner les modifications ?'));
function nZurueck(){if(!nVerwerfen())return;if(nOffen){nOffen=null;nListe()}else nFenster().close()}
function nListe(){
  const d=nFenster(),l=nFuer(nRolle),kaputt=!nLesen();
  const leer=(a,b)=>`<div class="leer"><strong>${a}</strong><p>${b}</p></div>`;
  d.innerHTML=`<header><button data-notiz="zu">${t('Fertig','Done','Terminé')}</button><h2>${nRolle?esc(nRolle):t('Alle Bemerkungen','All notes','Toutes les remarques')}</h2><button data-notiz="neu" class="plus" ${kaputt?'disabled':''} aria-label="${t('Neue Bemerkung','New note','Nouvelle remarque')}">+</button></header><div class="innen">${
    kaputt?leer(t('Bemerkungen nicht lesbar','Notes cannot be read','Remarques illisibles'),t('Die gespeicherten Daten konnten nicht geöffnet werden. Sie bleiben unverändert.','The saved data could not be opened. It is left unchanged.',"Les données enregistrées n'ont pas pu être ouvertes. Elles restent inchangées."))
    :!l.length?leer(t('Noch keine Bemerkungen','No notes yet','Pas encore de remarques'),t('Tippe auf +, um nach einem Einsatz oder Test festzuhalten, wie die Struktur gelaufen ist.','Tap + to record how the structure performed after a race or test.','Touche + pour noter comment la structure a fonctionné après une course ou un test.'))
    :nGruppen(l).map(g=>abschnitt(nRolle?'':esc(g),l.filter(n=>n.rolle===g).map(n=>`<button class="eintrag" data-notiz-id="${n.id}">${nEintrag(n)}</button>`).join(''))).join('')}</div>`;
  if(!d.open)d.showModal()}
function nFormular(n){
  nOffen=n;const neu=!nFuer().some(x=>x.id===n.id),d=nFenster(),s=n.schnee||{temp:Z.temp,feuchte:Z.feuchte,art:Z.art,typ:gewaehlt()[0]};
  const lokal=(x=>new Date(x-x.getTimezoneOffset()*6e4).toISOString().slice(0,16))(alsDatum(n.datum));
  const wahl=(name,titel,o,a)=>`<label>${titel}<select name="${name}">${o.map(([v,x])=>`<option value="${esc(String(v))}" ${v===a?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
  const feld=(name,titel)=>`<label>${titel}<input name="${name}" value="${esc(n[name])}" placeholder="–" autocomplete="off"></label>`;
  const rollen=ROLLEN.map(r=>[r.n,r.n]);if(!n.rolle)rollen.unshift(['',t('Wählen','Choose','Choisir')]);else if(!ROLLEN.some(r=>r.n===n.rolle))rollen.unshift([n.rolle,n.rolle]);
  d.innerHTML=`<header><button data-notiz="zurueck">${t('Abbrechen','Cancel','Annuler')}</button><h2>${neu?t('Neue Bemerkung','New note','Nouvelle remarque'):t('Bemerkung','Note','Remarque')}</h2><button data-notiz="sichern">${t('Sichern','Save','Enregistrer')}</button></header><form id="nform" class="innen" novalidate>
  ${abschnitt('',wahl('rolle',t('Rolle','Roller','Rouleau'),rollen,n.rolle)+`<label>${t('Datum','Date','Date')}<input type="datetime-local" name="datum" value="${lokal}"></label>`
    +feld('ort',t('Ort','Place','Lieu'))+wahl('stil',t('Stil','Style','Style'),[['skating',nStil('skating')],['klassisch',nStil('klassisch')]],n.stil)+feld('rennen',t('Rennen','Race','Course'))+feld('ski','Ski')+feld('wachs',t('Wachs','Wax','Fart')))}
  ${abschnitt(nTitel(),`<div><textarea name="text" rows="4" aria-label="${nTitel()}" placeholder="${t('Wie ist der Ski gelaufen?','How did the ski run?','Comment le ski a-t-il glissé ?')}">${esc(n.text)}</textarea></div>`)}
  ${abschnitt('',`<label>${t('Schnee festhalten','Record snow','Noter la neige')}<input type="checkbox" class="schalter" role="switch" name="schnee" ${n.schnee?'checked':''}></label><div class="schneewahl">${
    wahl('temp',t('Schneetemperatur','Snow temperature','Température'),Array.from({length:21},(_,i)=>[-i,grad(i?-i:0)]),Math.min(s.temp,0)||0)
    +wahl('feuchte',t('Schneefeuchte','Snow moisture','Humidité'),FEUCHTE().map((x,i)=>[i,x]),s.feuchte)+wahl('typ',t('Schneeart','Snow type','Type de neige'),ARTEN().map(a=>[a[0],a[1]]),nArt(s)[0])}</div>`)}
  ${neu?'':`<button type="button" class="weg" data-notiz="loeschen">${t('Bemerkung löschen','Delete note','Supprimer la remarque')}</button>`}</form>`;
  nOffen={...n,basis:s};nStand=nWerte();d.querySelector('.innen').scrollTop=0}
function nFormSichern(){
  const f=new FormData(document.querySelector('#nform')),{basis,...n}=nOffen;
  if(!f.get('rolle')){alert(t('Bitte eine Rolle wählen.','Please choose a roller.','Choisis un rouleau.'));return}
  n.rolle=f.get('rolle');n.stil=f.get('stil');N_FELDER.forEach(k=>n[k]=f.get(k));
  const alt=new Date((n.datum+N_NULL)*1000),d=new Date(f.get('datum'));
  if(!isNaN(d)&&Math.floor(d/6e4)!==Math.floor(alt/6e4))n.datum=d/1000-N_NULL;
  if(f.has('schnee')){const v=+f.get('typ');n.schnee={temp:+f.get('temp')||0,feuchte:+f.get('feuchte'),art:v===nArt(basis)[0]?basis.art:v,typ:v}}else delete n.schnee;
  if(!nSichern(n)){alert(t('Sichern nicht möglich','Could not save','Enregistrement impossible'));return}
  nOffen=null;nListe()}

// ---------- PDF, Datei, Import
function nDrucken(){
  const l=nFuer();let d=document.querySelector('#druck');if(!d){d=document.createElement('div');d.id='druck';document.body.append(d)}
  d.innerHTML=`<h1>${t('Bemerkungen zu den Strukturrollen','Notes on the structure rollers','Remarques sur les rouleaux de structuration')}</h1>${nGruppen(l).map(g=>`<h2>${esc(g)}</h2>${l.filter(n=>n.rolle===g).map(n=>`<div class="eintrag">${nEintrag(n)}</div>`).join('')}`).join('')}`;
  const alt=document.title;document.title=`Structure Tool ${nTitel()}`;
  addEventListener('afterprint',()=>{document.title=alt},{once:true});print()}
async function nDatei(){
  const name=`Structure Tool ${nTitel()}.json`,datei=new File([JSON.stringify(nLesen()||[])],name,{type:'application/json'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[datei]})){
    try{await navigator.share({files:[datei]});return}catch(e){if(e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(datei);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
function nWaehlen(){
  const i=document.createElement('input');i.type='file';i.accept='.json,application/json';
  i.onchange=async()=>{const f=i.files[0];if(!f)return;let m;
    try{const{neu,akt}=nImportieren(await f.text());
      m=neu+akt?t(`Neu: ${neu}, aktualisiert: ${akt}`,`New: ${neu}, updated: ${akt}`,`Nouvelles : ${neu}, mises à jour : ${akt}`)
        :t('Keine neuen Bemerkungen in dieser Datei','No new notes in this file','Aucune nouvelle remarque dans ce fichier')}
    catch{m=t('Diese Datei konnte nicht importiert werden. Deine Bemerkungen sind unverändert.','This file could not be imported. Your notes are unchanged.',"Ce fichier n'a pas pu être importé. Tes remarques sont inchangées.")}
    zeige();alert(m)};
  i.click()}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-notiz],[data-notizen],[data-notiz-id]');if(!b)return;const d=b.dataset;
  if('notizen'in d){nRolle=d.notizen;nAusGuide=!!d.ausguide;nListe();return}
  if(d.notizId){const n=nFuer().find(x=>x.id===d.notizId);if(n)nFormular(n);return}
  ({alle(){nRolle=null;nAusGuide=false;nListe()},pdf:nDrucken,datei:nDatei,import:nWaehlen,zu:nZurueck,zurueck:nZurueck,sichern:nFormSichern,
    neu(){const n={id:neueId(),rolle:nRolle||'',datum:jetzt(),stil:(nLesen()||[]).at(-1)?.stil||'skating'};N_FELDER.forEach(f=>n[f]='');
      if(nAusGuide)n.schnee={temp:Z.temp,feuchte:Z.feuchte,art:Z.art,typ:gewaehlt()[0]};nFormular(n)},
    loeschen(){if(!confirm(t('Diese Bemerkung löschen?','Delete this note?','Supprimer cette remarque ?')))return;
      if(nLoeschen(nOffen.id)){nOffen=null;nListe()}else alert(t('Löschen nicht möglich','Could not delete','Suppression impossible'))}})[d.notiz]()});
document.addEventListener('submit',e=>{if(e.target.id==='nform'){e.preventDefault();nFormSichern()}});
addEventListener('beforeunload',e=>{if(nGeaendert())e.preventDefault()});
