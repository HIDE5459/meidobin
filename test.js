// 自動プレイ検証: node test.js  （ビームサーチで各面がクリア可能か確かめる）
const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const src=id=>html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`))[1];
const {STAGES,LV,newStage,step}=new Function(src('core')+';return{STAGES,LV,newStage,step}')();
const cp=a=>a.map(o=>({...o}));
const clone=S=>({...S,p:{...S.p},prev:{...S.prev},shots:cp(S.shots),esh:cp(S.esh),haz:cp(S.haz),its:cp(S.its),ents:cp(S.ents),fired:S.fired.slice(),crumb:cp(S.crumb),plats:cp(S.plats),press:cp(S.press),boss:S.boss&&{...S.boss}});
const ACT=[];for(const d of[1,0,-1])for(const j of[0,1])ACT.push({r:d>0,l:d<0,j:!!j});
function solve(i,opt,width=500,max=1500){
  let beam=[{S:newStage(i,-1,opt),n:null}],best=0;
  for(let d=0;d<max;d++){const seen=new Map();
    for(const b of beam)for(const a of ACT){const S=clone(b.S);
      for(let f=0;f<6&&!S.dead&&!S.win;f++)step(S,{...a,s:f<2});
      const n={a,p:b.n};if(S.win)return{ok:1,sec:S.t/60,n};if(S.dead)continue;
      const v=S.boss?1e5-S.boss.hp*200+S.p.coat*300-Math.abs(Math.abs(S.p.x-S.boss.x)-90)*.3:S.after?2e5+S.after-(S.goal?Math.abs(S.p.x-S.goal.x)-(S.goal.shy?0:1000):0):S.p.x+S.p.coat*20;
      const k=(S.p.x/5|0)+','+(S.p.y/6|0)+','+(S.p.vy>0)+','+S.p.dj+','+S.fired.reduce((a,b)=>a+b,0)+(S.haz.length?'h':'')+(S.boss?','+S.boss.hp+S.p.coat:'');
      const o=seen.get(k);if(!o||o.v<v)seen.set(k,{S,n,v})}
    beam=[...seen.values()].sort((a,b)=>b.v-a.v).slice(0,width);
    if(!beam.length)return{ok:0,best};best=Math.max(best,(beam[0].S.p.x/16)|0)}
  return{ok:0,best,timeout:1,hp:beam[0].S.boss&&beam[0].S.boss.hp};
}
module.exports={solve,src,html};
// 引数で面を指定可: node test.js 0
const only=process.argv[2];
for(let i=0;i<3;i++){if(only!=null&&+only!==i)continue;newStage(i);
  LV[i].cps.forEach((c,j)=>{const S=newStage(i,j);for(let f=0;f<90;f++)step(S,{});console.log(`面${i+1} 復活${j} 1.5秒放置:`,S.dead?'死亡 '+S.why:'OK')});
  for(const opt of[{},{hard:1},{loop:1}]){const t=Date.now(),r=solve(i,opt);if(process.env.TRACE&&r.n){const q=[];for(let n=r.n;n;n=n.p)q.unshift(n.a);const S=newStage(i,-1,opt);let last=-9,o='';for(const a of q)for(let f=0;f<6;f++){step(S,{...a,s:f<2});const x=S.p.x/16|0;if(S.t%120===0)o+=`${S.t/60}s:x${x}${S.boss?' hp'+S.boss.hp:''} `}console.log(o)}delete r.n;console.log(`面${i+1}`,JSON.stringify(opt),JSON.stringify(r),(Date.now()-t)/1000+'s')}
  // 右に走り続けて跳ぶだけの素人が何回・どこで死ぬか
  const S=newStage(i);for(let f=0;f<3000&&!S.dead&&!S.win;f++)step(S,{r:true});console.log(`  右押しっぱなし: x=${S.p.x/16|0} ${S.why}`)}
// 描画スモーク: canvasをスタブして全画面を1回ずつ動かし、例外が出ないことを見る
const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>({}),set:(t,k,v)=>(t[k]=v,true)});
const el=()=>({getContext:()=>ctx,addEventListener(){},classList:{add(){},remove(){}}});
const sb={document:{getElementById:el,createElement:el},addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>null,setItem(){}},window:{},console};
vm.runInNewContext(src('core')+src('view')+`
render();for(let i=0;i<3;i++){for(let c=-1;c<LV_n(i);c++){load(i,c);for(let f=0;f<400;f++){key.r=1;key.j=f%50<20;key.s=f%9<3;tick();render();if(G.mode!=='play'){for(let k=0;k<30;k++){tick();render()}break}}}}
function LV_n(i){return STAGES[i].make().cps.length}
G.mode='end';render();G.loop=1;render();G.mode='clear';render();console.log('描画スモーク OK');`,sb);
