// Coordinates are canvas pixels. Depth is purely visual and never enters collision tests.
function createLandscape() {
    const nativeAndroid = window.Capacitor?.getPlatform?.() === 'android';
    const gpu = new THREE.WebGLRenderer({ antialias: !nativeAndroid, alpha: true });
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(0, 1, 0, -1, 1, 4000);
    camera.position.z = 1500;
    const sun = new THREE.DirectionalLight(0xffedd1, 2.25);
    sun.position.set(-4, 7, 4);
    scene.add(sun, new THREE.HemisphereLight(0xe8f7ff, 0xc1a4e7, 1.85));
    const material = nativeAndroid ? new THREE.MeshLambertMaterial() :
        new THREE.MeshPhongMaterial({ shininess: 24, specular: 0x282833 });
    const pose = new THREE.Object3D(), color = new THREE.Color();
    const batches = [];
    function shape(geometry) {
        const mesh = new THREE.InstancedMesh(geometry, material, 4096);
        mesh.frustumCulled = false;
        mesh.count = 0;
        scene.add(mesh);
        batches.push(mesh);
        return (x,y,z,w,h,d,tint,angle=0) => {
            if (mesh.count >= mesh.instanceMatrix.count) throw Error("Scene too dense");
            pose.position.set(x,-y,z);
            pose.rotation.z = angle;
            pose.scale.set(w,h,d);
            pose.updateMatrix();
            mesh.setMatrixAt(mesh.count,pose.matrix);
            mesh.setColorAt(mesh.count++,color.set(tint));
        };
    }
    const ball = shape(new THREE.SphereGeometry(.5,nativeAndroid?10:16,nativeAndroid?7:10));
    const box = shape(new THREE.BoxGeometry());
    const gem = shape(new THREE.OctahedronGeometry(.5));
    const cone = shape(new THREE.ConeGeometry(.5,1,12));
    const tube = shape(new THREE.CylinderGeometry(.5,.5,1,nativeAndroid?12:20));
    let W,H,tile,time,scroll,theme;
    const day = ['#287bdc','#87e3fc','#fff1bb',0x86cedc,0x46a6ab,0x147776,0xa2e950,0x32516a];
    const night = ['#12143f','#533a98','#ff9579',0x554b9a,0x383879,0x24275e,0x80bde0,0x363158];
    const cave = ['#080e27','#263169','#4b96a9',0x334478,0x242957,0x141b40,0x72f5da,0x2e3056];
    const water = ['#38d8df','#1577b0','#151d53',0x2089b1,0x15648c,0x13395e,0xff9d87,0x284871];
    const forge = ['#200e32','#8b2946','#ff9733',0x82344a,0x552341,0x321735,0xf38b50,0x433454];

    const lights=[], occluders=[];
    function illuminate(ctx) {
        ctx.save();
        ctx.globalCompositeOperation='screen';
        for(const [x,y,r,color,background] of lights) {
            if(background && occluders.some(p=>x>=p.left && x<=p.right && y>=p.top && y<=p.bottom)) continue;
            const glow=ctx.createRadialGradient(x,y,0,x,y,r);
            glow.addColorStop(0,color+'9a');
            glow.addColorStop(.25,color+'4a');
            glow.addColorStop(1,color+'00');
            ctx.fillStyle=glow;
            ctx.fillRect(x-r,y-r,r*2,r*2);
        }
        ctx.restore();
    }

    function vaults(){
        const hot=theme===forge, offset=scroll*.32;
        const trim=hot?0x975553:0x366989, rock=hot?0x522d44:0x1a3857;
        const radius=96, base=H*.53;
        for(let i=Math.floor(offset/192)-1;i*192-offset<W+120;i++){
            const x=i*192-offset;
            for(let j=0;j<17;j++){
                const a=Math.PI*(j+.5)/17;
                box(x+radius*Math.cos(a),base-radius*Math.sin(a),-232,28,17,20,j%2?rock:trim,a);
            }
            const pillar=x-radius;
            tube(pillar,(H+base)/2,-225,34,H-base,34,rock);
            for(const y of [base,base+12,H-65]) tube(pillar,y,-225,46,8,46,trim);
            if(hot) {
                box(pillar,base+42,-193,24,6,10,0xffa536);
                for(let k=0;k<3;k++) {
                    const flicker=Math.sin(time*9+i+k);
                    gem(pillar+k*6-6,base+30,-189,13,25+flicker*13,10,k===1?0xffef83:0xff682c,.2*flicker);
                }
                lights.push([pillar,base+30,64,'#ff6512',true]);
            } else {
                tube(pillar,base+53,-201,10,65,12,0x0b233f);
                gem(pillar,base+48,-185,12,28,8,0x66f3ff);
                lights.push([pillar,base+48,48,'#27daff',true]);
                const drop=(time*.68+i*.36)%1;
                ball(x,base-80+drop*drop*230,-214,4,8,4,0x9cddea);
            }
        }
    }

    function reef(ctx){
        ctx.save();
        ctx.fillStyle='#adffff16';
        for(let i=-1;i<W/140+2;i++) {
            const x=i*140+Math.sin(time*.6+i)*17-scroll*.1%140;
            ctx.beginPath();
            ctx.moveTo(x,0); ctx.lineTo(x+26,0);
            ctx.lineTo(x-85,H); ctx.lineTo(x-185,H); ctx.fill();
        }
        ctx.restore();
        for(let i=0;i<55;i++) {
            const x=(i*171.7+12*Math.sin(i+time))%W,y=H-(time*20+i*47)%H;
            const r=3+i%7;
            ball(x,y,-117,r,r,r,0x5cc5e9);
            ball(x-1,y-1,-111,2,2,2,0xcbffff);
        }
        for(let i=0;i<W/20+2;i++) {
            const x=i*20-scroll*.38%20;
            for(let j=0;j<3;j++)
                ball(x+6*j,H-47,-145,12,50+26*Math.cos(i+j),10,j===1?0x2bb8a1:0x166777,
                    .4*Math.sin(i+j+time));
        }
    }

    function paintSky(ctx) {
        const sky = ctx.createLinearGradient(0,0,0,H);
        sky.addColorStop(0,theme[0]);
        sky.addColorStop(.56,theme[1]);
        sky.addColorStop(.9,theme[2]);
        ctx.fillStyle=sky;
        ctx.fillRect(0,0,W,H);
        if (theme===day || theme===night) {
            const x=W*.78,y=H*.27;
            const glow=ctx.createRadialGradient(x,y,H*.077,x,y,H*.38);
            glow.addColorStop(0,'#fffad9');
            glow.addColorStop(.015,'#fff7ce88');
            glow.addColorStop(1,'#ffda9200');
            ctx.fillStyle=glow;
            ctx.fillRect(0,0,W,H);
        }
    }
    function backdrop(ctx) {
        if (!nativeAndroid) paintSky(ctx);
        if (theme===day || theme===night) {
            for (let i=0;i<7;i++) {
                const cx=(i*397+time*5)%(W+240)-120;
                const cy=H*(.18+.08*(i%4));
                for (let j=-2;j<=2;j++)
                    ball(cx+j*24,cy+4*j*j,-970,70,52-9*j*j,32,theme===day?0xfff9ef:0x8176be);
            }
        }
        if(theme===water) reef(ctx);
        if(theme===forge || theme===cave) vaults();
        // Three independent layers of rolling hills or mineral spires.
        for (let layer=0;layer<3;layer++) {
            const step=H*(.42-layer*.125), offset=scroll*[.08,.2,.42][layer];
            for(let i=Math.floor(offset/step)-2;i<(W+offset)/step+2;i++) {
                const x=i*step-offset, z=-800+layer*230;
                const height=H*(.51-layer*.13+.085*Math.sin(i*36+layer*5));
                if (theme===cave || theme===forge) {
                    gem(x,H,z,step*1.9,height*2,100,theme[layer+3],.15);
                    gem(x,0,z,step*1.2,height*.9,80,theme[layer+3],-.1);
                } else {
                    ball(x,H,z,step*1.8,height*2,150,theme[layer+3]);
                    if (layer===2 && theme!==water && i%4!==0) {
                        const size=1+.22*Math.sin(i*7);
                        tube(x,H-height, z-115,8,65,8,0x275363);
                        for(let j=0;j<3;j++)
                            ball(x+12*(j-1),H-height-25-16*(j%2)*size,z-95,39*size,52*size,39,
                                theme===day?(i%5===1?[0xe87a60,0xffb554,0xec8451]:[0x39b889,0x88d765,0x49b57d])[j]:theme[4]);
                    }
                }
            }
        }
        for (let i=1;i<=(nativeAndroid?12:45);i++) {
            const x=(W*(i*.618034%1)+Math.sin(time+i)*8+W)%W;
            const y=H-((i*i*77+time*9)%H);
            ball(x,y,-150,2+Math.sin(time*3+i),3,2,0xfff5bf);
        }
    }

    const character=createLoui(scene);

    function masonry(left,top,w,h,z,colors) {
        const rows=Math.max(1,Math.round(h/16)), step=h/rows;
        box(left+w/2,top+h/2,z,w,h,5,colors[0]);
        for(let j=Math.max(0,Math.floor(-top/step));j<rows && top+j*step<H;j++){
            const start=left-(j%2)*16;
            for(let a=start+Math.max(0,Math.floor(-start/32))*32;a<left+w && a<W;a+=32){
                const l=Math.max(left,a),r=Math.min(a+32,left+w);
                if(r-l<2) continue;
                const b=top+j*step;
                box((l+r)/2,b+step/2,z+4,r-l-1,step-1,5,colors[1+Math.abs(Math.floor((a+scroll)/32)+j)%2]);
                box((l+r)/2,b+1.4,z+7,r-l-2,1.6,1,colors[3]);
            }
        }
    }

    const limestone=[0x746282,0xe2b990,0xffd6ab,0xffeed1];
    const slate=[0x15233f,0x344865,0x415674,0x738ca3];
    function palace(p,x,y,w,h) {
        const top=p.top, gold=0xffbd46, blue=0x254485;
        switch(p.title){
        case 'CastleDoor': case 'CastleTop': {
            masonry(p.left,top,w,h,-98,limestone);
            const tower=p.title==='CastleTop', r=tower?9:14;
            const a=top+r+7, b=p.bottom-(tower?8:0);
            for(const [z,k,c] of [[-84,r,blue],[-78,r-3,gold],[-72,r-5,0x211d46]]){
                box(x,(a+b)/2,z,k*2,b-a,4,c);
                ball(x,a,z,k*2,k*2,4,c);
            }
            if(tower){
                lights.push([x,a,26,"#ffad32"]);
                box(x,(a+b)/2,-65,6,b-a,3,0xffb83e);
                ball(x,a,-65,6,7,3,0xffed99);
                box(x,b,-60,24,4,4,blue);
                cone(x,top-23,-48,w*1.09,54,w,blue);
                cone(x,top-31,-42,w*.83,41,w*.83,0x326dc0);
                ball(x,top-53,-43,8,9,8,gold);
            } else {
                for(const s of [-1,1]){
                    tube(x+s*14,(a+b)/2,-63,5,b-a,5,0xffe8c7);
                    box(x+s*14,b-4,-57,8,8,5,gold);
                    ball(x+s*14,a,-58,8,9,7,gold);
                }
                gem(x,top+7,-52,11,15,8,gold);
            }
            break;
        }
        case 'CastleWall':
            masonry(p.left,top,w,h,-99,limestone);
            box(x,top+4,-80,w,8,5,blue);
            for(let a=top+32;a<p.bottom;a+=56) {
                box(x,a,-84,12,29,4,blue);
                box(x,a,-78,6,23,3,0xffb848);
            }
            break;
        case 'CastleRailing': case 'CastleRailingFilled':
            if(p.title==='CastleRailingFilled') box(x,y,-85,w,h,4,0xc39b84);
            box(x,p.bottom+2,-73,w,5,6,0x6b5260);
            box(x,p.bottom-4,-64,w,8,5,blue);
            box(x,p.bottom-2,-60,w,3,4,gold);
            for(const s of [-1,1]) box(x+s*w*.25,top+5,-64,w*.32,10,5,0xffe3b5);
            break;
        case 'CastleFlag': case 'Flag':
            for(let i=0;i<9;i++) box(p.left+w*(i+.5)/9,y+Math.sin(time*5+i*.6)*2,-36,w/9+.3,h*(1-i*.072),4,i===4?gold:0xe32c55);
            break;
        case 'FlagPole': tube(x,y,-42,w,h,w,0xf5d591); break;
        case 'FlagTop': gem(x,y,-40,w,h,w,gold); break;
        default: masonry(p.left,top,w,h,-98,limestone);
        }
    }

    function conduit(p,x,y,w,h) {
        const side=p.title==='PipeHorizontal', length=side?w:h, size=side?h:w;
        // During entry and exit, the lip passes in front of the suit.
        const origin=side?p.left:p.top, z=side?168:152;
        function ring(at,span,diameter,color){
            tube(side?origin+at:x,side?y:origin+at,z,diameter,span,diameter,color,side?Math.PI/2:0);
        }
        ring(length/2,length,size*.83,0x117782);
        const start=Math.max(24,Math.ceil((-origin-24)/48)*48+24);
        for(let at=start;at<length-4 && origin+at<(side?W:H);at+=48){
            ring(at,7,size*.89,0x123854);
            ring(at-1,3,size*.91,0x76dfca);
        }
        for(const [at,span,d,c] of [[12,7,.94,0x10304b],[8,10,1,0x25b4ac],[3,5,1.015,0xffbb50],[1,2,1.02,0xffed9b]])
            ring(at,span,size*d,c);
        for(const s of [-1,0,1]) {
            const a=s*size*.32;
            ball(side?origin+9:x+a,side?y+a:origin+9,z+size*.5,4,4,3,0xffda87);
        }
        if(length>43 && p.title!=='PipeVertical'){
            const cx=side?origin+29:x,cy=side?y:origin+29;
            ball(cx,cy,z+size*.42,18,18,5,0xffb549);
            ball(cx,cy,z+size*.46,14,14,4,0x12354c);
            gem(cx,cy,z+size*.5,7,11,4,0x68ffe4);
        }
    }

    // Only track visible defeat effects. The simulation owns removal and scoring.
    const impactTicks=new WeakMap();
    function impact(p,x,y,w,tick,stomp){
        if(!impactTicks.has(p)) impactTicks.set(p,tick);
        const age=Math.max(0,tick-impactTicks.get(p));
        const t=Math.min(1,age/(stomp?20:16));
        if(t>=1) return;
        const fade=1-t*t;
        if(stomp){
            const squash=.29+.44*Math.exp(-age*.54)+.08*Math.sin(t*PI2);
            const b=p.bottom-w*squash*.5;
            ball(x,b,39,w*1.13*fade,w*squash*fade,13,0x8d4029);
            ball(x,b-w*squash*.2,45,w*fade,w*squash*.62*fade,10,0xd37632);
            for(const s of [-1,1]){
                ball(x+s*w*.17*fade,b+1,54,6*fade,2*fade,3,0x321c21,s*.19);
                ball(x+s*w*(.4+t*.6),p.bottom-4-t*6,47,12*fade,8*fade,6,0xffe4bd);
            }
        }
        for(let i=0;i<7;i++){
            const a=PI2*i/7;
            const radius=w*(.3+t*.88);
            const px=x+Math.cos(a)*radius;
            const py=y+(stomp?-Math.abs(Math.sin(a)):Math.sin(a))*radius-t*6;
            if(i%2) gem(px,py,61,6*fade,11*fade,5,0xffcd39,a+t*4);
            else ball(px,py,59,10*fade,10*fade,8,0xffefcb);
        }
    }
    const PI2=Math.PI*2;
    function walker(p,x,w,h,tick){
        const beetle=p.title==='Beetle',dir=p.moveleft?-1:1;
        const step=Math.sin(tick*.25+p.left*.012)*Math.min(1,Math.abs(p.xvel||0)*2);
        const y=p.bottom-h*.48-Math.abs(step)*1.2;
        const shell=beetle?0x244789:0x9d4227;
        const crown=beetle?0x458aca:0xd47733;
        for(const s of [-1,1]){
            const foot=p.bottom-h*.105-Math.max(0,s*step)*4;
            ball(x+s*w*.26+dir*step*s*3,foot,34,w*.43,h*.24,10,0x44232b,s*step*.32);
        }
        ball(x,y,39,w*.93,h*.78,w*.8,shell);
        ball(x+dir*1.5,y+h*.09,49,w*.79,h*.53,10,beetle?0x9edceb:0xffc584);
        ball(x,y-h*.19,44,w*.88,h*.52,w*.71,crown);
        ball(x,y-h*.092,53,w,h*.2,7,shell);
        if(!beetle) ball(x+3,y-h*.43,49,10,5,5,0x70bd48,.48);
        for(const s of [-1,1]){
            const eye=x+s*w*.17+dir*2;
            ball(eye,y+h*.113,57,w*.105,h*.21,4,0x261728);
            ball(eye-.5,y+h*.064,59,1.7,1.7,2,0xfff8dc);
            ball(eye,y-h*.022,58,w*.25,2.8,3,0x452131,s*.42);
            if(beetle) ball(x+s*7,y-h*.31,54,4,4,4,0xa5efff);
        }
    }

    function model(p,gs) {
        const name=p.title, w=p.right-p.left,h=p.bottom-p.top;
        const x=p.left+w/2,y=p.top+h/2;
        if (p.hidden || p.opacity===0 || p.right<0 || p.left>W || p.top>H || p.bottom<0) return;
        if (p===gs.player) {
            if(p.resting) ball(x,p.bottom+2,64,w,.13*w,3,0x193150);
            // Keep the soles aligned and compress the extra height in tight passages.
            let height=p.piping || p.crouching ? h : h+tile*.52;
            for(const solid of gs.GroupHolder.getSolidGroup()){
                if(solid.hidden || solid.nocollide || solid.bottom>p.top ||
                   solid.right<=p.left || solid.left>=p.right) continue;
                height=Math.min(height,p.bottom-solid.bottom);
            }
            character.update(p,x,p.bottom,height,time);
            if(p.star || p.shrooming) for(let i=0;i<8;i++){
                const a=i*2.4+time*6;
                gem(x+Math.cos(a)*w*.68,p.bottom-h*(.5+.49*Math.sin(a)),126,4,8,3,i%2?0xfff5bc:0xffc53b);
            }
            return;
        }
        if(name==='DeadGoomba' || (p.dead && (p.type==='enemy' || p.shell))){
            return impact(p,x,y,w,gs.TimeHandler.getTime(),name==='DeadGoomba');
        }
        if(p.groupType==='Solid') occluders.push(p);
        if (/^(Cloud|Hill)/.test(name)) return;
        if (/^Bush/.test(name)) {
            for(let i=0;i<w;i+=14) {
                const a=p.left+i,b=p.bottom-7;
                ball(a,b,-70,26,20+Math.sin(i)*9,20,0x48ba75);
                if(i%3===0) {
                    tube(a,b-10,-55,2,18,2,0x73bf57);
                    for(let j=0;j<5;j++)
                        ball(a+4*Math.cos(j*1.257),b-19+4*Math.sin(j*1.257),-50,6,6,5,0xfff4cb);
                    ball(a,b-19,-46,6,6,5,0xff9524);
                }
            }
            return;
        }
        switch(name) {
        case 'PlantSmall': case 'PlantLarge':
            tube(x,y,-66,10,h,10,0x925340);
            for(let j=0;j<3;j++)
                ball(x+Math.sin(j*3.7)*7,p.top+h*.25+j*6,-53+j*5,w*.8,h*.48,23,[0xa4e452,0x60c755,0x319f65][j]);
            return;
        case 'Fence': case 'Railing':
            for(const s of [-1,1]) box(x,y+s*h*.22,-62,w,5,5,0xf9bd79);
            for(let a=p.left+4;a<p.right;a+=28) {
                tube(a,y,-56,8,h,8,0xc27244);
                ball(a,p.top+2,-56,10,7,10,0xffde99);
            }
            return;
        case 'TreeTrunk': case 'ShroomTrunk':
            tube(x,y,-45,w,h,w,0xc28458);
            return;
        case 'TreeTop': case 'ShroomTop': case 'Platform':
            box(x,y,0,w,h,14,0x623f49);
            for(let a=p.left+8;a<p.right;a+=16)
                ball(a,p.top+h*.32,10,21,h*.7,16,name==='Platform'?0xf8b14d:name==='TreeTop'?0x83d747:0xff696b);
            return;
        case 'Coral':
            tube(x,y,0,w*.27,h,w*.27,0xff5c74);
            for(let i=0;i<h/19;i++){
                const s=i%2?1:-1, b=p.top+i*19;
                ball(x+s*w*.21,b+10,4,w*.23,26,9,0xff747d,-s*.53);
                ball(x+s*w*.38,b+2,6,9,9,9,0xffc19c);
            }
            return;
        case 'Blooper': case 'CheepCheep':
            for(let i=-2;i<=2;i++)
                ball(x+i*w*.17,y+h*.24,33,w*.19,h*.46,8,0x9763d2,.35*Math.sin(time*6+i));
            ball(x,y-h*.14,41,w,h*.72,w*.78,0xc6a7ff);
            for(const s of [-1,1]) {
                ball(x+s*w*.2,y-h*.07,55,w*.22,h*.22,8,0x25204b);
                ball(x+s*w*.2-1,y-h*.1,59,3,3,3,0xf4ffff);
            }
            return;
        case 'Mushroom': case 'Mushroom1Up': case 'MushroomDeathly': case 'FireFlower': case 'Star': {
            const poison=name==='MushroomDeathly';
            const cap=poison?0x9824cc:name==='Mushroom1Up'?0x13bb63:
                name==='FireFlower'?0xff7212:name==='Star'?0xffcf16:0xec203a;
            const spot=name==='FireFlower'?0xffea54:0xfffbea;
            const bob=h*.025*Math.sin(time*6);
            const crown=y-h*.16+bob;
            ball(x,y+h*.22,32,w*.66,h*.55,w*.52,poison?0xb1eb9a:0xffdfac);
            ball(x,crown,34,w,h*.65,w*.8,cap);
            ball(x,crown+h*.13,35,w*1.03,h*.35,w*.81,cap);
            for(const s of [-1,1]){
                ball(x+s*w*.39,crown,44,w*.15,h*.23,4,spot,s*.35);
                ball(x+s*w*.13,y+h*.29,42,w*.085,h*.17,4,0x281627,poison?s*.5:0);
            }
            ball(x,crown-h*.03,49,w*.3,h*.3,4,spot);
            if(name==='Star' || name==='FireFlower'){
                for(let i=0;i<3;i++){
                    const angle=time*3+i*2*Math.PI/3;
                    gem(x+Math.cos(angle)*w*.58,y+Math.sin(angle)*h*.5,54,3,6,3,spot);
                }
                lights.push([x,crown,w*.86,name==='Star'?'#ffdf24':'#ff6a13']);
            }
            return;
        }
        case 'Fireball': case 'CastleFireball': case 'Podoboo': case 'BowserFire':
            ball(x,y,43,w,h,w,0xff4e23);
            ball(x,y+1,52,w*.7,h*.72,w*.7,0xffdf54);
            lights.push([x,y,w*1.6,'#ff7021']);
            return;
        case 'Piranha':
            tube(x,y,0,7,h,7,0x41be75);
            ball(x,p.top+12,9,w,24,20,0x8a2163);
            for(const s of [-1,1]) gem(x+s*7,p.top+9,20,9,15,8,0xffbb53,s*.39);
            return;
        case 'Koopa': case 'Spiny': case 'Shell': case 'BeetleShell': {
            const empty=name==='Shell'||name==='BeetleShell';
            const spiked=name==='Spiny',blue=name==='BeetleShell';
            const color=blue?0x244789:spiked?0xd44535:0x138571;
            const base=p.bottom-(empty?0:6);
            const spin=empty && p.xvel ? gs.TimeHandler.getTime()*.46*Math.sign(p.xvel):0;
            if(!empty) for(const s of [-1,1]){
                ball(x+s*w*.26,p.bottom-4+s*Math.sin(time*12)*2,34,13,8,10,0x66352b);
            }
            ball(x,base-11,40,w*.94,23,w*.74,color);
            ball(x,base-5,48,w,10,11,0xffecc4);
            ball(x,base-4,54,w*.64,7,5,0x262038);
            for(let i=0;i<6;i++){
                const a=spin+i*PI2/6;
                if(Math.cos(a)>0) gem(x+Math.sin(a)*w*.37,base-14,54,
                    10*Math.cos(a),12,4,blue?0x739edc:spiked?0xff9964:0x4dd6a8);
            }
            if(spiked) for(const s of [-1,0,1]) cone(x+s*9,base-22,45,8,12,8,0xffedba);
            if(!empty){
                const dir=p.moveleft?-1:1;
                const face=x+dir*w*(spiked?.32:.19);
                const headY=spiked?base-13:p.top+12;
                if(!spiked) ball(x+dir*w*.12,headY+10,46,15,19,13,0xe79032);
                ball(face,headY,55,w*(spiked?.55:.72),spiked?16:22,17,0xf6ac4a);
                for(const s of [-1,1]) ball(face+s*4+dir,headY-1,65,3,7,4,0x18254a);
            }
            if(!empty && (p.flying || p.jumping || p.floating)) for(const s of [-1,1])
                ball(x+s*w*.45,y,34,12,24,8,0xd8fbff,s*(.6+.5*Math.sin(time*17)));
            return;
        }
        case 'Water': {
            const hot=theme===forge;
            if(theme!==water) box(x,y,-36,w,h,10,hot?0xe63b24:0x208bbb);
            for(let a=Math.max(0,Math.floor(-p.left/12))*12;a<w && a+p.left<W;a+=12) {
                const wave=Math.sin(time*3+a*.06);
                ball(p.left+a,p.top+wave*2,-25,18,7,9,hot?0xffb31a:0x89edff);
                if(a%60===0) {
                    const rise=(time*21+a)%32;
                    ball(p.left+a+wave*3,p.top-rise,-20,4,4,4,hot?0xffbe34:0xa1faff);
                }
            }
            return;
        }
        case 'Floor':
            if(theme===cave || theme===forge){
                masonry(p.left,p.top,w,h,0,slate);
                box(x,p.top+2,13,w,4,4,theme[6]);
                return;
            }
            box(x,y,0,w,h,20,theme[7]);
            for(let i=Math.max(0,Math.floor(-p.left/tile));i*tile<w && p.left+i*tile<W;i++) {
                const a=p.left+(i+.5)*tile,b=p.top;
                box(a,b+tile*.68,12,tile-.9,tile,6,i%2?theme[7]:0x34445e);
                gem(a,b+tile*.56,17,tile*.41,tile*.45,6,0x54718a);
                ball(a,b+tile*.21,18,tile*1.42,tile*.39,12,theme[5]);
                ball(a,b+tile*.12,22,tile*1.39,tile*.25,11,theme[6]);
            }
            return;
        case 'Stone':
            return masonry(p.left,p.top,w,h,0,slate);
        case 'Brick': case 'Block':
            if(name==='Brick') return masonry(p.left,p.top,w,h,0,
                theme===cave?[0x17305c,0x236885,0x357d98,0x58a8b5]:[0x6b394d,0xc76145,0xe47b4e,0xffaf67]);
            box(x,y,0,w,h,12,0x44284a);
            if(!/used|empty/.test(p.className)) {
                box(x,y,8,w-3,h-3,9,0xf47821);
                box(x,y-h*.06,14,w-5,h-7,6,0xffbd26);
                gem(x,y,20,w*.57,h*.76,9,0xfff8ba);
            } else {
                for(const s of [-1,1]) for(const j of [-1,1])
                    box(x+s*w*.24,y+j*h*.24,8,w*.45,h*.43,10,theme[7]);
            }
            return;
        case 'Pipe': case 'PipeHorizontal': case 'PipeVertical':
            return conduit(p,x,y,w,h);
        case 'CastleDoor': case 'CastleTop': case 'CastleWall': case 'CastleFlag':
        case 'CastleRailing': case 'CastleRailingFilled': case 'BrickHalf': case 'BrickPlain':
        case 'Flag': case 'FlagPole': case 'FlagTop':
            return palace(p,x,y,w,h);
        case 'CastleBlock': case 'CastleBridge': case 'BridgeBase':
            return masonry(p.left,p.top,w,h,0,slate);
        case 'Coin': case 'CoinAnim': {
            const span=w*(.26+.72*Math.abs(Math.cos(time*4+(x+scroll)*.014)));
            ball(x,y,45,span,h,w*.5,0xffab12);
            ball(x,y,51,span*.73,h*.8,6,0xffde43);
            gem(x,y,56,span*.4,h*.58,4,0xfff9cb);
            return;
        }
        case 'Goomba': case 'Beetle':
            return walker(p,x,w,h,gs.TimeHandler.getTime());
        default: return p;
        }
    }

    // Keep logical dimensions independent of the backing store used for presentation.
    let surface,original,skyTheme;
    function restoreSurface(){
        if(!surface) return;
        if(nativeAndroid){
            gpu.domElement.remove();
            original.parent.style.isolation=original.isolation;
        }
        surface.width=original.width;
        surface.height=original.height;
        surface.style.imageRendering=original.style;
        surface.getContext('2d').imageSmoothingEnabled=original.smoothing;
        surface=null;
    }
    function draw(gs,quality) {
        if (gpu.getContext().isContextLost()) throw Error("WebGL context lost");
        const ctx=gs.PixelDrawer.context;
        if(surface!==ctx.canvas){
            restoreSurface();
            surface=ctx.canvas;
            original={width:surface.width,height:surface.height,style:surface.style.imageRendering,
                smoothing:ctx.imageSmoothingEnabled};
            surface.style.imageRendering='auto';
            if(nativeAndroid){
                // Keep the engine canvas first for sizing and input. Let Android
                // composite WebGL underneath it without a per-frame canvas copy.
                original.parent=surface.parentElement;
                original.isolation=original.parent.style.isolation;
                original.parent.style.isolation='isolate';
                gpu.domElement.style.cssText='position:absolute;z-index:-1;pointer-events:none;image-rendering:auto';
                gpu.domElement.dataset.landscape='true';
                for(const key of ['width','height','left','top']){
                    gpu.domElement.style.setProperty(key,surface.style[key],'important');
                }
                original.parent.appendChild(gpu.domElement);
                skyTheme=null;
            }
        }
        W=original.width;
        H=original.height;
        tile=gs.unitsize*8;
        scroll=gs.MapScreener.left || 0;
        time=performance.now()/1000;
        const setting=gs.AreaSpawner.getArea().setting;
        theme=/Underwater/.test(setting)?water:/Underworld/.test(setting)?cave:
            /Castle/.test(setting)?forge:/Night/.test(setting)?night:day;
        const display=Math.min(innerWidth/W,innerHeight/H)*devicePixelRatio;
        const scale=quality==='Low'?(nativeAndroid ? .5 : 1):quality==='High'
            ? Math.min(4,Math.max(2.5,display),Math.sqrt(8300000/(W*H)))
            // Both WebGL and the compositing canvas pay for every extra pixel.
            : nativeAndroid ? .72
            : Math.min(3,Math.max(1.5,display),Math.sqrt(3600000/(W*H)));
        const rw=Math.ceil(W*scale),rh=Math.ceil(H*scale);
        if(gpu.domElement.width!==rw || gpu.domElement.height!==rh) gpu.setSize(rw,rh,false);
        if(surface.width!==rw || surface.height!==rh){
            surface.width=rw;
            surface.height=rh;
        }
        ctx.setTransform(rw/W,0,0,rh/H,0,0);
        if(nativeAndroid){
            ctx.clearRect(0,0,W,H);
            if(skyTheme!==theme){
                const sunGlow=theme===day || theme===night ?
                    'radial-gradient(circle at 78% 27%,#fffad9 0 3%,#fff7ce88 3.3%,transparent 17%),' : '';
                gpu.domElement.style.background=sunGlow+'linear-gradient('+theme[0]+','+theme[1]+' 56%,'+theme[2]+' 90%)';
                skyTheme=theme;
            }
        }
        ctx.imageSmoothingEnabled=true;
        camera.right=W;
        camera.bottom=-H;
        camera.updateProjectionMatrix();
        for(const mesh of batches) mesh.count=0;
        lights.length=occluders.length=0;
        character.root.visible=false;
        backdrop(ctx);
        const sprites=[];
        for(const group of gs.PixelDrawer.thingArrays)
            for(const p of group) if(model(p,gs)) sprites.push(p);
        for(const mesh of batches) {
            if(!mesh.count) continue;
            // Upload only the visible instances rather than every allocated slot.
            for(const attribute of [mesh.instanceMatrix,mesh.instanceColor]){
                attribute.clearUpdateRanges();
                attribute.addUpdateRange(0,mesh.count*attribute.itemSize);
                attribute.needsUpdate=true;
            }
        }
        gpu.render(scene,camera);
        if(!nativeAndroid) ctx.drawImage(gpu.domElement,0,0,W,H);
        illuminate(ctx);
        ctx.save();
        for(const p of sprites) {
            ctx.shadowColor=/^Text/.test(p.title)?'#0a163e':'transparent';
            ctx.shadowOffsetY=2;
            ctx.shadowBlur=nativeAndroid?0:3;
            gs.PixelDrawer.drawThingOnContext(ctx,p);
        }
        ctx.restore();
        ctx.resetTransform();
    }
    function dispose() {
        restoreSurface();
        for(const mesh of batches) { mesh.dispose(); mesh.geometry.dispose(); }
        character.dispose();
        material.dispose();
        gpu.dispose();
        gpu.forceContextLoss();
    }
    return {draw,dispose};
}
