const {app,BrowserWindow,protocol}=require('electron');
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../html_pages');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
app.whenReady().then(async()=>{
    const android=process.env.TEST_ANDROID==='1';
    const head=android ? '<script>window.Capacitor={getPlatform:()=>"android"}</script>' :
        fs.readFileSync(path.join(root,'../app.py'),'utf8').split('WEB_COMPAT_HEAD = """')[1].split('"""')[0];
    require('electron').session.fromPartition('mobile-test').protocol.handle('mobiletest',req=>{
        const file=path.resolve(root,'.'+new URL(req.url).pathname);
        if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return new Response('',{status:404});
        const data=fs.readFileSync(file);
        return new Response(file.endsWith('index.html')?data.toString().replace('<head>','<head>'+head):data,
            {headers:{'Content-Type':({'.js':'application/javascript','.css':'text/css','.html':'text/html'})[path.extname(file)]||'application/octet-stream'}});
    });
    const win=new BrowserWindow({show:false,width:android?844:390,height:android?390:844,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false,partition:'mobile-test'}});
    win.webContents.on('paint',()=>{});
    win.webContents.setUserAgent('Mozilla/5.0 (Linux; Android 13) Chrome/130 Mobile');
    const run=(code,gesture=false)=>win.webContents.executeJavaScript(code,gesture);
    win.webContents.on('console-message',event=>{if(event.level==="error")console.error(event.message.slice(0,180))});
    await win.loadURL(process.env.TEST_FLASK ? 'http://127.0.0.1:5000/' : 'mobiletest://game/index.html');
    await delay(5900);
    await run('window.originalGame=FSM; true');
    if (android) {
        assert.equal(await run('FSM.PixelDrawer.context.getContextAttributes().willReadFrequently'), false);
        assert(await run('!FSM.GamesRunner.getPaused()'));
    } else {
        assert(await run('!!document.querySelector("#rotate-overlay") && FSM.GamesRunner.getPaused()'));
    }
    for(const [width,height] of [[844,390],[667,320],[390,844],[900,420],[1136,512]]){
        if(android && height>width) continue;
        win.setContentSize(width,height);
        await delay(350);
        const result=await run(`(()=>{
            const canvas=document.querySelector('#game canvas');
            const rect=e=>{if(!e)return null;const {x,y,width,height}=e.getBoundingClientRect();return [x,y,width,height]};
            return {same:FSM===originalGame,paused:FSM.GamesRunner.getPaused(),size:[innerWidth,innerHeight],buffer:[canvas.width,canvas.height],canvas:rect(canvas),hud:rect(document.querySelector('#dataDisplay')),actions:rect(document.querySelector('#web-top-actions')),buttons:Object.values(FSM.TouchPasser.getControls()).map(c=>rect(c.getElementInner()))}
        })()`);
        if (width===1136 && process.env.MOBILE_PREVIEW) {
            win.webContents.invalidate();
            await delay(450);
            fs.writeFileSync(process.env.MOBILE_PREVIEW, (await win.webContents.capturePage()).toPNG());
        }
        console.log(JSON.stringify(result));
        assert(result.same);
        assert.equal(await run('!!document.querySelector("#rotate-overlay")'),height>width);
        assert.equal(result.paused,height>width);
        if(height<width) {
            assert.equal(result.buttons.length,3);
            assert(await run(`(()=>{
                const button=document.querySelector('#play-pause');
                const rect=button.getBoundingClientRect();
                if(rect.top<innerHeight-36 || rect.right>document.querySelector('#controls .control').getBoundingClientRect().left) return false;
                if(document.elementFromPoint(rect.left+24,rect.top+18).closest('button')!==button) return false;
                button.click();
                if(!FSM.GamesRunner.getPaused() || button.title!=='Resume game') return false;
                button.click();
                return !FSM.GamesRunner.getPaused() && button.title==='Pause game';
            })()`));
            if (!android) assert(result.actions[1]>=height-36);
            assert.equal(result.hud[2],width);
            assert(result.buffer[0]/result.buffer[1]>1.6);
            assert(Math.abs(result.canvas[2]/result.canvas[3]-result.buffer[0]/result.buffer[1])<0.001);
            assert(result.canvas[2]<=width+0.1 && result.canvas[3]<=height-36+0.1);
            for(const [x,y,w,h] of result.buttons) {
                assert(x>=0 && y>=result.hud[3] && x+w<=width && y+h<=height-36);
            }
        }
    }
    // Chromium touch input with a simulated vibration motor.
    await run("window.pulses=[]; navigator.vibrate=ms=>pulses.push(ms);true");
    const debug=win.webContents.debugger;
    debug.attach('1.3');
    const touch=(type,touchPoints)=>debug.sendCommand('Input.dispatchTouchEvent',{type,touchPoints});
    const [stick,a,b]=await run(`['Joystick','A','B'].map((name,id)=>{
        const r=FSM.TouchPasser.getControls()[name].getElementInner().getBoundingClientRect();
        return {id,x:r.x+r.width*(id?0.5:0.82),y:r.y+r.height/2};
    })`);
    await run("true",true);
    await touch('touchStart',[b]);
    await touch('touchStart',[b,stick]);
    await delay(100);
    assert(await run("document.querySelectorAll('[data-pad].pressed').length===2 && FSM.TouchPasser.getControls().Joystick.currentDirection.name==='Right'"));
    await touch('touchEnd',[]);
    await delay(100);
    assert.equal(await run("document.querySelectorAll('[data-pad].pressed').length"),0);
    assert.deepEqual(await run("pulses"),[14,8]);
    await run("window.gameHaptics=false");
    await touch('touchStart',[a]);
    await touch('touchEnd',[]);
    assert.deepEqual(await run("pulses"),[14,8]);
    debug.detach();
    if (android) {
        await run(fs.readFileSync(path.join(__dirname,'android-meter.js'),'utf8'));
        await delay(1300);
        assert(await run('document.body.innerText.includes("FPS | max")'));
        const width = await run('FSM.PixelDrawer.context.canvas.width');
        await run('window.dispatchEvent(new KeyboardEvent("keydown",{key:"F8"}))');
        await delay(400);
        assert.equal(await run('GameGraphics.mode'), 'Cinematic 2.5D');
        const rendered = await run('FSM.PixelDrawer.context.canvas.width');
        assert.equal(rendered, Math.ceil(width * .72));
        assert.equal(await run('document.querySelectorAll("#game canvas").length'),2);
        if(process.env.CINEMATIC_PREVIEW)
            fs.writeFileSync(process.env.CINEMATIC_PREVIEW,(await win.webContents.capturePage()).toPNG());
        win.setContentSize(1000,390);
        await delay(350);
        const bounds=await run('Array.from(document.querySelectorAll("#game canvas"),c=>c.getBoundingClientRect().toJSON())');
        assert.deepEqual(bounds[0],bounds[1]);
        await run('window.dispatchEvent(new KeyboardEvent("keydown",{key:"F8"}))');
        assert.equal(await run('document.querySelectorAll("#game canvas").length'),1);
    }
    app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
protocol.registerSchemesAsPrivileged([{scheme:'mobiletest',privileges:{standard:true,secure:true}}]);
