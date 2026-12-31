/* Verteilt eine gesprochene Notiz auf die Felder. Läuft auf dem Gerät, auch ohne Empfang.
   Der ganze Text bleibt immer unter „Worum ging es?“ stehen, damit nichts verloren geht. */
window.lesen=(roh,{firmen=[],heute=new Date(),team=[]}={})=>{
const Z={ein:1,eine:1,einem:1,einer:1,einen:1,zwei:2,drei:3,vier:4,fünf:5,sechs:6,sieben:7,acht:8,neun:9,zehn:10,elf:11,zwölf:12,vierzehn:14,dreißig:30};
const MO=['januar','februar','märz','april','mai','juni','juli','august','september','oktober','november','dezember'],TA=['sonntag','montag','dienstag','mittwoch','donnerstag','freitag','samstag'];
const zahl=s=>Z[s.toLowerCase()]??(+s||null),iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,0),String(d.getDate()).padStart(2,0)].join('-');
const tag=n=>new Date(heute.getFullYear(),heute.getMonth(),heute.getDate()+n);
const frei=d=>d.getDay()%6===0||['1.1','6.1','1.5','3.10','1.11','25.12','26.12'].includes(d.getDate()+'.'+(d.getMonth()+1));
const werktag=d=>{while(frei(d))d.setDate(d.getDate()+1);return iso(d)};
const text=roh.replace(/\s+/g,' ').trim(),r={},ab='(?<![\\p{L}\\d])',en='(?![\\p{L}\\d])',R=(s,f='iu')=>new RegExp(ab+'(?:'+s+')'+en,f);
const schutz=text.replace(/\b(Dr|Str|Nr|ca|z\. ?B|ggf|bzw|Prof|Hr|Fr)\./g,'$1\u0001').replace(/(\d)\.(?=\s*(?:\d|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember))/g,'$1\u0001');
/* Diktat ohne Satzzeichen: an typischen Stellen trennen */
const satzfest=/[.!?]/.test(schutz.slice(0,-1))||schutz.length<60?schutz:schutz.replace(/,?\s+(?:und\s+)?(?=(?:es (?:geht|ging) um|wir (?:melden|sollen|haben|rufen)|ich (?:soll|rufe|melde|gehe|habe)|sie (?:hat|haben|will|wollen|möchte|bespricht|ist)|er (?:hat|will|möchte|bespricht|ist)|ihr projekt|das projekt)(?!\p{L}))/giu,'. ');
const saetze=(satzfest.match(/[^.!?\n]+[.!?]*/g)||[]).map(s=>s.replace(/\u0001/g,'.').trim()).filter(Boolean);
/* Büro: bekannte Namen, auch ohne „Architekten“, Umlaute und Zeichen egal */
const norm=s=>s.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/&|\+/g,' und ').replace(/[^a-z0-9]+/g,' ').trim();
const nt=' '+norm(text)+' ',fuell=/^(architekten|architektur|architekt|architects|architekturbuero|partner|gmbh|mbh|ag|co|kg|part|und|studio|buero|wohnbau|immobilien|gruppe|bauwerk|projekt|projektentwicklung|muenchen|von|der|die|das|innenarchitektur|stadtplaner)$/;
const eigen=n=>norm(n).split(' ').filter(w=>w.length>2&&!fuell.test(w));
let best=null,punkte=0,gleich=false;
for(const f of firmen){const n=norm(f);let p=nt.includes(' '+n+' ')?100+n.length:0;
 if(!p){const w=eigen(f);if(w.length&&w.every(x=>nt.includes(' '+x+' ')))p=10+w.join('').length;
  else{const w1=w.find(x=>x.length>=5&&nt.includes(' '+x+' ')&&firmen.filter(g=>eigen(g).includes(x)).length===1);if(w1)p=w1.length}}
 if(p>punkte){punkte=p;best=f;gleich=false}else if(p&&p===punkte)gleich=true}
