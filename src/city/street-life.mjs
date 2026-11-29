// Original fixed poses share the facade atlas and one mesh per activity group.
// Local +x is toward the player's left. Figure positions are in metres.
export function addStreetLife({site,M,edge,roadsideEdge,pose,grade,physicalPos}){
 const cloth=[0x376b7b,0xd08858,0x8e5255,0x57734d,0xc49b52,0x6a6583];
 function person({box,roundLink,oval},x,y,z,angle,pose,look){
  const c=Math.cos(angle),s=Math.sin(angle),turn=([a,b,d])=>[x+a*c+d*s,y+b,z-a*s+d*c];
  const coat=cloth[look%cloth.length],skin=[0xc49b79,0xd2ac8a,0xa67f64,0xc18c76][look%4];
  const hair=[0x242731,0x493c37,0x4f4345,0x30282c][look%4],pants=[0x394d56,0x536471,0x54604e][look%3];
  const limb=(a,b,w,color,depth=w)=>roundLink(turn(a),turn(b),w,depth,M.enamel,color);
  const detail=(p,w,h,d,color)=>oval(...turn(p),w,h,d,M.enamel,color,angle);
  const seated=pose==='sit',walking=pose==='walk',reaching=pose==='serve'||pose==='cart',hip=seated?.61:.98;
  for(const side of [-1,1]){
   const foot=seated?.42:walking?side*.29:side*.06;
   const knee=[side*.128,seated?.53:.54,seated?.39:foot*.47];
   limb([side*.112,hip,.01],knee,.174,pants,.18);
   limb(knee,[side*.133,.106,foot],.123,pants,.14);
   detail([side*.133,.06,foot+.047],.156,.120,.258,0x303638);
  }
  const shoulder=hip+.46;
  detail([0,hip+.035,.01],.34,.26,.257,pants);
  detail([0,hip+.259,.023],.418,.515,.286,coat);
  detail([0,shoulder+.054,.042],.102,.161,.110,skin);
  for(const side of [-1,1]){
   const forward=reaching||seated?.37:walking?-side*.20:.102;
   const upper=[side*.158,shoulder-.048,.046],elbow=[side*(reaching?.235:.205),shoulder-.220,.09+forward*.23];
   const hand=[side*(reaching?.164:.217),shoulder-(reaching?.255:.405),forward];
   limb(upper,elbow,.131,coat);limb(elbow,hand,.083,skin);
   detail(hand,.086,.112,.073,skin);
  }
  const head=shoulder+.207;
  detail([0,head,.054],.196,.268,.208,skin);
  detail([0,head+.075,.030],.206,.178,.225,hair);
  if(look%3===1)detail([0,head-.012,-.043],.194,.266,.13,hair);
  for(const side of [-1,1]){
   detail([side*.041,head+.007,.148],.020,.011,.011,0x342726);
   detail([side*.092,head-.017,.043],.026,.050,.029,skin);
  }
  detail([0,head-.030,.154],.033,.039,.038,skin);
  if(pose==='serve'||pose==='cart'){
   detail([0,head+.121,.048],.237,.083,.235,0xe5bb78);
   detail([0,head+.090,.127],.184,.032,.156,0xe5bb78);
   if(pose==='serve')detail([0,hip+.177,.16],.28,.37,.054,0xe6d3a8);
  }
  if(pose==='wait'&&look%2===0){const p=turn([.32,.04,.08]);box(p[0],p[1],p[2],.22,.62,.35,M.graphite,0xd1aa85);}
 }
 function dog({oval,roundLink},x,y,z){
  const brown=0xc48a54,dark=0x92623a,o=(a,b,c,w,h,l,t)=>oval(x+a,y+b,z+c,w,h,l,M.enamel,t);
  const leg=(a,b,w,t)=>roundLink([x+a[0],y+a[1],z+a[2]],[x+b[0],y+b[1],z+b[2]],w,w,M.enamel,t);
  o(0,.345,0,.30,.34,.70,brown);
  for(const side of [-1,1])for(const f of [-1,1])leg([side*.103,.29,f*.22],[side*.126,.06,f*.28],.089,dark);
  leg([0,.32,.25],[0,.49,.34],.195,brown);
  o(0,.52,.378,.267,.274,.30,brown);o(0,.48,.51,.178,.138,.22,0xbb865c);
  o(0,.49,.607,.100,.072,.072,0x463835);
  for(const sign of [-1,1])o(sign*.111,.51,.312,.070,.192,.112,dark);
  leg([0,.46,.31],[0,.46,.367],.204,0x954037);
  leg([0,.43,-.28],[.04,.58,-.48],.082,brown);leg([.04,.58,-.48],[.085,.69,-.55],.060,brown);
 }
 function vehicle(tools,x,z,type){
  const {box,panel}=tools,bus=type==='bus',truck=type==='truck',len=bus?8.95:truck?5.45:4.38,width=bus?2.47:truck?2.14:1.76;
  const paint=bus?0x327773:truck?0xa7bcc0:0xf0b943;
  box(x,.44,z,width,.89,len,M.enamel,paint);
  for(const side of [-1,1])for(const wheel of [-.30,.3]){
   const cx=x+side*(width*.50+.025),cz=z+len*wheel,r=bus?.49:.35;
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6,b=(i+1)*Math.PI/6,v=(u,rad)=>[cx,r+.09+Math.sin(u)*rad,cz+Math.cos(u)*rad];
    panel(v(a,r),v(b,r),v(b,r*.45),v(a,r*.45),M.graphite,0x504d4c);
    panel(v(a,r*.46),v(b,r*.46),[cx,r+.09,cz],[cx,r+.09,cz],M.zinc);
   }
  }
  if(bus){
   box(x,1.30,z,2.39,1.59,len-.11,M.glazing);box(x,2.88,z,2.46,.33,len-.12,M.enamel,0xd4d6bc);
   for(const side of [-1,1])for(const dz of [-3.3,-1.9,-.45,1,2.4,3.62])box(x+side*1.21,1.39,z+dz,.095,1.46,.11,M.steel);
   for(const dz of [-2.05,2.6]){box(x-1.23,.54,z+dz,.13,2.24,.94,M.steel);box(x-1.31,1.28,z+dz,.04,1.18,.69,M.glazing);}
   box(x,2.54,z-len*.5+.02,1.7,.47,.13,M.steel,0xffffff,M.bus);
  }else if(truck){
   box(x,1.29,z+.55,2.12,1.83,len-1.36,M.zinc,0xc7c5ab);
   box(x,1.30,z-len*.34,2,1.1,1.58,M.glazing);box(x,2.39,z-len*.34,2.07,.18,1.55,M.enamel,paint);
  }else{
   const pts=[[.92,-1.55],[1.79,-.79],[1.76,.71],[.95,1.54]];
   for(let i=0;i<3;i++){const [a,b]=pts[i],[c,d]=pts[i+1];panel([x-.76,a,z+b],[x+.76,a,z+b],[x+.76,c,z+d],[x-.76,c,z+d],i===1?M.enamel:M.glazing, i===1?paint:0xffffff);}
   for(const side of [-1,1])panel(...pts.map(([h,off])=>[x+side*.76,h,z+off]),M.glazing);
   box(x,1.78,z,.60,.20,.45,M.light);
  }
  box(x,.92,z-len/2-.02,width*.85,.15,.06,M.light);
 }
 function trolley(t,x,y,z){
  t.box(x,y+.26,z,.91,.19,1.32,M.steel);
  for(const dx of [-.34,.34]){t.brace([x+dx,y+.33,z-.50],[x+dx,y+1.13,z-.68],.07,M.steel);for(const dz of [-.42,.42])t.box(x+dx,y+.025,z+dz,.14,.26,.23,M.graphite);}
  t.brace([x-.35,y+1.12,z-.68],[x+.35,y+1.12,z-.68],.07,M.steel);
  t.box(x,y+.45,z,.76,.48,.99,M.timber);
 }
 for(const at of [1749,1889])site(at,-31,'spectators',t=>{
  for(const [row,z,id] of [[0,3.3,0],[1,4.9,3],[1,6.17,1],[2,10.25,2],[1,15.6,4],[0,18.7,5]]){
   person(t,-row*1.23,.49+row*.3,z,Math.PI*.5,'sit',id);
  }
  person(t,4,.36,3,.32,'wait',3);person(t,4.8,.36,4,2.9,'wait',1);
 });
 for(const [at,x] of [[1452,19.4],[1769,19.2],[1857,-20.8]])site(at,x,'park-walk',t=>{
  person(t,.12,.29,-1.5,.13,'walk',1);dog(t,.83,.29,.75);t.brace([.37,1.32,-1.21],[.83,.83,1.04],.036,M.graphite,0xc08951);
  person(t,-1.1,.29,-2.5,.21,'walk',0);person(t,1.25,.29,6.9,3.11,'walk',4);
 });
 // Low domestic walls and individual pitched roofs behind the existing lawn.
 for(const at of [1684,1771,1834])site(at,78,'park-homes',t=>{
  for(const [z,x,h,shade] of [[-9,0,4.5,0xdac9a6],[6,5,6,0xbfa68d],[22,-1.2,4.9,0xd9c4a4]]){
   t.box(x,.1,z,10.1,h,11.3,M.stone,shade);
   for(const f of [-1,1])t.panel([x-5.7,h+.12,z+f*6.1],[x+5.7,h+.12,z+f*6.1],[x+5.7,h+2.65,z],[x-5.7,h+2.65,z],M.zinc,0xb8997f);
   t.box(x-5.11,.86,z,.2,2.19,7.9,M.glazing);t.box(x-6,.18,z,2.15,.42,8,M.stone);
  }
 });
 for(const [at,x,bays] of [[2730,24,4],[2779,27,3]])site(at,x,'market-trade',t=>{
  for(let i=0;i<bays;i++){const z=i*8.2;
   person(t,-1.94,.67,z,-Math.PI/2,'serve',i+1);
   person(t,-5.22,.25,z-.92,Math.PI/2,'shop',i+3);
   if(i%2===0)person(t,-5.8,.25,z+.42,.92,'wait',i+2);
  }
  trolley(t,-4.4,.24,-4.9);person(t,-4.4,.26,-6.25,.02,'cart',0);
 });

 // The station entrance sits behind the rail, with a short pedestrian court.
 site(2732,-25,'market-station-entrance',t=>{
  t.box(0,.16,0,9,.15,25,M.stone);
  for(let i=0;i<2;i++){t.box(-2.3,.31,-2.2+i*1.4,.59,1.72,.98,M.steel);t.box(-1.97,1.33,-2.2+i*1.4,.11,.58,.69,M.glazing);}
  t.box(-2.1,2.1,2.2,.6,1.45,1.9,M.steel,0xffffff,M.rail);
  for(let i=0;i<4;i++)person(t,-.74+(i%2)*.62,.31,-3+i*1.34,Math.PI*1.55,'wait',i);
 });
 site(2762,-24.5,'metro-boarding',t=>{
  for(const [z,x,id] of [[-12,0,2],[-10.5,.3,5],[-3,1.0,0],[3.3,.8,3],[6,.6,1],[12,-.1,4]])person(t,x,8.43,z,Math.PI*.48,'wait',id);
 });
  for(const [at,bays] of [[3723,5],[3805,4]])site(at,edge(at,1)+19,'deliveries',t=>{
  vehicle(t,-8.25,8,'truck');trolley(t,-4.9,.25,2.5);
  person(t,-5,.25,1.4,0,'cart',4);person(t,-6.12,.25,8.75,1.4,'wait',2);
  for(let i=1;i<bays;i+=2){
   t.box(-2.5,.82,i*7.6,1.44,.18,2.3,M.timber);
   t.box(-2.5,1,i*7.6,1.34,1.00,2.12,M.timber);
   person(t,-1,.83,i*7.6-2,Math.PI,'serve',2);
  }
 });
 for(const [at,type] of [[7010,'bus'],[7059,'taxi'],[7073,'taxi']])site(at,-edge(at,-1)-6.05,'station-berth',t=>{
  t.box(0,.22,0,3.72,.1,type==='bus'?19.4:12.3,M.graphite,0xacb1a7);
  t.box(-2.42,.19,0,1.15,.25,type==='bus'?19.4:12.3,M.stone);
  vehicle(t,0,0,type);
  const queue=type==='bus'?5:2;
  for(let i=0;i<queue;i++)person(t,-2.65-(i%2)*.42,.44,2.55+i*1.14,1.41,'wait',i+1);
 });
 // Dispatch and passenger concourse face the bus loop across the covered bays.
 site(6993,-53,'concourse',t=>{
  t.box(0,.08,0,16,.28,43,M.stone);t.box(-5,.36,0,5.5,4.85,39,M.stone,0xcdc8ae);
  for(const z of [-14,-7,0,7,14]){
   t.box(-1.95,.52,z,.24,3.29,5.85,M.glazing);t.box(2.6,.32,z-3.16,.32,3.75,.38,M.steel);
  }
  t.box(.26,4.02,0,6.32,.44,38.5,M.zinc);
  t.box(-4.85,5.12,-14,4.86,2.42,9.4,M.glazing);
  t.box(-4.85,7.52,-14,5.35,.32,10.2,M.enamel,0x728c81);
  for(let i=0;i<4;i++)person(t,2+i%2,.36,-4+i*1.4,Math.PI*.38,'walk',i);
 });
 for(const [at,x] of [[6830,-34],[6895,-31]])site(at,x,'ticket-queue',t=>{
  for(let i=0;i<4;i++)person(t,.70+(i%2)*1.17,.54,i*1.72,Math.PI*.48,'walk',i+1);
 });
 site(6977,-22.3,'arrivals',t=>{for(let i=0;i<5;i++)person(t,1.1*Math.cos(i),.26,i*1.9,i%2*.9,'walk',i);});

 // The old park/river/terminal silhouettes use the same detailed pedestrian kit.
 for(const [at,x,look] of [[1448,-16,1],[1450,-16.9,3],[1471,-17.3,2],[1526,-18.7,5],
  [5907,19,3],[5910,18.2,1],[5943,18,4],[5977,39,2],[7010,-22,1],[7012,-23,4],[7061,-24,2]])
  site(at,x,'sidewalk-figure',t=>person(t,0,.37,0,look*.67,'walk',look));
 // Width and kerb come from the same roadside surface that is used by the street builder.
 // Short contiguous lengths follow the curve; the tactile strip stays on the pavement.
 const footways=[
  {start:222,end:300,side:1,kind:'shop',base:0xc5ab91},
  {start:1380,end:1464,side:-1,kind:'park',base:0xb6b9a4},
  {start:2690,end:2774,side:1,kind:'market',base:0xbdab94},
  {start:6912,end:6996,side:-1,kind:'station',base:0xb0b4b0},
 ];
 const walkers=[];
 for(const [district,way] of footways.entries()){
  const {start,end,side,kind,base}=way;
  for(let at=start+3;at<end;at+=6){
   const curb=roadsideEdge(at,side);
   site(at,side*(curb+2.28),'promenade',t=>{
    t.box(0,.242,0,3.76,.075,5.99,M.stone,base);
    t.box(-side*.94,.318,0,.26,.018,5.98,M.enamel,0xd1ad68);
    t.box(0,.318,2.70,3.63,.014,.027,M.steel,0xa5a398);
   });
  }
  // Groups face each other or their destination. Chairs and bags stay against the back edge.
  for(const [j,along] of [13,35,60].entries()){
   const at=start+along,curb=roadsideEdge(at,side);
   site(at,side*(curb+2.22),'promenade',t=>{
    const face=side*1.18,look=district+j;
    person(t,.44*side,.32,0,face,'wait',look);
    person(t,1.08*side,.32,.78,face+2.2,j===1?'shop':'wait',look+3);
    if(j!==1){
     person(t,.65*side,.32,-1.12,face+.70,'walk',look+2);
     if(kind==='park'&&j===0){dog(t,.36*side,.32,-2.14);t.brace([.60*side,1.26,-1.12],[.36*side,1,-1.88],.032,M.graphite);}
    }else if(kind==='station')trolley(t,1.18*side,.32,2.31);
    else if(kind==='shop'||kind==='market'){
     t.box(1.24*side,.32,2.28,.65,.58,.92,M.timber);t.box(1.24*side,.90,2.28,.70,.11,.96,M.steel);
    }
   });
  }
  for(const [lane,offset] of [[0,20],[1,50]]){
   const at=start+offset,across=lane===0?1.02:1.72,origin=physicalPos(at,side*(roadsideEdge(at,side)+across),grade(at));
   const mesh=site(at,side*(roadsideEdge(at,side)+across),'promenade-walker',t=>{
    person(t,0,0,0,0,'walk',district+lane+1);
    if(lane===1)person(t,.33,0,1.03,.21,'walk',district+3);
   });
   mesh.geometry.translate(-origin[0],-origin[1],-origin[2]);mesh.geometry.rotateY(-pose(at)[2]);
   mesh.geometry.computeBoundingSphere();
   walkers.push({mesh,at,side,across,phase:district*2.83+lane*6.14,period:lane?28:33});
  }
 }
 return (playerAt,time)=>{
  for(const w of walkers){
   if(Math.abs(w.at-playerAt)>650)continue;
   const phase=(time+w.phase)*Math.PI*2/w.period,at=w.at+6.6*Math.sin(phase);
   const lateral=w.side*(roadsideEdge(at,w.side)+w.across),stride=Math.cos(phase);
   w.mesh.position.fromArray(physicalPos(at,lateral,grade(at)+.32+.022*Math.abs(stride*Math.sin(time*6+w.phase))));
   // Pause and turn at each end rather than sliding backwards on the return walk.
   const turn=Math.max(0,Math.min(1,(.16-stride)/.32));
   w.mesh.rotation.y=pose(at)[2]+Math.PI*turn;
  }
 };
}
