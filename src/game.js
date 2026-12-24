import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import '@babylonjs/core/Culling/ray';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import '@babylonjs/core/Meshes/Builders/boxBuilder';
import '@babylonjs/core/Meshes/Builders/groundBuilder';
import '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import '@babylonjs/core/Meshes/Builders/torusBuilder';
import '@babylonjs/core/Meshes/Builders/sphereBuilder';
import '@babylonjs/core/Meshes/Builders/planeBuilder';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import '@babylonjs/core/Meshes/Builders/capsuleBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline';
import { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration';

const canvas = document.getElementById('renderCanvas');
const engine = new Engine(canvas, true, { preserveDrawingBuffer: false, stencil: true, antialias: true });
const scene = new Scene(engine);
scene.clearColor = new Color4(0.49, 0.69, 0.82, 1);
scene.collisionsEnabled = true;
scene.gravity = new Vector3(0, -22, 0);
scene.fogMode = Scene.FOGMODE_EXP2;
scene.fogDensity = 0.0018;
scene.fogColor = new Color3(0.49, 0.68, 0.79);

const camera = new FreeCamera('follow-camera', new Vector3(0, 5, -9), scene);
camera.minZ = 0.08;
camera.fov = 1.22;
camera.inputs.clear();
camera.setTarget(new Vector3(0,1.4,0));
const hemi = new HemisphericLight('sky-fill', new Vector3(0, 1, 0), scene);
hemi.intensity = 0.72;
hemi.groundColor = new Color3(0.28, 0.31, 0.35);
const sun = new DirectionalLight('late-afternoon-sun', new Vector3(-0.45, -1, 0.35), scene);
sun.position = new Vector3(90, 150, -70);
sun.intensity = 2.0;
const shadows = new ShadowGenerator(2048, sun);
shadows.useBlurExponentialShadowMap = true;
shadows.blurKernel = 24;
shadows.bias = 0.0005;

// Cinematic real-time rendering: tone mapping, anti-aliasing and restrained bloom.
// Keep the pipeline lightweight enough to remain practical in a browser.
const renderPipeline = new DefaultRenderingPipeline('new-york-cinematic-pipeline', true, scene, [camera]);
renderPipeline.fxaaEnabled = true;
renderPipeline.samples = 2;
renderPipeline.bloomEnabled = true;
renderPipeline.bloomThreshold = 0.82;
renderPipeline.bloomWeight = 0.16;
renderPipeline.bloomKernel = 48;
renderPipeline.imageProcessingEnabled = true;
scene.imageProcessingConfiguration.toneMappingEnabled = true;
scene.imageProcessingConfiguration.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
scene.imageProcessingConfiguration.exposure = 1.08;
scene.imageProcessingConfiguration.contrast = 1.12;

const mats = {};
function mat(name, color, roughness=0.85, metallic=0) {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = Color3.FromHexString(color);
  m.specularColor = new Color3(metallic ? 0.32 : 0.12, metallic ? 0.32 : 0.12, metallic ? 0.32 : 0.12);
  m.specularPower = Math.max(8, (1 - roughness) * 128);
  mats[name] = m;
  return m;
}
mat('asphalt','#303943'); mat('sidewalk','#b9b6aa'); mat('concrete','#a6a9a8');
mat('brick','#9b6652'); mat('stone','#b3a18a'); mat('blueglass','#294a60',0.25,0.25);
mat('glass','#497286',0.18,0.2); mat('yellow','#f2c65d',0.55); mat('white','#e8e4d9');
mat('red','#b94e3e'); mat('green','#4f7865'); mat('dark','#202a35'); mat('skin','#d8ad8a');
mat('navy','#344c70'); mat('denim','#344c70'); mat('black','#202329'); mat('wood','#76533d');
mat('neon','#e5b95c',0.35,0.1);

// Reusable hand-painted facade atlases add masonry and architectural rhythm to the
// procedural blockout while keeping the scene self-contained and lightweight.
function createFacadeMaterial(name,baseColor,jointColor,pattern){
  const texture=new DynamicTexture('facade-texture-'+name,{width:512,height:512},scene,false);
  const ctx=texture.getContext();
  ctx.fillStyle=baseColor;ctx.fillRect(0,0,512,512);
  ctx.strokeStyle=jointColor;ctx.lineWidth=2;
  if(pattern==='brick'){
    for(let row=0;row<16;row++){
      const y=row*32,offset=row%2?40:0;
      ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();
      for(let x=-offset;x<512;x+=80)ctx.strokeRect(x,y,80,32);
    }
  }else if(pattern==='stone'){
    for(let row=0;row<8;row++){
      const y=row*64,offset=row%2?56:0;
      ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();
      for(let x=-offset;x<512;x+=112)ctx.strokeRect(x,y,112,64);
    }
  }else{
    for(let x=0;x<=512;x+=128){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,512);ctx.stroke();}
    for(let y=0;y<=512;y+=128){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();}
  }
  ctx.globalAlpha=.12;
  for(let x=12;x<512;x+=47){ctx.fillStyle='#ffffff';ctx.fillRect(x,0,1,512);}
  ctx.globalAlpha=1;
  texture.update();
  const material=new StandardMaterial('facade-material-'+name,scene);
  material.diffuseTexture=texture;
  material.specularColor=new Color3(.055,.055,.055);
  material.specularPower=12;
  return material;
}
const facadeMaterials={
  brick:createFacadeMaterial('brick','#9b6652','#70473d','brick'),
  stone:createFacadeMaterial('stone','#b3a18a','#887762','stone'),
  concrete:createFacadeMaterial('concrete','#a6a9a8','#7f8585','concrete'),
  dark:createFacadeMaterial('dark','#303c49','#202a35','concrete')
};
const makeBox = (name, size, pos, material, parent=null) => {
  const mesh = MeshBuilder.CreateBox(name,{width:size[0],height:size[1],depth:size[2]},scene);
  mesh.position.set(...pos); mesh.material=material; if(parent) mesh.parent=parent;
  mesh.receiveShadows=true; return mesh;
};
const ground = MeshBuilder.CreateGround('city-ground',{width:560,height:560,subdivisions:2},scene);
ground.position.y=-0.08; ground.material=mats.asphalt; ground.receiveShadows=true;
const obstacles=[];
const vehicles=[];
const lootItems=[];

function addBuilding(x,z,w,d,h,material,kind='block') {
  const root=new TransformNode('building-root',scene);
  const base=makeBox(kind,[w,h,d],[x,h/2,z],facadeMaterials[material.name]||material,root);
  base.checkCollisions=true;shadows.addShadowCaster(base);
  obstacles.push({x,z,w,d,h});
  const roof=makeBox('roofline',[w+0.5,0.45,d+0.5],[x,h+0.2,z],mats.concrete,root);shadows.addShadowCaster(roof);
  for(let floor=1;floor<h/4.5;floor+=2){
    for(let col=0;col<Math.max(2,Math.floor(w/3.2));col++){
      const wx=x-w/2+1.7+col*3.1;
      for(const side of [-1,1]){
        const surface=z+side*d/2,wy=floor*3.05+1.3;
        makeBox('window',[1.35,1.55,.07],[wx,wy,surface+side*.08],mats.glass,root);
      }
    }
    for(let col=0;col<Math.max(2,Math.floor(d/5.2));col++){
      const wz=z-d/2+1.7+col*3.1;
      for(const side of [-1,1]){
        const surface=x+side*w/2,wy=floor*3.05+1.3;
        makeBox('window-side',[.07,1.55,1.35],[surface+side*.12,wy,wz],mats.glass,root);
      }
    }
  }
  // Street-facing entrances, stone stoops and framed shopfronts add the layered,
  // lived-in scale of a real Manhattan neighborhood.
  for(const side of [-1,1]){
    const faceZ=z+side*(d/2+.11);
    makeBox('recessed-entry-door',[1.25,2.45,.12],[x-w*.27,1.34,faceZ],mats.wood,root);
    makeBox('entry-door-glass',[.72,1.2,.035],[x-w*.27,1.72,faceZ-side*.08],mats.blueglass,root);
    makeBox('entry-door-transom',[1.45,.32,.12],[x-w*.27,2.72,faceZ],mats.glass,root);
    for(const edge of [-1,1])makeBox('entry-stone-jamb',[.16,2.7,.22],[x-w*.27+edge*.73,1.42,faceZ],mats.stone,root);
    makeBox('entry-stone-header',[1.65,.18,.24],[x-w*.27,2.82,faceZ],mats.stone,root);
    for(let step=0;step<3;step++)makeBox('stoop-step',[1.9,.18,.72],[x-w*.27,.12+step*.18,faceZ+side*(.5+step*.25)],mats.concrete,root);
    makeBox('shopfront-sign-panel',[w*.64,.55,.16],[x+w*.15,3.35,faceZ],mats.dark,root);
    for(let col=0;col<Math.max(2,Math.floor(w/4));col++){
      const count=Math.max(2,Math.floor(w/4));
      const sx=x-w*.29+col*(w*.58/(count-1));
      makeBox('shopfront-mullion',[.055,2.15,.12],[sx,1.55,faceZ+side*.05],mats.dark,root);
    }
  }
  // Window reveals and stone sills catch daylight and break up flat wall planes.
  for(let floor=1;floor<h/4.5;floor+=2){
    const wy=floor*3.05+1.3;
    for(let col=0;col<Math.max(2,Math.floor(w/3.2));col++){
      const wx=x-w/2+1.7+col*3.1;
      for(const side of [-1,1]){
        const surface=z+side*(d/2+.14);
        makeBox('window-sill',[1.55,.11,.22],[wx,wy-.86,surface],mats.stone,root);
        makeBox('window-lintel',[1.55,.1,.18],[wx,wy+.86,surface],mats.stone,root);
      }
    }
  }
  // Masonry belt courses, window lintels and occasional fire escapes give each block a
  // recognizable New York tenement silhouette without relying on external assets.
  for(let floor=1;floor<h/4.5;floor+=2){
    const band=makeBox('masonry-belt-course',[w+0.12,0.12,d+0.12],[x,floor*3.05+2.25,z],mats.stone,root);
    band.receiveShadows=true;
  }
  if(kind!=='landmark' && Math.abs(Math.round(x+z))%3===0){
    const escapeX=x+w*.22;
    for(let floor=1;floor<=Math.min(4,Math.floor(h/4.2));floor++){
      const y=floor*3.25;
      makeBox('fire-escape-platform',[5.2,.16,1.35],[escapeX,y,z+d/2+.72],mats.dark,root);
      for(const side of [-1,1]){
        makeBox('fire-escape-rail',[.12,.95,1.35],[escapeX+side*2.5,y+.5,z+d/2+.72],mats.dark,root);
        makeBox('fire-escape-rail-front',[5.1,.12,.12],[escapeX,y+.9,z+d/2+1.36],mats.dark,root);
      }
      if(floor>1){
        const ladder=MeshBuilder.CreateCylinder('fire-escape-ladder',{height:3.1,diameter:.09,tessellation:8},scene);
        ladder.position.set(escapeX+2.85,y-1.55,z+d/2+1.05);ladder.material=mats.dark;ladder.parent=root;
      }
    }
  }
  for(let side=-1;side<=1;side+=2){
    makeBox('storefront-glass',[w*0.7,2.2,0.08],[x,1.55,z+side*(d/2+0.06)],mats.glass,root);
    makeBox('storefront-awning',[w+0.4,0.32,1.0],[x,3.0,z+side*(d/2+0.35)],kind==='landmark'?mats.red:mats.dark,root);
  }
  // Rooftop silhouettes: water tanks, support legs, HVAC housings and service
  // hatches make the skyline read as a dense lived-in city from elevated views.
  if(kind!=='landmark'){
    const seed=Math.abs(Math.round(x*3+z*7));
    const tankX=x+(seed%2?-.24:.24)*w;
    const tankZ=z+(seed%3===0?.2:-.2)*d;
    const tank=MeshBuilder.CreateCylinder('rooftop-water-tank',{height:3.1,diameter:3.25,tessellation:20},scene);
    tank.position.set(tankX,h+2.25,tankZ);tank.material=mats.wood;tank.parent=root;shadows.addShadowCaster(tank);
    const tankTop=MeshBuilder.CreateCylinder('water-tank-cap',{height:.16,diameter:3.3,tessellation:20},scene);
    tankTop.position.set(tankX,h+3.85,tankZ);tankTop.material=mats.dark;tankTop.parent=root;
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const leg=MeshBuilder.CreateCylinder('water-tank-support',{height:2.1,diameter:.14,tessellation:8},scene);
      leg.position.set(tankX+sx*1.12,h+1.15,tankZ+sz*1.12);leg.material=mats.dark;leg.parent=root;
    }
    for(let band=0;band<5;band++){
      const hoop=MeshBuilder.CreateTorus('water-tank-hoop',{diameter:3.28,thickness:.045,tessellation:24},scene);
      hoop.position.set(tankX,h+1.15+band*.48,tankZ);hoop.material=mats.dark;hoop.parent=root;
    }
    for(let unit=0;unit<2;unit++){
      const hx=x+(unit?-.28:.28)*w,hz=z+(unit?-.25:.25)*d;
      const hvac=makeBox('rooftop-hvac',[2.8,1.25,2.2],[hx,h+.85,hz],mats.concrete,root);
      makeBox('rooftop-hvac-grille',[2.2,.08,.08],[hx,h+1.5,hz-1.12],mats.dark,root);
      for(let vent=0;vent<4;vent++)makeBox('rooftop-hvac-vent',[.12,.72,.12],[hx-1+vent*.66,h+1.8,hz],mats.dark,root);
    }
    makeBox('roof-service-hatch',[2.2,.22,1.8],[x-w*.28,h+.55,z+d*.28],mats.dark,root);
  }
  return root;
}

