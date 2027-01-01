/* 리드미컬 인터넷 저장소 (Firebase Firestore). 학생 한 명 = students/{코드} 문서 하나
   name·unit·newMax·total 은 선생님만 바꿈 / rec(공부 기록)·at(저장한 때)은 학생 앱이 씀 */
window.RMFB=Object.assign({key:'AIzaSyB30omnRQ5QjzJGKnwmfJ-_QtLL4iyKwsE',project:'readmical-4cf3d',base:'https://firestore.googleapis.com/v1',
 auth:{apiKey:'AIzaSyB30omnRQ5QjzJGKnwmfJ-_QtLL4iyKwsE',authDomain:'readmical-4cf3d.firebaseapp.com',projectId:'readmical-4cf3d',storageBucket:'readmical-4cf3d.firebasestorage.app',messagingSenderId:'605724833844',appId:'1:605724833844:web:a77b6a1310cdcbb31af261'}},window.RMFB||{});
(()=>{const C=window.RMFB,root='projects/'+C.project+'/databases/(default)/documents',enc=v=>typeof v==='number'?{integerValue:String(v)}:{stringValue:String(v)},
 dec=v=>v.stringValue!==undefined?v.stringValue:v.integerValue!==undefined?+v.integerValue:v.timestampValue!==undefined?v.timestampValue:null;
 const fields=o=>{const r={};for(const k in o)r[k]=enc(o[k]);return r},doc=d=>{const r={code:d.name.split('/').pop(),ver:d.updateTime};for(const k in d.fields||{})r[k]=dec(d.fields[k]);return r};
 async function call(path,o={}){let r;const h={};if(o.body)h['Content-Type']='application/json';if(o.token)h.Authorization='Bearer '+o.token;
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),12000);
  try{r=await fetch(C.base+'/'+root+path+(path.includes('?')?'&':'?')+'key='+C.key,{method:o.method||'GET',headers:h,body:o.body?JSON.stringify(o.body):undefined,keepalive:!!o.keep,signal:ac.signal,cache:'no-store'})}
  catch(e){throw{kind:'net'}}finally{clearTimeout(to)}
  const j=await r.json().catch(()=>({}));if(r.ok)return j;
  const s=(j.error&&j.error.status)||'';throw{kind:r.status===404?'none':r.status===403||r.status===401?'deny':s==='FAILED_PRECONDITION'||s==='ABORTED'||r.status===409?'old':r.status===429?'full':'err',status:r.status,s}}
 C.get=code=>call('/students/'+encodeURIComponent(code)).then(doc);
 // 학생 앱이 기록을 올림: 내가 마지막으로 본 뒤에 누가 바꿨으면(ver가 다르면) 거절됨 → 다시 받아 합친 뒤 올림
 C.saveRec=(code,rec,ver,keep)=>call(':commit',{method:'POST',keep,body:{writes:[{update:{name:root+'/students/'+code,fields:{rec:enc(rec)}},updateMask:{fieldPaths:['rec']},updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}],currentDocument:ver?{updateTime:ver}:{exists:true}}]}}).then(j=>j.writeResults[0].updateTime||j.commitTime);
 // 선생님 화면
 C.list=async token=>{const out=[];let p='';do{const j=await call('/students?pageSize=100'+(p?'&pageToken='+encodeURIComponent(p):''),{token});(j.documents||[]).forEach(d=>out.push(doc(d)));p=j.nextPageToken||''}while(p);return out};
 C.add=(token,code,o)=>call('/students?documentId='+code,{method:'POST',token,body:{fields:fields(o)}}).then(doc);
 C.edit=(token,code,o)=>call('/students/'+code+'?'+Object.keys(o).map(k=>'updateMask.fieldPaths='+k).join('&')+'&currentDocument.exists=true',{method:'PATCH',token,body:{fields:fields(o)}}).then(doc);
 C.del=(token,code)=>call('/students/'+code,{method:'DELETE',token});
 // 코드: 헷갈리는 글자(0 O 1 I L U V) 뺀 29글자로 12자리
 const AB='23456789ABCDEFGHJKMNPQRSTWXYZ';
 C.newCode=()=>{let s='';while(s.length<12){const b=crypto.getRandomValues(new Uint8Array(1))[0];if(b<232)s+=AB[b%29]}return s.replace(/(.{4})(?=.)/g,'$1-')};
 C.tidy=t=>{const s=String(t||'').toUpperCase().replace(/[^0-9A-Z]/g,'').slice(0,12);return s.replace(/(.{4})(?=.)/g,'$1-')};
 // 두 기기 기록 합치기: 단어마다 더 나중에 본 쪽, 날짜마다 더 많이 한 쪽
 C.merge=(a,b)=>{if(!a)return b;if(!b)return a;if((b.up||0)>(a.up||0)){const t=a;a=b;b=t}const r=JSON.parse(JSON.stringify(a)),sum=h=>h.n+h.r+h.t;
  for(const k in b.w){const x=r.w[k],y=b.w[k];if(!x||y[3]>x[3]||(y[3]===x[3]&&y[4]>x[4]))r.w[k]=y}
  for(const k in b.hist){const x=r.hist[k],y=b.hist[k];if(!x||sum(y)>sum(x))r.hist[k]=y}
  const x=r.day,y=b.day;if(y&&(!x||y.d>x.d))r.day=y;
  else if(y&&y.d===x.d&&x.ids.join()===y.ids.join()){      // 같은 날 두 기기에서 했으면 끝낸 카드를 더함
   const done=(z,id)=>z.log[id]&&!z.q.some(c=>c.id===id);x.q=x.q.filter(c=>!done(y,c.id));x.log=Object.assign({},y.log,x.log);x.pre=Object.assign({},y.pre,x.pre);x.pass=x.pass||y.pass?1:0;x.lockTo=x.pass?0:Math.max(x.lockTo,y.lockTo);x.fail=x.pass?0:Math.max(x.fail,y.fail);if(x.pass)x.test=null}
  if(window.RMSENT&&(a.sn||b.sn))r.sn=RMSENT.merge(a.sn,b.sn);      // 예문 기록
  return r}})();
