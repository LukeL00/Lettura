/* Natural voices that run on the device: Piper (MIT) voices through ONNX Runtime and eSpeak NG phonemes.
   Everything is downloaded once, kept in the "lettura-voice" database, and works offline afterwards. */
const HF='https://huggingface.co/rhasspy/piper-voices/resolve/main/';
const ORT='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/';
const PIP='https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize';
const STORE='lettura-voice';
/* IndexedDB, not the Cache API: other apps on the same github.io address clear caches they don't know */
let dbp=null;const db=()=>dbp||(dbp=new Promise(res=>{const q=indexedDB.open(STORE,1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)}));
const ask=(d,mode,f)=>new Promise((res,rej)=>{const t=d.transaction('f',mode),q=f(t.objectStore('f'));t.oncomplete=()=>res(q&&q.result);t.onerror=t.onabort=()=>rej(t.error)});
async function get(url,onp){
  const d=await db(),hit=d&&await ask(d,'readonly',o=>o.get(url)).catch(()=>null);if(hit)return hit.arrayBuffer();
  const r=await fetch(url);if(!r.ok)throw new Error('download '+r.status);
  const total=+r.headers.get('content-length')||0,rd=r.body.getReader(),parts=[];let n=0;
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;if(onp)onp(n,total)}
  if(total&&n<total&&!r.headers.get('content-encoding'))throw new Error('download cut short');
  const b=new Blob(parts);if(d)try{await ask(d,'readwrite',o=>o.put(b,url))}catch(e){}
  return b.arrayBuffer()}
let pw,pd,cur=null,booted=false;
async function boot(){if(booted)return;importScripts(ORT+'ort.wasm.min.js',PIP+'.js');ort.env.wasm.numThreads=1;const f='ort-wasm-simd.wasm';ort.env.wasm.wasmPaths={[f]:URL.createObjectURL(new Blob([await get(ORT+f)],{type:'application/wasm'}))};booted=true}
async function load(v,id){
  await boot();if(cur&&cur.path===v.path)return cur;
  const u=HF+encodeURI(v.path);let a=0,t=0;const p=(n,m)=>{a=n;t=m;postMessage({id,progress:n,total:m})};
  if(!pw){pw=await get(PIP+'.wasm');pd=await get(PIP+'.data')}
  const cfg=JSON.parse(new TextDecoder().decode(await get(u+'.json')));const model=await get(u,p);
  if(cur&&cur.s.release)try{await cur.s.release()}catch(e){}
  cur={path:v.path,cfg,s:await ort.InferenceSession.create(model,{executionProviders:['wasm']})};return cur}
async function phonemes(text,voice){let out=[];
  const m=await createPiperPhonemize({print:l=>{try{out.push(...JSON.parse(l).phoneme_ids)}catch(e){}},printErr:()=>{},wasmBinary:pw,getPreloadedPackage:()=>pd.slice(0),locateFile:f=>f});
  try{m.callMain(['-l',voice,'--input',JSON.stringify([{text}]),'--espeak_data','/espeak-ng-data'])}catch(e){if(!out.length)throw e}
  return out}
function wav(f,rate){let pk=.01;for(const x of f)pk=Math.max(pk,Math.abs(x));const g=Math.min(4,.9/pk),b=new ArrayBuffer(44+f.length*2),d=new DataView(b),s=(o,t)=>[...t].forEach((c,i)=>d.setUint8(o+i,c.charCodeAt(0)));
  s(0,'RIFF');d.setUint32(4,36+f.length*2,true);s(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,rate,true);d.setUint32(28,rate*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);s(36,'data');d.setUint32(40,f.length*2,true);
  for(let i=0;i<f.length;i++)d.setInt16(44+i*2,Math.max(-1,Math.min(1,f[i]*g))*32767,true);return b}
async function say(v,text,id){const c=await load(v,id),ids=await phonemes(text,c.cfg.espeak.voice),k=c.cfg.inference;
  const feed={input:new ort.Tensor('int64',BigInt64Array.from(ids,BigInt),[1,ids.length]),input_lengths:new ort.Tensor('int64',BigInt64Array.from([BigInt(ids.length)]),[1]),scales:new ort.Tensor('float32',Float32Array.from([k.noise_scale,k.length_scale,k.noise_w]),[3])};
  if(Object.keys(c.cfg.speaker_id_map||{}).length)feed.sid=new ort.Tensor('int64',BigInt64Array.from([BigInt(v.sid||0)]),[1]);
  const r=await c.s.run(feed);return wav(r.output.data,c.cfg.audio.sample_rate)}
let q=Promise.resolve();
onmessage=e=>{const{id,op,voice,text}=e.data;q=q.then(async()=>{try{
  if(op==='drop'){const d=await db();if(d)await ask(d,'readwrite',o=>{const u=HF+encodeURI(voice.path);o.delete(u+'.json');return o.delete(u)});if(cur&&cur.path===voice.path)cur=null;
    /* last voice gone: the speech engine files aren't needed either. The page restarts this worker afterwards */
    if(d){const left=await ask(d,'readonly',o=>o.getAllKeys());if(!left.some(k=>String(k).endsWith('.onnx')))await ask(d,'readwrite',o=>o.clear())}postMessage({id,ok:1})}
  else if(op==='list'){const d=await db();postMessage({id,keys:d?await ask(d,'readonly',o=>o.getAllKeys()):[]})}
  else if(op==='load'){await load(voice,id);postMessage({id,ok:1})}
  else{const b=await say(voice,text,id);postMessage({id,wav:b},[b])}
 }catch(err){postMessage({id,err:String(err&&err.message||err)})}})};