function buildCentralPark(center){
  const lawn=MeshBuilder.CreateGround('central-park-lawn',{width:35,height:35,subdivisions:2},scene);lawn.position.set(center.x,.18,center.z);lawn.material=mats.green;lawn.receiveShadows=true;
  makeBox('park-path-north',[31,.08,3],[center.x,.25,center.z-11],mats.sidewalk);
  makeBox('park-path-south',[31,.08,3],[center.x,.25,center.z+11],mats.sidewalk);
  makeBox('park-path-east',[3,.08,18],[center.x+12,.25,center.z],mats.sidewalk);
  makeBox('park-path-west',[3,.08,18],[center.x-12,.25,center.z],mats.sidewalk);
  const pond=MeshBuilder.CreateCylinder('park-pond',{height:.18,diameter:8,tessellation:32},scene);pond.position.set(center.x,.28,center.z);pond.material=mats.glass;
  const rim=MeshBuilder.CreateTorus('pond-rim',{diameter:8.4,thickness:.22,tessellation:32},scene);rim.position.set(center.x,.3,center.z);rim.material=mats.sidewalk;
  for(const x of [-14,-7,7,14])for(const z of [-14,14]){
    const trunk=MeshBuilder.CreateCylinder('park-tree-trunk',{height:3.2,diameter:.35},scene);trunk.position.set(center.x+x,1.8,center.z+z);trunk.material=mats.wood;shadows.addShadowCaster(trunk);
    const crown=MeshBuilder.CreateSphere('park-tree-crown',{diameter:4.1,segments:10},scene);crown.position.set(center.x+x,4,center.z+z);crown.material=mats.green;shadows.addShadowCaster(crown);
  }
  for(const z of [-6,6])for(const side of [-1,1]){
    makeBox('park-bench-seat',[2.3,.18,.7],[center.x+side*8,.85,center.z+z],mats.wood);
    makeBox('park-bench-back',[2.3,.85,.16],[center.x+side*8,1.25,center.z+z+.28],mats.wood);
  }
  makeBox('park-court',[11,.08,7],[center.x+5,.28,center.z-5],mats.dark);
  makeBox('park-court-line',[.08,.02,7],[center.x+5,.34,center.z-5],mats.white);
  makeBox('park-court-line',[11,.02,.08],[center.x+5,.34,center.z-5],mats.white);
}
function createCity(){
  // Long avenues and cross streets form a walkable Manhattan-style grid.
  for(let a=-220;a<=220;a+=55){
    makeBox('avenue',[16,0.035,500],[a,0,0],mats.asphalt);
    makeBox('cross-street',[500,0.035,16],[0,0,a],mats.asphalt);
    for(let n=-230;n<=230;n+=13){
      makeBox('lane-dash',[0.22,0.04,5.2],[a,0.03,n],mats.yellow);
      makeBox('lane-dash',[5.2,0.04,0.22],[n,0.03,a],mats.yellow);
    }
  }
  for(let bx=-3;bx<=3;bx++) for(let bz=-3;bz<=3;bz++){
    const x=bx*55+27.5, z=bz*55+27.5;
    makeBox('sidewalk-plaza',[36,0.22,36],[x,0.12,z],mats.sidewalk);
    if(bx===1&&bz===0){buildCentralPark(new Vector3(x,0,z));continue;}
    const h=18+((Math.abs(bx*7+bz*11)%5)*5);
    const width=18+(Math.abs(bx+bz)%3)*3;
    addBuilding(x,z,width,width,h,[mats.brick,mats.stone,mats.concrete,mats.dark][Math.abs(bx*3+bz*5)%4]);
    // street trees, planters and street furniture
    for(let t=0;t<2;t++){
      const tx=x-13+t*13, tz=z+20;
      const trunk=MeshBuilder.CreateCylinder('tree-trunk',{height:2.8,diameter:0.38},scene); trunk.position.set(tx,1.5,tz); trunk.material=mats.wood;
      const crown=MeshBuilder.CreateSphere('tree-crown',{diameter:3.4,segments:8},scene); crown.position.set(tx,3.6,tz); crown.material=mats.green;
      makeBox('planter',[2.5,0.6,2.5],[tx,0.45,tz],mats.concrete);
    }
  }
  // Manhattan street furniture: hydrants, utility covers, bins and pedestrian
  // crossing marks make the avenues feel inhabited at ground level.
  for(let x=-220;x<=220;x+=110){
    for(let z=-220;z<=220;z+=110){
      const cover=MeshBuilder.CreateCylinder('manhole-cover',{diameter:1.35,height:.045,tessellation:24},scene);
      cover.position.set(x+5,.055,z+5);cover.material=mats.dark;
      const rim=MeshBuilder.CreateTorus('manhole-rim',{diameter:1.42,thickness:.055,tessellation:24},scene);
      rim.position.set(x+5,.08,z+5);rim.material=mats.concrete;
      const hydrant=MeshBuilder.CreateCylinder('fire-hydrant',{height:.9,diameter:.38,tessellation:12},scene);
      hydrant.position.set(x+11,.48,z+13);hydrant.material=mats.red;shadows.addShadowCaster(hydrant);
      const cap=MeshBuilder.CreateSphere('hydrant-cap',{diameter:.34,segments:10},scene);
      cap.position.set(x+11,.98,z+13);cap.material=mats.red;cap.scaling.y=.5;
      const bin=MeshBuilder.CreateCylinder('street-bin',{height:1.15,diameter:.68,tessellation:12},scene);
      bin.position.set(x-11,.6,z+13);bin.material=mats.dark;
      for(let stripe=0;stripe<5;stripe++){
        const mark=makeBox('crosswalk-stripe',[.72,.035,4.2],[x+13+stripe*1.15,.055,z+20],mats.white);
        mark.receiveShadows=true;
      }
    }
  }
  // Signature storefronts are intentionally prominent and easy to find.
  const landmarks=[
    {x:-27.5,z:-27.5,name:"MONK'S CAFE",color:mats.red},
    {x:27.5,z:27.5,name:"JERRY'S APARTMENT",color:mats.navy},
    {x:-82.5,z:82.5,name:"BODEGA",color:mats.green},
    {x:82.5,z:-82.5,name:"PETERMAN'S",color:mats.dark}
  ];
  for(const p of landmarks){
    const h=12,w=23,d=21;
    addBuilding(p.x,p.z,w,d,h,mats.stone,'landmark');
    const sign=makeBox('store-sign',[w-1,1.8,0.42],[p.x,7.5,p.z-d/2-0.4],p.color);
    const board=MeshBuilder.CreatePlane('sign-face',{width:w-1,height:1.8},scene);
    board.position.set(p.x,7.5,p.z-d/2-0.63); board.rotation.y=Math.PI;
    const tex=new DynamicTexture('sign-text',{width:1024,height:128},scene,false);
    tex.drawText(p.name,null,87,'bold 68px Arial','#fff','transparent',true);
    const sm=new StandardMaterial('sign-material',scene); sm.diffuseTexture=tex; sm.emissiveColor=new Color3(0.8,0.8,0.8); sm.backFaceCulling=false;
    board.material=sm;
  }
  // Traffic props create scale and a lived-in street scene.
  for(let i=-5;i<=5;i++){
    const eastbound=i%2===0;
    const x=i*39,root=new TransformNode('yellow-city-taxi',scene);
    root.position.set(x,0,eastbound?-4:4);
    root.rotation.y=eastbound?-Math.PI/2:Math.PI/2;
    makeBox('taxi-body',[2.4,1.25,5.2],[0,.72,0],i%2?mats.yellow:mats.dark,root);
    makeBox('taxi-roof',[2.1,.7,2.7],[0,1.65,0],mats.dark,root);
    makeBox('taxi-windshield',[2,.62,.08],[0,1.75,-1.38],mats.glass,root);
    makeBox('taxi-rear-window',[2,.62,.08],[0,1.75,1.38],mats.glass,root);
    makeBox('taxi-sign',[.7,.25,.42],[0,2.12,0],mats.yellow,root);
    // Distinct NYC cab details: wraparound glazing, door seams, bumpers,
    // chrome grille, mirrors, handles and illuminated lenses.
    for(const side of [-1,1]){
      makeBox('taxi-side-window',[.055,.62,2.45],[side*1.205,1.72,0],mats.blueglass,root);
      makeBox('taxi-front-door-seam',[.045,.92,.045],[side*1.225,.88,-.55],mats.dark,root);
      makeBox('taxi-rear-door-seam',[.045,.92,.045],[side*1.225,.88,.78],mats.dark,root);
      makeBox('taxi-door-handle',[.07,.07,.28],[side*1.255,1.15,.1],mats.concrete,root);
      makeBox('taxi-side-mirror',[.22,.15,.34],[side*1.35,1.83,-1.45],mats.dark,root);
      makeBox('taxi-front-indicator',[.07,.18,.35],[side*1.24,.82,-2.58],mats.yellow,root);
      makeBox('taxi-tail-lamp',[.07,.36,.32],[side*1.24,.9,2.58],mats.red,root);
    }
    makeBox('taxi-front-bumper',[2.45,.22,.18],[0,.42,-2.63],mats.concrete,root);
    makeBox('taxi-rear-bumper',[2.45,.22,.18],[0,.42,2.63],mats.concrete,root);
    makeBox('taxi-grille',[.95,.42,.08],[0,.78,-2.65],mats.dark,root);
    for(let bar=0;bar<5;bar++)makeBox('taxi-grille-slat',[.08,.34,.035],[-.36+bar*.18,.78,-2.705],mats.concrete,root);
    for(const side of [-1,1]){
      const headlamp=MeshBuilder.CreateSphere('taxi-headlamp',{diameter:.3,segments:12},scene);
      headlamp.position.set(side*.92,.96,-2.66);headlamp.material=mats.white;headlamp.parent=root;
      const tail=MeshBuilder.CreateBox('taxi-tail-lens',{width:.26,height:.34,depth:.08},scene);
      tail.position.set(side*.95,.95,2.66);tail.material=mats.red;tail.parent=root;
    }
    for(const z of [-1.85,1.85])for(const side of [-1,1]){
      const wheel=MeshBuilder.CreateCylinder('taxi-wheel',{diameter:.72,height:.24,tessellation:16},scene);
      wheel.rotation.z=Math.PI/2;wheel.position.set(side*1.25,.45,z);wheel.material=mats.dark;wheel.parent=root;
      const hub=MeshBuilder.CreateCylinder('taxi-hubcap',{diameter:.36,height:.255,tessellation:16},scene);
      hub.rotation.z=Math.PI/2;hub.position.set(side*1.26,.45,z);hub.material=mats.concrete;hub.parent=root;
    }
    vehicles.push({root,speed:eastbound?7:-7,cruiseSpeed:eastbound?7:-7});
  }
}
createCity();

