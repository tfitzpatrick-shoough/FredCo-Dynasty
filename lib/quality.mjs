export function qualityIssues(p, copy, rules) {
 const issues=[];
 for(const [key,a] of Object.entries(copy)) {
  const text=a.title+' '+a.body;
  if(/\b(?:three|four|five|six|[3-6])\s+(?:playoff |first.round )?byes\b/i.test(text)) issues.push(key+': only two byes');
  if(/\b(?:draft[- ]lottery|lottery resolution)\b/i.test(text)) issues.push(key+': no draft lottery');
  if(/\b(?:oddsmakers|sportsbook)\b/i.test(text)) issues.push(key+': unsupported betting source');
  for(const m of text.matchAll(/league[- ](?:best|high|leading)\s+(\d+(?:\.\d+)?)\s+points/gi)) {
   const top=Math.max(+p.leaders[0][2],...p.games.flat().map(t=>+t.points));
   if(![+p.leaders[0][2],top].some(v=>Math.abs(v-Number(m[1]))<0.051)) issues.push(key+': unsupported league-leading points');
  }
 }
 return issues;
}

export function qualityWarnings(copy) {
 const issues=[];
 for(const [key,a] of Object.entries(copy)) {
  if(key.startsWith('game') && a.body.trim().split(/\s+/).length<110) issues.push(key+': insufficient reporting depth');
  if(/^(beat|preview)/.test(key) && a.body.trim().split(/\s+/).length<55) issues.push(key+': insufficient analysis');
 }
 return issues;
}
