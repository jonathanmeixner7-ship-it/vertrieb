/* Anmeldung, Daten und Offline-Speicher. Jeder Eintrag landet zuerst auf dem Gerät
   und geht dann zum Server. Ohne Empfang wartet er im Ausgang. */
window.Daten=(()=>{
const C=window.FF,L=localStorage;
const lade=(k,s)=>{try{return JSON.parse(L.getItem(k))??s}catch{return s}},leg=(k,v)=>L.setItem(k,JSON.stringify(v));
const SI='ff-sitzung',DA='ff-daten',AU='ff-ausgang',TE='ff-team';
let hoerer=()=>{},laeuft=null,nochmal=false,erneuert=null,problem='';
const ausgang=()=>lade(AU,[]);
const sitzung=()=>lade(SI,null);
class Fehler extends Error{constructor(s,t){super(t);this.status=s}}
async function hol(pfad,{method='GET',body,token,headers={}}={}){
 const r=await fetch(C.url+pfad,{method,signal:AbortSignal.timeout?.(15000),cache:'no-store',headers:{apikey:C.key,...(token?{authorization:'Bearer '+token}:{}),...(body?{'content-type':'application/json'}:{}),...headers},body:body&&JSON.stringify(body)});
 const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch{}
 if(!r.ok)throw new Fehler(r.status,j?.msg||j?.message||j?.error_description||t);return j}
const merkSitzung=j=>{const s={token:j.access_token,neu:j.refresh_token,bis:Date.now()+j.expires_in*1000,id:j.user.id};leg(SI,s);return s};
async function token(){
 const s=sitzung();if(!s)throw new Fehler(401,'abgemeldet');
 if(s.bis-60000>Date.now())return s.token;
 erneuert??=(async()=>{try{return merkSitzung(await hol('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:s.neu}})).token}
  catch(x){const j=sitzung();if(j&&j.neu!==s.neu)return j.token;
   if([400,401,403].includes(x.status)){L.removeItem(SI);x.status=401}throw x}
  finally{erneuert=null}})();
 return erneuert}
const ruf=async(p,o={})=>hol(p,{...o,token:await token()});
async function alles(){let a=[];for(let i=0;;i+=1000){const r=await ruf(`/rest/v1/eintraege?select=id,art,daten&geloescht=is.false&order=id&limit=1000&offset=${i}`);a=a.concat(r);if(r.length<1000)return a}}
const drauf=(l,o)=>{const i=l.findIndex(x=>x.id===o.id);if(o.weg){if(i>=0)l.splice(i,1)}else if(i>=0)l[i]={...l[i],daten:{...l[i].daten,...o.daten}};else l.push({id:o.id,art:o.art,daten:o.daten})};
const stand=()=>{const l=lade(DA,[]);for(const o of ausgang())drauf(l,o);return l};
const melde=()=>hoerer(stand());
function abgleich(){
 if(laeuft){nochmal=true;return laeuft}
 return laeuft=(async()=>{try{do{nochmal=false;
   for(let o;o=ausgang()[0];){
    await ruf('/rest/v1/rpc/speichern',{method:'POST',body:{p_id:o.id,p_art:o.art,p_daten:o.daten,p_loeschen:!!o.weg}});
    const l=lade(DA,[]);drauf(l,o);leg(DA,l);leg(AU,ausgang().filter(x=>x.k!==o.k))}
   leg(TE,await ruf('/rest/v1/mitglieder?select=id,name,aktiv&order=name'));
   const neu=await alles();leg(DA,neu);problem=''}while(nochmal);
  }catch(x){problem=x.status===401?'login':x.status?'server':'netz'}
  finally{laeuft=null;melde()}})()}
function schreib(art,id,daten,weg){
 const k=crypto.randomUUID();leg(AU,[...ausgang(),{k,art,id,daten,weg}]);melde();abgleich();}
const neuId=()=>crypto.randomUUID();
return{
 sitzung,abgleich,ausgang,
 problem:()=>problem,
 ich:()=>sitzung()?.id||null,
 team:()=>lade(TE,[]),
 name:id=>lade(TE,[]).find(m=>m.id===id)?.name||'',
 hoere(f){hoerer=f;melde();abgleich()},
 async anmelden(email,password){const s=merkSitzung(await hol('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}}));
  if(L.getItem('ff-wer')&&L.getItem('ff-wer')!==s.id){L.removeItem(DA);L.removeItem('ff-vertrieb-entwurf')}L.setItem('ff-wer',s.id)},
 async neu(name,email,password,teamcode){const j=await hol('/auth/v1/signup',{method:'POST',body:{email,password,data:{name,teamcode}}});if(!j.access_token)throw new Fehler(0,'bestaetigen');merkSitzung(j);L.setItem('ff-wer',j.user.id)},
 async abmelden(){try{await ruf('/auth/v1/logout?scope=local',{method:'POST'})}catch{}for(const k of[SI,DA,TE,'ff-vertrieb-entwurf'])L.removeItem(k)},
 /* gleiche Befehle wie in der ersten Fassung */
 db:{doc(p){const[a,id]=p.split('/');return{id,async update(d){schreib(a,id,d)},async set(d){schreib(a,id,d)},async delete(){schreib(a,id,{},true)}}},
  collection(a){return{doc:()=>window.Daten.db.doc(a+'/'+neuId()),async add(d){schreib(a,neuId(),d)}}}},
 /* Mitteilungen */
 async pushAn(){
  if(!('PushManager'in window)||!('serviceWorker'in navigator))throw Error('geht nicht');
  if(await Notification.requestPermission()!=='granted')throw Error('verboten');
  const{key}=await hol('/functions/v1/erinnern'),reg=await navigator.serviceWorker.ready;
  const b=Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const s=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b}),j=s.toJSON();
  await ruf('/rest/v1/rpc/push_an',{method:'POST',body:{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth}});
  L.setItem('ff-push',sitzung().id);return(await ruf('/functions/v1/erinnern',{method:'POST',body:{}})).gesendet},
 async pushAus(){try{const reg=await navigator.serviceWorker?.getRegistration(),s=await reg?.pushManager?.getSubscription();if(s){await ruf('/rest/v1/rpc/push_aus',{method:'POST',body:{p_endpoint:s.endpoint}}).catch(()=>{});await s.unsubscribe()}}finally{L.removeItem('ff-push')}},
 pushLaeuft:()=>L.getItem('ff-push')===sitzung()?.id&&window.Notification?.permission==='granted'
}})();