function buildRoom(name,cx,cz,style){
  const floorMat=(style==='cafe'||style==='bodega')?mats.wood:style==='peterman'?mats.red:mats.concrete;
  makeBox(name+'-floor',[17,.35,15],[cx,-.08,cz],floorMat);
  makeBox(name+'-back-wall',[17,7.5,.35],[cx,3.95,cz-7.5],mats.stone);
  makeBox(name+'-left-wall',[.35,7.5,15],[cx-8.5,3.95,cz],mats.stone);
  makeBox(name+'-right-wall',[.35,7.5,15],[cx+8.5,3.95,cz],mats.stone);
  makeBox(name+'-front-left',[6,7.5,.35],[cx-5.5,3.95,cz+7.5],mats.stone);
  makeBox(name+'-front-right',[6,7.5,.35],[cx+5.5,3.95,cz+7.5],mats.stone);
  obstacles.push({x:cx,z:cz-7.5,w:17,d:.35,h:7.5},{x:cx-8.5,z:cz,w:.35,d:15,h:7.5},{x:cx+8.5,z:cz,w:.35,d:15,h:7.5},{x:cx-5.5,z:cz+7.5,w:6,d:.35,h:7.5},{x:cx+5.5,z:cz+7.5,w:6,d:.35,h:7.5});
  makeBox(name+'-ceiling',[17,.25,15],[cx,7.8,cz],mats.dark);
  // Fine-grain interior dressing: floor inlays, skirting, ceiling fixtures and
  // warm practical lights give each room depth beyond the broad blockout meshes.
  const tileMat=style==='cafe'?mats.concrete:style==='apartment'?mats.wood:mats.stone;
  for(let tx=-7;tx<=7;tx+=2)for(let tz=-6;tz<=6;tz+=2){
    const tile=makeBox(name+'-floor-inlay',[1.88,.035,1.88],[cx+tx,.105,cz+tz],tileMat);
    tile.receiveShadows=true;
  }
  for(const side of [-1,1]){
    makeBox(name+'-baseboard',[16.7,.22,.12],[cx, .42,cz+side*7.25],mats.wood);
    makeBox(name+'-side-baseboard',[.12,.22,14.7],[cx+side*8.25,.42,cz],mats.wood);
  }
  const warmLight=mat(name+'-warm-light','#ffe0a3',.3);
  warmLight.emissiveColor=new Color3(.8,.55,.28);
  for(const lx of [-5,0,5]){
    const cord=MeshBuilder.CreateCylinder(name+'-pendant-cord',{height:1.05,diameter:.035,tessellation:6},scene);
    cord.position.set(cx+lx,7.1,cz);cord.material=mats.dark;
    const shade=MeshBuilder.CreateCylinder(name+'-pendant-shade',{height:.28,diameterTop:.25,diameterBottom:.72,tessellation:16},scene);
    shade.position.set(cx+lx,6.5,cz);shade.material=mats.yellow;
    const bulb=MeshBuilder.CreateSphere(name+'-pendant-bulb',{diameter:.22,segments:10},scene);
    bulb.position.set(cx+lx,6.32,cz);bulb.material=warmLight;
  }
  if(style==='cafe'){
    makeBox('cafe-counter',[8,1.15,1.25],[cx,1.0,cz-5.2],mats.wood);
    makeBox('cafe-counter-top',[8.2,.16,1.4],[cx,1.65,cz-5.2],mats.white);
    for(let i=-2;i<=2;i++){
      const tableX=cx+i*3.1;
      makeBox('cafe-table',[2.1,.18,1.6],[tableX,1.45,cz+1.3],mats.wood);
      for(const side of [-1,1]) makeBox('cafe-seat',[.55,.65,.55],[tableX+side*1.25,.55,cz+1.3],mats.red);
    }
    for(let i=0;i<5;i++){
      const stool=MeshBuilder.CreateCylinder('counter-stool',{height:.75,diameter:.5},scene);
      stool.position.set(cx-3.3+i*1.65,.55,cz-3.9);stool.material=mats.dark;
    }
    makeBox('cafe-menu-board',[5,1.6,.18],[cx,5.6,cz-7.25],mats.dark);
    makeBox('cafe-booth',[6,1.15,1.2],[cx-4,.75,cz+5.3],mats.red);
    makeBox('cafe-booth-back',[6,1.35,.28],[cx-4,1.25,cz+5.85],mats.red);
    makeBox('cafe-espresso-machine',[1.8,1.25,.8],[cx-2,2.25,cz-5.0],mats.dark);
    makeBox('cafe-machine-highlight',[1.55,.12,.12],[cx-2,2.55,cz-4.56],mats.concrete);
    for(let cup=0;cup<5;cup++){
      const mug=MeshBuilder.CreateCylinder('cafe-coffee-mug',{height:.28,diameter:.22,tessellation:12},scene);
      mug.position.set(cx-3.2+cup*.72,1.88,cz-4.9);mug.material=mats.white;
      const handle=MeshBuilder.CreateTorus('cafe-mug-handle',{diameter:.17,thickness:.035,tessellation:10},scene);
      handle.position.set(cx-3.2+cup*.72+.13,1.9,cz-4.9);handle.material=mats.white;
    }
    for(let menu=0;menu<3;menu++){
      makeBox('cafe-menu-column',[1.25,.95,.08],[cx-4.8+menu*4.8,5.55,cz-7.05],mats.wood);
    }
    for(let table=-2;table<=2;table++){
      const x=cx+table*3.1;
      const napkin=makeBox('cafe-table-napkin',[.42,.025,.35],[x,1.56,cz+1.3],mats.white);
      const condiment=MeshBuilder.CreateCylinder('cafe-condiment',{height:.22,diameter:.12,tessellation:8},scene);
      condiment.position.set(x+.45,1.67,cz+1.3);condiment.material=mats.red;
    }
  }else if(style==='apartment'){
    makeBox('apartment-rug',[8,.05,5],[cx, .4,cz+1],mats.red);
    makeBox('apartment-sofa',[5,1.25,1.5],[cx-3,.95,cz+3],mats.navy);
    makeBox('apartment-sofa-back',[5,1.3,.35],[cx-3,1.5,cz+3.55],mats.navy);
    makeBox('apartment-coffee-table',[3,.3,1.6],[cx,1.05,cz+1],mats.wood);
    makeBox('apartment-tv',[3,1.8,.25],[cx+6,2.0,cz-4.8],mats.dark);
    makeBox('apartment-tv-stand',[4,.7,1],[cx+6,.65,cz-4.8],mats.wood);
    makeBox('apartment-kitchen',[5,1.2,1.2],[cx-4,1.0,cz-5.4],mats.white);
    makeBox('apartment-kitchen-top',[5,.16,1.3],[cx-4,1.68,cz-5.4],mats.dark);
    makeBox('apartment-window',[5,2.8,.12],[cx+2,4.2,cz-7.25],mats.glass);
    makeBox('apartment-desk',[2.8,.18,1.4],[cx+5,1.5,cz+4.5],mats.wood);
    makeBox('apartment-chair',[.8,1.1,.8],[cx+5,.95,cz+5.7],mats.dark);
    makeBox('apartment-sofa-arm',[.35,1.1,1.55],[cx-5.35,.95,cz+3],mats.navy);
    makeBox('apartment-sofa-arm',[.35,1.1,1.55],[cx-.65,.95,cz+3],mats.navy);
    makeBox('apartment-tv-screen',[2.78,1.55,.045],[cx+6,2.05,cz-4.62],mats.black);
    makeBox('apartment-tv-glint',[2.45,.035,.025],[cx+6,2.6,cz-4.58],mats.blueglass);
    for(let book=0;book<5;book++){
      makeBox('apartment-bookshelf-book',[.24,.9,.55],[cx-7.2+book*.38,2.3,cz+6.8],book%2?mats.red:mats.navy);
    }
    makeBox('apartment-bookshelf',[2.4,.18,.7],[cx-6.5,1.75,cz+6.8],mats.wood);
    for(let slat=0;slat<9;slat++){
      makeBox('apartment-window-blind',[4.8,.045,.08],[cx+2,5.3-slat*.22,cz-7.1],mats.white);
    }
    const cereal=MeshBuilder.CreateCylinder('apartment-cereal-bowl',{height:.2,diameter:.62,tessellation:16},scene);
    cereal.position.set(cx-3,1.82,cz-5.1);cereal.material=mats.white;
    for(let frame=0;frame<2;frame++){
      makeBox('apartment-wall-art-frame',[1.5,1.8,.12],[cx+5.5,4.4,cz+7.15],mats.wood);
      makeBox('apartment-wall-art',[1.25,1.55,.035],[cx+5.5,4.4,cz+7.07],frame?mats.green:mats.red);
    }
  }else if(style==='bodega'){
    makeBox('bodega-counter',[7,1.2,1.3],[cx,1,cz-5.4],mats.wood);
    makeBox('bodega-counter-top',[7.2,.15,1.4],[cx,1.67,cz-5.4],mats.dark);
    for(let side of [-1,1])for(let row=0;row<3;row++){
      makeBox('bodega-shelf',[.45,5.2,.55],[cx+side*6.9,3,cz-3+row*3],mats.wood);
      for(let level=0;level<4;level++)makeBox('bodega-stock',[.55,.48,.55],[cx+side*6.45,1.1+level*1.15,cz-3+row*3],level%2?mats.yellow:mats.green);
    }
    makeBox('bodega-fridge',[2.2,4.8,1.1],[cx-3.5,2.5,cz-5.5],mats.glass);
    makeBox('bodega-fridge-door',[1.8,4.4,.08],[cx-3.5,2.5,cz-4.9],mats.blueglass);
    makeBox('bodega-display',[3,.9,1.2],[cx+3,.8,cz+4.8],mats.wood);
    for(let i=0;i<4;i++)makeBox('bodega-crate',[.8,.8,.8],[cx-2+i*1.2,.55,cz+3],mats.red);
    for(let i=0;i<6;i++){
      const fruit=MeshBuilder.CreateSphere('bodega-produce',{diameter:.38,segments:10},scene);
      fruit.position.set(cx-2.4+i*.8,1.38,cz+4.7);fruit.material=i%2?mats.red:mats.yellow;
    }
    makeBox('bodega-awning-interior',[15,.22,.7],[cx,6.7,cz+7.05],mats.green);
    for(let i=0;i<4;i++){
      const cooler=makeBox('bodega-drink-cooler',[1.15,3.7,.12],[cx-5+i*3.2,2.4,cz-4.78],mats.blueglass);
      cooler.material=mats.glass;
      makeBox('bodega-cooler-handle',[.06,.85,.08],[cx-4.48+i*3.2,2.4,cz-4.68],mats.white);
    }
  }else if(style==='peterman'){
    makeBox('peterman-rug',[11,.08,8],[cx,.32,cz+1],mats.red);
    makeBox('peterman-display-table',[6,.8,2],[cx, .8,cz-4.5],mats.wood);
    makeBox('peterman-display-top',[6.2,.15,2.2],[cx,1.28,cz-4.5],mats.white);
    for(let i=-2;i<=2;i++){
      const rack=MeshBuilder.CreateCylinder('peterman-clothing-rack',{height:3.4,diameter:.12},scene);
      rack.position.set(cx+i*2.8,1.8,cz+3);rack.material=mats.dark;
      makeBox('peterman-garment',[1.1,2.2,.35],[cx+i*2.8,2.0,cz+3],i%2?mats.navy:mats.green);
    }
    for(let i=0;i<3;i++){
      makeBox('peterman-pedestal',[1.4,.8,1.4],[cx-5+i*5, .8,cz-1],mats.concrete);
      MeshBuilder.CreateSphere('peterman-display-object',{diameter:.7,segments:10},scene).position.set(cx-5+i*5,1.55,cz-1);
    }
    makeBox('peterman-mirror',[4,3,.12],[cx+6,3.5,cz-7.2],mats.glass);
    for(let i=0;i<3;i++){
      makeBox('peterman-display-shelf',[2.8,.16,.8],[cx-5+i*5,2.1,cz+6.7],mats.wood);
      for(let item=0;item<3;item++){
        const display=MeshBuilder.CreateSphere('peterman-accessory',{diameter:.32,segments:10},scene);
        display.position.set(cx-6+i*5+item*.9,2.42,cz+6.7);display.material=item%2?mats.yellow:mats.red;
      }
    }
    makeBox('peterman-desk',[3.8,.18,1.7],[cx+5,1.5,cz-1],mats.wood);
    makeBox('peterman-desk-leg',[.14,1.4,.14],[cx+3.5,.8,cz-1],mats.dark);
    makeBox('peterman-desk-leg',[.14,1.4,.14],[cx+6.5,.8,cz-1],mats.dark);
  }
  const sign=MeshBuilder.CreatePlane(name+'-room-label',{width:6,height:1},scene);
  sign.position.set(cx,6.6,cz+7.28);
  const texture=new DynamicTexture(name+'-room-label-text',{width:512,height:96},scene,false);
  const roomTitles={cafe:"MONK'S CAFE",apartment:"JERRY'S APARTMENT",bodega:"BODEGA",peterman:"PETERMAN'S"};
  texture.drawText(roomTitles[style]||"NEW YORK",null,67,'bold 48px Arial','#fff','#273849',true);
  const labelMat=new StandardMaterial(name+'-label-material',scene);
  labelMat.diffuseTexture=texture;labelMat.emissiveColor=new Color3(.5,.5,.5);labelMat.backFaceCulling=false;sign.material=labelMat;
}
buildRoom('monks-interior',235,235,'cafe');
buildRoom('apartment-interior',235,190,'apartment');
buildRoom('bodega-interior',235,145,'bodega');
buildRoom('peterman-interior',235,100,'peterman');


