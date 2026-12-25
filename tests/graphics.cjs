const {app,BrowserWindow}=require('electron');
const path=require('node:path');
const assert=require('node:assert/strict');
app.commandLine.appendSwitch('enable-unsafe-swiftshader');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1000,height:560,useContentSize:true,webPreferences:{offscreen:true,partition:'graphics-check',backgroundThrottling:false}});
 win.webContents.on('paint',()=>{});
 win.webContents.on('console-message',e=>{if(/3D rendering|THREE.WebGL|ReferenceError|TypeError/.test(e.message))console.log(e.message.slice(0,220))});
 const run=s=>win.webContents.executeJavaScript(s);
 await win.loadFile(path.resolve(__dirname,'../html_pages/index.html'));
 assert.equal(await run('GameGraphics.mode'),'Classic 8-bit');
 const state='JSON.stringify([FSM.player.left,FSM.player.top,FSM.ItemsHolder.getItem("score"),FSM.GamesRunner.getPaused()])';
 const before=await run(state);
 const base=await run('[FSM.canvas.width,FSM.canvas.height]');
 await run('document.querySelector("#intro-splash .modes button:last-child").click()');
 assert.equal(await run('GameGraphics.mode'),'Cinematic 2.5D');
 assert.equal(await run(state),before);
 assert(await run('FSM.canvas.width')>base[0]);
 assert.deepEqual(await run(`(()=>{
   const avatar=createLoui(new THREE.Scene());
   const signs=[[-2,false],[2,true],[0,true],[0,false]].map(([xvel,moveleft])=>{
      avatar.update({xvel,moveleft,resting:true},50,100,48,0);
      return Math.sign(avatar.root.rotation.y);
   });
   avatar.dispose();
   return signs;
 })()`),[-1,1,-1,1]);
 const motion=await run(`(()=>{
   const avatar=createLoui(new THREE.Scene());
   const p={resting:true,xvel:5,maxspeed:5};
   const feet=avatar.root.children.filter(m=>m.position.y===10);
   function pose(t){
      avatar.update(p,50,100,48,t/60);
      return feet.map(m=>m.position.y);
   }
   const frames=Array.from({length:60},(_,i)=>pose(i));
   const repeated=pose(59);
   p.resting=false;
   const jump=pose(60);
   p.resting=true;
   p.xvel=0;
   for(let t=61;t<90;t++) pose(t);
   const stopped=pose(90);
   const neck=avatar.root.getObjectByName('neck');
   p.resting=false;
   p.yvel=-6;
   for(let t=91;t<=101;t++) pose(t);
   const up=neck.rotation.x;
   p.yvel=6;
   for(let t=102;t<=112;t++) pose(t);
   const down=neck.rotation.x;
   avatar.dispose();
   return {frames,repeated,jump,stopped,up,down};
 })()`);
 assert.deepEqual(motion.frames[59],motion.repeated);
 assert(motion.up<-.2 && motion.down>.2);
 for(const i of [0,1]){
   assert(motion.frames.some(f=>f[i]>24 && f[1-i]===10));
   assert(Math.abs(motion.jump[i]-motion.repeated[i])<10);
   assert(Math.abs(motion.stopped[i]-10)<.01);
 }
 const enemies=await run(`(()=>{
    const list=FSM.GroupHolder.getCharacterGroup(), start=list.length;
    const clock=FSM.TimeHandler, getTime=clock.getTime;
    let tick=getTime.call(clock);
    const bottom=FSM.player.bottom;
    for(const [i,title] of ['Goomba','Beetle','Koopa','Shell','BeetleShell','Spiny','DeadGoomba','Goomba'].entries()){
        const left=140+i*56, height=[32,32,48,28,32,32,16,32][i];
        list.push({title,left,right:left+32,bottom,top:bottom-height,type:'enemy',dead:i===7,moveleft:true});
    }
    try {
        clock.getTime=()=>tick;
        if(!GameGraphics.draw(FSM)) throw Error('Enemy render failed');
        tick+=5;
        if(!GameGraphics.draw(FSM)) throw Error('Impact render failed');
        const crop=document.createElement('canvas'), scale=FSM.canvas.height/${base[1]};
        crop.width=Math.round(472*scale);
        crop.height=Math.round(68*scale);
        crop.getContext('2d').drawImage(FSM.canvas,-Math.round(124*scale),-Math.round((bottom-57)*scale));
        return crop.toDataURL().split(',')[1];
    } finally {clock.getTime=getTime;list.length=start;}
 })()`);
 if(process.env.PREVIEW) require('node:fs').writeFileSync('docs/enemies.png',Buffer.from(enemies,'base64'));
 const sample=await run(`(()=>{
   const gs=FSM, p=gs.player, list=gs.GroupHolder.getCharacterGroup();
   const start=list.length;
   for(const [i,title] of ['Mushroom','Mushroom1Up','FireFlower','Star','MushroomDeathly'].entries()){
      const left=145+i*54;
      list.push({title,left,right:left+32,top:p.bottom-32,bottom:p.bottom});
   }
   try {
      if(!GameGraphics.draw(gs)) throw Error('Power-up render failed');
      const crop=document.createElement('canvas'), scale=gs.canvas.height/${base[1]};
      crop.width=Math.round(280*scale);
      crop.height=Math.round(62*scale);
      crop.getContext('2d').drawImage(gs.canvas,-Math.round(130*scale),-Math.round((p.bottom-48)*scale));
      return crop.toDataURL().split(',')[1];
   } finally {list.length=start;}
 })()`);
 if(process.env.PREVIEW) require('node:fs').writeFileSync('docs/mushrooms.png',Buffer.from(sample,'base64'));
 if(process.env.PREVIEW){
   const poses=await run(`(()=>{
     const scene=new THREE.Scene(), avatar=createLoui(scene);
     const gpu=new THREE.WebGLRenderer({antialias:true});
     const camera=new THREE.OrthographicCamera(0,100,0,-120,1,1000);
     camera.position.z=500;
     gpu.setSize(150,180);
     gpu.setClearColor(0x507592);
     const key=new THREE.DirectionalLight(0xffedd1,2.25);
     key.position.set(-4,7,4);
     scene.add(key,new THREE.HemisphereLight(0xe8f7ff,0xc1a4e7,1.85));
     const sheet=document.createElement('canvas');
     sheet.width=750;sheet.height=180;
     const p={resting:true,xvel:0,maxspeed:5};
     const moments=[10,24,37,50,53];
     for(let t=0;t<=53;t++){
        p.xvel=t>10?5:0;
        p.resting=t<26||t>50;
        p.yvel=p.resting?0:t<39?-6:6;
        avatar.update(p,50,110,96,t/60);
        if(moments.includes(t)){
           gpu.render(scene,camera);
           sheet.getContext('2d').drawImage(gpu.domElement,150*moments.indexOf(t),0);
        }
     }
     avatar.dispose();gpu.dispose();gpu.forceContextLoss();
     return sheet.toDataURL().split(',')[1];
   })()`);
   require('node:fs').writeFileSync('docs/movement.png',Buffer.from(poses,'base64'));
   for(const direction of [-1,1]){
     const frame=await run(`(()=>{
        const p=FSM.player;
        p.xvel=${direction}*2;
        GameGraphics.draw(FSM);
        const scale=FSM.canvas.height/${base[1]};
        const crop=document.createElement('canvas');
        crop.width=Math.round(80*scale);
        crop.height=Math.round(72*scale);
        crop.getContext('2d').drawImage(FSM.canvas,Math.round((24-p.left)*scale),Math.round((60-p.bottom)*scale));
        return crop.toDataURL().split(',')[1];
     })()`);
     require('node:fs').writeFileSync('docs/'+(direction<0?'left':'right')+'.png',Buffer.from(frame,'base64'));
   }
 }
 await win.loadFile(path.resolve(__dirname,'../html_pages/index.html'));
 assert.equal(await run('GameGraphics.mode'),'Cinematic 2.5D');
 if(process.env.PREVIEW) require('node:fs').writeFileSync('preview.png',Buffer.from(await run('FSM.canvas.toDataURL().split(",")[1]'),'base64'));
 const toggle='window.dispatchEvent(new KeyboardEvent("keydown",{key:"F8"}))';
 await run(toggle);
 assert.equal(await run('GameGraphics.mode'),'Classic 8-bit');
 assert.deepEqual(await run('[FSM.canvas.width,FSM.canvas.height]'),base);
 assert.equal(await run(state),before);
 await run('document.querySelector("#intro-splash").remove();GameGraphics.open()');
 assert(await run('document.querySelector("dialog").open'));
 await run('document.querySelector("dialog .modes button:last-child").click();document.querySelector("dialog").close()');
 assert.equal(await run(state),before);
 assert.equal(await run('GameGraphics.mode'),'Cinematic 2.5D');
 await run('FSM.GamesRunner.play();true');
 await new Promise(resolve=>setTimeout(resolve,300));
 assert(await run('!FSM.GamesRunner.getPaused() && GameGraphics.mode==="Cinematic 2.5D"'));
 await run('GameGraphics.open()');
 assert(await run('FSM.GamesRunner.getPaused()'));
 await run('document.querySelector("dialog").close()');
 await new Promise(resolve=>setTimeout(resolve,150));
 assert(await run('!FSM.GamesRunner.getPaused()'));
 const maps=await run(`(()=>{
   const checked=[];
   for(let world=1;world<=8;world++) for(let stage=1;stage<=4;stage++){
     const id=world+"-"+stage;
     FSM.setMap(id);
     if(!GameGraphics.draw(FSM)) throw Error("Failed to draw "+id);
     checked.push(FSM.AreaSpawner.getMapName());
   }
   return checked;
 })()`);
 assert.equal(new Set(maps).size,32);
 for (const [map,setting] of [['1-2','Underworld'],['2-2','Underwater']]) {
    assert.equal(await run(`FSM.setMap("${map}",1); GameGraphics.draw(FSM) && FSM.AreaSpawner.getArea().setting`),setting);
 }
 await run('FSM.GamesRunner.pause();true');
 for(const [id,area,power] of [['2-1',0,2],['1-2',0,3],['1-2',1,2],['1-4',0,3],['2-2',1,1]]){
    const frame=await run(`(()=>{
       FSM.setMap("${id}",${area});
       FSM.GamesRunner.pause();
       const p=FSM.player;
       p.power=${power};
       if(p.power>1) FSM.playerGetsBig(p,true);
       if(!GameGraphics.draw(FSM)) throw Error("Model render failed");
       return [p.width,p.height,FSM.canvas.toDataURL().split(",")[1],Math.round(p.left),Math.round(p.top)];
    })()`);
    if(power>1) assert(frame[1]>frame[0]);
    if(process.env.SUIT_PREVIEW && (id==='2-1'||id==='1-2') && !area){
       const image=require('electron').nativeImage.createFromBuffer(Buffer.from(frame[2],'base64'));
       const scale=image.getSize().height/base[1];
       const suit=image.crop({x:Math.round((frame[3]-16)*scale),y:Math.round((frame[4]-24)*scale),
           width:Math.round(64*scale),height:Math.round(96*scale)});
       require('node:fs').writeFileSync('docs/suit-'+power+'.png',suit.resize({width:192}).toPNG());
    }
    if(process.env.PREVIEW) require('node:fs').writeFileSync('view-'+id+'-'+area+'.png',Buffer.from(frame[2],'base64'));
 }
 await run(toggle);
 await run('window.createLandscape=()=>{throw Error("mock unavailable")};'+toggle);
 assert.equal(await run('GameGraphics.mode'),'Classic 8-bit');
 console.log('Graphics checks passed');
 app.quit();
}).catch(e=>{console.error(e);app.exit(1)});
