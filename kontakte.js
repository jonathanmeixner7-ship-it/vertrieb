/* Elektronische Visitenkarten: schreiben und lesen (.vcf), dazu eine Liste für Outlook (.csv).
   Auf die Karte kommen nur Kontaktdaten, nie Notizen, Persönliches oder der Stand. */
window.Karten=(()=>{
const TITEL=/^(?:(?:herrn?|frau|hr\.|fr\.|dr\.(?:-ing\.)?|prof\.|dipl\.-?\s?ing\.?(?:\s?\(fh\))?|dipl\.)\s+)+/i;
/* „Frau Dr. Anna Berger“ -> Anrede, Titel, Vorname, Nachname */
const teile=n=>{n=String(n||'').replace(/\s+/g,' ').trim();const v=(n.match(TITEL)||[''])[0].trim(),w=n.slice(v.length).trim().split(' ').filter(Boolean),a=/herr|hr\./i.test(v)?'Herr':/frau|fr\./i.test(v)?'Frau':'';
 let i=w.length-1;while(i>1&&/^(von|van|de|der|den|zu|zur|vom)$/i.test(w[i-1]))i--;if(i===1&&/^(von|van|de|zu|zur|vom)$/i.test(w[0]))i=0;
 return{anrede:a,titel:v.replace(/^(?:herrn?|frau|hr\.|fr\.)\s*/i,''),vor:w.slice(0,Math.max(i,0)).join(' '),nach:w.slice(Math.max(i,0)).join(' ')}};
/* Gleiche Person? „Frau Berger“ und „Anna Berger“ ja, „Herr Berger“ und „Frau Berger“ nein */
const gleich=(a,b)=>{const x=teile(a),y=teile(b),k=s=>s.toLowerCase();
 return !!x.nach&&k(x.nach)===k(y.nach)&&!(x.anrede&&y.anrede&&x.anrede!==y.anrede)&&!(x.vor&&y.vor&&k(x.vor)!==k(y.vor))};
const anschrift=s=>{const z=[...String(s||'').matchAll(/\(([^)]*)\)/g)].map(m=>m[1]).join(', '),t=String(s||'').replace(/\s*\([^)]*\)/g,'').split(',').map(x=>x.trim()).filter(Boolean),i=t.findIndex((x,i)=>i&&/^(?:D-?)?\d{5}\b/.test(x)),o=i>0?t[i]:t.length>1?t[t.length-1]:'',p=o.match(/^(?:D-?)?(\d{5})\s*(.*)$/);
 return{strasse:t.filter(x=>x!==o).join(', '),plz:p?.[1]||'',ort:p?p[2]:o,zusatz:z}};
