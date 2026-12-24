// Synthetic local-only evidence reducer. No platform APIs, credentials or side effects.
export const DAY=86400000;
export function reconcile(plan, observations, now) {
  if (!Number.isFinite(now)) throw new TypeError('invalid time');
  const key=x=>JSON.stringify([x.asset,x.platform,x.account]);
  const seen=new Set();
  return plan.map(p=>{
    const k=key(p); if(seen.has(k)) throw new Error('duplicate intended delivery'); seen.add(k);
    const rows=observations.filter(o=>key(o)===k && Number.isFinite(o.at) && o.at<=now);
    const ids=[...new Set(rows.filter(o=>o.id).map(o=>o.id))];
    const resolved=ids.map(id=>{
      const a=rows.filter(o=>o.id===id).sort((a,b)=>b.at-a.at);
      const latest=a.filter(o=>o.at===a[0].at);
      return latest.some(o=>o.status!==latest[0].status || o.source!==latest[0].source)?{status:'conflict',at:a[0].at,id}:latest[0];
    });
    const active=resolved.filter(o=>!['failed','removed'].includes(o.status));
    const candidate=active[0];
    const fresh=o=>o&&now-o.at<=DAY;
    if(active.length>1)return {...p,status:'UNKNOWN',rule:'PUB-DUP',retry:false};
    if(candidate){
      if(!fresh(candidate)||candidate.status==='conflict')return {...p,status:'UNKNOWN',rule:'PUB-STALE',retry:false};
      if(candidate.status==='public'&&candidate.source==='independent')return {...p,status:'VERIFIED_PUBLIC',rule:'PUB-LIVE',retry:false};
      return {...p,status:'PENDING',rule:'PUB-DUP',retry:false};
    }
    const proof=rows.filter(o=>!o.id&&o.source==='platform'&&fresh(o)&&['failed','absent'].includes(o.status)).sort((a,b)=>b.at-a.at)[0];
    if(proof && resolved.every(o=>fresh(o) && ['failed','removed'].includes(o.status)))return {...p,status:'FAILED',rule:'PUB-RETRY',retryEligible:true,retry:false};
    return {...p,status:'UNKNOWN',rule:'PUB-STALE',retry:false};
  });
}
export function counts(rows){const out={VERIFIED_PUBLIC:0,PENDING:0,FAILED:0,UNKNOWN:0};for(const r of rows)out[r.status]++;return out;}
