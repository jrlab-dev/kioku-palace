import * as T from 'three';

// Batch small static fixtures. All printed surfaces share a single texture.
export function studio(scene){
 let seed=387, count=0;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const cv=document.createElement('canvas');cv.width=2048;cv.height=2048;
 const g=cv.getContext('2d'), labels=new Map(), solids=[], signs=[];
 function label(key,draw){
   if(labels.has(key))return labels.get(key);
   const i=count++,u=i%8,v=Math.floor(i/8);
   if(i>=128)throw Error('atlas');
   g.save();g.translate(256*u,128*v);g.beginPath();g.rect(0,0,256,128);g.clip();draw(g);g.restore();
   const tile=[u/8+.001,1-(v+1)/16+.001];labels.set(key,tile);return tile;
 }
 function panel(tile,x,y,z,w,h,ry=0,rx=0){
   const a=new T.Vector3(),e=new T.Euler(rx,ry,0,'YXZ');
   for(const [s,t] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
     a.set((s-.5)*w,(t-.5)*h,0).applyEuler(e);
     signs.push(a.x+x,a.y+y,a.z+z,tile[0]+.123*s,tile[1]+.0605*t);
   }
 }
 const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,12),ball=new T.IcosahedronGeometry(1,1);
 function geo(shape,color,x,y,z,w,h,d,ry=0,rx=0,rz=0){
  const c=new T.Color(color),m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(w,h,d)),v=new T.Vector3();
  const attr=shape.attributes.position;
  for(let i=0;i<(shape.index?.count??attr.count);i++){
    v.fromBufferAttribute(attr,shape.index?shape.index.getX(i):i).applyMatrix4(m);
    solids.push(v.x,v.y,v.z,c.r,c.g,c.b);
  }
 }
 const box=(...a)=>geo(cube,...a),rod=(...a)=>geo(cylinder,...a),orb=(...a)=>geo(ball,...a);
 function finish(){
  for(const [data,stride] of [[solids,6],[signs,5]]){
   if(!data.length)continue;
   const geo=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(new Float32Array(data),stride);
   geo.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0));
   geo.setAttribute(stride===6?'color':'uv',new T.InterleavedBufferAttribute(buffer,stride-3,3));
   let mat;
   if(stride===6){geo.computeVertexNormals();mat=new T.MeshLambertMaterial({vertexColors:true})}
   else{const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;mat=new T.MeshBasicMaterial({map:tex,toneMapped:false,side:T.DoubleSide})}
   const obj=new T.Mesh(geo,mat);obj.receiveShadow=obj.castShadow=stride===6;scene.add(obj)
  }
 }
 return {rand,box,rod,orb,panel,label,finish};
}
export function grain(seed=12){
 const n=256,data=new Uint8Array(n*n*4);
 for(let i=0;i<data.length;i+=4){
   seed=Math.imul(1664525,seed)+1013904223>>>0;
   data[i]=seed>>24;data[i+1]=seed>>16;data[i+2]=seed>>8;data[i+3]=255;
 }
 const tex=new T.DataTexture(data,n,n);tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 return tex;
}
export function surface(mat,noise,code){
 mat.customProgramCacheKey=()=>code;
 mat.onBeforeCompile=s=>{
  s.uniforms.micro={value:noise};
  s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying vec3 wp;uniform sampler2D micro;\n'+s.fragmentShader.replace('#include <opaque_fragment>',code+'\n#include <opaque_fragment>');
 }
}