const nummer=s=>{let n=String(s||'').replace(/\(0\)/,'').replace(/[^\d+]/g,'');if(/^00/.test(n))n='+'+n.slice(2);else if(/^0/.test(n))n='+49'+n.slice(1);return n};
const istHandy=s=>/^\+491[567]/.test(nummer(s));
const seite=s=>s?(/^https?:\/\//i.test(s)?s:'https://'+s):'';
const sauber=s=>String(s??'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([,;])/g,'\\$1');
/* Zeilen höchstens 75 Bytes lang, Umlaute werden nicht zerschnitten */
const falte=z=>{const e=new TextEncoder();let r='',n=0;for(const c of z){const l=e.encode(c).length;if(n+l>74){r+='\r\n ';n=1}r+=c;n+=l}return r};
/* k: id,name,funktion,telefon,mobil,email,firma,zentrale,bueroMail,web,adresse */
function schreibe(k){
 const t=teile(k.name),a=anschrift(k.adresse),z=[],u=(n,w)=>z.push(n+(/[^\x00-\x7f]/.test(w)?';CHARSET=UTF-8':'')+':'+w); // der Zusatz hilft Outlook bei ä, ö, ü
 z.push('BEGIN:VCARD','VERSION:3.0');
 u('N',k.name?[t.nach,t.vor,'',[t.anrede,t.titel].filter(Boolean).join(' '),''].map(sauber).join(';'):';;;;');
 u('FN',sauber(k.name?(t.vor?[t.titel,t.vor,t.nach].filter(Boolean).join(' '):k.name):k.firma));
 if(k.firma)u('ORG',sauber(k.firma));if(!k.name)z.push('X-ABShowAs:COMPANY');
 if(k.funktion)u('TITLE',sauber(k.funktion));
 if(k.mobil)z.push('TEL;TYPE=CELL,VOICE:'+nummer(k.mobil));
 if(k.telefon)z.push(`TEL;TYPE=${istHandy(k.telefon)?'CELL':'WORK'},VOICE:`+nummer(k.telefon));
 if(k.zentrale&&nummer(k.zentrale)!==nummer(k.telefon))z.push(`TEL;TYPE=WORK,VOICE${k.telefon||!k.name?'':',PREF'}:`+nummer(k.zentrale));
 if(k.email)u('EMAIL;TYPE=INTERNET,WORK',k.email.trim());
 if(k.bueroMail&&k.bueroMail.toLowerCase()!==(k.email||'').toLowerCase())u('EMAIL;TYPE=INTERNET,WORK',k.bueroMail.trim());
 if(a.strasse||a.ort)u('ADR;TYPE=WORK',['',a.zusatz,a.strasse,a.ort,'',a.plz,'Deutschland'].map(sauber).join(';'));
 if(k.web)u('URL;TYPE=WORK',seite(k.web));
 z.push('CATEGORIES:Frame + Form','UID:ff-'+k.id+(k.haupt?'-'+encodeURIComponent(t.nach.toLowerCase()).replace(/%/g,''):''),'END:VCARD');
 return z.map(falte).join('\r\n')+'\r\n'}
/* Versteht Karten von iPhone, Mac, Outlook, Google (Version 2.1, 3.0 und 4.0) */
function lies(text){
 text=text.replace(/^\ufeff/,'').replace(/\r\n?/g,'\n').replace(/\n[ \t]/g,'');
 const aus=[];
 for(const[,b]of text.matchAll(/BEGIN:VCARD\n([\s\S]*?)\nEND:VCARD/gi)){
  const k={},tel=[],zl=[];for(const z of b.split('\n')){const l=zl[zl.length-1];if(l&&/QUOTED-PRINTABLE/i.test(l.split(':')[0])&&l.endsWith('='))zl[zl.length-1]=l.slice(0,-1)+z;else zl.push(z)}
  const roh=s=>s.split(/(?<!\\);/).map(x=>x.replace(/\\n/gi,'\n').replace(/\\([,;\\:])/g,'$1').trim());
  let fn='',n=[];
  for(const z of zl){const i=z.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/);if(i<0)continue;const[kopf,...par]=z.slice(0,i).replace(/^[\w-]+\./,'').split(';'),p=par.join(';').toUpperCase();let w=z.slice(i+1);
   if(/QUOTED-PRINTABLE/.test(p)){const by=[];for(let j=0;j<w.length;j++){const h=w.slice(j,j+3).match(/^=([\dA-F]{2})$/i);if(h){by.push(parseInt(h[1],16));j+=2}else by.push(...new TextEncoder().encode(w[j]))}w=dekodiere(Uint8Array.from(by)).replace(/\r/g,'')}
   const t=roh(w),e=t.join('; ').replace(/(; )+$/,'');
   switch(kopf.toUpperCase()){
    case'FN':fn=e;break;case'N':n=t;break;case'ORG':k.firma=t[0];break;case'TITLE':case'ROLE':k.funktion||=e;break;
    case'EMAIL':if(!k.email||/PREF/.test(p))k.email=e.replace(/^mailto:/i,'');break;
    case'TEL':if(!/FAX|PAGER/.test(p))tel.push([e.replace(/^tel:/i,''),p]);break;
    case'ADR':if(!k.adresse||/WORK/.test(p)){const o=[t[5],t[3]].filter(Boolean).join(' ');k.adresse=[t[2]?.replace(/\n/g,', '),o].filter(Boolean).join(', ')+(t[1]?` (${t[1]})`:'')}break;
    case'URL':k.web||=e;break;}}
  const m=tel.find(([w,p])=>/CELL|IPHONE/.test(p)||istHandy(w)),f=tel.filter(x=>x!==m).sort((a,b)=>/WORK/.test(b[1])-/WORK/.test(a[1]))[0];
  if(m)k.mobil=m[0];if(f)k.telefon=f[0];
  k.name=[n[1],n[2],n[0]].some(Boolean)?[!n[1]&&/^(Herr|Frau)\b/i.test(n[3]||'')?n[3]:/Dr|Prof/.test(n[3]||'')?n[3]:'',n[1],n[2],n[0]].filter(Boolean).join(' '):fn&&fn!==k.firma?fn:'';
  if(k.name&&k.name===k.firma)k.name='';
  if(k.name||k.firma)aus.push(k)}
 return aus}
const dekodiere=b=>{const u=new Uint8Array(b);if(u[0]===255&&u[1]===254)return new TextDecoder('utf-16le').decode(u);try{return new TextDecoder('utf-8',{fatal:true}).decode(u)}catch{return new TextDecoder('windows-1252').decode(u)}};
/* Outlook nimmt aus einer Sammel-VCF nur den ersten Kontakt, darum diese Liste */
function outlook(l){
 const q=v=>'"'+String(v??'').replace(/^[=@]+/,'').replace(/\s*\n\s*/g,', ').replace(/"/g,'""')+'"';
 const r=[['Title','First Name','Last Name','Company','Job Title','Business Street','Business City','Business Postal Code','Business Country/Region','Business Phone','Business Phone 2','Mobile Phone','E-mail Address','E-mail 2 Address','Web Page','Categories']];
 for(const k of l){const t=teile(k.name),a=anschrift(k.adresse),h=!k.mobil&&istHandy(k.telefon),fest=h?'':nummer(k.telefon),z=nummer(k.zentrale);
  r.push([[t.anrede,t.titel].filter(Boolean).join(' '),t.vor,t.nach,k.firma,k.funktion,[a.strasse,a.zusatz].filter(Boolean).join(', '),a.ort,a.plz,a.ort?'Deutschland':'',fest||z,fest&&z!==fest?z:'',nummer(h?k.telefon:k.mobil),k.email||k.bueroMail,k.email&&k.bueroMail!==k.email?k.bueroMail:'',seite(k.web),'Frame + Form'])}
 return '\ufeff'+r.map(x=>x.map(q).join(',')).join('\r\n')+'\r\n'}
return{teile,gleich,anschrift,nummer,istHandy,seite,schreibe,lies,dekodiere,outlook}})();
