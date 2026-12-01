// Conservative mathematical bounds, independent of simulated PF or schedule correlations.
export function standingsFacts(p) {
 const remaining=Math.max(0,14-p.week);
 const rows=p.teams.map(t=>({id:t.id,name:t.name,min:t.wins+t.ties/2,max:t.wins+t.ties/2+remaining}));
 return rows.map(t=>{const others=rows.filter(x=>x.id!==t.id); const ahead=others.filter(x=>x.min>t.max).length; const possible=others.filter(x=>x.max>=t.min).length; return {...t, eliminated:ahead>=6, playoffClinched:possible<6, topSeedClinched:possible===0, byeClinched:possible<2, byeImpossible:ahead>=2};});
}