// Detailed procedural humanoid rigs serve as temporary original characters until bespoke skinned assets are integrated.
function createHumanoid(name, outfit, isPlayer=false){
  const root=new TransformNode(name,scene);
  const part=(n,size,pos,material)=>makeBox(n,size,pos,material,root);
  const torso=MeshBuilder.CreateCapsule('jacket',{height:1.05,radius:0.34,tessellation:16},scene);
  torso.position.y=1.42; torso.material=outfit; torso.parent=root; torso.receiveShadows=true;
  // Tailored shirt panels, lapels and small character-specific details make the cast
  // read as people in recognizable outfits rather than identical colored mannequins.
  part('shirt-front',[.34,.66,.075],[0,1.48,-.315],mats.white);
  for(const side of [-1,1]){
    const lapel=part('jacket-lapel',[.14,.48,.09],[side*.13,1.56,-.37],outfit);
    lapel.rotation.z=side*.24;
    const ear=MeshBuilder.CreateSphere('ear',{diameter:.15,segments:10},scene);
    ear.position.set(side*.245,2.18,-.015);ear.scaling.set(.62,1, .7);ear.material=mats.skin;ear.parent=root;
  }
  const neck=MeshBuilder.CreateCylinder('neck',{height:.24,diameter:.19,tessellation:12},scene);
  neck.position.y=1.98;neck.material=mats.skin;neck.parent=root;
  if(['Peterman','Morty','Frank','George'].includes(name)){
    part('shirt-tie',[.105,.42,.055],[0,1.43,-.375],name==='Peterman'?mats.red:mats.dark);
    part('tie-knot',[.13,.12,.065],[0,1.69,-.38],name==='Peterman'?mats.red:mats.dark);
  }
  if(name==='Elaine'){
    const scarf=part('elaine-scarf',[.43,.12,.12],[0,1.88,-.31],mats.red);
  }
  const hips=part('waist',[0.58,0.28,0.34],[0,0.92,0],mats.dark);
  const head=MeshBuilder.CreateSphere('head',{diameter:0.48,segments:20},scene); head.position.y=2.2; head.material=mats.skin; head.parent=root;
  const hair=MeshBuilder.CreateSphere('hair',{diameter:0.51,segments:12},scene);
  hair.scaling.y=name==='Kramer'?.72:name==='Elaine'?.58:.45;
  hair.position.y=name==='Kramer'?2.48:2.38;
  hair.material=['Estelle','Morty','Helen'].includes(name)?mats.concrete:mats.black;hair.parent=root;
  // Face construction uses layered forms and subtle proportions so the cast reads as
  // individual people at gameplay distance instead of identical toy-like heads.
  const eyeMat=mat('eye-white-'+name,'#f4eee2',.42);
  const irisMat=mat('iris-'+name,'#55483e',.35);
  for(const x of [-.105,.105]){
    const socket=MeshBuilder.CreateSphere('eye-socket',{diameter:.105,segments:12},scene);
    socket.scaling.set(1,.72,.55);socket.position.set(x,2.23,-.205);socket.material=mats.skin;socket.parent=root;
    const eye=MeshBuilder.CreateSphere('eye',{diameter:.067,segments:12},scene);
    eye.scaling.set(1,.68,.6);eye.position.set(x,2.23,-.245);eye.material=eyeMat;eye.parent=root;
    const iris=MeshBuilder.CreateSphere('iris',{diameter:.032,segments:10},scene);
    iris.position.set(x,2.23,-.272);iris.material=irisMat;iris.parent=root;
    if(['George','Jerry','Kramer','Morty','Estelle','Helen'].includes(name)){
      const frame=MeshBuilder.CreateTorus('eyewear-frame',{diameter:.19,thickness:.018,tessellation:20},scene);
      frame.scaling.y=.72;frame.position.set(x,2.23,-.265);frame.material=mats.dark;frame.parent=root;
      const bridge=part('glasses-bridge',[.09,.025,.025],[0,2.23,-.27],mats.dark);
    }
  }
  for(const x of [-.105,.105]){
    const brow=MeshBuilder.CreateCapsule('eyebrow',{height:.17,radius:.025,tessellation:8},scene);
    brow.position.set(x,2.34,-.235);brow.rotation.z=x<0?-.12:.12;brow.material=mats.black;brow.parent=root;
  }
  const nose=MeshBuilder.CreateSphere('nose',{diameter:.12,segments:12},scene);
  nose.scaling.set(.68,.82,1.35);nose.position.set(0,2.14,-.275);nose.material=mats.skin;nose.parent=root;
  const mouth=MeshBuilder.CreateCapsule('mouth',{height:.16,radius:.018,tessellation:8},scene);
  mouth.rotation.z=Math.PI/2;mouth.position.set(0,2.045,-.247);mouth.material=mats.red;mouth.parent=root;
  const chin=MeshBuilder.CreateSphere('chin',{diameter:.19,segments:10},scene);
  chin.scaling.set(1,.42,.45);chin.position.set(0,1.99,-.17);chin.material=mats.skin;chin.parent=root;
  // Clothing tailoring: collar, buttons, cuffs and pockets create readable silhouettes.
  for(const side of [-1,1]){
    const collar=part('shirt-collar',[.19,.16,.12],[side*.105,1.83,-.32],mats.white);
    collar.rotation.z=side*.32;
    const cuff=part('jacket-cuff',[.28,.13,.27],[side*.42,1.13,0],outfit);
    cuff.rotation.z=side*.12;
  }
  for(let button=0;button<3;button++){
    const dot=MeshBuilder.CreateSphere('shirt-button',{diameter:.035,segments:8},scene);
    dot.position.set(0,1.66-button*.17,-.365);dot.material=mats.yellow;dot.parent=root;
  }
  const pocket=part('jacket-pocket',[.22,.2,.045],[.22,1.35,-.355],outfit);
  if(name==='Kramer'){
    for(const side of [-1,1]){const curl=MeshBuilder.CreateSphere('wild-hair',{diameter:.28,segments:8},scene);curl.position.set(side*.23,2.3,.02);curl.material=mats.black;curl.parent=root;}
  }else if(name==='Elaine'){
    for(const side of [-1,1]){const lock=MeshBuilder.CreateCapsule('long-hair-lock',{height:.78,radius:.12},scene);lock.position.set(side*.24,1.94,.02);lock.material=mats.black;lock.parent=root;}
  }else if(name==='George'){
    for(const side of [-1,1]){const sideHair=MeshBuilder.CreateSphere('side-hair',{diameter:.23,segments:8},scene);sideHair.scaling.set(.8,1.2,1);sideHair.position.set(side*.22,2.24,.02);sideHair.material=mats.black;sideHair.parent=root;}
  }else if(name==='Estelle'||name==='Helen'){
    for(const side of [-1,1]){const lock=MeshBuilder.CreateCapsule('silver-hair-lock',{height:.72,radius:.14},scene);lock.position.set(side*.25,1.96,.02);lock.material=mats.concrete;lock.parent=root;}
  }else if(name==='Morty'){
    hair.scaling.set(1,.28,.9);hair.position.y=2.31;
  }else if(name==='Soup Vendor'){
    const cap=MeshBuilder.CreateCylinder('vendor-cap',{height:.18,diameter:.58,tessellation:12},scene);cap.position.y=2.52;cap.material=mats.dark;cap.parent=root;
    part('vendor-apron',[.48,.72,.08],[0,1.35,-.31],mats.white);
  }else if(name==='Frank'){
    hair.scaling.y=.18;hair.position.y=2.3;
  }else if(name==='Peterman'){
    hair.scaling.set(1.05,.38,.92);hair.position.y=2.4;
  }
  // More recognizable silhouette language for the principal cast.
  if(name==='Jerry'){
    part('jerry-sweater-neck',[.48,.12,.14],[0,1.88,-.29],mats.navy);
    for(let curl=0;curl<7;curl++){
      const angle=(curl/7)*Math.PI*2;
      const wave=MeshBuilder.CreateSphere('jerry-hair-wave',{diameter:.13,segments:8},scene);
      wave.position.set(Math.cos(angle)*.19,2.42,Math.sin(angle)*.16);
      wave.material=mats.black;wave.parent=root;
    }
    const partLine=makeBox('jerry-hair-part',[.018,.08,.24],[.03,2.53,-.08],mats.concrete,root);
  }else if(name==='George'){
    hair.scaling.set(1,.2,.86);hair.position.y=2.34;
    for(let side of [-1,1]){
      const fringe=MeshBuilder.CreateCapsule('george-fringe',{height:.24,radius:.085,tessellation:8},scene);
      fringe.position.set(side*.18,2.39,-.12);fringe.rotation.z=side*.4;fringe.material=mats.black;fringe.parent=root;
    }
  }else if(name==='Kramer'){
    for(let tuft=0;tuft<11;tuft++){
      const angle=tuft*2.399;
      const spike=MeshBuilder.CreateSphere('kramer-hair-tuft',{diameter:.22,segments:8},scene);
      spike.scaling.set(.8,1.45,.8);
      spike.position.set(Math.cos(angle)*.2,2.49+((tuft%3)*.035),Math.sin(angle)*.17);
      spike.material=mats.black;spike.parent=root;
    }
  }else if(name==='Elaine'){
    const pony=MeshBuilder.CreateCapsule('elaine-hair-back',{height:.9,radius:.17,tessellation:10},scene);
    pony.position.set(0,1.96,.15);pony.material=mats.black;pony.parent=root;
    for(let lock=0;lock<4;lock++){
      const strand=MeshBuilder.CreateCapsule('elaine-hair-strand',{height:.68,radius:.055,tessellation:8},scene);
      strand.position.set((lock-1.5)*.12,1.78,.045);strand.material=mats.black;strand.parent=root;
    }
  }else if(name==='Newman'){
    hair.scaling.set(1,.28,.9);hair.position.y=2.32;
    for(let side of [-1,1]){
      const sideburn=MeshBuilder.CreateCapsule('newman-sideburn',{height:.4,radius:.09,tessellation:8},scene);
      sideburn.position.set(side*.22,2.15,.01);sideburn.material=mats.black;sideburn.parent=root;
    }
  }
  if(name==='George'){root.scaling.set(1.08,.96,1.08);}
  if(name==='Kramer'){root.scaling.set(.92,1.12,.92);}
  if(name==='Newman'){root.scaling.set(1.13,1.02,1.08);}
  if(name==='Peterman'){root.scaling.set(1.02,1.1,1.0);}
  if(name==='Estelle'||name==='Helen'){root.scaling.set(1.02,.94,1.02);}
  if(name==='Morty'){root.scaling.set(1.04,.96,1.04);}
  const arms=[],legs=[];
  for(const side of [-1,1]){
    const armPivot=new TransformNode('arm-pivot',scene);armPivot.position.set(side*.42,1.76,0);armPivot.parent=root;
    const arm=MeshBuilder.CreateCapsule('arm',{height:.9,radius:.145,tessellation:14},scene);arm.position.y=-.34;arm.material=outfit;arm.parent=armPivot;arms.push(armPivot);
    const hand=MeshBuilder.CreateSphere('hand',{diameter:.23,segments:12},scene);hand.scaling.set(.85,1.12,.82);hand.position.y=-.77;hand.material=mats.skin;hand.parent=armPivot;
    for(let finger=0;finger<3;finger++){
      const digit=MeshBuilder.CreateCapsule('finger',{height:.13,radius:.035,tessellation:6},scene);
      digit.position.set((finger-1)*.055,-.86,-.035);digit.material=mats.skin;digit.parent=armPivot;
    }
    const legPivot=new TransformNode('leg-pivot',scene);legPivot.position.set(side*.19,.9,0);legPivot.parent=root;
    const leg=MeshBuilder.CreateCapsule('trouser-leg',{height:.88,radius:.16},scene);leg.position.y=-.37;leg.material=isPlayer?mats.denim:mats.black;leg.parent=legPivot;legs.push(legPivot);
    const shoe=MeshBuilder.CreateBox('shoe',{width:.34,height:.19,depth:.54},scene);shoe.position.set(0,-.78,-.1);shoe.material=mats.dark;shoe.parent=legPivot;
    const sole=MeshBuilder.CreateBox('shoe-sole',{width:.35,height:.045,depth:.55},scene);sole.position.set(0,-.87,-.1);sole.material=mats.white;sole.parent=legPivot;
    const trouserCrease=MeshBuilder.CreateBox('trouser-crease',{width:.018,height:.48,depth:.018},scene);trouserCrease.position.set(0,-.39,-.16);trouserCrease.material=mats.concrete;trouserCrease.parent=legPivot;
  }
  // Distinct character-specific styling accents, kept intentionally understated.
  if(name==='Jerry'){
    part('jerry-sweater-hem',[.67,.12,.38],[0,1.02,0],outfit);
    for(let y=0;y<4;y++)part('sweater-knit',[.62,.018,.36],[0,1.13+y*.09,.005],mats.blueglass);
  }else if(name==='George'){
    part('george-shirt-collar',[.48,.2,.16],[0,1.82,-.29],mats.white);
    part('george-belt',[.61,.1,.37],[0,.91,0],mats.dark);
  }else if(name==='Elaine'){
    part('elaine-blazer-lapel',[.16,.62,.09],[-.17,1.5,-.34],outfit).rotation.z=-.22;
    part('elaine-blazer-lapel',[.16,.62,.09],[.17,1.5,-.34],outfit).rotation.z=.22;
  }else if(name==='Kramer'){
    for(let stripe=0;stripe<4;stripe++)part('kramer-shirt-stripe',[.62,.045,.04],[0,1.18+stripe*.17,-.29],mats.white);
  }else if(name==='Newman'){
    part('newman-mail-bag',[.48,.58,.18],[.48,1.05,.12],mats.wood).rotation.z=-.22;
    part('newman-mail-strap',[.09,.9,.08],[.28,1.42,-.1],mats.yellow).rotation.z=-.3;
  }
  const weapon=makeBox('sidearm',[.13,.15,.48],[.43,1.14,-.28],mats.dark,root);
  weapon.rotation.x=-.08;
  weapon.setEnabled(isPlayer);
  return {root,arms,legs,torso,weapon};
}
let selectedCharacter=document.getElementById('character-select').value||'Jerry';
const playerOutfits={Jerry:mats.navy,George:mats.red,Elaine:mats.green,Kramer:mats.yellow,Newman:mats.dark,Puddy:mats.red,Peterman:mats.navy,Frank:mats.dark,Estelle:mats.red,Morty:mats.navy,Helen:mats.green,'Soup Vendor':mats.white};
let player=createHumanoid(selectedCharacter,playerOutfits[selectedCharacter],true);
player.root.position.set(0,0,0);player.root.rotation.y=Math.PI;
player.root.getChildMeshes().forEach(m=>shadows.addShadowCaster(m));
document.getElementById('character-select').addEventListener('change',e=>{
  selectedCharacter=e.target.value;
  const position=player.root.position.clone(),rotation=player.root.rotation.y;
  player.root.dispose();
  player=createHumanoid(selectedCharacter,playerOutfits[selectedCharacter],true);
  player.root.position.copyFrom(position);player.root.rotation.y=rotation;
  player.root.getChildMeshes().forEach(m=>shadows.addShadowCaster(m));
});
const npcs=[];
function spawnLoot(){
  const drops=[[-12,18,'ammo'],[15,-16,'medkit'],[-68,-12,'materials'],[72,18,'ammo'],[-122,78,'medkit'],[128,-118,'materials'],[15,82,'ammo'],[-175,-38,'materials'],[178,72,'medkit'],[-18,-125,'ammo'],[118,145,'materials'],[-138,-142,'medkit']];
  for(const [x,z,type] of drops){
    const color=type==='ammo'?new Color3(.95,.7,.2):type==='medkit'?new Color3(.25,.85,.55):new Color3(.25,.65,.95);
    const mesh=MeshBuilder.CreateBox('loot-'+type,{width:.8,height:.8,depth:.8},scene);
    mesh.position.set(x,.8,z);const material=new StandardMaterial('loot-glow-'+type,scene);material.diffuseColor=color;material.emissiveColor=color.scale(.55);mesh.material=material;
    const ring=MeshBuilder.CreateTorus('loot-ring',{diameter:1.3,thickness:.08,tessellation:16},scene);ring.position.set(x,.25,z);ring.material=material;
    lootItems.push({mesh,ring,type,phase:Math.random()*Math.PI*2});
  }
}
const npcProfiles=[
  ['Jerry',mats.navy],['George',mats.red],['Elaine',mats.green],['Kramer',mats.yellow],
  ['Newman',mats.dark],['Puddy',mats.red],['Peterman',mats.navy],['Frank',mats.dark],
  ['Estelle',mats.red],['Morty',mats.navy],['Helen',mats.green],['Soup Vendor',mats.white]
];
for(let i=0;i<npcProfiles.length;i++){
  const [name,outfit]=npcProfiles[i];
  const actor=createHumanoid(name,outfit,false);
  const locations=[[42,30],[0,15],[-42,-27],[35,-5],[-95,82],[100,-82],[112,-98],[-95,-110],[-112,-100],[145,100],[150,112],[-65,-105]];
  const location=locations[i]||[Math.cos(i)*80,Math.sin(i)*80];
  actor.root.position.set(location[0],0,location[1]);
  actor.root.rotation.y=Math.atan2(-location[0],-location[1]);
  actor.name=name;
  npcs.push({actor,name,origin:actor.root.position.clone(),phase:i*1.7,health:100,isDown:false});
}
spawnLoot();