/* Verhörte Namen: zusammengeschrieben vergleichen, bei langen Namen ein bis zwei Buchstaben Toleranz */
if(!best){const w=nt.trim().split(' '),abst=(a,b)=>{let v=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let d=v[0];v[0]=i;for(let j=1;j<=b.length;j++){const e=v[j];v[j]=Math.min(v[j]+1,v[j-1]+1,d+(a[i-1]!==b[j-1]));d=e}}return v[b.length]};
 let weit=9;for(const f of firmen){const voll=norm(f).replace(/ /g,''),kern=eigen(f).join(''),ziele=[...new Set([voll,kern])].filter(x=>x.length>=5);
  for(const z of ziele)for(let i=0;i<w.length;i++)for(let n=1;n<=4&&i+n<=w.length;n++){const k=w.slice(i,i+n).join('');if(Math.abs(k.length-z.length)>2)continue;const a=abst(k,z);if(a&&(z!==kern||k[0]!==z[0]||a>(z.length>=10?2:1)||(z.length<7&&!/^(bei|beim|von|vom|buero|studio|firma)$/.test(w[i-1]||''))))continue;
   if(a<weit){weit=a;best=f;gleich=false}else if(a===weit&&best!==f)gleich=true}}}
if(best&&!gleich)r.name=best;
else if(!gleich){const m=text.match(/(?<!\p{L})(?:[Bb]eim?|[Vv]on|[Bb]üro)\s+(?:(?:dem|der|den)\s+)?(?:(?:[Bb]üro|[Ff]irma|Architekturbüro|Bauträger)\s+)?((?!Herrn?\b|Frau\b)[A-ZÄÖÜ][\p{L}\d&+-]*(?:\s+(?:und\s+|&\s+|\+\s+)?(?!Herrn?\b|Frau\b)[A-ZÄÖÜ][\p{L}\d&+-]*){0,3})/u);if(m&&!/^(Projekt|Neubau|Angebot|Termin|Gespräch|Büro)$/.test(m[1]))r.name=m[1]}
/* Person und Funktion */
const p=text.match(/(?<!\p{L})(Herrn?|Hr\.|Frau|Fr\.)\s+((?:Dr\.\s+|Prof\.\s+)?[A-ZÄÖÜ][\p{L}-]+)/u);const kl=!p&&text.match(R('(herrn?|frau)\\s+(?!(?:die|der|das|die|hat|ist|war|und|sie|ich|wir)'+en+')(\\p{L}{3,})'));if(kl)r.person=(/^h/i.test(kl[1])?'Herr ':'Frau ')+kl[2][0].toUpperCase()+kl[2].slice(1);if(p)r.person=(/^H/.test(p[1])?'Herr ':'Frau ')+p[2];
const fu=text.match(R('(?:Projektleit|Büroleit|Geschäftsführ|Bauleit|Assistent|Vertriebsleit)\\p{L}*|(?:Inhaber|Architekt)(?:in)?|Sekretariat|Empfang|Chefin|Chef'));if(fu)r.funktion=fu[0];
/* Wie und wann war es */
if(R('Videocall|Videoanruf|Zoom|Teams').test(text))r.art='Videocall';else if(R('telefoniert|am Telefon|(?:habe|hab)\\s[^.]{0,60}angerufen|Telefonat').test(text)&&!R('im Büro|vor Ort|vorbei ?gegangen|(?:war|waren)\\s(?:heute|gestern|bei|beim|im)').test(text))r.art='Telefon';
if(R('vorgestern').test(text))r.datum=iso(tag(-2));else if(R('gestern').test(text))r.datum=iso(tag(-1));
/* Wann melden */
function frist(s){let m;
 if(m=s.match(/(?<!\d)(\d{1,2})\.\s?(\d{1,2})\.(?:\s?(\d{4}|\d{2}(?!\d)))?/)){let j=m[3]?+m[3]+(m[3].length===2?2000:0):heute.getFullYear(),d=new Date(j,m[2]-1,+m[1]);if(d.getMonth()!==m[2]-1)return;if(!m[3]&&d<tag(0))d=new Date(j+1,m[2]-1,+m[1]);return d<tag(0)?null:iso(d)}
 if(m=s.match(R('(\\d{1,2})\\.?\\s+('+MO.join('|')+')(?:\\s+(\\d{4}))?'))){const mo=MO.indexOf(m[2].toLowerCase());let d=new Date(+m[3]||heute.getFullYear(),mo,+m[1]);if(!m[3]&&d<tag(0))d.setFullYear(d.getFullYear()+1);return d<tag(0)?null:iso(d)}
 if(m=s.match(R('in\\s+(?:(?:etwa|circa|ca\\.?|ungefähr|so|rund|den nächsten)\\s+)*([\\p{L}]+|\\d+)(?:(?:\\s*(?:bis|oder|-|–|,)\\s*|\\s+)(?:zu\\s+)?([\\p{L}]+|\\d+))?\\s+(Tag|Tagen|Woche|Wochen|Monat|Monaten)'))){const n=zahl(m[1]);if(n){const e=m[3].toLowerCase();if(e[0]==='m'){const d=new Date(heute.getFullYear(),heute.getMonth()+n,1),l=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(heute.getDate(),l));return werktag(d)}return werktag(tag(n*(e[0]==='w'?7:1)))}}
 if(R('in ein paar Tagen').test(s))return werktag(tag(3));if(R('in ein paar Wochen').test(s))return werktag(tag(21));
 if(R('übermorgen').test(s))return iso(tag(2));
 if(R('morgen').test(s)&&!R('(?:heute|gestern|am|jeden|guten) morgen').test(s))return iso(tag(1));
 const mt=s.match(R('(nächste[nrs]?|kommende[nrs]?|am|bis|ab)\\s+(?:(?:nächsten|kommenden)\\s+)?('+TA.join('|')+')'));if(mt){let n=(TA.indexOf(mt[2].toLowerCase())-heute.getDay()+7)%7||7;return iso(tag(n))}
 if(R('(?:nächste|kommende|nächster|kommender) Woche').test(s))return iso(tag((8-heute.getDay())%7||7));
 if(R('(?:nächsten|kommenden) Monat').test(s))return werktag(new Date(heute.getFullYear(),heute.getMonth()+1,1));
 if(m=s.match(R('(Anfang|Mitte|Ende|im|ab)\\s+('+MO.join('|')+')'))){const mo=MO.indexOf(m[2].toLowerCase());const w=m[1].toLowerCase(),t=w==='mitte'?15:w==='ende'?25:1;let d=new Date(heute.getFullYear(),mo,t);if(d<=tag(0)&&!(mo===heute.getMonth()&&w!=='anfang'))d.setFullYear(d.getFullYear()+1);if(d<=tag(0))return;return werktag(d)}
}
const tun=/meld|ruf|anruf|telefonier|vorbei|nachfrag|nachfass|nachhak|zugeh|schick|termin|treff|zeig|nochmal|noch mal|wieder/i;
const mit=saetze.map(s=>({s,f:frist(s)})).filter(x=>x.f);
const wahl=mit.filter(x=>tun.test(x.s)).pop()||mit.find(x=>/projekt|start|beginn|los/i.test(x.s));if(wahl)r.faellig=wahl.f;
/* Stand */
if(R('kein(?:en)? (?:Bedarf|Interesse)|nicht interessiert|abgesagt|haben abgelehnt').test(text))r.status='abgesagt';
else if(R('niemand(?:en)? (?:da|erreicht|angetroffen)|war keiner da|keiner da|war zu|geschlossen').test(text))r.status='nochmal';
else if(R('(?:haben uns|hat uns|sind) beauftragt|Auftrag (?:erteilt|bekommen|erhalten)|haben den Auftrag').test(text)&&!R('kein(?:en)? Auftrag').test(text))r.status='auftrag';
else if(R('Angebot (?:ist )?(?:raus|geschickt|verschickt|abgegeben)').test(text))r.status='angebot';
else if(R('Gratis-?\\s?Probe|kostenlose Probe|Probebild').test(text)&&!R('kein(?:e)? (?:Gratis|kostenlose|Probe)\\p{L}*').test(text))r.status='probe';
if(r.status==='abgesagt'){r.grund=saetze.find(s=>/bedarf|interess|abgesagt|abgelehnt|weil|schon jemand/i.test(s))||'';if(!(wahl&&tun.test(wahl.s)))delete r.faellig}
/* Projekt, Ergebnis, Fragen */
const istFrage=s=>/\?$|gefragt|wollte[n]? wissen|frage war/i.test(s);
r.projekt=(saetze.find(s=>s!==wahl?.s&&!istFrage(s)&&/projekt(?!leit)|neubau|wohnung|umbau|sanierung|einfamilienh|mehrfamilienh|villa|hotel|bürogebäude|dachausbau|wettbewerb/i.test(s))||saetze.find(s=>!istFrage(s)&&/projekt(?!leit)|neubau|wohnung/i.test(s))||'').replace(/^(?:Es ging um|Es geht um|Das Projekt ist|Sie haben|Projekt:?)\s+/i,'').replace(/^(?:ein(?:e[nmrs]?)?|das|den|die)\s+/i,'').replace(/[.!]$/,'');
r.projekt&&=r.projekt[0].toUpperCase()+r.projekt.slice(1);
r.fragen=saetze.filter(istFrage).join('\n');
r.ergebnis=[...new Set([...(wahl?[wahl.s]:[]),...saetze.filter(s=>!istFrage(s)&&/ergebnis|vereinbart|ausgemacht|bespricht|überleg|begeistert|interessiert|zugesagt|will|möchte|bedarf|abgesagt/i.test(s))])].join(' ');
r.thema=text;
if(wahl||r.status==='nochmal'){const s=wahl?.s||'';r.schritt=r.status==='nochmal'?'Nochmal vorbeigehen':/vorbei|hingehen|treff/i.test(s)?'Nochmal vorbeigehen':/anruf|ruf|telefon/i.test(s)?'Anrufen und nachfragen':r.status==='probe'?'Gratis-Probe persönlich zeigen':/projekt/i.test(s)?'Zum Projekt melden':'Melden und nachfragen'}
/* Kontakt */
const em=text.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/);if(em)r.email=em[0].replace(/\.$/,'');
const te=text.match(/(?<!\d)(?:\+49|0)[\d\s/-]{6,}\d/);if(te)r[/^(?:\+49\s?|0)1[567]/.test(te[0])?'mobil':'telefon']=te[0].trim();
/* Ja zur E-Mail nur bei klarer Aussage, nie bei Frage oder Verneinung */
if(saetze.some(s=>/(?<!\p{L})(?:darf|dürfen|soll|sollen)\s[^.]{0,50}(?:mail|schicken|schreiben)/iu.test(s)&&!/(?<!\p{L})(?:nicht|nichts|nie|kein\p{L}*|gefragt|ob|erst|vielleicht)(?!\p{L})|\?/iu.test(s)))r.mailOk=true;
/* Checkliste: wer entscheidet, Bedarf, bisherige Lösung, was stört, Gelerntes */
const ch=text.match(/(?<!\p{L})((?:Herrn?|Frau)\s+(?:Dr\.\s+)?[A-ZÄÖÜ][\p{L}-]+)\s+entscheidet/u)||text.match(/(?<!\p{L})(?:[Ee]ntscheiden (?:tut|muss)|[Ee]ntscheidet|(?:[Cc]hef(?:in)?|Vorgesetzter?) (?:ist|heißt))\s+((?:Herrn?|Frau)\s+(?:Dr\.\s+)?[A-ZÄÖÜ][\p{L}-]+)/u);if(ch)r.chef=ch[1].replace(/^Herrn/,'Herr');
const satz=(j,n)=>saetze.filter(s=>j.test(s)&&!(n&&n.test(s))).join(' ');
r.stoert=satz(/(?<!\p{L})(?:stört|nervt|ärgert|zu teuer|zu langsam|unzufrieden|dauert[^.]{0,25}zu lange?|dauert[^.]{0,15}lange)(?!\p{L})/iu,/stört (?:sie )?nichts|(?:unser|wir)\s[^.]{0,20}zu teuer/i);
r.bedarf=satz(/(?<!\p{L})(?:brauch(?:t|en)|benötig(?:t|en)|such(?:t|en))(?!\p{L})/iu,/(?<!\p{L})(?:nichts?|kein\p{L}*|wir (?:brauchen|suchen))(?!\p{L})/iu);
r.bisher=satz(/(?<!\p{L})(?:bisher|inhouse|im Haus|externes? Studio|macht?en? (?:sie|die Bilder|das) (?:selbst|selber|intern))(?!\p{L})/iu,/vorbei|bisher (?:noch )?(?:nicht|kein)/i);
r.lehre=satz(/(?<!\p{L})(?:gelernt|aufgefallen|merken wir uns|fürs nächste Mal|(?:kam|kommt|kamen) (?:sehr |richtig )?gut an)(?!\p{L})/iu);
if(R('(?:Grundriss|Pläne|Plan) (?:bekommen|erhalten|mitgenommen|mitgegeben)').test(text))r.plan=true;
const da=team.filter(n=>R(n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).test(text));if(da.length)r.dabei=da;
for(const k in r)if(r[k]===''||r[k]==null)delete r[k];
return r};
