/* 예문 기록. RMREC(단어)와 같은 날짜 계산을 씀. 저장 모양 sn:
   s:{문장번호표:[기억 세기,어려움,다음 날,마지막 날,본 횟수,틀린 횟수]}  복습할 문장
   e:{문장번호표:{'co':2}}  착각한 성분 누적: 앞 글자 = 맞는 성분, 뒤 글자 = 누른 성분 (s주어 v동사 o목적어 c보어 m수식어, - 시간 초과)
   pos:{단원번호표:다음에 할 문장 번호표}  day:{d,ids,q,miss}  hist:{날짜:{n 푼 문장,x 틀린 문장,r 복습한 문장,ok 오늘 복습 끝}} */
(function(root){
const {next,dayOf,ymd}=root.RMREC,MAX=15;      // 하루 복습은 15문장까지. 남은 건 다음 날로
const empty=()=>({s:{},e:{},pos:{},day:null,hist:{},up:0});
// 번호표: 영어 문장으로 만듦 → 단원 안 번호가 바뀌어도 같은 문장이면 기록이 따라감
const sid=it=>{const t=((it.ctx&&it.ctx.en?it.ctx.en+'|':'')+it.chunks.map(c=>c.en).join(' ')).toLowerCase().replace(/[^a-z0-9|]+/g,' ').trim();let a=5381,b=52711;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=(a*33^c)>>>0;b=(b*31+c)>>>0}return(a%2176782336).toString(36)+(b%46656).toString(36)};
function make(o){const st=Object.assign(empty(),JSON.parse(JSON.stringify(o.state||{}))),now=o.now||(()=>Date.now()),has=o.has||(()=>true),ch=()=>{st.up=now();o.onChange&&o.onChange(st)};
 const D=()=>dayOf(now()),R=(t,S)=>Math.pow(1+19/81*t/S,-.5);
 function roll(){const d=D();if(st.day&&st.day.d>=d)return st.day;
  const ids=Object.keys(st.s).filter(k=>has(k)&&st.s[k][2]<=d).sort((a,b)=>R(d-st.s[a][3],st.s[a][0])-R(d-st.s[b][3],st.s[b][0])).slice(0,MAX);
  st.day={d,ids,q:ids.slice(),miss:{}};return st.day}
 const H=()=>{const k=ymd(roll().d);return st.hist[k]||(st.hist[k]={n:0,x:0,r:0,ok:0})};
 const log=(id,errs)=>{if(!errs.length)return;const e=st.e[id]||(st.e[id]={});errs.forEach(k=>e[k]=(e[k]||0)+1)};
 const end=y=>{if(y.ids.length&&!y.q.length)H().ok=1};
 const r={state:st,
  // 오늘 복습: 남은 문장
  today(){const y=roll();return{n:y.q.length,total:y.ids.length,q:y.q.slice()}},
  // 오늘 복습에서 한 문장 끝. 틀리면 맨 뒤로 가서 맞힐 때까지. 다음 날짜는 처음 답으로 정함
  review(id,ok,errs=[]){const y=roll(),i=y.q.indexOf(id);if(i<0)return;y.q.splice(i,1);log(id,errs);const h=H();
   if(!y.miss[id]&&y.miss[id]!==0){st.s[id]=next(st.s[id]||null,ok?3:1,y.d);y.miss[id]=ok?0:1;h.r++;h.n++;if(!ok)h.x++}
   if(!ok)y.q.push(id);end(y);ch()},
  // 단원 공부에서 한 문장 끝. auto = 훈련 모드(틀리면 저절로 복습에 들어감)
  study(id,ok,errs,auto){const y=roll(),h=H();h.n++;if(!ok)h.x++;log(id,errs||[]);const c=st.s[id];
   if(!ok&&auto){if(!c||c[3]<y.d)st.s[id]=next(c||null,1,y.d);else if(c[2]>y.d+1)c[2]=y.d+1}
   else if(ok&&c&&c[2]<=y.d){const i=y.q.indexOf(id);if(i>=0){y.q.splice(i,1);y.miss[id]=0;end(y)}st.s[id]=next(c,3,y.d)}      // 복습할 날이 된 문장을 단원에서 맞히면 복습한 것으로 침
   ch()},
  // 적용 모드의 복습하기 버튼
  has:id=>!!st.s[id],
  add(id){if(!st.s[id]){st.s[id]=next(null,1,D());ch()}},
  drop(id){const c=st.s[id];if(c&&c[3]===D()&&c[4]===1){delete st.s[id];ch()}},
  pos:u=>st.pos[u]||null,setPos(u,id){if(id)st.pos[u]=id;else delete st.pos[u];ch()},
  // 앱에 없는 문장(교재에서 빠졌거나 고친 문장)은 오늘 복습에서 뺌
  prune(set){const y=roll(),n=y.q.length;y.ids=y.ids.filter(k=>set.has(k));y.q=y.q.filter(k=>set.has(k));if(n!==y.q.length)ch()},
  isNewDay:()=>!st.day||st.day.d<D()};
 roll();return r}
// 두 기기 합치기
function merge(a,b){if(!a)return b;if(!b)return a;if((b.up||0)>(a.up||0)){const t=a;a=b;b=t}const r=JSON.parse(JSON.stringify(a));
 for(const k in b.s){const x=r.s[k],y=b.s[k];if(!x||y[3]>x[3]||(y[3]===x[3]&&y[4]>x[4]))r.s[k]=y}
 for(const k in b.e){const x=r.e[k]||(r.e[k]={});for(const j in b.e[k])x[j]=Math.max(x[j]||0,b.e[k][j])}
 for(const k in b.hist){const x=r.hist[k],y=b.hist[k];if(!x||y.n>x.n)r.hist[k]=y}
 for(const k in b.pos)if(!(k in r.pos))r.pos[k]=b.pos[k];
 const x=r.day,y=b.day;if(y&&(!x||y.d>x.d))r.day=y;else if(y&&y.d===x.d){x.q=x.q.filter(i=>y.q.includes(i)||!(i in y.miss));Object.assign(x.miss,Object.assign({},y.miss,x.miss))}
 return r}
root.RMSENT={make,empty,sid,merge,MAX};
})(typeof window!=='undefined'?window:globalThis);