// Ambient signage, lamps and streetlights add silhouette and scale.
for(let x=-220;x<=220;x+=110) for(let z=-220;z<=220;z+=110){
  const pole=MeshBuilder.CreateCylinder('streetlight-pole',{height:6.4,diameter:.16},scene);pole.position.set(x+9,3.2,z+9);pole.material=mats.dark;
  const arm=makeBox('streetlight-arm',[1.4,.12,.12],[x+9.6,6.2,z+9],mats.dark);
  const bulb=MeshBuilder.CreateSphere('streetlight-bulb',{diameter:.32},scene);bulb.position.set(x+10.3,6.1,z+9);bulb.material=mats.yellow;
}

const state={active:false,paused:false,buildMode:false,health:100,shield:50,ammo:12,reserve:48,shotgunAmmo:6,shotgunReserve:24,slot:1,weapon:'CITY PISTOL',yaw:0,pitch:.12,sensitivity:1,velocity:new Vector3(0,0,0),grounded:true,walkTime:0,lastShot:0,buildRotation:0,toastTimer:0,nearby:null,nearbyLoot:null,interior:null,returnPosition:null,vehicle:null,vehicleSpeed:0,materials:250,hasLoadedSave:false,audioVolume:.55,stepTimer:0,inventoryOpen:false,lobbyTime:0};
let audioContext=null,masterGain=null;
function initAudio(){
  if(audioContext){if(audioContext.state==='suspended')audioContext.resume();return;}
  const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;
  audioContext=new AudioCtx();masterGain=audioContext.createGain();masterGain.gain.value=state.audioVolume;masterGain.connect(audioContext.destination);
}
function playSfx(kind){
  if(!audioContext||!masterGain)return;
  const presets={shoot:[145,48,.095,'sawtooth'],jump:[155,280,.13,'triangle'],pickup:[520,920,.2,'sine'],build:[260,95,.16,'square'],step:[78,52,.055,'triangle'],reload:[340,175,.14,'square'],enter:[210,460,.22,'sine']};
  const [start,end,duration,type]=presets[kind]||presets.step;
  const now=audioContext.currentTime,osc=audioContext.createOscillator(),gain=audioContext.createGain();
  osc.type=type;osc.frequency.setValueAtTime(start,now);osc.frequency.exponentialRampToValueAtTime(Math.max(1,end),now+duration);
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.18,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  osc.connect(gain);gain.connect(masterGain);osc.start(now);osc.stop(now+duration+.01);
}
const keys=new Set();
const buildingPieces=[];
let ghost=null;
let ghostSlot=0;
const toast=document.getElementById('toast');
function notify(message){toast.textContent=message;toast.classList.add('show');state.toastTimer=2.2;}
function drawMinimap(){
  const map=document.getElementById('minimap');if(!map)return;
  const ctx=map.getContext('2d'),w=map.width,h=map.height,cx=w/2,cy=h/2;
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#172838';ctx.fillRect(0,0,w,h);
  const p=player.root.position,scale=document.getElementById('minimap-wrap').classList.contains('expanded') ? 0.42 : 0.27;
  ctx.save();ctx.translate(cx-p.x*scale,cy-p.z*scale);
  ctx.fillStyle='#59636b';
  for(let v=-275;v<=275;v+=55){ctx.fillRect(v*scale-8*scale,-300*scale,16*scale,600*scale);ctx.fillRect(-300*scale,v*scale-8*scale,600*scale,16*scale);}
  ctx.fillStyle='#d4bd83';
  for(const [x,z] of [[-27.5,-27.5],[27.5,27.5],[-82.5,82.5],[82.5,-82.5]])ctx.fillRect((x-3)*scale,(z-3)*scale,6*scale,6*scale);
  for(const n of npcs){ctx.fillStyle='#e7a16e';ctx.beginPath();ctx.arc(n.actor.root.position.x*scale,n.actor.root.position.z*scale,2.4,0,Math.PI*2);ctx.fill();}
  for(const item of lootItems){ctx.fillStyle=item.type==='ammo'?'#f2c65d':item.type==='medkit'?'#4ed79a':'#59b7f5';ctx.beginPath();ctx.arc(item.mesh.position.x*scale,item.mesh.position.z*scale,2.8,0,Math.PI*2);ctx.fill();}
  ctx.restore();
  ctx.save();ctx.translate(cx,cy);ctx.rotate(-state.yaw);ctx.fillStyle='#ffcf57';ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,6);ctx.lineTo(0,3);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.restore();
}
function updateHUD(){
  document.getElementById('health-value').textContent=Math.round(state.health);
  document.getElementById('health-fill').style.width=state.health+'%';
  document.getElementById('shield-value').textContent=state.shield;
  document.getElementById('shield-fill').style.width=(state.shield/100*100)+'%';
  document.getElementById('ammo-count').textContent=state.slot===2?state.shotgunAmmo:state.ammo;
  document.getElementById('weapon-name').textContent=state.weapon;
  document.querySelectorAll('.hot-slot').forEach(b=>b.classList.toggle('active',Number(b.dataset.slot)===state.slot));
  const materialCount=document.getElementById('materials-count');if(materialCount)materialCount.textContent=state.materials;
}
function loadSave(){
  try{
    const saved=JSON.parse(localStorage.getItem('ny-showdown-save')||'null');
    if(!saved||!Array.isArray(saved.position)||saved.position.length!==3)return;
    const num=(value,fallback)=>Number.isFinite(Number(value))?Number(value):fallback;
    player.root.position.set(num(saved.position[0],0),0,num(saved.position[2],0));
    state.yaw=num(saved.yaw,0);state.health=Math.max(1,Math.min(100,num(saved.health,100)));
    state.shield=Math.max(0,Math.min(100,num(saved.shield,50)));
    state.ammo=Math.max(0,Math.min(12,num(saved.ammo,12)));
    state.reserve=Math.max(0,num(saved.reserve,48));
    state.shotgunAmmo=Math.max(0,Math.min(6,num(saved.shotgunAmmo,6)));
    state.shotgunReserve=Math.max(0,num(saved.shotgunReserve,24));state.materials=Math.max(0,num(saved.materials,250));
    updateHUD();notify('YOUR LAST SESSION HAS BEEN RESTORED');
  }catch(error){console.warn('Local save could not be read',error);}
}
function saveGame(){
  if(!state.active||state.vehicle||state.interior)return;
  try{
    localStorage.setItem('ny-showdown-save',JSON.stringify({
      position:player.root.position.asArray(),yaw:state.yaw,health:state.health,
      shield:state.shield,ammo:state.ammo,reserve:state.reserve,shotgunAmmo:state.shotgunAmmo,shotgunReserve:state.shotgunReserve,materials:state.materials
    }));
  }catch(error){console.warn('Local save could not be written',error);}
}
function updateInventory(){
  const rows=[
    ['⌁','CITY PISTOL',state.ammo+' / '+state.reserve+' AMMO'],
    ['▱','TACTICAL SHOTGUN',state.shotgunAmmo+' / '+state.shotgunReserve+' SHELLS'],
    ['▰','BUILDING WALL','HOTBAR SLOT 3'],
    ['▧','BUILDING RAMP','HOTBAR SLOT 4'],
    ['✚','SUPPLY KIT','HOTBAR SLOT 5'],
    ['◆','BUILD MATERIALS',state.materials+' UNITS']
  ];
  document.getElementById('inventory-items').innerHTML=rows.map(row=>'<div class="inventory-item"><div class="inventory-icon">'+row[0]+'</div><div><b>'+row[1]+'</b><small>'+row[2]+'</small></div></div>').join('');
}
function toggleInventory(){
  state.inventoryOpen=!state.inventoryOpen;
  document.getElementById('inventory-menu').classList.toggle('hidden',!state.inventoryOpen);
  if(state.inventoryOpen){updateInventory();document.exitPointerLock?.();}
  else if(state.active&&!state.paused)canvas.requestPointerLock?.();
}
document.getElementById('close-inventory').addEventListener('click',toggleInventory);
function enterGame(){
  initAudio();playSfx('enter');
  if(!state.hasLoadedSave){loadSave();state.hasLoadedSave=true;}
  state.active=true;state.paused=false;
  document.getElementById('title-screen').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  document.getElementById('pause-menu').classList.add('hidden');
  canvas.requestPointerLock?.();
  notify('WELCOME TO NEW YORK. TAKE YOUR TIME.');
}
document.getElementById('play-button').addEventListener('click',enterGame);
function pauseGame(){state.paused=true;document.getElementById('pause-menu').classList.remove('hidden');document.exitPointerLock?.();}
function resumeGame(){state.paused=false;document.getElementById('pause-menu').classList.add('hidden');canvas.requestPointerLock?.();}
document.getElementById('resume-button').addEventListener('click',resumeGame);
document.getElementById('restart-button').addEventListener('click',()=>{player.root.position.set(0,0,0);state.health=100;state.shield=50;state.ammo=12;state.reserve=48;state.velocity.set(0,0,0);updateHUD();resumeGame();notify('SESSION RESET');});
document.getElementById('settings-button').addEventListener('click',()=>{document.getElementById('settings-menu').classList.remove('hidden');document.exitPointerLock?.();});
document.getElementById('close-settings').addEventListener('click',()=>{document.getElementById('settings-menu').classList.add('hidden');if(state.active&&!state.paused)canvas.requestPointerLock?.();});
document.getElementById('sensitivity').addEventListener('input',e=>state.sensitivity=Number(e.target.value));
document.getElementById('audio-volume').addEventListener('input',e=>{state.audioVolume=Number(e.target.value);if(masterGain)masterGain.gain.value=state.audioVolume;});
document.getElementById('quality').addEventListener('change',e=>{engine.setHardwareScalingLevel(e.target.value==='high'?1:e.target.value==='medium'?1.35:1.8);});
document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===canvas){state.pointerWasLocked=true;return;}
  if(state.pointerWasLocked){
    state.pointerWasLocked=false;
    const settingsOpen=!document.getElementById('settings-menu').classList.contains('hidden');
    if(state.active&&!state.paused&&!state.inventoryOpen&&!settingsOpen){
      state.paused=true;
      document.getElementById('pause-menu').classList.remove('hidden');
    }
  }
});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement!==canvas||!state.active||state.paused)return;state.yaw+=e.movementX*.0022*state.sensitivity;state.pitch=Math.max(-.15,Math.min(.62,state.pitch+e.movementY*.0018*state.sensitivity));});
window.addEventListener('keydown',e=>{
  keys.add(e.code);
  if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
  if(e.code==='Escape'&&state.inventoryOpen){toggleInventory();return;}
  if(e.code==='Escape'&&state.active&&!state.paused){pauseGame();return;}
  if(e.code==='KeyQ'&&state.active){toggleBuild();return;}
  if(e.code==='KeyF'&&state.active){editNearestBuild();return;}
  if(e.code==='KeyR'&&state.active){if(state.buildMode)state.buildRotation+=Math.PI/2;else reload();return;}
  if(e.code==='KeyE'&&state.active)interact();
  if(e.code==='KeyM'&&state.active)document.getElementById('minimap-wrap').classList.toggle('expanded');
  if(e.code==='KeyI'&&state.active)toggleInventory();
  if(/^Digit[1-5]$/.test(e.code)){selectSlot(Number(e.code.slice(-1)));}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
  if(!state.active||state.paused||document.pointerLockElement!==canvas)return;
  if(e.button===0){if(state.buildMode)placeBuild();else fireWeapon();}
  if(e.button===2&&state.buildMode)state.buildRotation+=Math.PI/2;
});
document.querySelectorAll('.hot-slot').forEach(b=>b.addEventListener('click',()=>selectSlot(Number(b.dataset.slot))));

