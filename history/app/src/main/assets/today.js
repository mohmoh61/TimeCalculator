/* today's flight beside "New flight", with the clock running in both cities */
const ZONES={};
`Africa/Cairo CAI HBE ASW LXR HRG SSH RMF SPX DBB ATZ HMB
Europe/London LHR LGW MAN
Europe/Dublin DUB
Europe/Paris CDG ORY NCE
Europe/Berlin FRA MUC BER DUS
Europe/Amsterdam AMS
Europe/Brussels BRU
Europe/Zurich ZRH GVA
Europe/Vienna VIE
Europe/Rome FCO MXP VCE
Europe/Madrid MAD BCN
Europe/Copenhagen CPH
Europe/Stockholm ARN
Europe/Budapest BUD
Europe/Warsaw WAW
Europe/Prague PRG
Europe/Belgrade BEG
Europe/Athens ATH
Europe/Nicosia LCA
Europe/Istanbul IST SAW
Europe/Moscow SVO DME VKO
Asia/Beirut BEY
Asia/Amman AMM
Asia/Damascus DAM
Asia/Baghdad BGW BSR NJF EBL
Asia/Kuwait KWI
Asia/Riyadh RUH JED DMM MED TIF TUU AHB GIZ ELQ
Asia/Qatar DOH
Asia/Bahrain BAH
Asia/Dubai DXB AUH SHJ
Asia/Muscat MCT
Asia/Aden SAH ADE
Asia/Kolkata BOM DEL
Asia/Bangkok BKK
Asia/Shanghai PEK PKX PVG CAN HGH SZX
Asia/Hong_Kong HKG
Asia/Tokyo NRT HND
Asia/Seoul ICN
Africa/Khartoum KRT PZU
Africa/Juba JUB
Africa/Addis_Ababa ADD
Africa/Asmara ASM
Africa/Djibouti JIB
Africa/Mogadishu MGQ
Africa/Nairobi NBO
Africa/Kampala EBB
Africa/Kigali KGL
Africa/Bujumbura BJM
Africa/Dar_es_Salaam DAR
Africa/Kinshasa FIH
Africa/Lagos LOS ABV KAN
Africa/Accra ACC
Africa/Abidjan ABJ
Africa/Douala DLA NSI
Africa/Ndjamena NDJ
Africa/Johannesburg JNB
Africa/Tripoli TIP MJI BEN
Africa/Tunis TUN
Africa/Algiers ALG
Africa/Casablanca CMN
America/New_York JFK EWR IAD BOS
America/Chicago ORD
America/Toronto YYZ YUL`.split('\n').forEach(line=>{const[zone,...codes]=line.split(' ');for(const c of codes)ZONES[c]=zone});

const clockIn=code=>ZONES[code]?new Intl.DateTimeFormat('en-GB',{timeZone:ZONES[code],hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()):'--:--';
// one departure or landing time, with the forecast for landing under it
const timeLine=(label,time,forecast)=>`<u><s>${label}</s> ${time||'--:--'}</u>${forecast?`<em>${forecast}</em>`:''}`;
function todayCard(t,day){
  let cities=String(t.name).toUpperCase().match(/\b[A-Z]{3}\b/g)||[];
  if(cities.length!==2)return`<b>${esc(t.name||'Flight')}</b>`;
  const ar=localStorage.getItem('lang')==='ar',dep=ar?'إقلاع':'Dep',arr=ar?'وصول':'Arr';
  const[base,away]=cities,going=t.out.date===day,turn=t.type!=='layover';
  // no landing time abroad in the roster: departure plus the usual flight time
  let landing=0,there='';
  if(going&&t.out.std&&PLACES[away]){
    landing=cairoMoment(t.out.date,t.out.std)+PLACES[away].min*60000;
    there='\u2248'+timeIn(landing,ZONES[away]);
  }
  let home=0;
  if(t.ret.arr&&(turn||!going)){
    home=cairoMoment(t.ret.date||t.out.date,t.ret.arr);
    if(t.out.std&&home<cairoMoment(t.out.date,t.out.std))home+=864e5; // lands after midnight
  }
  const atBase=[],atAway=[];
  if(going){
    atBase.push(timeLine(dep,t.out.std));
    atAway.push(timeLine(arr,there,weatherAt(away,landing)));
  }
  if(turn||!going){
    atAway.push(timeLine(dep,t.ret.std));
    atBase.push(timeLine(arr,t.ret.arr,weatherAt(base,home)));
  }
  const city=(code,times)=>`<span><b>${code}</b><small>${clockIn(code)}</small>${weatherNow(code)}${times.join('')}</span>`;
  const columns=[city(base,atBase),city(away,atAway)];
  if(!going||(turn&&landing&&Date.now()>=landing))columns.reverse(); // on the way home
  return columns.join('<i>\u2708</i>');
}
function showToday(){
  const day=iso(new Date());
  $('today').innerHTML=trips.filter(t=>t.out.date===day||(t.type==='layover'&&t.ret.date===day))
    .map(t=>`<div class="today" data-today="${t.id}" data-keep>${todayCard(t,day)}</div>`).join('');
}
document.getElementById('today').onclick=e=>{
  const c=e.target.closest('[data-today]');
  if(c)detail(trips.find(t=>t.id===+c.dataset.today));
};
setInterval(showToday,10000);
