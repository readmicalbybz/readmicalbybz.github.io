/* 리드미컬 학생 기록 (단어). 화면과 저장소 사이에 있는 조각 — 화면은 이 함수들만 부르고, 어디에 저장하는지는 모름
   RMREC.make({words, state, now, onChange}) → r
     r.today()            오늘 할 것 {ids, L, R, bat, test, lockTo, fail} (날짜가 바뀌었으면 새로 뽑음)
     r.queue()            REVIEW에 남은 카드 [{id,d}]   d 0 = 영어 앞, 1 = 뜻 앞
     r.mark(id,g)         카드 채점 g: 'k' 알았어요 / 'h' 헷갈렸어요 / 'n' 몰랐어요. 처음 누른 답으로 다음 날짜를 정함
     r.testSave(s)        보다 만 시험 저장(null이면 지움)
     r.testEnd({right,total,wrong:[{en..}]}, ids)   시험 끝. 틀린 단어는 '몰랐어요'였던 것으로 다시 계산
     r.setUnit(i) r.set({newMax,total})             선생님이 정하는 것
   저장되는 모양(state)은 맨 아래 empty() */
(function(root){
/* ── 다음 복습 날짜: FSRS-5 기본값, 90% 기억할 때 다시 보기 (쟁귀지와 같은 방식) ── */
const w=[.40255,1.18385,3.173,15.69105,7.1949,.5345,1.4604,.0046,1.54575,.1192,1.01925,1.9395,.11,.29605,2.2698,.2315,2.9898,.51655,.6621];
const F=19/81,cl=(x,a,b)=>Math.min(b,Math.max(a,x)),R=(t,S)=>Math.pow(1+F*t/S,-.5),D0=g=>cl(w[4]-Math.exp(w[5]*(g-1))+1,1,10);
const G={k:3,h:2,n:1};
// 단어 하나 = [기억 세기(일), 어려움, 다음 날짜, 마지막 날짜, 본 횟수, 까먹은 횟수, 시험에서 틀린 횟수]. 날짜는 1970-01-01부터 센 날 수
function next(c,g,day){
 let S,D,rep=c?c[4]:0,lap=c?c[5]:0;const tw=c?c[6]||0:0;
 if(!c){S=w[g-1];D=D0(g)}
 else{const r=R(Math.max(0,day-c[3]),c[0]);D=c[1];
  S=g===1?Math.min(c[0],w[11]*Math.pow(D,-w[12])*(Math.pow(c[0]+1,w[13])-1)*Math.exp(w[14]*(1-r))):c[0]*(1+Math.exp(w[8])*(11-D)*Math.pow(c[0],-w[9])*(Math.exp(w[10]*(1-r))-1)*(g===2?w[15]:1));
  D=cl(w[7]*D0(4)+(1-w[7])*(D-w[6]*(g-3)*(10-D)/9),1,10);if(g===1)lap++}
 S=cl(S,.1,36500);const iv=g===1?1:Math.max(1,Math.round(S));
 return[+S.toFixed(3),+D.toFixed(3),day+iv,day,rep+1,lap,tw]}
const dayOf=ms=>{const d=new Date(ms);return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};      // 하루는 자정(0시)에 바뀜
const ymd=n=>new Date(n*864e5).toISOString().slice(0,10);
const GAP=3;
function empty(){return{v:1,name:'',unit:0,newMax:8,total:20,      // unit: 지금 배우는 단원(순서 번호) / newMax: 하루 새 단어 / total: 하루 단어 합계
 w:{},day:null,hist:{},up:0}}
function make(o){
 const W={},list=o.words.w.map(a=>W[a[0]]={id:a[0],en:a[1],ko:a[2],back:a[3]||a[2],pos:a[4],unit:a[5],ipa:a[6]}),st=Object.assign(empty(),o.state||{}),now=o.now||(()=>Date.now());
 const ch=()=>{st.up=now();o.onChange&&o.onChange(st)};
 function pick(d){
  // ① 복습할 때가 된 단어: 까먹기 쉬운 것부터 ② 남는 자리에 새 단어: 지금 배우는 단원 먼저, 그다음 앞 단원 차례로
  const used=new Set(),one=k=>{const e=W[k].en.toLowerCase();if(used.has(e))return false;used.add(e);return true};      // 하루에 같은 철자(뜻만 다른 것)는 하나만
  const due=Object.keys(st.w).filter(k=>W[k]&&W[k].unit<=st.unit&&st.w[k][2]<=d).sort((a,b)=>R(d-st.w[a][3],st.w[a][0])-R(d-st.w[b][3],st.w[b][0])).filter(one).slice(0,st.total);
  const fresh=list.filter(x=>x.unit<=st.unit&&!st.w[x.id]),cur=fresh.filter(x=>x.unit===st.unit),old=fresh.filter(x=>x.unit<st.unit);
  due.forEach((k,i)=>{if(!i)used.clear();used.add(W[k].en.toLowerCase())});if(!due.length)used.clear();
  const nw=[...cur,...old].map(x=>x.id).filter(one).slice(0,Math.max(0,Math.min(st.newMax,st.total-due.length)));
  const ids=[];const a=due.slice(),b=nw.slice();while(a.length||b.length){const q=a.length/(a.length+b.length);ids.push(ids.length%2===0&&a.length&&q>=.34||!b.length?a.shift():b.shift())}      // 복습과 새 단어를 섞음
  return ids}
 function roll(){const d=dayOf(now());
  if(st.day&&st.day.d===d){return st.day}
  if(st.day&&st.day.d>d&&st.day.d-d<2)return st.day;      // 시계가 잠깐 뒤로 간 폰
  const ids=pick(d);
  st.day={d,ids,q:ids.map((id,i)=>({id,d:((st.w[id]?st.w[id][4]:0)+hash(id))%2})),dir:{},log:{},pre:{},test:null,fail:0,lockTo:0,pass:ids.length?0:1};
  st.day.q.forEach(c=>st.day.dir[c.id]=c.d);ch();return st.day}
 const cur=()=>st.day||roll(),hash=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
 const H=()=>{const k=ymd(cur().d);return st.hist[k]||(st.hist[k]={n:0,r:0,k:0,h:0,x:0,t:0,f:0,ok:0,bad:[]})};      // 하루 요약: 새 단어·복습 수, 첫 답(알았/헷갈/몰랐), 시험 본 횟수·떨어진 횟수·통과, 시험에서 틀린 단어
 const r={state:st,word:id=>W[id],
  isNewDay(){return !st.day||st.day.d<dayOf(now())},
  today(keep){const y=keep?cur():roll(),n=y.ids.length,ok=n-new Set(y.q.map(c=>c.id)).size,known=list.filter(x=>x.unit<=st.unit),seen=known.filter(x=>st.w[x.id]).length;
   return{ids:y.ids,done:ok,L:n?Math.round(ok/n*100):100,R:y.pass?100:y.test?Math.min(99,Math.round(y.test.res.length/n*100)):0,bat:known.length?Math.round(seen/known.length*100):0,test:y.test,fail:y.fail,lockTo:y.lockTo,empty:!n}},
  queue(){return cur().q},dir(id){return cur().dir[id]},
  mark(id,g){const y=cur(),i=y.q.findIndex(c=>c.id===id);if(i<0)return;const c=y.q.splice(i,1)[0],l=y.log[id],h=H();
   if(!l){y.pre[id]=st.w[id]||null;y.log[id]=[g,1];st.w[id]=next(st.w[id],G[g],y.d);h[y.pre[id]?'r':'n']++;h[g==='n'?'x':g]++}else l[1]++;
   if(g!=='k')y.q.splice(g==='n'?Math.min(GAP,y.q.length):y.q.length,0,{id,d:c.d?0:1});ch()},
  testSave(s){cur().test=s;ch()},
  testEnd(res,lockMs){const y=cur(),h=H();y.test=null;h.t++;
   res.wrong.forEach(b=>{const id=b.id;if(!W[id])return;const p=y.pre[id]||null,c=next(p,1,y.d);c[6]=((p&&p[6])||0)+1;if(!h.bad.includes(id)){h.bad.push(id);st.w[id]=c}});
   if(res.wrong.length){y.fail++;h.f++;y.lockTo=now()+lockMs(y.fail)}else{y.pass=1;y.fail=0;y.lockTo=0;h.ok=1}ch()},
  redo(){const y=cur();if(!y.q.length){y.q=y.ids.map(id=>({id,d:y.dir[id]}));ch()}},      // 끝낸 REVIEW를 또 보기: 다음 날짜는 안 바뀜(처음 답이 이미 있어서)
  load(s){for(const k in st)delete st[k];Object.assign(st,empty(),JSON.parse(JSON.stringify(s||{})));roll()},      // 저장돼 있던 기록으로 통째로 바꿈
  setUnit(i){st.unit=i;ch()},set(x){Object.assign(st,x);ch()},
  hard(n=20){return Object.keys(st.w).filter(k=>W[k]).map(k=>({id:k,en:W[k].en,ko:W[k].ko,lap:st.w[k][5],bad:st.w[k][6]||0})).filter(x=>x.lap+x.bad).sort((a,b)=>b.lap+2*b.bad-a.lap-2*a.bad).slice(0,n)}};
 roll();return r}
root.RMREC={make,empty,next,dayOf,ymd};
})(typeof window!=='undefined'?window:globalThis);