const touchControls=document.getElementById('touch-controls');
if(navigator.maxTouchPoints>0||matchMedia('(max-width: 700px)').matches)touchControls.classList.remove('hidden');
const stick=document.getElementById('move-stick');
let stickPointer=null;
function setStickKeys(dx,dy){
  for(const k of ['KeyW','KeyA','KeyS','KeyD'])keys.delete(k);
  if(dy<-.22)keys.add('KeyW');if(dy>.22)keys.add('KeyS');
  if(dx<-.22)keys.add('KeyA');if(dx>.22)keys.add('KeyD');
}
stick.addEventListener('pointerdown',e=>{stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e);});
stick.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer)moveStick(e);});
function moveStick(e){
  const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  let dx=(e.clientX-cx)/(r.width*.38),dy=(e.clientY-cy)/(r.height*.38);
  const length=Math.hypot(dx,dy);if(length>1){dx/=length;dy/=length;}
  stick.querySelector('i').style.transform=`translate(${dx*34}px,${dy*34}px)`;
  setStickKeys(dx,dy);
}
function releaseStick(){stickPointer=null;setStickKeys(0,0);stick.querySelector('i').style.transform='translate(0,0)';}
stick.addEventListener('pointerup',releaseStick);stick.addEventListener('pointercancel',releaseStick);stick.addEventListener('lostpointercapture',releaseStick);
function bindTouchHold(id,key){const el=document.getElementById(id);el.addEventListener('pointerdown',e=>{e.preventDefault();if(key==='Fire'&&state.buildMode)placeBuild();else keys.add(key);el.setPointerCapture(e.pointerId);});const up=()=>keys.delete(key);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('lostpointercapture',up);}
bindTouchHold('touch-jump','Space');bindTouchHold('touch-sprint','ShiftLeft');bindTouchHold('touch-fire','Fire');
document.getElementById('touch-interact').addEventListener('pointerdown',e=>{e.preventDefault();interact();});
let touchLook=null;
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!e.target.closest('.touch-controls'))touchLook={x:e.clientX,y:e.clientY};});
canvas.addEventListener('pointermove',e=>{if(!touchLook||e.pointerType!=='touch')return;const dx=e.clientX-touchLook.x,dy=e.clientY-touchLook.y;touchLook={x:e.clientX,y:e.clientY};state.yaw+=dx*.004*state.sensitivity;state.pitch=Math.max(-.15,Math.min(.62,state.pitch+dy*.003*state.sensitivity));});
canvas.addEventListener('pointerup',()=>touchLook=null);canvas.addEventListener('pointercancel',()=>touchLook=null);

