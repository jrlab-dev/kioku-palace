import * as T from 'three';
import {studio,grain,surface} from './art.js?v=evening1';
export function dressStore(scene,model){
 const {box,rod,panel,label,rand,finish}=studio(scene);
 const noise=grain(),pi=Math.PI;
 scene.fog=new T.FogExp2(0x29364d,.015);
 const sky=new T.Mesh(new T.SphereGeometry(145,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 v; void main(){vec3 p=normalize(v);float y=max(0.,p.y);vec3 c=mix(vec3(.08,.13,.24),vec3(.41,.46,.57),exp(-y*5.));c+=vec3(.29,.12,.02)*exp(-y*15.)*smoothstep(-.3,.9,-p.x);gl_FragColor=vec4(c,1.);}' }));
 scene.add(sky);
 const used=new Set();
 model.traverse(o=>{
  if(!o.isMesh)return;
  const m=o.material,n=m.name;
  if(m.transparent)o.castShadow=false;
  if(used.has(m))return;used.add(m);
  if(n==='舗装'){
    m.color.set(0x636577);m.roughness=.64;
    surface(m,noise,`
      vec2 p=wp.xz;
      vec3 t=texture2D(micro,p*.36).xyz;
      float l=pow(max(0.,1.-abs(p.x)*.13),.55)*exp(-abs(p.y-6.)*.38);
      float signLight=exp(-length((p-vec2(5.,9.))*vec2(.66,.35)));
      float carShadow=smoothstep(.68,1.3,min(length((p-vec2(4.,12.))*vec2(1.,.47)),length((p-vec2(-4.,16.))*vec2(1.,.47))));
      outgoingLight=outgoingLight*vec3(.23,.28,.40)+vec3(.48,.38,.24)*(l+signLight*.46);
      outgoingLight*= (.6+t.x*.78)*(carShadow*.95+.05);
      outgoingLight+=vec3(1.,.82,.46)*l*t.z*.24*pow(abs(sin(p.x*1.3)),6.);
    `);
  }else if(n==='床'){
    m.roughness=.43;
    surface(m,noise,`
      vec2 p=wp.xz;
      vec2 proj=p+(p-cameraPosition.xz)*1.64;
      vec2 d=abs(vec2(abs(proj.x)-2.6,mod(proj.y+.5,3.)-1.5));
      vec2 edge=max(d-vec2(1.,.12),vec2(0.));
      float ref=exp(-length(edge)*4.)*step(abs(proj.y+2.),7.0);
      float aisle=abs(mod(p.y+5.,3.)-1.5);
      float q=length(max(vec2(abs(p.x-1.)-3.,aisle-.45),vec2(0.)));
      float shadow=mix(1.,smoothstep(.0,.48,q),step(-4.4,p.y)*step(p.y,3.4));
      shadow*=smoothstep(0.,.45,min(4.94-p.x,min(p.x+4.5,p.y+7.97)));
      outgoingLight=outgoingLight*(.46+.52*shadow)*(.91+.16*texture2D(micro,p*.13).x)+ref*vec3(.8,.84,.87)*shadow;
    `);
  }else if(n==='銀色'){m.metalness=.34;m.roughness=.32;m.color.set(0x98a2ab)}
  else if(n==='透明ガラス'){
    m.opacity=.11;m.color.set(0x96bbca);m.roughness=.11;
    surface(m,noise,`
     vec3 r=reflect(normalize(wp-cameraPosition),inverseTransformDirection(normal,viewMatrix));
     vec2 p=wp.xz+r.xz*(2.66-wp.y)/max(.01,r.y);
     float strip=(1.-smoothstep(.01,.12,abs(mod(p.y+.5,3.)-1.5)))*step(abs(abs(p.x)-2.6),1.)*step(.05,r.y);
     outgoingLight+=vec3(.72,.83,1.)*(strip*3.+.16+smoothstep(.7,.98,abs(r.x))*.17);
    `);
  }else if(n==='白い塗装'||n==='粉体塗装_アイボリー'||n==='壁'||n==='白紙'||n==='ご飯'||n==='商品印刷'||n.startsWith('商品色')){
    surface(m,noise,`
     float exterior=smoothstep(6.,8.,wp.z);
     float row=abs(mod(wp.z+5.,3.)-1.5);
     float depth=min(4.91-wp.x,min(wp.z+7.91,row-.45));
     if(wp.x< -2.1||wp.x>4.1||wp.z>3.1||wp.z< -4.1||wp.y>1.34)depth=min(4.91-wp.x,wp.z+7.91);
     float occl=mix(.41,1.,smoothstep(-.33,.06,depth));
     float lamp=(1.-smoothstep(-.14,.07,depth))*smoothstep(.15,.3,wp.y)*(1.-smoothstep(1.85,2.1,wp.y));
     float level=mod(wp.y-.342,.39);
     float shadowEdge=1.-smoothstep(.0,.15,min(abs(level),.39-level));
     float back=smoothstep(.06,.46,-depth);
     occl*=1.-(.46*shadowEdge+.28*back)*step(wp.y,1.96)*step(.28,wp.y)*smoothstep(.04,.22,-depth);
     outgoingLight=(outgoingLight*occl+diffuseColor.rgb*vec3(.35,.43,.49)*lamp)*mix(vec3(1.),vec3(.15,.21,.34),exterior);
     if(wp.y>2.68&&wp.y<2.74)outgoingLight*=.83+.17*smoothstep(.0,.012,min(abs(fract(wp.x*1.67)-.5),abs(fract(wp.z*1.67)-.5)));
    `);
  }else if(n==='黄色帯'){m.emissive.set(0xff9604);m.emissiveIntensity=.72}
  else if(n.startsWith('既存車')){m.color.multiplyScalar(.38);m.roughness=.31;}
 });
 // Neighborhood beyond the forecourt
 box('#242a32',0,-.17,5,140,.2,140);
 for(let k=0;k<37;k++){
   const a=k*2*pi/37,r=29+rand()*14,x=Math.sin(a)*r,z=Math.cos(a)*r,h=3+rand()*8;
   box('#202737',x,h/2,z,6,h,5,a);
   for(let y=1.65;y<h;y+=2.45)for(let i=-2;i<=2;i++){
     box(rand()<.27?'#b69261':'#111929',x+Math.cos(a)*i-2.51*Math.sin(a),y,z-Math.sin(a)*i-2.51*Math.cos(a),.72,.78,.04,a)
   }
 }
 for(const side of [-1,1]){
  for(const z of [-5,9,23]){
   rod('#414651',side*10,3.7,z,.13,7.4,.13);box('#313746',side*10,6.9,z,1.85,.09,.09);
   for(let b=-1;b<=1;b++)box('#161922',side*10+b*.76,6.99,z,.016,.016,14.1);
  }
  for(let i=0;i<11;i++)box('#7d8082',side*7.45,.35,6.8+i*1.3,.14,.65,1.28);
 }
 for(let x=-6;x<6;x+=1.5)box('#414451',x+.75,2.813,6.33,1.492,.1,.38);
 for(const x of [-3.25,-3.75,-4.25])box('#344047',x,.37,7.22,.32,.021,.01);
 const colors=['#19605c','#b13828','#294f75','#93401e','#7c3641','#1b6264'];
 function print(text,sub,bg,fg='#fff'){
  return label(text+sub+bg,g=>{
    g.fillStyle=bg;g.fillRect(0,0,256,128);g.fillStyle=fg;g.textAlign='center';g.font='bold 54px sans-serif';g.fillText(text,128,69,238);
    g.font='600 24px sans-serif';g.fillText(sub,128,106,228);
  });
 }
 const names=['天然水','緑茶','果汁','ソーダ','麦芽','ビール','珈琲','紅茶','醤油','味噌','塩','ミルク','カフェ','たまご','鮭','昆布','梅','焼肉','抹茶','プリン'];
 function pack(i){
  return label('pack'+i,g=>{
   g.fillStyle=colors[i%6];g.fillRect(0,0,256,128);g.fillStyle='#fff6db';g.beginPath();g.ellipse(122,62,95,54,-.1,0,7);g.fill();
   g.fillStyle='#202a37';g.textAlign='center';g.font='900 47px serif';g.fillText(names[i],124,78,153);
   g.fillStyle='#e8bd57';g.fillRect(0,118,256,6);g.fillRect(0,3,256,5);
  })
 }
 function tag(i){
  return label('tag'+i,g=>{
   g.fillStyle='#f6f3e9';g.fillRect(0,0,256,128);g.fillStyle=i%4?'#1c2836':'#b22122';g.font='bold 33px sans-serif';g.fillText((['サンドイッチ','ミックス','たまご','いちご','冷凍食品','アイス','菓子パン','お菓子','日用品','栄養ドリンク','加工食品','ホットスナック'][i-24]||names[i]||'おすすめ'),10,41,232);g.font='800 68px sans-serif';g.fillText(String([108,148,178,238,198,128,158,278][i%8]),92,110);g.font='26px sans-serif';g.fillText('円',211,110);
   for(let j=7;j<71;j+=3){g.fillStyle='#19222a';g.fillRect(j,65,1+rand()*1.8,40)}
  })
 }
 function shelf(x,z,w,a,title,type,base){
   const front=(t,u,y,v,sw,sh)=>panel(t,x+u*Math.cos(a)+v*Math.sin(a),y,z-u*Math.sin(a)+v*Math.cos(a),sw,sh,a);
   const tall=type!=='low',levels=tall?[.34,.73,1.12,1.51]:[.18,.51,.84,1.17],d=type==='side'?.4:tall?.45:.22;
   if(title)front(print(title,'PALACE  MART',colors[base%6]),0,2.145,d-.042,Math.min(w*.87,.66),.185);
   const n=Math.floor(w/.2);
   levels.forEach((y,k)=>{
     const i=(base+k%2);
     for(let j=0;j<Math.max(2,Math.floor(w/.6));j++)front(tag(type==="sand"?24+j%2:type==="bento"?17:type==="low"?base:type==="rice"?14+(k+j)%3:base+(j+k)%2),-w/2+.28+j*.58,y+.017,d+.02,.137,.057);
     if(type==='low')return;
     for(let j=0;j<n;j++){
       const u=-w/2+.08+(j+.5)*(w-.16)/n;
       if(type==='side'||type==='milk')front(pack(base+(j+k)%2),u,y+.139,d-.123,.067,.102);
       if(type==='cup')front(pack(base+(j+k)%3),u,y+.09,d-.102,.085,.089);
       if(type==='rice')front(pack(base+(j+k)%3),u,y+.12,d-.129,.052,.036);
       if(type==='bento')front(pack(17),u+.01,y+.058,d-.086,.09,.04);
       if(type==='sweet')front(pack(18+(j+k)%2),u,y+.067,d-.104,.068,.05);
     }
   });
 }
 for(const [z,w,title,base] of [[-1.5,2.4,'お茶・水',0],[-4,2.4,'ジュース',2],[-6.7,2.8,'お酒',4]])shelf(5.3,z,w,-pi/2,title,'side',base);
 for(const [x,w,title,type,i] of [[-4,1.5,'お弁当','bento',17],[-2.6,1.4,'おにぎり','rice',14],[-1.2,1.4,'サンドイッチ','sand',12],[.2,1.4,'デザート','sweet',18],[1.5,1.4,'チルド飲料','milk',6],[3.6,2.4,'カップ麺','cup',8]])shelf(x,-8.35,w,0,title,type,i);
 for(const z of [2.5,-.5,-3.5])for(const side of [-1,1])for(let j=0;j<4;j++)shelf(-1.25+1.5*j,z+side*.225,1.5,side===1?0:pi,'','low',z===2.5?(j===3?33:32):z===-.5?31:side===1?(j<2?30:4):j<2?29:28);
 for(const [x,txt] of [[-3.25,'もえるごみ'],[-3.75,'ペットボトル'],[-4.25,'缶・びん']])panel(print(txt,'RECYCLE','#325d60'),x,.52,7.224,.35,.13);
 for(const [x,y,z,a,w,h,t,sub] of [[-4.607,1.49,.9,pi/2,.386,.225,'お会計','お支払い方法を選択'],[-4.776,1.87,4.30,pi/2,.418,.19,'COFFEE','HOT   |   ICE'],[-4.50,1.35,5.365,pi,.44,.245,'ATM','お取引を選択'],[-3.50,1.02,5.365,pi,.55,.245,'コピー','カラー  /  白黒']])panel(print(t,sub,'#175369'),x,y,z,w,h,a);
 for(const [x,z,a,title,sub] of [[5.797,3.4,-pi/2,'トイレ','RESTROOM'],[-5.797,-6,pi/2,'事務所','STAFF ONLY']])panel(print(title,sub,'#344659'),x,1.65,z,.42,.217,a);
 for(const z of [-.7,2.6]){
  const x=z>0?-5:-4.95;
  panel(print('揚げたて','HOT SNACKS','#a52b13'),x+.307,1.77,z,.65,.10,pi/2);
  for(const y of [1.23,1.46,1.68])panel(tag(35),x+.297,y,z+.16,.124,.04,pi/2);
 }
 panel(print('だし香る おでん','あったか','#863d22'),-4.55,1.173,.39,.46,.145,pi/2);
 panel(print('挽きたて','COFFEE','#58372a'),-4.63,.87,4.3,.66,.34,pi/2);
 panel(print('レジ','お会計','#2c5454'),-4.265,.85,1.36,.7,.25,pi/2);
 // Small backlit displays on the shopfront and station details.
 for(const [x,t,sub,bg] of [[-4.72,'挽きたて','COFFEE','#644131'],[-3.27,'お弁当','毎日できたて','#ad3b24'],[4.99,'朝ごはん','おにぎり','#226154']]){
   panel(print(t,sub,bg),x,1.66,6.032,.69,.57);
   panel(print('PALACE','MART','#4e5760'),x,1.66,6.028,.69,.57,pi);
 }
 for(const x of [-5.94,5.94])box('#444e57',x,1.35,6.13,.118,2.7,.14);
 for(const y of [2.9,3.42])box('#333944',0,y,6.255,12.29,.04,.014);
 for(const y of [4.45,5.91])box('#373841',5,y,9.158,2.6,.045,.02);
 for(const x of [-2.8,-.2])box('#5a6265',x,.19,6.08,.14,.38,.17);
 for(const z of [-1.5,-4,-6.7]){
   for(let j=-1;j<2;j++){
     box('#343940',4.85,1.91,z+j*.7,.042,.066,.65);
     for(let i=0;i<9;i++)box('#1a252d',4.825,1.91,z+j*.7+i*.063-.25,.01,.021,.038);
   }
 }
 for(const [x,t,sub] of [[.3,'アイス','ICE CREAM'],[3.25,'冷凍食品','FROZEN']]){
   panel(print(t,sub,'#265477'),x,1.417,-3.94,.86,.15,pi);
   box('#36474f',x,1.395,-3.902,.88,.19,.043);
 }
 for(const z of [-.7,2.6]){
   const x=z>0?-5:-4.95;
   panel(print('ホットスナック','揚げたて','#aa3717'),x+.313,1.71,z,.62,.096,pi/2);
   for(let j=0;j<3;j++)for(let k=0;k<4;k++)rod('#c78335',x+.13,1.27+j*.22,z-.205+k*.137,.051,.065,.052,0,0,.51);
 }
 for(const [x,z,a] of [[5.79,3.4,-pi/2],[-5.79,-6,pi/2]]){
   box('#57626a',x,1.008,z-.33*Math.sign(a),.064,.16,.09);
   box('#969890',x+.035*Math.sign(a),1.04,z-.27*Math.sign(a),.06,.034,.18);
 }
 for(let i=0;i<6;i++){
   const x=-5.08+(i%2)*.28,z=.13+Math.floor(i/2)*.30;
   rod(i%2?'#c7894a':'#ffebba',x,1.335,z,.076,.08,.07,0,0,.2);
 }
 for(const [x,z,t,col,sub] of [[3.25,2.959,'栄養ドリンク','#9e3524','HEALTH'],[.5,2.959,'日用品','#3b7472','DAILY'],[2,-.041,'お菓子','#954056','SNACKS'],[-.5,-3.041,'パン','#9f5e2f','BAKERY'],[3,-3.041,'お酒','#454f7b','LIQUOR']]){
   box('#333942',x,1.4,z-.04,.68,.185,.04);
   panel(print(t,sub,col),x,1.4,z,.66,.16);
 }
 for(const [x,z,t] of [[.5,2.035,'加工食品'],[2,-.966,'お菓子']]){
   box('#333942',x,1.4,z+.04,.68,.185,.04);panel(print(t,'PALACE MART','#375b63'),x,1.4,z,.66,.16,pi);
 }
 finish();
}
