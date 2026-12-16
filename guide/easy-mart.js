// Use the same artwork for the menu, storefront and pole on every platform.
function artwork(file) {
  const image = new Image();
  image.src = new URL(file, import.meta.url).href;
  return image.decode().then(() => image, () => null);
}
const signs = Promise.all([artwork('easy-plate.webp?v=champion1'), artwork('easy-tower.webp?v=champion1')]);

export async function menuLogo(heading) {
  const [plate] = await signs;
  if (!plate) return;
  const canvas = document.createElement('canvas');
  canvas.width = 1100;
  canvas.height = 240;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.getContext('2d').drawImage(plate,986,0,1100,240,0,0,1100,240);
  heading.setAttribute('aria-label',heading.textContent);
  heading.replaceChildren(canvas);
}

export async function lightBoxes(T,scene,classic=false) {
  const [plate,tower] = await signs;
  function panel(image,w,h) {
    if (!image) {
      image = document.createElement('canvas');
      image.width = w; image.height = h;
      const g = image.getContext('2d');
      g.fillStyle = '#ffe500'; g.fillRect(0,0,w,h);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 144px sans-serif'; g.fillStyle = '#432117';
      g.fillText('EASY MART', w/2,h/2,w*.88);
    }
    const map = new T.Texture(image);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    map.needsUpdate = true;
    return new T.MeshBasicMaterial({map,toneMapped:false});
  }
  function add(geometry,material,x,y,z,angle=0) {
    const mesh = new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.rotation.y = angle;
    scene.add(mesh);
  }
  const front = panel(plate,3072,240), pole = panel(tower,768,512);
  if (classic) {
    add(new T.PlaneGeometry(13,.87),front,0,2.35,7.58);
  } else {
    add(new T.BoxGeometry(12.34,.988,.36),new T.MeshLambertMaterial({color:0x3c414a}),0,3.27,6.366);
    add(new T.PlaneGeometry(12.32,.96),front,0,3.27,6.55);
    const windowSign = new T.PlaneGeometry(.69,.50);
    for (const x of [-4.72,-3.27,4.99]) add(windowSign,pole,x,1.66,6.024,Math.PI);
  }
  const poleSign = new T.PlaneGeometry(2.615,classic ? 2 : 1.73);
  for (const side of [1,-1]) {
    add(poleSign,pole,5,5.2,9+side*(classic ? .219 : .196),side===1 ? 0 : Math.PI);
  }
}