function selectSlot(slot){
  state.slot=slot;
  const items={1:'CITY PISTOL',2:'TACTICAL SHOTGUN',3:'BUILD: WALL',4:'BUILD: RAMP',5:'MED KIT'};
  state.weapon=items[slot];
  if(slot===3||slot===4){state.buildMode=true;document.getElementById('build-label').classList.remove('hidden');}
  else if(state.buildMode){state.buildMode=false;document.getElementById('build-label').classList.add('hidden');if(ghost){ghost.dispose();ghost=null;}}
  updateHUD();
}
function reload(){const shotgun=state.slot===2,capacity=shotgun?6:12,current=shotgun?state.shotgunAmmo:state.ammo,reserve=shotgun?state.shotgunReserve:state.reserve;if(current>=capacity||reserve<=0){notify('NO AMMO TO RELOAD');return;}playSfx('reload');const loaded=Math.min(capacity-current,reserve);if(shotgun){state.shotgunAmmo+=loaded;state.shotgunReserve-=loaded;}else{state.ammo+=loaded;state.reserve-=loaded;}updateHUD();notify('RELOADED');}
function fireWeapon(){
  if(state.slot===5){if(state.health>=100&&state.shield>=100){notify('VITALITY IS ALREADY FULL');return;}state.health=Math.min(100,state.health+35);state.shield=Math.min(100,state.shield+15);updateHUD();notify('SUPPLY KIT USED');state.slot=1;selectSlot(1);return;}
  if(state.buildMode||performance.now()-state.lastShot<(state.slot===2?650:220))return;
  const currentAmmo=state.slot===2?state.shotgunAmmo:state.ammo;
  if(currentAmmo<=0){notify('OUT OF AMMO · PRESS R');return;}
  state.lastShot=performance.now();if(state.slot===2)state.shotgunAmmo--;else state.ammo--;updateHUD();playSfx('shoot');
  const ray=camera.getForwardRay(90);
  const hit=scene.pickWithRay(ray,m=>m.name==='head'||m.name==='jacket'||m.name==='trouser-leg'||m.name==='building-root');
  // Soft muzzle flash and a short-lived tracer are feedback only; no combat objective is imposed.
  const flash=MeshBuilder.CreateSphere('muzzle-flash',{diameter:.19,segments:6},scene);
  flash.position.copyFrom(player.root.position.add(new Vector3(0,1.45,0)).add(camera.getForwardRay(1.2).direction));
  const fm=new StandardMaterial('flash-mat',scene);fm.emissiveColor=new Color3(1,.68,.2);flash.material=fm;
  setTimeout(()=>flash.dispose(),65);
  if(hit?.hit&&hit.pickedMesh){
    let node=hit.pickedMesh,found=null;
    while(node&&!found){found=npcs.find(n=>n.actor.root===node)||null;node=node.parent;}
    if(found){
      found.health-=state.slot===2?60:25;
      if(found.health<=0){
        found.health=0;found.isDown=true;found.actor.root.setEnabled(false);notify(found.name.toUpperCase()+' IS OUT OF ACTION');
        setTimeout(()=>{found.health=100;found.isDown=false;found.actor.root.position.copyFrom(found.origin);found.actor.root.setEnabled(true);},4500);
      }else notify(found.name.toUpperCase()+' · '+Math.round(found.health)+' HP');
    }else notify('IMPACT');
  }
}
function toggleBuild(){
  state.buildMode=!state.buildMode;
  document.getElementById('build-label').classList.toggle('hidden',!state.buildMode);
  if(state.buildMode){selectSlot(3);notify('BUILD MODE · PLACE A PIECE');}
  else{if(ghost){ghost.dispose();ghost=null;}notify('BUILD MODE OFF');}
}
function createBuildGhost(){
  if(ghost)ghost.dispose();
  const size=state.slot===4?{width:5,height:.28,depth:5}:{width:5,height:3.2,depth:.25};
  ghost=MeshBuilder.CreateBox('build-preview',size,scene);
  ghostSlot=state.slot;
  const gm=new StandardMaterial('ghost-material',scene);gm.diffuseColor=new Color3(.25,.75,1);gm.alpha=.38;gm.emissiveColor=new Color3(.08,.3,.5);ghost.material=gm;
}
function placeBuild(){
  // Ensure placement is deterministic even if the first render frame has not yet
  // produced the preview (for example immediately after toggling build mode).
  if(state.buildMode && (!ghost || ghostSlot!==state.slot)) createBuildGhost();
  if(state.buildMode) updateBuildGhost();
  if(!ghost)return;
  if(state.materials<10){notify('NOT ENOUGH BUILD MATERIALS');return;}
  state.materials-=10;updateHUD();playSfx('build');
  const ramp=state.slot===4;
  const piece=MeshBuilder.CreateBox(ramp?'placed-ramp':'placed-wall',ramp?{width:5,height:.28,depth:5}:{width:5,height:3.2,depth:.3},scene);
  piece.position.copyFrom(ghost.position);piece.rotation.copyFrom(ghost.rotation);
  if(ramp)piece.rotation.x=-.34;
  const pm=new StandardMaterial('placed-material',scene);pm.diffuseColor=new Color3(.53,.66,.72);pm.specularPower=28;piece.material=pm;piece.checkCollisions=true;piece.receiveShadows=true;
  const buildObstacle={x:piece.position.x,z:piece.position.z,w:5,d:ramp?5:.3,h:ramp?2:3.2};
  piece.metadata={buildObstacle};
  buildingPieces.push(piece);obstacles.push(buildObstacle);
  if(buildingPieces.length>35){buildingPieces.shift().dispose();obstacles.pop();}
  notify(ramp?'RAMP PLACED':'WALL PLACED');
}
function showDialogue(name){
  const lines={
    Jerry:"I was aiming for a quiet day. Somehow the entire block has become part of the story.",
    George:"There are too many decisions in this city. I just wanted to find a parking spot.",
    Elaine:"I have places to be, people to see, and absolutely no patience for this sidewalk.",
    Kramer:"I have an idea. It is either brilliant or a terrible idea. Usually both.",
    Newman:"The mail route has taken me to some very interesting corners of this neighborhood.",
    Puddy:"Yeah. Just enjoying the day.",
    Peterman:"Every street corner is a little adventure waiting to be discovered.",
    Frank:"I need a minute. Maybe two. Then we'll see what happens."
  };
  document.getElementById('dialogue-name').textContent=name.toUpperCase();
  document.getElementById('dialogue-line').textContent=lines[name]||"Nice day to explore the neighborhood, isn't it?";
  document.getElementById('dialogue-panel').classList.remove('hidden');
}
function closeDialogue(){document.getElementById('dialogue-panel').classList.add('hidden');}
document.getElementById('dialogue-close').addEventListener('click',closeDialogue);
function editNearestBuild(){
  if(!buildingPieces.length){notify('NO STRUCTURES TO EDIT');return;}
  let best=null,bestDistance=9;
  for(const piece of buildingPieces){const d=Vector3.Distance(player.root.position,piece.position);if(d<bestDistance){best=piece;bestDistance=d;}}
  if(!best){notify('MOVE CLOSER TO A STRUCTURE');return;}
  const obstacle=best.metadata?.buildObstacle;
  if(obstacle){const index=obstacles.indexOf(obstacle);if(index>=0)obstacles.splice(index,1);}
  buildingPieces.splice(buildingPieces.indexOf(best),1);best.dispose();notify('STRUCTURE EDITED · PIECE REMOVED');
}
function interact(){
  if(!document.getElementById('dialogue-panel').classList.contains('hidden')){closeDialogue();return;}
  if(state.vehicle){
    player.root.position.copyFrom(state.vehicle.root.position.add(new Vector3(2,0,0)));
    state.vehicle=null;state.vehicleSpeed=0;notify('EXITED VEHICLE');return;
  }
  if(state.interior){
    player.root.position.copyFrom(state.returnPosition||Vector3.Zero());
    state.interior=null;state.returnPosition=null;
    notify('BACK ON THE STREETS OF MANHATTAN');return;
  }
  const p=player.root.position;
  const nearestLoot=lootItems.map((item,index)=>({item,index,d:Vector3.Distance(p,item.mesh.position)})).sort((a,b)=>a.d-b.d)[0];
  if(nearestLoot&&nearestLoot.d<4){
    const item=nearestLoot.item;
    if(item.type==='ammo'){state.reserve+=24;state.shotgunReserve+=12;notify('AMMO PICKED UP · +24');}
    else if(item.type==='medkit'){state.health=Math.min(100,state.health+35);state.shield=Math.min(100,state.shield+15);notify('SUPPLY KIT · VITALITY RESTORED');}
    else{state.materials+=50;notify('BUILD MATERIALS · +50');}
    playSfx('pickup');
    item.mesh.dispose();item.ring.dispose();lootItems.splice(nearestLoot.index,1);updateHUD();return;
  }
  const nearestVehicle=vehicles.map(v=>({v,d:Vector3.Distance(p,v.root.position)})).sort((a,b)=>a.d-b.d)[0];
  if(nearestVehicle&&nearestVehicle.d<5){state.vehicle=nearestVehicle.v;state.vehicleSpeed=0;player.root.position.copyFrom(state.vehicle.root.position);notify('ENTERED CITY TAXI · W / S DRIVE · A / D STEER · E EXIT');return;}
  const landmark=[["MONK'S CAFE",-27.5,-27.5],["JERRY'S APARTMENT",27.5,27.5],["BODEGA",-82.5,82.5],["PETERMAN'S",82.5,-82.5]].sort((a,b)=>Math.hypot(p.x-a[1],p.z-a[2])-Math.hypot(p.x-b[1],p.z-b[2]))[0];
  if(Math.hypot(p.x-landmark[1],p.z-landmark[2])<17){
    const roomZ={"MONK'S CAFE":240,"JERRY'S APARTMENT":195,"BODEGA":150,"PETERMAN'S":105};
    if(roomZ[landmark[0]]!==undefined){
      state.returnPosition=p.clone();
      state.interior=landmark[0];
      player.root.position.set(235,0,roomZ[landmark[0]]);
      state.yaw=Math.PI;notify('ENTERED '+landmark[0]+' · PRESS E TO EXIT');
    }else notify('WELCOME TO '+landmark[0]);
  }else if(state.nearby)showDialogue(state.nearby);
  else notify('TAKE A LOOK AROUND. THE CITY IS YOURS.');
}
function updateBuildGhost(){
  if(!state.buildMode)return;
  if(!ghost||ghostSlot!==state.slot)createBuildGhost();
  const forward=new Vector3(Math.sin(state.yaw),0,Math.cos(state.yaw));
  const pos=player.root.position.add(forward.scale(6));
  ghost.position.set(Math.round(pos.x/2)*2,1.65,Math.round(pos.z/2)*2);
  ghost.rotation.y=state.buildRotation;
}
function blockedAt(pos){
  for(const b of obstacles){if(Math.abs(pos.x-b.x)<b.w/2+.65&&Math.abs(pos.z-b.z)<b.d/2+.65&&pos.y<b.h+.2)return true;}
  return false;
}
function updateLobby(dt){
  if(state.active||state.paused)return;
  state.lobbyTime+=dt*.45;
  const angle=state.lobbyTime;
  camera.position.set(player.root.position.x+Math.sin(angle)*9,3.8,player.root.position.z+Math.cos(angle)*9);
  camera.setTarget(player.root.position.add(new Vector3(0,1.35,0)));
}
function updatePlayer(dt){
  if(!state.active||state.paused||state.inventoryOpen)return;
  if(state.vehicle){
    const v=state.vehicle;
    const throttle=keys.has('KeyW')?1:keys.has('KeyS')?-.55:0;
    state.vehicleSpeed+=throttle*16*dt;
    state.vehicleSpeed*=Math.pow(.985,dt*60);
    state.vehicleSpeed=Math.max(-7,Math.min(23,state.vehicleSpeed));
    const steer=(keys.has('KeyA')?1:0)-(keys.has('KeyD')?1:0);
    v.root.rotation.y+=steer*dt*(.65+Math.abs(state.vehicleSpeed)*.035)*Math.sign(state.vehicleSpeed||1);
    state.yaw=v.root.rotation.y+Math.PI;
    const vehicleNext=v.root.position.add(new Vector3(Math.sin(state.yaw),0,Math.cos(state.yaw)).scale(state.vehicleSpeed*dt));
    if(!blockedAt(vehicleNext))v.root.position.copyFrom(vehicleNext);else state.vehicleSpeed=0;
    player.root.position.copyFrom(v.root.position);player.root.rotation.y=v.root.rotation.y;
    const target=player.root.position.add(new Vector3(0,1.8,0));
    const d=target.add(new Vector3(-Math.sin(state.yaw)*8,3,-Math.cos(state.yaw)*8));
    camera.fov=1.22+Math.abs(state.vehicleSpeed)*.004;
    camera.position=Vector3.Lerp(camera.position,d,1-Math.pow(.0008,dt));camera.setTarget(target);
    document.getElementById('location-label').textContent='CITY TAXI · '+Math.round(Math.abs(state.vehicleSpeed)*3.6)+' KM/H';
    return;
  }
  const forward=new Vector3(Math.sin(state.yaw),0,Math.cos(state.yaw));
  const right=new Vector3(forward.z,0,-forward.x);
  let wish=Vector3.Zero();
  if(keys.has('KeyW'))wish.addInPlace(forward);
  if(keys.has('KeyS'))wish.subtractInPlace(forward);
  if(keys.has('KeyD'))wish.addInPlace(right);
  if(keys.has('KeyA'))wish.subtractInPlace(right);
  if(wish.lengthSquared()>0)wish.normalize();
  if(keys.has('Fire'))fireWeapon();
  const sprint=keys.has('ShiftLeft')||keys.has('ShiftRight');
  const sliding=(keys.has('ControlLeft')||keys.has('ControlRight'))&&sprint;
  const speed=sliding?12.5:sprint?9.7:6.2;
  const accel=state.grounded?34:12;
  state.velocity.x+=(wish.x*speed-state.velocity.x)*Math.min(1,accel*dt);
  state.velocity.z+=(wish.z*speed-state.velocity.z)*Math.min(1,accel*dt);
  if(keys.has('Space')&&state.grounded){state.velocity.y=8.5;state.grounded=false;playSfx('jump');}
  state.velocity.y-=22*dt;
  const old=player.root.position.clone();
  const next=old.add(state.velocity.scale(dt));
  if(next.y<=0){next.y=0;state.velocity.y=0;state.grounded=true;}
  if(blockedAt(new Vector3(next.x,next.y,next.z))){next.x=old.x;next.z=old.z;state.velocity.x=0;state.velocity.z=0;}
  player.root.position.copyFrom(next);
  if(wish.lengthSquared()>.001){player.root.rotation.y=Math.atan2(wish.x,wish.z)+Math.PI;state.walkTime+=dt*(sliding?13:sprint?12:8);}
  else state.walkTime+=dt*2;
  const moving=wish.lengthSquared()>.001;
  const targetFov=sliding?1.42:sprint?1.34:1.22;
  camera.fov+=(targetFov-camera.fov)*Math.min(1,dt*4);
  player.torso.scaling.y=1+Math.sin(state.walkTime*2)*.012;
  if(moving&&state.grounded){state.stepTimer-=dt;if(state.stepTimer<=0){playSfx('step');state.stepTimer=sprint ? 0.29 : 0.42;}}
  player.legs[0].rotation.x=moving?Math.sin(state.walkTime)*.62:0;
  player.legs[1].rotation.x=moving?-Math.sin(state.walkTime)*.62:0;
  player.arms[0].rotation.x=moving?-Math.sin(state.walkTime)*.35:-.08;
  player.arms[1].rotation.x=moving?Math.sin(state.walkTime)*.35:-.08;
  if(sliding){player.root.scaling.y=.72;}else{player.root.scaling.y=1;}
  // Camera follows over the right shoulder with damped orbit and collision-safe distance.
  // Character gait drives the full upper body and keeps the over-shoulder framing
  // aligned with the reference footage's close, responsive third-person camera.
  player.root.position.y+=0;
  player.torso.rotation.z=moving?Math.sin(state.walkTime*2)*.025:Math.sin(now*.0015)*.008;
  const target=player.root.position.add(new Vector3(0,sliding?1.15:1.65,0));
  const distance=sliding?7.2:7.8;
  const horiz=Math.cos(state.pitch)*distance;
  const desired=target.add(new Vector3(-Math.sin(state.yaw)*horiz,Math.sin(state.pitch)*distance+1.1,-Math.cos(state.yaw)*horiz));
  camera.position=Vector3.Lerp(camera.position,desired,1-Math.pow(.0008,dt));
  camera.setTarget(target.add(new Vector3(Math.sin(state.yaw)*2.2,0,Math.cos(state.yaw)*2.2)));
  updateBuildGhost();
  let closest=null,dist=3.8;
  for(const n of npcs){const d=Vector3.Distance(player.root.position,n.actor.root.position);if(d<dist){dist=d;closest=n.name;}}
  state.nearby=closest;
  const lootNear=lootItems.map(item=>({item,d:Vector3.Distance(player.root.position,item.mesh.position)})).sort((a,b)=>a.d-b.d)[0];
  state.nearbyLoot=lootNear&&lootNear.d<4?lootNear.item:null;
  document.getElementById('interaction-prompt').classList.toggle('hidden',!closest&&!state.nearbyLoot&&!state.interior);
  if(state.interior)document.getElementById('interaction-prompt').textContent='E  ·  EXIT TO NEW YORK';
  else if(state.nearbyLoot)document.getElementById('interaction-prompt').textContent='E  ·  PICK UP '+state.nearbyLoot.type.toUpperCase();
  else if(closest)document.getElementById('interaction-prompt').textContent='E  ·  TALK TO '+closest.toUpperCase();
  const sectorX=Math.round(player.root.position.x/55),sectorZ=Math.round(player.root.position.z/55);
  document.getElementById('location-label').textContent=Math.abs(sectorX)+Math.abs(sectorZ)<1?'MIDTOWN':Math.abs(sectorX)>2?'UPTOWN / DOWNTOWN':'MANHATTAN';
  document.getElementById('clock-label').textContent=new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
}
function updateLoot(dt){for(const item of lootItems){item.phase+=dt*1.7;item.mesh.rotation.y+=dt*.8;item.mesh.position.y=.85+Math.sin(item.phase)*.18;item.ring.rotation.y-=dt*.6;}}
function updateTraffic(dt){
  for(const vehicle of vehicles){
    if(state.vehicle===vehicle)continue;
    vehicle.root.position.x+=vehicle.cruiseSpeed*dt;
    if(vehicle.cruiseSpeed>0&&vehicle.root.position.x>245)vehicle.root.position.x=-245;
    else if(vehicle.cruiseSpeed<0&&vehicle.root.position.x< -245)vehicle.root.position.x=245;
  }
}
function updateNpcs(dt){
  if(state.paused)return;
  for(const n of npcs){
    if(n.isDown)continue;
    n.phase+=dt*.45;
    const dest=n.origin.add(new Vector3(Math.sin(n.phase)*2.2,0,Math.cos(n.phase*.7)*2.2));
    n.actor.root.position=Vector3.Lerp(n.actor.root.position,dest,Math.min(1,dt*.6));
    n.actor.root.rotation.y=Math.atan2(Math.cos(n.phase)*1.2,Math.sin(n.phase*.7)*1.2)+Math.PI;
    const strolling=Math.abs(Math.sin(n.phase*1.3))>.16;
    n.actor.legs[0].rotation.x=strolling?Math.sin(n.phase*2)*.2:0;
    n.actor.legs[1].rotation.x=strolling?-Math.sin(n.phase*2)*.2:0;
    n.actor.arms[0].rotation.x=strolling?-Math.sin(n.phase*2)*.12:-.04;
    n.actor.arms[1].rotation.x=strolling?Math.sin(n.phase*2)*.12:.04;
    n.actor.torso.rotation.z=Math.sin(n.phase*.8)*.018;
    n.actor.root.position.y=.025+Math.abs(Math.sin(n.phase*2))*.025;
  }
}
let last=performance.now();
engine.runRenderLoop(()=>{
  const now=performance.now(),dt=Math.min(.04,(now-last)/1000);last=now;
  updateLobby(dt);updatePlayer(dt);updateBuildGhost();updateTraffic(dt);updateNpcs(dt);updateLoot(dt);drawMinimap();
  if(state.toastTimer>0){state.toastTimer-=dt;if(state.toastTimer<=0)toast.classList.remove('show');}
  scene.render();
});
window.addEventListener('resize',()=>engine.resize());
updateHUD();

window.__NY_SHOWDOWN__ = { scene, engine, getPlayerPosition: () => player.root.position.asArray(), setPlayerPosition: (x,z) => player.root.position.set(x,0,z), getState: () => ({ active: state.active, paused: state.paused, interior: state.interior, vehicle: Boolean(state.vehicle), character: selectedCharacter, ammo: state.ammo, materials: state.materials, buildMode: state.buildMode, buildPieces: buildingPieces.length }), getVehiclePositions: () => vehicles.map(v => v.root.position.asArray()), getCameraPosition: () => camera.position.asArray(), fireWeapon, placeBuild };
window.setInterval(saveGame,15000);
window.addEventListener('beforeunload',saveGame);
