// Regular-season batting qualification; exclude separately scheduled tiebreakers.
// WBO first edition has no PA data; retain its original flags rather than treating AB as PA.
export function battingQualification(league,season,stage,original){
 if(league!=='VBO'||stage!=='regular')return original;
 const id=season.id;
 if(id==='wbo0')return {...original,batOriginalFlags:true};
 if(!/^(?:wbo\d+|vbo\d+)$/.test(id))return original;
 const counts=new Map();
 for(const game of season.games||[]){
  if(/타이브레이커|타이 브레이커|tie.?break/i.test(game.label||''))continue;
  for(const team of [game.home,game.away])if(team)counts.set(team,(counts.get(team)||0)+1);
 }
 const sizes=[...new Set(counts.values())];
 // Historical data and the live parser use a fixed league schedule. Do not infer
 // from players' appearances or from the number of games completed so far.
 const fallback={wbo1:30,wbo2:32,wbo3:32,vbo1:36,vbo2:32,vbo3:36,vbo4:35,vbo5:35};
 const games=original.games|| (sizes.length===1?sizes[0]:fallback[id]);
 if(!Number.isInteger(games)||games<=0)return original;
 const multiplier=/^vbo[23]$/.test(id)?31:30;
 return {...original,pa:Math.floor(games*multiplier/10),batOriginalFlags:false,batConfirmed:true};
}

export function seasonQualification(league,season,stage,original){
 const baseline=battingQualification(league,season,stage,original);
 if(stage!=='regular'||!((league==='VBO'&&season.id==='vbo5')||(league==='CBO'&&season.id==='2')))return baseline;
 const counts=Object.fromEntries((season.teams||[]).map(t=>[t.id,0]));
 for(const game of season.games||[]){if(!Number.isFinite(game.homeScore)||!Number.isFinite(game.awayScore)||/타이브레이커|타이 브레이커|tie.?break/i.test(game.label||''))continue;for(const id of [game.home,game.away])if(Object.hasOwn(counts,id))counts[id]++;}
 const pa=league==='VBO'?105:100,games=league==='VBO'?35:36;
 const byTeam=Object.fromEntries(Object.entries(counts).map(([id,n])=>[id,{pa:n?Math.floor(n*pa/games):Infinity,ip:n?n*3:Infinity}]));
 return {...baseline,byTeam,pa:Infinity,ip:Infinity,originalFlags:false,batOriginalFlags:false};
}
