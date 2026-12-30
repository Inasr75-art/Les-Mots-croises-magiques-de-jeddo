"use strict";
const fold=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/Œ/g,'OE').replace(/Æ/g,'AE').replace(/[^A-Z]/g,'');
const key=(r,c)=>r+','+c;
const pos=(p,i)=>[p.r+(p.dir==='v'?i:0),p.c+(p.dir==='h'?i:0)];
function scramble(arr,rng){arr=[...arr];for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}
function gridBounds(cells){let rs=[],cs=[];for(const k of cells.keys()){let [r,c]=k.split(',').map(Number);rs.push(r);cs.push(c)}return {minR:Math.min(...rs),maxR:Math.max(...rs),minC:Math.min(...cs),maxC:Math.max(...cs)}}
function options(cells,placed,entry,limit){let result=[],seen=new Set();for(const [k,cell] of cells){let [r,c]=k.split(',').map(Number);for(let i=0;i<entry.answer.length;i++){if(entry.answer[i]!==cell.l)continue;for(let dir of ['h','v']){if(cell.dirs.includes(dir))continue;let p={r:r-(dir==='v'?i:0),c:c-(dir==='h'?i:0),dir,answer:entry.answer,wordIndex:entry.wordIndex};let id=key(p.r,p.c)+dir;if(seen.has(id))continue;seen.add(id);let before=pos(p,-1),after=pos(p,p.answer.length);if(cells.has(key(...before))||cells.has(key(...after)))continue;let valid=true,cross=0,newCells=0;
for(let j=0;j<p.answer.length;j++){let [rr,cc]=pos(p,j),hit=cells.get(key(rr,cc));if(hit){if(hit.l!==p.answer[j]||hit.dirs.includes(dir)){valid=false;break}cross++}else{let sides=dir==='h'?[[rr-1,cc],[rr+1,cc]]:[[rr,cc-1],[rr,cc+1]];if(sides.some(x=>cells.has(key(...x)))){valid=false;break}newCells++}}
if(!valid||!cross||!newCells)continue;let b=gridBounds(cells),end=pos(p,p.answer.length-1),height=Math.max(b.maxR,end[0],p.r)-Math.min(b.minR,end[0],p.r)+1,width=Math.max(b.maxC,end[1],p.c)-Math.min(b.minC,end[1],p.c)+1;if(height>limit||width>limit)continue;result.push({p,score:cross*15-height*width*.15- Math.abs(height-width)*.25})}}}return result}
function insert(cells,p){for(let i=0;i<p.answer.length;i++){let k=key(...pos(p,i)),old=cells.get(k);cells.set(k,{l:p.answer[i],dirs:old?[...old.dirs,p.dir]:[p.dir]})}}
function buildCrossword(pool,level,lang='fr',rng=Math.random){
const target=[3,5,7,9][level],limit=[10,13,16,20][level],maxLetters=[8,13,17,20][level];let unique=new Set();
let entries=pool.map(({w,i})=>({wordIndex:i,answer:fold(w[lang]),level:w.l})).filter(e=>e.answer.length>=2&&e.answer.length<=maxLetters&&!unique.has(e.answer)&&unique.add(e.answer));
if(entries.length<target) return null;
let best=null;
for(let attempt=0;attempt<12;attempt++){let shuffled=scramble(entries,rng),preferred=shuffled.filter(e=>level===0?e.level===0:level===1?e.level===1:level===2?e.level>=1:e.level===2),first=(preferred.length?preferred:shuffled)[attempt%(preferred.length||shuffled.length)];let p={r:0,c:0,dir:'h',answer:first.answer,wordIndex:first.wordIndex};let cells=new Map(),placed=[p];insert(cells,p);let used=new Set([p.wordIndex]);
while(placed.length<target){let choices=[];for(let entry of shuffled){if(used.has(entry.wordIndex))continue;let opts=options(cells,placed,entry,limit);if(opts.length){let weight=level===0&&entry.level===0?2:level===1&&entry.level===1?2:level===2&&entry.level>=1?2:level===3&&entry.level===2?3:0;for(let o of opts)choices.push({...o,score:o.score+weight+rng()*4})}}if(!choices.length)break;choices.sort((a,b)=>b.score-a.score);let next=choices[Math.floor(rng()*Math.min(3,choices.length))].p;insert(cells,next);used.add(next.wordIndex);placed.push(next)}
if(!best||placed.length>best.placed.length)best={placed,cells};if(placed.length===target)break;
}
if(!best||best.placed.length<Math.min(3,target))return null;
let b=gridBounds(best.cells);let placements=best.placed.map(p=>({...p,r:p.r-b.minR,c:p.c-b.minC}));let starts=[...new Set(placements.map(p=>key(p.r,p.c)))].sort((a,b)=>{let [ar,ac]=a.split(',').map(Number),[br,bc]=b.split(',').map(Number);return ar-br||ac-bc});placements=placements.map((p,id)=>({...p,id,num:starts.indexOf(key(p.r,p.c))+1})).sort((a,b)=>a.num-b.num||a.dir.localeCompare(b.dir));
return {placements,rows:b.maxR-b.minR+1,cols:b.maxC-b.minC+1}
}
function selectPool(words,cat,level){return words.map((w,i)=>({w,i})).filter(({w})=>(cat==='all'||w.cat===cat)&&(level===0?w.l===0:level===1?w.l<=1:level===2?w.l>=1:true))}
if(typeof module!=='undefined')module.exports={fold,key,pos,buildCrossword,selectPool};
