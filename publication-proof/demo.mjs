import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,copyFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {resolve,join} from 'node:path';import {createInterface} from 'node:readline';
import {reconcile,counts,DAY} from './reconcile.mjs';
const root=resolve(import.meta.dirname), out=join(root,'evidence'); mkdirSync(out,{recursive:true});
const tmp=mkdtempSync(join(tmpdir(),'publication-proof-'));const env={...process.env,HOME:tmp};
for(const key of Object.keys(env)) if(key.startsWith('KNOLO_')||key==='GROK_HOME')delete env[key];
const cli=(bin,args)=>execFileSync(join(root,'node_modules/.bin',bin),args,{env,encoding:'utf8',stdio:['ignore','pipe','pipe']});
let child;
try{
  const config=join(tmp,'box.json'), managed=join(tmp,'managed');mkdirSync(managed);
  cli('knolo-box',['init','--config',config,'--skills',join(root,'knowledge'),'--managed-skills',managed,'--agent','publisher']);
  cli('knolo-box',['build','--config',config]);
  const built=join(tmp,'.knolo','box');const pins=JSON.parse(readFileSync(join(built,'pins.json'),'utf8'));
  assert.deepEqual(Object.keys(pins.scopes),['skills']);
  const pack=join(out,'skills.v5'), policy=join(out,'policy.json');
  const exported=join(tmp,'export'); cli('knolo-box',['export','--config',config,'--out',exported,'--license','Apache-2.0']);
  copyFileSync(join(exported,'skills.v5'),pack); copyFileSync(join(built,'policy.json'),policy);
  writeFileSync(join(out,'pin.json'),JSON.stringify(pins.scopes.skills,null,2)+'\n');
  const mount=join(tmp,'mount.json'),audit=join(tmp,'audit');mkdirSync(audit);
  cli('knolo',['mount','add','sha256:'+pins.scopes.skills.sha256,'--path',pack,'--policy',policy,'--config',mount,'--id','skills','--agent','reviewer','--audit-dir',audit]);
  child=spawn(join(root,'node_modules/.bin/knolo-mcp'),['--config',mount],{env,stdio:['pipe','pipe','pipe']});
  let requestId=0;const pending=new Map();let stderr='';child.stderr.on('data',s=>stderr+=s);
  const lines=createInterface({input:child.stdout});lines.on('line',line=>{let obj;try{obj=JSON.parse(line);}catch{return;}const cb=pending.get(obj.id);if(cb){pending.delete(obj.id);cb(obj);}});
  const rpc=(method,params)=>new Promise((done,reject)=>{const id=++requestId;const t=setTimeout(()=>reject(new Error('MCP timeout '+stderr)),15000);pending.set(id,o=>{clearTimeout(t);if(o.error||o.result?.isError)reject(new Error(JSON.stringify(o)));else done(o.result);});child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');});
  await rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'local-synthetic-review',version:'1.0.0'}});child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
  const rules=['PUB-LIVE','PUB-DUP','PUB-STALE','PUB-RETRY','PUB-COUNT'];
  for(const rule of rules){
    const response=await rpc('tools/call',{name:'knolo_search',arguments:{query:rule,imageIds:['skills']}});
    const result=response.structuredContent;assert(result.hits.length>0,rule);
    const hit=result.hits[0];const loaded=await rpc('tools/call',{name:'knolo_get',arguments:{imageId:hit.imageId,objectId:hit.objectId,stateRoot:hit.stateRoot}});assert.match(loaded.structuredContent.content,new RegExp(rule));
    const bundle=join(out,rule+'.receipt.json');rmSync(bundle,{force:true});
    cli('knolo',['receipt','export',result.receipts[0].receiptId,'--config',mount,'--out',bundle,'--redact']);
    const verify=cli('knolo',['receipt','verify',bundle,'--pack',pack]);assert.equal(JSON.parse(verify).ok,true);writeFileSync(join(out,rule+'.verify.json'),verify);
    writeFileSync(join(out,rule+'.cite.json'),cli('knolo',['receipt','cite',bundle,'--pack',pack]));
  }
  const now=2*DAY;const plan=['alpha','beta','gamma','delta'].map(asset=>({asset,account:'fictional-team',platform:'sandbox'}));
  const obs=(p,status,source,id,at=now-1000)=>({...p,status,source,id,at});
  const rows=reconcile(plan,[obs(plan[0],'public','independent','A'),obs(plan[1],'completed','platform','B'),obs(plan[2],'public','independent','C'),obs(plan[2],'scheduled','platform','other'),obs(plan[3],'absent','platform',null)],now);
  assert.deepEqual(counts(rows),{VERIFIED_PUBLIC:1,PENDING:1,FAILED:1,UNKNOWN:1});
  const proof=Object.fromEntries(rules.map(rule=>[rule,rule+'.cite.json']));writeFileSync(join(out,'report.json'),JSON.stringify({synthetic:true,rows,counts:counts(rows),proof},null,2)+'\n');
  const corrupt=join(tmp,'corrupt.v5');const bytes=readFileSync(pack);bytes[bytes.length-1]^=1;writeFileSync(corrupt,bytes);
  let rejected=false;try{cli('knolo',['receipt','verify',join(out,'PUB-LIVE.receipt.json'),'--pack',corrupt]);}catch{rejected=true;}assert(rejected);writeFileSync(join(out,'tamper-check.json'),JSON.stringify({modifiedImageRejected:true})+'\n');
  console.log('5 rule receipts verified and cited; modified image rejected. Counts:',counts(rows));
} finally {if(child)child.kill('SIGTERM');rmSync(tmp,{recursive:true,force:true});}
