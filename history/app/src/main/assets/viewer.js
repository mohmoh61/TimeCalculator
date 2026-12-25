/* full screen photos: pinch or double tap to zoom, swipe between them, save or share */
(()=>{
  const big=document.getElementById('big'),img=big.querySelector('img');
  let list=[],at=0,s=1,x=0,y=0,start=null,lastTap=0,moved=false;
  const points=new Map();
  function draw(){
    const mx=Math.max(0,(img.offsetWidth*s-big.clientWidth)/2),my=Math.max(0,(img.offsetHeight*s-big.clientHeight)/2);
    x=Math.min(mx,Math.max(-mx,x));y=Math.min(my,Math.max(-my,y));
    img.style.transform=`translate(${x}px,${y}px) scale(${s})`;
  }
  function open(i){
    at=(i+list.length)%list.length;s=1;x=y=0;img.src=list[at];draw();
    for(const id of['bigPrev','bigNext'])document.getElementById(id).hidden=list.length<2;
  }
  window.viewPhoto=el=>{
    const all=[...(el.closest('.photos')||el.parentNode).querySelectorAll('img')];
    list=all.map(i=>i.src);big.hidden=false;points.clear();open(all.indexOf(el));
  };
  // middle of the fingers (from the screen centre) and the gap between two of them
  function grip(){
    const p=[...points.values()],a=p[0],b=p[1]||p[0];
    return{x:(a.x+b.x)/2-big.clientWidth/2,y:(a.y+b.y)/2-big.clientHeight/2,d:Math.hypot(a.x-b.x,a.y-b.y),n:p.length};
  }
  const hold=()=>{start=points.size?{...grip(),s,tx:x,ty:y}:null};
  big.addEventListener('pointerdown',e=>{
    if(e.target.closest('button'))return;
    if(!points.size)moved=false;else moved=true;
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});big.setPointerCapture(e.pointerId);hold();
  });
  big.addEventListener('pointermove',e=>{
    if(!points.has(e.pointerId))return;
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const g=grip();
    if(Math.hypot(g.x-start.x,g.y-start.y)>10)moved=true;
    s=g.n>1&&start.d?Math.min(6,Math.max(1,start.s*g.d/start.d)):start.s;
    x=g.x-(start.x-start.tx)*s/start.s;y=g.y-(start.y-start.ty)*s/start.s;
    if(s===1&&g.n===1){img.style.transform=`translateX(${g.x-start.x}px)`;return}
    draw();
  });
  function up(e){
    if(!points.has(e.pointerId))return;
    const g=grip(),was=start;points.delete(e.pointerId);
    if(points.size)return hold();
    if(s===1&&was.n===1&&Math.abs(g.x-was.x)>60&&list.length>1&&e.type==='pointerup')return open(at+(g.x<was.x?1:-1));
    if(!moved&&e.type==='pointerup'){
      if(e.timeStamp-lastTap<300){
        const k=s>1?1:2.5;x=g.x*(1-k);y=g.y*(1-k);s=k;lastTap=0;
      }else lastTap=e.timeStamp;
    }
    draw();
  }
  big.addEventListener('pointerup',up);big.addEventListener('pointercancel',up);
  document.getElementById('bigClose').onclick=()=>{big.hidden=true};
  document.getElementById('bigPrev').onclick=()=>open(at-1);
  document.getElementById('bigNext').onclick=()=>open(at+1);
  const data=()=>list[at].slice(list[at].indexOf(',')+1);
  document.getElementById('bigSave').onclick=()=>{
    if(window.Native&&Native.savePhoto)say(Native.savePhoto(data())?'Saved to gallery':'Could not save the photo');
  };
  document.getElementById('bigShare').onclick=()=>{
    if(window.Native&&Native.sharePhoto&&!Native.sharePhoto(data()))say('Could not share the photo');
  };
})();
