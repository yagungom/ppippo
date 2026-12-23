// 동작 판정 시험: node tools/judge.test.mjs (가짜 관절로 8·15·30fps, 일반·아기)
import { Judge } from '../js/judge.js';
// 흔들림 난수는 씨앗 고정(돌릴 때마다 결과가 같게): node tools/judge.test.mjs [씨앗]
// 아기는 빨간불 기준이 1.5배 느슨해서 '움직였다'로 잡히는 시간이 짧음 → 비율 기준도 낮춤
let seed=+(process.argv[2]||1);Math.random=()=>{seed=seed*48271%2147483647;return seed/2147483647};
let bad=0; const ok=(n,c,x='')=>{ if(!c) bad++; console.log(c?'ok ':'NG ',n,x); };
const sim=(fps,kid,fn,sec=3)=>{const j=new Judge();let r={};const cam={aspect:16/9,people:[],peopleAt:0};let maxE=0,walk=0,mv=0,n=0;
 for(let t=0.01;t<sec;t+=1/fps){const a=new Float32Array(99);const set=(i,x,y,v=.99)=>{a[i*3]=x+(Math.random()-.5)*.003;a[i*3+1]=y+(Math.random()-.5)*.004;a[i*3+2]=v};
  set(0,.5,.3);set(7,.52,.3);set(8,.48,.3);set(11,.55,.42);set(12,.45,.42);set(23,.535,.72);set(24,.465,.72);set(13,.565,.54);set(15,.57,.62);set(14,.435,.54);set(16,.43,.62);fn(set,t);
  cam.people=[a];cam.peopleAt=t*1000;j.update(cam,t*1000,kid);const p=j.players[0];if(t>1.4)p.lockBase=true;if(t>1){maxE=Math.max(maxE,p.energy);walk+=p.walk;mv+=p.moving;n++}r=p}
 return{p:r,maxE,walk:walk/n,mv:mv/n}};
for(const fps of[8,15,30]) for(const kid of[false,true]){const T=`${fps}fps ${kid?'아기':'일반'}`;
 let r=sim(fps,kid,()=>{}); ok(T+' 가만히',r.walk===0&&r.mv===0,r.maxE.toFixed(2));
 r=sim(fps,kid,(s,t)=>{const d=Math.sin(t*7)*.09;s(15,.57,.62+d);s(16,.43,.62-d)}); ok(T+' 두 팔 흔들기=걷기·움직임',r.walk>.4&&r.mv>(kid?.1:.25),r.maxE.toFixed(2)+' walk '+r.walk.toFixed(2)+' mv '+r.mv.toFixed(2));
 r=sim(fps,kid,(s,t)=>{const d=Math.sin(t*7)*.09;s(15,.57,.62+d);s(14,.435,.3);s(16,.43,.16)}); ok(T+' 한 손 들고 한 팔 흔들기=걷기',r.walk>.3&&r.p.up,'walk '+r.walk.toFixed(2));
 r=sim(fps,kid,s=>{s(14,.435,.3);s(16,.43,.16)}); ok(T+' 손 번쩍',r.p.up&&r.p.arms[0].ang!==0);
 r=sim(fps,kid,s=>{s(13,.565,.3);s(15,.57,.1,.1)}); ok(T+' 손이 화면 밖(팔꿈치만)',r.p.up);
 r=sim(fps,kid,(s,t)=>{if(t>1.5)s(0,.52,.3)},2.2); ok(T+' 사람 왼쪽 보기',r.p.look===-1,r.p.yaw.toFixed(2)); r=sim(fps,kid,(s,t)=>{if(t>1.5)s(0,.48,.3)},2.2); ok(T+' 사람 오른쪽 보기',r.p.look===1);
 r=sim(fps,kid,(s,t)=>{if(t>1&&t<1.35)s(15,.57,.62-(t-1)*.5)}); ok(T+' 코 긁기 정도는 봐줌',r.mv===0);}
console.log(bad?`실패 ${bad}`:'모두 통과');