/* 학생 앱 쪽: 폰에 먼저 저장하고, 인터넷이 되면 올림 */
window.RMSYNC=(()=>{const C=window.RMFB,ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}},js=t=>{try{return JSON.parse(t)}catch(e){return null}};
 const WAIT=C.wait||15000;let code='',st=null,base=null,ver='',dirty=false,busy=false,to=0,teach=null;
 const keep=()=>{ls.set('rm:rec:'+code,JSON.stringify(st));ls.set('rm:dirty:'+code,dirty?'1':'')};
 const strip=s=>{const r=Object.assign({},s);delete r.name;delete r.unit;delete r.newMax;delete r.total;return JSON.stringify(r)};
 function take(d){ver=d.ver;teach={name:d.name||'',unit:d.unit||0,newMax:d.newMax||8,total:d.total||20};ls.set('rm:t:'+code,JSON.stringify(teach));base=js(d.rec||'')||null}
 async function push(last){if(!code||!dirty||busy)return;busy=true;clearTimeout(to);to=0;
  try{if(!ver){take(await C.get(code));S.onteach&&S.onteach(teach)}      // 인터넷 없이 시작했으면 먼저 받아서 합침
   for(let n=0;n<3;n++){const out=C.merge(st,base),mark=st.up;
    try{ver=await C.saveRec(code,strip(out),ver,last);base=out;if(st.up===mark){dirty=false;keep()}break}
    catch(e){if(e.kind!=='old')throw e;take(await C.get(code));S.onteach&&S.onteach(teach)}}}
  catch(e){S.last=e;if(e.kind==='none')S.ongone&&S.ongone()}
  busy=false;if(dirty)later()}
 const later=()=>{if(!to)to=setTimeout(()=>{to=0;push()},WAIT)};
 const S={last:null,code:()=>code,saved:()=>C.tidy(ls.get('rm:code')),
  // 코드로 열기 → {state} 또는 오류 {kind}. 인터넷이 안 돼도 이 폰에 기록이 있으면 그걸로 염
  async open(c){c=C.tidy(c);const l=js(ls.get('rm:rec:'+c)),t=js(ls.get('rm:t:'+c));code=c;base=null;ver='';dirty=!!ls.get('rm:dirty:'+c);st=l;
   try{take(await C.get(c))}catch(e){if(e.kind==='none'){code='';throw e}if(!t){code='';throw e}teach=t}
   st=Object.assign(C.merge(l,base)||{},teach);ls.set('rm:code',c);keep();return st},
  save(s){st=Object.assign({},s,{sn:st&&st.sn});dirty=true;keep();later()},      // 단어 기록이 바뀜
  saveSn(sn){st=Object.assign({},st,{sn:JSON.parse(JSON.stringify(sn)),up:Date.now()});dirty=true;keep();later()},      // 예문 기록이 바뀜

  flush(){push(true)},
  async refresh(){if(!code||busy)return;try{const d=await C.get(code);if(d.ver===ver)return;take(d);S.onteach&&S.onteach(teach)}catch(e){if(e.kind==='none'&&S.ongone)S.ongone()}},
  forget(){ls.del('rm:code');code=''},onteach:null,ongone:null};
 return S})();
