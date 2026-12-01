import {createHash,timingSafeEqual} from 'node:crypto';
import {parseSpecial,specialKey} from './specials.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
export async function reviewSpecial(req,s,env=process.env){
 const reply=(body,status=200,type='application/json')=>new Response(body,{status,headers:{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox"}});
 const token=env.EDITOR_TRIGGER, auth=req.headers.get('authorization')||'';
 const expected=Buffer.from('Bearer '+(token||'')), actual=Buffer.from(auth);
 if(!token||actual.length!==expected.length||!timingSafeEqual(actual,expected)||env.FDL_EDITORIAL_PRODUCTION!=='yes')return reply('Forbidden',403);
 const url=new URL(req.url),plan=parseSpecial(url.searchParams.get('id'));if(!plan)return reply('Invalid edition',400);
 const p='editorial/special-'+plan.id,ready=await s.get(p+'/ready',{type:'json'}),status=await s.get(p+'/status',{type:'json'});
 if(req.method==='GET'&&url.searchParams.get('view')!=='html'&&url.searchParams.get('view')!=='pdf')return reply(JSON.stringify({id:plan.id,status,ready,published:!!await s.getMetadata(specialKey(plan.id))}));
 if(!ready)return reply('Not ready',409);
 const html=await s.get(p+'/preview.html');if(!html||hash(html)!==ready.digest)return reply('Digest mismatch',409);
 if(req.method==='GET'){if(url.searchParams.get('view')==='pdf'){const pdf=await s.get(p+'/proof.pdf',{type:'arrayBuffer'});return pdf?reply(pdf,200,'application/pdf'):reply('No proof',404);}return reply(html,200,'text/html; charset=utf-8');}
 if(req.method!=='POST')return reply('Method not allowed',405);
 let body;try{body=await req.json();}catch{return reply('Invalid JSON',400);}
 if(body?.approve!==true||body.digest!==ready.digest)return reply('Explicit matching approval required',409);
 const result=await s.set(specialKey(plan.id),html,{onlyIfNew:true});
 if(!result.modified)return reply('Already published; unchanged',409);
 await s.setJSON(p+'/status',{state:'published',approvedDigest:ready.digest,approvedAt:new Date().toISOString()});return reply(JSON.stringify({published:true,id:plan.id}));
}
