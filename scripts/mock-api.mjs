// Browser-side stand-in for the Worker API so the full game runs as a single static page.
import { DEMO, promptsForDay } from '../src/demo.mjs';
import { wikiJudge, aiJudge } from './wiki-judge.mjs';
import { TIERS, matchAnswer, etDate, resetAt, ROUND_MS, PREVIEW_MS } from '../public/rules.mjs';
const KEY='cs:runs';let runs={};try{runs=JSON.parse(localStorage.getItem(KEY)||'{}')}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(runs))}catch{}};
const puzzle=()=>{const date=etDate(),dayNumber=Math.floor((Date.parse(date)-Date.parse('2026-07-16'))/864e5)+1;return{...DEMO,prompts:promptsForDay(dayNumber),date,dayNumber,sample:true}};
const dto=p=>({date:p.date,dayNumber:p.dayNumber,sample:true,source:p.source,resetsAt:resetAt(p.date),prompts:p.prompts.map(({id,text})=>({id,text}))});
const state=r=>({...dto(puzzle()),runId:r.id,mode:r.mode,round:r.next,roundStart:r.start,pausedAt:r.paused||null,serverNow:Date.now(),completed:!!r.done,results:r.results,score:r.results.reduce((s,x)=>s+x.score,0)});
const uid=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>(Math.random()*16|0).toString(16));
const res=(b,ok=true,status=200)=>new Response(JSON.stringify(b),{status:ok?status:status,headers:{'Content-Type':'application/json'}});
const err=(m,s=400)=>res({error:m},false,s);
const jkey=(p,a)=>'cs:w:'+p+'|'+a.toLowerCase().replace(/[^a-z0-9]/g,'');
// Unlisted answers: 1) Wikipedia lookup, 2) free hosted model. Returns {answer}, null (checked, no match) or {offline:true}.
async function judgeOnline(prompt,raw){
  try{const c=localStorage.getItem(jkey(prompt.text,raw));if(c!==null)return JSON.parse(c)}catch{}
  let r=await wikiJudge(prompt.text,raw);
  if(r&&r.offline)return r;
  if(!r)r=await aiJudge(prompt.text,raw,prompt.answers.map(a=>a.answer));
  try{localStorage.setItem(jkey(prompt.text,raw),JSON.stringify(r))}catch{}
  return r;
}
async function handle(path,query,data){
  if(path==='today')return res(dto(puzzle()));
  if(path==='state'){const r=runs[query.get('run')];return r?res(state(r)):err('Ride not found on this browser.',404)}
  if(path==='review'){const r=runs[query.get('run')];if(!r?.done)return err('Finish your ride before opening the answer sheet.',403);
    return res({prompts:puzzle().prompts.map(p=>({...p,answers:p.answers.map(a=>({...a,score:TIERS[a.tier].score})).sort((a,b)=>b.score-a.score||a.answer.localeCompare(b.answer))})),population:0,betterThan:null,dist:Array(71).fill(0)})}
  if(!data)return err('Unknown endpoint.',404);
  if(path==='start'){const mode=data.practice===true?'practice':'daily',date=etDate();
    let r=mode==='daily'?Object.values(runs).find(x=>x.mode==='daily'&&x.date===date):null;
    if(!r){r={id:uid(),mode,date,next:0,start:Date.now()+PREVIEW_MS,paused:null,done:false,results:[]};runs[r.id]=r;save()}
    return res(state(r))}
  const r=runs[data.runId];if(!r)return err('Ride not found.',404);
  if(path==='pause'){if(data.paused===true&&!r.done&&r.start!==null&&!r.paused&&Date.now()<=r.start+ROUND_MS)r.paused=Date.now();else if(data.paused===false&&r.paused){r.start+=Date.now()-r.paused;r.paused=null}save();return res(state(r))}
  if(path==='next'){if(r.paused)return err('Close the menu to resume your ride.',409);if(!r.done&&r.start===null)r.start=Date.now()+PREVIEW_MS;save();return res(state(r))}
  if(path==='answer'){
    if(r.paused)return err('Close the menu to resume your ride.',409);
    if(r.done||r.start===null||data.round!==r.next)return res({state:state(r),alreadyScored:true});
    const prompt=puzzle().prompts[r.next],raw=typeof data.answer==='string'?data.answer.trim().slice(0,256):'',late=Date.now()>r.start+ROUND_MS;
    const timely=!late||(data.timeout===true&&Date.now()<=r.start+ROUND_MS+1500);
    let m=raw&&timely?matchAnswer(raw,prompt.answers):null;
    let offline=false;
    if(!m&&raw&&timely&&!data.timeout){const j=await judgeOnline(prompt,raw);if(j&&j.offline)offline=true;else if(j)m={answer:j.answer,tier:'rare',correction:false}}
    if(!m&&raw&&!late&&!data.timeout)return res({rejected:true,message:offline?`“${raw}”: not in the list, and the online check could not connect`:`“${raw}”: not on this track. try another`});
    if(m?.correction&&data.confirm!==true&&!late&&!data.timeout&&data.previewCorrection!==false)return res({correction:m.answer,original:raw});
    const result={round:r.next,rawAnswer:raw||null,answer:m?.answer||null,tier:m?.tier||null,score:m?TIERS[m.tier].score:0,quip:null,promptText:prompt.text};
    r.results.push({round:result.round,rawAnswer:result.rawAnswer,answer:result.answer,tier:result.tier,score:result.score});
    r.next++;r.start=null;r.done=r.next>=7;save();
    return res({result,state:state(r)})}
  if(path==='feedback')return res({ok:true});
  return err('Unknown endpoint.',404);
}
const real=window.fetch.bind(window);
window.fetch=(input,init)=>{const u=new URL(typeof input==='string'?input:input.url,location.href);
  if(!u.pathname.startsWith('/api/')&&!(typeof input==='string'&&input.startsWith('/api/')))return real(input,init);
  const p=(typeof input==='string'?input:input.url).split('?')[0].replace(/^.*\/api\//,'');let data;try{data=init?.body?JSON.parse(init.body):undefined}catch{}
  return Promise.resolve(handle(p,new URLSearchParams((typeof input==='string'?input:input.url).split('?')[1]||''),data))};
