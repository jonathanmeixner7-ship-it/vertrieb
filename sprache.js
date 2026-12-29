/* Aufnahme im Gerät. Apple sperrt die eingebaute Spracherkennung für Apps auf dem Home-Bildschirm,
   deshalb nehmen wir selbst auf; der Server macht daraus Text. Eine Aufnahme bleibt auf dem Gerät,
   bis der Text wirklich da ist. */
window.Sprache=(()=>{
const HOECHSTENS=300; // Sekunden
let lauf=null;
/* kleine Ablage für die letzte Aufnahme */
const lager=(art,f)=>new Promise((ja,nein)=>{const o=indexedDB.open('ff-sprache',1);o.onupgradeneeded=()=>o.result.createObjectStore('a');o.onerror=()=>nein(o.error);
 o.onsuccess=()=>{const db=o.result,t=db.transaction('a',art),r=f(t.objectStore('a'));t.oncomplete=()=>{db.close();ja(r?.result)};t.onerror=t.onabort=()=>{db.close();nein(t.error)}}});
const sichere=a=>lager('readwrite',s=>s.put(a,'letzte')).catch(()=>{});
const letzte=()=>lager('readonly',s=>s.get('letzte')).catch(()=>null);
const verwirf=()=>lager('readwrite',s=>s.delete('letzte')).catch(()=>{});
const kann=()=>!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
const apfel=/iPhone|iPad|Macintosh/.test(navigator.userAgent)&&!/Chrome/.test(navigator.userAgent);
const formate=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'];

/* liefert {daten:ArrayBuffer,typ,sekunden,leise}; wirft 'verboten' | 'kein mikro' | 'geht nicht' */
async function nimmAuf({anzeige=()=>{},laeuft=()=>{}}={}){
 if(lauf)throw Error('läuft schon');
 if(!kann())throw Error('geht nicht');
 const L=lauf={halt:false};let strom,ton,wach,takt,rec;
 const weg=()=>document.visibilityState==='hidden'&&stopp();
 try{
  /* Ton-Anzeige noch im Fingertipp anlegen, sonst bleibt sie am iPhone stumm */
  try{ton=new(window.AudioContext||window.webkitAudioContext)();ton.resume?.()?.catch?.(()=>{})}catch{}
  try{strom=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}
  catch(x){throw Error(['NotAllowedError','SecurityError'].includes(x.name)?'verboten':x.name==='NotFoundError'?'kein mikro':'geht nicht')}
  if(L.halt)throw Error('abgebrochen');
  const typ=(apfel?formate:[...formate.slice(1),formate[0]]).find(t=>MediaRecorder.isTypeSupported?.(t));
  rec=new MediaRecorder(strom,{...(typ?{mimeType:typ}:{}),audioBitsPerSecond:48000});
  const stuecke=[],ab=Date.now();let laut=0,gemessen=false,puffer,mess;
  try{if(ton){mess=ton.createAnalyser();mess.fftSize=1024;ton.createMediaStreamSource(strom).connect(mess);puffer=new Uint8Array(mess.fftSize)}}catch{mess=null}
  const ende=new Promise((ja,nein)=>{rec.ondataavailable=e=>e.data?.size&&stuecke.push(e.data);rec.onstop=ja;rec.onerror=()=>stuecke.length?ja():nein(Error('geht nicht'))});
  L.rec=rec;rec.start(1000);
  strom.getAudioTracks()[0].onended=()=>stopp(); // z. B. Anruf kommt rein
  document.addEventListener('visibilitychange',weg);
  navigator.wakeLock?.request('screen').then(w=>{wach=w;if(lauf!==L)w.release()}).catch(()=>{});
  laeuft();
  takt=setInterval(()=>{let p=0;
   if(mess&&ton.state==='running'){mess.getByteTimeDomainData(puffer);for(const v of puffer)p=Math.max(p,Math.abs(v-128)/128);gemessen=true;laut=Math.max(laut,p)}
   const s=(Date.now()-ab)/1000;anzeige(s,Math.min(1,p*2.5),HOECHSTENS);if(s>=HOECHSTENS)stopp()},100);
  await ende;
  const sekunden=(Date.now()-ab)/1000,blob=new Blob(stuecke,{type:rec.mimeType||typ||'audio/mp4'});
  return{daten:await blob.arrayBuffer(),typ:blob.type,sekunden,leise:gemessen&&laut<.02}
 }finally{
  clearInterval(takt);document.removeEventListener('visibilitychange',weg);strom?.getTracks().forEach(t=>{t.onended=null;t.stop()});
  ton?.close?.().catch?.(()=>{});wach?.release?.().catch?.(()=>{});if(lauf===L)lauf=null}
}
function stopp(){const L=lauf;if(!L)return;L.halt=true;try{if(L.rec&&L.rec.state!=='inactive')L.rec.stop()}catch{}}
return{kann,nimmAuf,stopp,sichere,letzte,verwirf,aktiv:()=>!!lauf}
})();
