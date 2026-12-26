/* the trip as a text report, laid out like the crew's own notes */
function reportText(t){
  const day=d=>d?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(2,4):'';
  const cities=(t.name||'').split(/\s*-\s*/).filter(Boolean);
  const part=(l,route,first)=>{
    const pax=l.paxC||l.paxY?`${l.paxC||0}/${l.paxY||0}`:'';
    const head=[route,l.no,day(l.date),l.std,first&&t.crewCount?`(${t.crewCount})`:'',l.reg,pax].filter(Boolean).join(' ');
    return[first?'- مرحلة الذهاب':'- مرحلة العودة',head,l.atd?`الإقلاع الفعلي: ${l.atd}`:'',l.notes||''].filter(Boolean).join('\n');
  };
  const two=cities.length===2;
  return[part(t.out,two?cities.join(' '):'',true),part(t.ret,two?[cities[1],cities[0]].join(' '):'',false)].join('\n\n');
}
