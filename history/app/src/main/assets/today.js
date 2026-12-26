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
function showToday(){
  const day=iso(new Date());
  $('today').innerHTML=trips.filter(t=>t.out.date===day||(t.type==='layover'&&t.ret.date===day)).map(t=>{
    let cities=String(t.name).toUpperCase().match(/\b[A-Z]{3}\b/g)||[];
    const going=t.out.date===day;
    if(!going)cities=[...cities].reverse(); // coming home
    const to=cities[1];
    // no landing time abroad in the roster: departure plus the usual flight time
    let arrival=0,estimated=false;
    if(!going&&t.ret.arr)arrival=cairoMoment(t.ret.date,t.ret.arr);
    else if(going&&t.out.std&&PLACES[to]){arrival=cairoMoment(t.out.date,t.out.std)+PLACES[to].min*60000;estimated=true}
    const inside=cities.length===2
      ?cities.map((c,i)=>`<span><b>${c}</b><small>${clockIn(c)}</small>${i?weatherLines(c,arrival,estimated):''}</span>`).join('<i>\u2708</i>')
      :`<b>${esc(t.name||'Flight')}</b>`;
    return`<div class="today" data-today="${t.id}" data-keep>${inside}</div>`;
  }).join('');
}
document.getElementById('today').onclick=e=>{
  const c=e.target.closest('[data-today]');
  if(c)detail(trips.find(t=>t.id===+c.dataset.today));
};
setInterval(showToday,10000);
