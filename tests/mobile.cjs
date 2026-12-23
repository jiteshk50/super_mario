const {app,BrowserWindow,protocol}=require('electron');
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../html_pages');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
app.whenReady().then(async()=>{
    const head=fs.readFileSync(path.join(root,'../app.py'),'utf8').split('WEB_COMPAT_HEAD = """')[1].split('"""')[0];
    require('electron').session.fromPartition('mobile-test').protocol.handle('mobiletest',req=>{
        const file=path.resolve(root,'.'+new URL(req.url).pathname);
        if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return new Response('',{status:404});
        const data=fs.readFileSync(file);
        return new Response(file.endsWith('index.html')?data.toString().replace('<head>','<head>'+head):data,
            {headers:{'Content-Type':({'.js':'application/javascript','.css':'text/css','.html':'text/html'})[path.extname(file)]||'application/octet-stream'}});
    });
    const win=new BrowserWindow({show:false,width:390,height:844,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false,partition:'mobile-test'}});
    win.webContents.on('paint',()=>{});
    win.webContents.setUserAgent('Mozilla/5.0 (Linux; Android 13) Chrome/130 Mobile');
    const run=code=>win.webContents.executeJavaScript(code);
    win.webContents.on('console-message',event=>{if(event.level==="error")console.error(event.message.slice(0,180))});
    await win.loadURL(process.env.TEST_FLASK ? 'http://127.0.0.1:5000/' : 'mobiletest://game/index.html');
    await delay(5900);
    assert(await run('window.originalGame=FSM; !!document.querySelector("#rotate-overlay") && FSM.GamesRunner.getPaused()'));
    for(const [width,height] of [[844,390],[667,320],[390,844],[900,420],[1136,512]]){
        win.setContentSize(width,height);
        await delay(350);
        const result=await run(`(()=>{
            const canvas=document.querySelector('#game canvas');
            const rect=e=>{const {x,y,width,height}=e.getBoundingClientRect();return [x,y,width,height]};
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
            assert(result.actions[1]>=height-36);
            assert.equal(result.hud[2],width);
            assert(result.buffer[0]/result.buffer[1]>1.6);
            assert(Math.abs(result.canvas[2]/result.canvas[3]-result.buffer[0]/result.buffer[1])<0.001);
            assert(result.canvas[2]<=width+0.1 && result.canvas[3]<=height-36+0.1);
            for(const [x,y,w,h] of result.buttons) {
                assert(x>=0 && y>=result.hud[3] && x+w<=width && y+h<=height-36);
            }
        }
    }
    app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
protocol.registerSchemesAsPrivileged([{scheme:'mobiletest',privileges:{standard:true,secure:true}}]);
