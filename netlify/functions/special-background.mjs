import {store} from '../../lib/store.mjs';
import {specialPlans,specialKey} from '../../lib/specials.mjs';
import {runSpecial} from '../../lib/special-editor.mjs';
export default async req=>{if(req.method!=='POST'||!process.env.EDITOR_TRIGGER||req.headers.get('authorization')!=='Bearer '+process.env.EDITOR_TRIGGER||process.env.FDL_EDITORIAL_PRODUCTION!=='yes')return new Response(null,{status:403});const {id}=await req.json(),s=store(),snap=await s.get('current',{type:'json'});if(!snap)return;const plan=specialPlans(snap,new Date()).find(p=>p.id===id);if(!plan||await s.getMetadata(specialKey(id)))return;await runSpecial(s,snap,plan);};
