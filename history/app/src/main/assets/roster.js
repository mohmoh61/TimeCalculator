/* Reads the pasted crew roster: |DD MM YY DAY|STATUS|ROUTE|TYPE|DEPARTURE|ARRIVAL| ... */
function parseRoster(text){
  const days=[];let unread=0;
  for(const line of String(text).toUpperCase().split('\n')){
    const d=/\b(\d\d) (\d\d) (\d\d) (?:SUN|MON|TUE|WED|THU|FRI|SAT)\b/.exec(line);
    if(!d)continue;
    const flights=[...line.matchAll(/\b(?:MS|00|OO) *(\d{3,4})[ |]+([0-2]\d[0-5]\d)\b/g)].map(m=>({no:'MS '+m[1],time:m[2].slice(0,2)+':'+m[2].slice(2)}));
    if(!flights.length)continue; // day off, standby, nothing flown
    const route=/\b([A-Z]{3}) ([A-Z]{3})\b(?=[ |]*(?:[AB]\d[0-9A-Z]{2}|\||MS\b|00\b|OO\b|\d|$))/g;
    const pair=[...line.matchAll(route)].find(m=>m[1]==='CAI'||m[2]==='CAI');
    if(!pair){unread++;continue}
    const type=/\b([AB]\d[0-9][0-9A-Z])\b/.exec(line);
    days.push({date:`20${d[3]}-${d[2]}-${d[1]}`,from:pair[1],to:pair[2],type:type?type[1]:'',flights});
  }
  return{days,unread};
}
/* Turns the days into trips. Saved flights are never overwritten; a missing return is filled in. */
function rosterTrips(days,saved){
  const leg=(date,no,std,type)=>({date,no,std,atd:'',type,reg:'',paxC:'',paxY:'',notes:'',photos:[]});
  const landing=(l,time)=>{l.arr=time;return l}; // the roster's ARRIVAL column: back in Cairo
  const all=saved.map(t=>t),changed=new Set(),ids=new Set(saved.map(t=>t.id));let added=0,filled=0,skipped=0;
  const known=(date,no)=>all.some(t=>(t.out.date===date&&t.out.no===no)||(t.ret.date===date&&t.ret.no===no));
  const add=(name,type,out,ret)=>{
    let id=Number((out.date||ret.date).replace(/-/g,'')+(out.no||ret.no).replace(/\D/g,''));
    while(ids.has(id))id++;ids.add(id);
    const t={id,name,type,nights:0,report:false,reportDate:'',crewCount:'',out,ret};all.push(t);changed.add(t);added++;
  };
  for(const d of [...days].sort((a,b)=>a.date.localeCompare(b.date))){
    const[first,second]=d.flights;
    if(known(d.date,first.no)){
      // saved before arrival times were kept: fill only that empty box
      const home=d.from!=='CAI',time=home?first.time:second&&second.time;
      const t=time&&all.find(t=>home?t.ret.date===d.date&&t.ret.no===first.no:t.out.date===d.date&&t.out.no===first.no);
      if(t&&!t.ret.arr){t.ret.arr=time;if(!changed.has(t)){changed.add(t);filled++}}else skipped++;
      continue;
    }
    if(d.from==='CAI'){
      const next='MS '+(+first.no.slice(3)+1);
      if(second)add('CAI - '+d.to,'turn',leg(d.date,first.no,first.time,d.type),landing(leg(d.date,second.no,'',d.type),second.time));
      else add('CAI - '+d.to,'layover',leg(d.date,first.no,first.time,d.type),leg('',next,'',''));
    }else{
      // coming home: complete the layover that is waiting for its return
      const t=all.filter(t=>t.type==='layover'&&!t.ret.date&&t.name==='CAI - '+d.from&&t.out.date<=d.date&&(Date.parse(d.date)-Date.parse(t.out.date))<=10*864e5)
        .sort((a,b)=>b.out.date.localeCompare(a.out.date))[0];
      if(t){
        t.ret.date=d.date;t.ret.no=first.no;t.ret.arr=first.time;t.nights=Math.round((Date.parse(d.date)-Date.parse(t.out.date))/864e5);
        if(!changed.has(t)){changed.add(t);filled++}
      }else add('CAI - '+d.from,'layover',leg(d.date,'','',''),landing(leg(d.date,first.no,'',d.type),first.time));
    }
  }
  return{put:[...changed],added,filled,skipped};
}
