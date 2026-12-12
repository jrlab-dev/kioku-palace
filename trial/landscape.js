import * as T from 'three';
import {studio,surface,grain} from './art.js?v=grove1';
import {elevationAt} from './route.js?v=mountain15-20260926-assoc3';

export function landscape(scene,model){
 const {rand,box,orb,rod,label,panel,finish}=studio(scene);
 const pi=Math.PI,noise=grain(),G=(x,y)=>elevationAt(-y)+Math.max(0,Math.abs(x)-3)*.10+.055*Math.sin(x*.64)*Math.cos(y*.33);
 const palette={Bark:0x594132,Cedar:0xa1663c,Cedar_Light:0xc18c53,Granite:0x81857e,Warm_Stone:0xbab7a9,Moss:0x627237,Mossy_Ground:0x586b38,Path_Sand:0xb5956f,Roof_Charcoal:0x304144,Torii_Vermilion:0xb43820,Red_Lit_Edge:0xcd4823,Warm_Asphalt:0x555962};
 const seen=new Set();
 model.traverse(o=>{
  if(!o.isMesh)return;
  // Open a sightline between the near posts of the water pavilion.
  if(o.material.name==='Cedar'){
   o.updateWorldMatrix(true,false);
   const pos=o.geometry.attributes.position,point=new T.Vector3(),inv=o.matrixWorld.clone().invert();
   for(let i=0;i<pos.count;i++){
    point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
    if(Math.abs(point.x+1.85)<.17&&Math.abs(point.z+41.75)<.17&&point.y>8.36){
     point.x+=.39;point.applyMatrix4(inv);pos.setXYZ(i,point.x,point.y,point.z)
    }
    if(Math.abs(point.x+.8)<.16&&Math.abs(point.z+76.1)<.17&&point.y>20.78){
     point.z+=.57;point.applyMatrix4(inv);pos.setXYZ(i,point.x,point.y,point.z)
    }
   }
   pos.needsUpdate=true;
  }
  const m=o.material,n=m.name;if(seen.has(m))return;seen.add(m);
  if(n==='Brass'){m.metalness=.28;m.roughness=.33;m.color.set(0xe9ac48)}
  if(n==='Stream'){
   m.color.set(0x478487);m.roughness=.21;
   surface(m,noise,`vec2 t=wp.xz*vec2(.12,.58);
   float ripple=texture2D(micro,t).g;
   outgoingLight+=vec3(.15,.27,.36)*ripple+vec3(.34)*smoothstep(.73,.98,ripple);`);return;
  }
  if(!palette[n])return;
  m.color.set(palette[n]);m.roughness=.89;
  const wood=/Cedar|Torii|Bark|Edge|Roof/.test(n),ground=n==='Mossy_Ground',trail=n==='Path_Sand';
  const detail=wood?`
    vec2 uv=abs(inverseTransformDirection(normal,viewMatrix).y)>.7?wp.xz:vec2(wp.x+wp.z,wp.y);
    if(abs(wp.x)<1.7&&wp.z< -20.&&wp.z> -33.)uv=uv.yx;
    float bend=texture2D(micro,uv*vec2(.04,.008)).r;
    float ring=sin(uv.x*116.+.7*sin(uv.x*21.)+bend*8.);
    float fiber=texture2D(micro,uv*vec2(.61,.025)).g;
    outgoingLight*=.74+.069*ring+.38*fiber+.10*big;
    outgoingLight*=.85+.15*smoothstep(.02,.32,abs(wp.y-floor(wp.y))+.08);
  `:`
    outgoingLight*=.53+.45*fine+.25*mid+.23*big;
    float moss=smoothstep(.62,.87,big*.6+.4*mid)*smoothstep(1.12,2.1,abs(wp.x));
    outgoingLight*=mix(vec3(1.),vec3(.43,.68,.33),moss);
    ${ground?'outgoingLight*=mix(vec3(.55,.62,.55),vec3(1.09,1.05,.79),smoothstep(.22,.75,big*.65+mid*.35));':''}
    ${trail?'outgoingLight*=mix(vec3(1.),vec3(.35,.43,.19),smoothstep(.92,1.68,abs(wp.x)+.32*(big-.5)));':''}
  `;
  surface(m,noise,`
   vec2 st=wp.xz+wp.y*vec2(.37,.61);
   float big=texture2D(micro,st*.007).x;
   float mid=texture2D(micro,st*.054).y;
   float fine=texture2D(micro,st*.47).z;
   ${detail}
   float dap=texture2D(micro,wp.xz*.013+wp.y*.009).y*.65+texture2D(micro,st*.048).x*.35;
   outgoingLight*=mix(vec3(.46,.56,.68),vec3(1.12,1.045,.96),smoothstep(.3,.66,dap));
  `);
 });
 // Reuse one crown mesh for all branch tips, in small groups for frustum culling.
 const points=new DataView(Uint8Array.from(atob(model.userData.grove),c=>c.charCodeAt(0)).buffer);
 const coords=[],colors=[],groups=new Map();
 function leaf(x,y,z,l,a,c){
  const dx=Math.cos(a)*l,dz=Math.sin(a)*l,h=(rand()-.5)*l*1.4;
  const A=[x-dx,y-h,z-dz],B=[x+dx,y+h,z+dz],L=[x+dz*.51,y+l*.25,z-dx*.51],R=[x-dz*.51,y-l*.12,z+dx*.51];
  coords.push(...A,...R,...B,...A,...B,...L);
  for(let k=0;k<6;k++)colors.push(c.r,c.g,c.b)
 }
 for(let i=0;i<136;i++){
  let x=rand()*2-1,z=rand()*2-1,y=rand()*2-1;
  const r=Math.max(1,Math.hypot(x,z,y));x/=r;y/=r;z/=r;
  const c=new T.Color().setHSL(.196+rand()*.058,.32+rand()*.29,.245+y*.135+rand()*.17);
  leaf(x,y*.55,z*.91,.104+rand()*.15,rand()*6.28,c);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 for(let i=0;i<points.byteLength;i+=8){
  const [x,y,z,s]=[0,2,4,6].map(k=>points.getInt16(i+k,true)/100);
  const key=Math.floor(z/23);
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push([x,y,z,s])
 }
 const dummy=new T.Object3D();
 const farther=Array.from({length:6},()=>[]);
 function crown(x,y,z,r){
  const row=farther[Math.min(5,Math.max(0,Math.floor(-z/23)))];
  for(let i=0;i<3;i++)row.push([x+Math.cos(2.1*i)*.98,y+Math.sin(i*1.5)*.46,z+Math.sin(i*2.1)*.99,r])
 }
 function renderGrove(rows){
 for(const points of rows){
  if(!points.length)continue;
  const trees=new T.InstancedMesh(geo,mat,points.length);
  points.forEach(([x,y,z,s],i)=>{
   dummy.position.set(x,y,z);dummy.rotation.set(0,rand()*6.28,0);dummy.scale.setScalar(s*1.09);dummy.updateMatrix();trees.setMatrixAt(i,dummy.matrix);
   trees.setColorAt(i,new T.Color().setRGB(.55+rand()*.55,.62+rand()*.44,.58+rand()*.4));
  });
  trees.castShadow=trees.receiveShadow=true;scene.add(trees)
 }
 }
 renderGrove(groups.values());
 // Low grass tufts, fallen leaves and gravel on the shoulder of the path.
 const blades=[],tints=[];
 for(let i=0;i<4800;i++){
  const y=-4+rand()*118,x=(rand()<.5?-1:1)*(1.68+rand()**1.7*6.1);
  if(Math.abs(y-35)<2.1||y<.6&&Math.abs(x)<4.45||Math.abs(x)<2.25&&y>=63&&y<=77)continue;
  const h=G(x,y)-.055;
  for(let j=0;j<4;j++){
   const a=rand()*2*pi,r=.035+rand()*.165,b=.011+rand()*.021;
   blades.push(x-b,h,-y,x+b,h,-y,x+Math.sin(a)*r,h+.08+r,-y+Math.cos(a)*r);
   const c=new T.Color().setHSL(.19+rand()*.09,.36+rand()*.26,.30+rand()*.14);
   tints.push(c.r*.24,c.g*.29,c.b*.24,c.r*.35,c.g*.38,c.b*.36,c.r,c.g,c.b);
  }
 }
 for(let i=0;i<2200;i++){
  const y=rand()*113,x=(rand()<.5?1:-1)*(.4+rand()**.47*1.2);
  if(y<13||y>21&&y<30||Math.abs(y-35)<2.3||y>56&&y<77)continue;
  const h=G(x,y)+.067,r=.012+rand()*.037;
  blades.push(x-r,h,-y,x+r,h+.007,-y+.01,x+.03,h+.017,-y+r*1.45);
  const c=new T.Color(rand()<.5?0x806039:0xcfad63);for(let k=0;k<3;k++)tints.push(c.r,c.g,c.b)
 }
 const grass=new T.BufferGeometry();grass.setAttribute('position',new T.Float32BufferAttribute(blades,3));grass.setAttribute('color',new T.Float32BufferAttribute(tints,3));grass.computeVertexNormals();
 const edge=new T.Mesh(grass,mat);edge.receiveShadow=true;scene.add(edge);
 // Hills rise beyond the forest and leave the overlook open to the sky.
 for(let j=0;j<3;j++){
  const v=[],h=[],idx=[];
  for(let i=0;i<=96;i++){
   const a=i*2*pi/96,r=42+j*11,top=G(0,55-Math.cos(a)*(r+42))+2.1+j*3.5+2.8*Math.sin(6*a+j)+rand()*2.4;
   for(const y of [-6,top]){v.push(Math.sin(a)*r,y,-55+Math.cos(a)*(r+42));h.push(.08,.16,.16)}
   if(i>0){const n=i*2;idx.push(n-2,n-1,n,n,n-1,n+1)}
  }
  const hill=new T.BufferGeometry();hill.setAttribute('position',new T.Float32BufferAttribute(v,3));hill.setIndex(idx);
  scene.add(new T.Mesh(hill,new T.MeshBasicMaterial({color:[0x395b51,0x547470,0x718987][j],side:T.DoubleSide})))
 }
 const map=label('map',g=>{
   g.fillStyle='#eae2c8';g.fillRect(0,0,256,128);
   for(let i=0;i<36;i++){g.fillStyle=i%2?'#c5cdaa':'#b3c39c';g.beginPath();g.arc(rand()*252,rand()*120,rand()*15,0,7);g.fill()}
   g.fillStyle='#364b3c';g.fillRect(0,0,256,28);g.fillStyle='#fff8dc';g.font='bold 18px serif';g.fillText('参道のご案内',12,21);
   g.lineWidth=5;g.strokeStyle='#9e4023';g.beginPath();
   const points=[[22,110],[67,76],[119,88],[170,51],[223,47]];
   points.forEach(([x,y])=>g.lineTo(x,y));g.stroke();
   for(const [i,[x,y]] of points.entries()){
    g.fillStyle='#873320';g.beginPath();g.arc(x,y,5,0,7);g.fill();
    g.font='bold 13px sans-serif';g.fillStyle='#182e24';g.fillText(['現在地','鳥居','沢の橋','手水舎','拝殿'][i],x-16,y+(i%2?-8:20)-(i===0?28:0))
   }
 });
 panel(map,2.35,G(2.35,4)+2.12,-3.715,2.23,1.31);
 const timber='#7b4123',red='#ab3621',black='#283331',rope='#c09454',gold='#d4a248';
 function shide(x,y,z,s){
  for(let j=0;j<4;j++)box('#f9f4e2',x+(j%2)*s*.108,y-j*.118*s,z+j*.012,.145*s,.187*s,.015,0,0,-.42)
 }
 // Sacred rope and folded paper streamers at the gate.
 for(let j=0;j<=36;j++){
   const x=(j-18)*.135,y=4.67+x*x*.08;
   rod(rope,x,y,-10.12,.045,.167,.045,0,0,pi/2+.155*x);
   if(j%6===3)shide(x,y-.09,-10.07,.68)
 }
 for(let j=-2;j<=2;j++){
   const x=j*.32;shide(-3+x,24.29,-93+Math.sqrt(.89*.89-x*x),.87);
 }
 // Carved faces, curled manes, paws and plinths.
 for(const side of [-1,1]){
  const x=side*2.1,y=22.2;
  box('#676b62',x,y+.42,-85,1.38,.12,1.36);
  for(const dir of [-1,1]){
   orb('#aaa99c',x+.25*dir,y+.95,-84.58,.16,.53,.18);
   orb('#b4b3a4',x+.26*dir,y+.57,-84.47,.2,.13,.23);
   orb('#4b4b40',x+.18*dir,y+1.97,-84.37,.055,.048,.052);
   box('#888878',x+.19*dir,y+2.05,-84.37,.24,.075,.10,0,0,.29*dir);
   for(let k=0;k<6;k++){const a=k*pi/6;orb('#858679',x+dir*Math.sin(a)*.48,y+1.87+.47*Math.cos(a),-84.94,.158,.17,.18)}
  }
  orb('#b5b3a2',x,y+1.81,-84.32,.241,.133,.17);
  orb('#515350',x,y+1.89,-84.20,.102,.062,.07);
  orb('#969787',x,y+1.62,-84.38,.245,.11,.16)
 }
 // Roof edge, bracket sets and the offering box.
 for(const side of [-1,1]){
  const x=side*2.06;
  box(black,x,27.25,-109.94,4.6,.18,.22,0,0,-side*.27);
  box(timber,x,27.08,-109.93,4.54,.11,.18,0,0,-side*.27);
  for(let j=0;j<12;j++){
   const u=.16+.347*j;box('#a46132',u*side,27.5-u*.274,-110.36,.12,.16,.85)
  }
 }
 for(const x of [-2.7,-.9,.9,2.7]){
  for(let j=0;j<3;j++)box(red,x,26.12+j*.18,-110.9,.42+j*.29,.15,.52);
  box('#565952',x,23.73,-110.9,.32,.27,.32);
 }
 for(let j=-12;j<=12;j++)box('#a66533',j*.221,24.84,-111.01,.052,2.24,.08);
 for(const y of [24.03,25.47,26.02,26.67])box(timber,0,y,-110.98,5.86,.13,.15);
 box(red,0,26.72,-110.44,7.14,.22,.24);
 for(const y of [23.16,24.24,24.42])box('#512f20',0,y,-107.47,2.29,.103,.108);
 for(let i=-5;i<=5;i++)box('#895125',i*.193,23.71,-107.482,.023,.98,.06);
 for(const x of [-1.03,1.03]){
  box(timber,x,23.71,-107.459,.127,1.41,.115);
  for(const y of [23.24,24.25])box(black,x,y,-107.40,.16,.21,.044)
 }
 const plaque=label('offering',g=>{g.fillStyle='#44291a';g.fillRect(0,0,256,128);g.fillStyle='#edc478';g.strokeStyle=g.fillStyle;g.lineWidth=4;g.strokeRect(7,7,242,114);g.font='bold 79px serif';g.fillText('奉 納',32,92)});
 panel(plaque,0,23.78,-107.43,.77,.40);
 for(const y of [25.39,25.51,25.87])rod(gold,0,y,-110.55,y<25.6?.438:.26,.046,y<25.6?.438:.26);
 for(let j=0;j<12;j++)rod(rope,Math.sin(j*1.65)*.035,26.07+j*.053,-110.55,.066,.087,.072);
 for(const x of [-.64,.64])shide(x,26.38,-110.36,.9);
 // Trailhead parking, benches and a roof with exposed rafters.
 for(const side of [-1,1]){
  const x=side*2.92;
  box('#545858',x,.225,2.58,2.99,.066,5.17);
  for(const xx of [1.49,4.20])box('#ddd9b6',side*xx,.261,2.61,.065,.007,4.8);
  box('#8a8a7d',x,.32,1.92,1.51,.19,.33);
  for(const u of [-.45,.45])box('#f6b244',x+u,.35,2.092,.21,.053,.014);
 }
 const park=label('P',g=>{g.fillStyle='#1a525c';g.fillRect(0,0,256,128);g.fillStyle='white';g.font='bold 93px sans-serif';g.fillText('P',17,101);g.font='bold 40px sans-serif';g.fillText('駐車場',100,77)});
 rod(black,-3.32,.93,-.02,.055,1.5,.055);panel(park,-3.32,1.71,0,1.03,.57,.45);
 for(const x of [-3.9,-2.25])box(timber,x,9.21,-43.49,.086,.65,.08);
 for(const y of [9.26,9.46])box('#c18956',-3.15,y,-43.49,2.45,.15,.08);
 for(const [x,y,z,w,dep] of [[-3.15,11.95,-43,4.5,4.4],[-2.55,24.25,-77,5.1,3.3]]){
  for(const side of [-1,1]){
   box(black,x+side*w*.25,y+.38,z,w*.54,.16,dep+.24,0,0,-side*.29);
   box(timber,x,y-.27,z+side*(dep*.5-.19),w-.19,.18,.14)
  }
  for(let i=-6;i<=6;i++)box('#996338',x+i*w*.072,y-.16,z,.114,.13,dep+.1);
 }
 for(const x of [-3.03,-2.42,-1.94])rod(rope,x,22.16,-76.68,.112,.173,.112);
 for(const z of [-76.25,-77.49])rod('#787744',-2.54,22.02,z,.053,2.42,.053,0,0,pi/2);
 for(let i=0;i<=5;i++){
   const z=-56.72-i*.78;
   rod(timber,3.37,G(3.37,-z)+.65,z,.086,1.17,.086);
 }
 for(const h of [.58,1.21])box('#785336',3.37,13.12+h,-58.68,.15,.115,4.16,0,.302);
 // Layered treeline behind the hill and a few roofs in the valley.
 for(let i=0;i<29;i++){
  const x=rand()*35-17.5,y=G(x,121);
  rod('#4c3b31',x,y+3,-121,.22,6,.22);
  crown(x,y+6,-121,1.97)
 }
 for(let j=0;j<7;j++){
   const x=20+rand()*5,z=-24-rand()*7,h=G(x,-z)-.45;
   box('#ebe0cf',x,h+.85,z,2.58,1.71,2.8);
   for(const side of [-1,1])box('#394758',x+side*.71,h+1.91,z,1.66,.14,3.12,0,0,-side*.31)
 }
 for(const side of [-1,1])for(let k=0;k<37;k++){
   const y=rand()*116,x=side*(12+rand()*9);
   if(side>0&&y>27&&y<64)continue;
   const h=G(x,y);
   rod('#524331',x,h+2.1,-y,.16,4.7,.17);
   crown(x,h+5,-y,1.78)
 }
 renderGrove(farther);
 finish();
}
