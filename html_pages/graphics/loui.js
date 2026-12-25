// LOUI print parts are centered in their individual print orientations.
// Local Y is up. The feet stay on y=0; the engine owns the hitbox.
function createLoui(scene) {
    const root=new THREE.Group();
    scene.add(root);
    const PI=Math.PI, skin=0xffb37c, hair=0x371914, red=0xee1224;
    const ink=0x140e19, white=0xfffaf3, blue=0x1353b6;
    const geometry=new Map(), materials=new Map();
    function part(id) {
        if(geometry.has(id)) return geometry.get(id);
        let g;
        if(id==='round') g=new THREE.SphereGeometry(.5,16,12);
        else if(id==='bar') g=new THREE.BoxGeometry();
        else {
            const [v,f]=louiParts[id].map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
            const xyz=Float32Array.from(new Int16Array(v),n=>n*.01);
            for(let i=0;i<xyz.length;i+=3){
                const x=xyz[i],y=xyz[i+1],z=xyz[i+2];
                // Reorient pieces and tuck print connectors inside the joints.
                if(id===13){xyz[i+1]=Math.max(y,-20);continue;}
                xyz[i+1]=id===7 && y<8?Math.max(z,-6):z;
                xyz[i+2]=-y;
                if(id===1){
                    // Keep the printed strap stubs inside the replacement shirt.
                    const blend=Math.min(1,Math.max(0,(z-31)/7));
                    xyz[i+2]*=1-.57*blend;
                    xyz[i+1]=Math.min(z,48);
                }
                if(id===19 || id===23) xyz[i+1]=Math.max(-14,z);
            }
            g=new THREE.BufferGeometry();
            g.setAttribute('position',new THREE.BufferAttribute(xyz,3));
            g.setIndex(new THREE.BufferAttribute(new Uint16Array(f),1));
            g.computeVertexNormals();
        }
        geometry.set(id,g);
        return g;
    }
    function add(parent,id,color,x,y,z,w=1,h=1,d=1,tilt=0){
        if(!materials.has(color)) materials.set(color,new THREE.MeshPhongMaterial({
            color,side:THREE.DoubleSide,specular:0x16121a,shininess:17
        }));
        const m=new THREE.Mesh(part(id),materials.get(color));
        m.position.set(x,y,z);
        m.scale.set(w,h,d);
        m.rotation.z=tilt;
        parent.add(m);
        return m;
    }
    const group=(parent,x,y,z)=>{
        const obj=new THREE.Group();
        obj.position.set(x,y,z);parent.add(obj);return obj;
    };
    const body=add(root,1,blue,0,79,0);
    const legs=body.geometry.attributes.position, base=legs.array.slice();
    const sides=[];
    const torso=group(root,0,91,0);
    const neck=group(torso,0,47,3);
    neck.name='neck';
    const head=group(neck,0,18,3);
    const eyes=[];
    add(head,13,skin,0,0,0);
    add(head,'round',hair,0,9,-18,54,44,38);
    add(neck,'round',skin,0,1,-3,25,26,25);
    add(torso,'round',red,0,31,4,59,36,48);
    add(torso,'round',blue,0,14,23,43,17,21);
    add(head,'round',0x741829,0,-16,0,13,9,8);
    add(head,'round',white,0,-14,3,11,3,5);
    add(head,5,ink,0,-7,14,1.04,1.08,1.24);
    add(head,7,red,0,27,0,1.08,1.02,1.08);
    add(head,'round',red,0,23,2,73,14,66);
    add(head,'round',white,0,43,26,26,24,5);
    for(const s of [-1,1]){
        add(head,'bar',red,s*7,43,28,3.7,14,2,s*.14);
        add(head,'bar',red,s*3,45,28.6,3.7,12,2,-s*.58);
        add(head,'round',hair,s*20,11,-7,10,23,14);
        const eye=group(head,s*8,10,14);
        eyes.push(eye);
        add(eye,'round',white,0,0,0,13,19,10);
        add(eye,'round',0x1680bc,-s,0,4,8,13,5);
        add(eye,'round',ink,-s*1.3,0,6,5,10,4);
        add(eye,'round',white,-s*1.3-1,3,8,2,3,2);
        add(head,'round',ink,s*9,19,17,14,4,5,-s*.12);
        const arm=group(torso,s*23,34,5);
        add(arm,11,red,s*9,-13,0,s*.59,.75,.8,PI+s*.09);
        add(arm,'round',red,s*13,-22,5,21,34,22,s*.25);
        const glove=add(arm,s<0?19:23,white,s*16,-46,9,.86,.84,.92);
        glove.rotation.x=PI;
        glove.rotation.z=s*.18;
        add(arm,'round',white,s*16,-34,6,28,13,30);
        add(arm,'round',red,s*5,-3,1,26,26,31);
        const shoe=add(root,s<0?21:17,0x71331b,s*29,10,-4);
        shoe.rotation.y=s*.32;
        add(shoe,'round',0x71331b,0,8,-5,35,15,34);
        add(torso,'round',blue,s*15,31,23,13,34,16,s*.2);
        add(torso,'round',0xffc731,s*15,22,31,10,10,5);
        sides.push({s,arm,shoe});
    }
    const cloth=materials.get(blue);
    const weights=new Float32Array(base.length/3);
    for(let i=0;i<weights.length;i++)
        weights[i]=Math.max(0,(-base[3*i+1]-7)/59);
    legs.setUsage(THREE.DynamicDrawUsage);
    let phase=0,run=0,jump=0,lastTick,player;
    let pitch=0,landing=0,wasAir=false,turn=0;
    function update(p,x,bottom,h,time) {
        root.visible=true;
        const air=!p.resting, speed=Math.abs(p.xvel||0);
        // Advance from simulation ticks so missed draws, pauses and speed changes
        // keep the footfalls synchronized with travel.
        const tick=p.FSM?.TimeHandler?.getTime() ?? time*60;
        if(player!==p){
            player=p;
            phase=0;
            run=0;
            jump=air?1:0;
            wasAir=air;
            pitch=landing=turn=0;
            lastTick=tick-1;
        }
        const dt=Math.min(2,Math.max(0,tick-lastTick));
        lastTick=tick;
        const pace=Math.min(1,speed/(p.maxspeed || 6));
        const blend=1-Math.exp(-dt*.36);
        run+=((speed>.1 && !p.piping && !p.crouching ? .35+.65*pace : 0)-run)*blend;
        jump+=((air?1:0)-jump)*blend;
        phase=(phase+dt*(.11+.28*pace)*(1-jump))%(2*PI);
        const swing=Math.cos(phase)*run*(1-jump)+.82*jump;
        const bounce=2.8*run*(1-jump)*Math.sin(phase)**2;
        const growth=/shrooming1/.test(p.className)?.56:/shrooming2/.test(p.className)?.78:1;
        const scale=h*growth/215;
        root.position.set(x,-bottom,100);
        root.scale.set(scale*(h<56?1.22:1.04),scale,scale);
        // movePlayer retains moveleft when stopped. Velocity also covers midair turns.
        const left=speed>.1 ? p.xvel<0 : !!p.moveleft;
        const facing=(left?-1:1)*(.73+.29*run);
        if(!turn) turn=facing;
        turn+=(facing-turn)*(1-Math.exp(-dt*.6));
        root.rotation.y=turn;
        // Rotate from the waist and base of the skull, keeping the feet planted.
        if(wasAir && !air) landing=jump;
        wasAir=air;
        landing*=Math.exp(-dt*.24);
        const breath=Math.sin(tick*.065)*(1-run)*(1-jump);
        const sway=Math.sin(phase)*run*(1-jump);
        const lean=run*.23+jump*.08+landing*.14;
        torso.position.y=91+bounce+breath*1.6-landing*6;
        torso.rotation.set(lean,-swing*.14,sway*.06);
        const look=Math.max(-1,Math.min(1,(p.yvel||0)/5));
        const target=jump*look*.34+landing*.32+(p.crouching?.22:0);
        pitch+=(target-pitch)*blend;
        neck.rotation.set(pitch-lean*.78+breath*.065+sway*.05,
            swing*.12+breath*.13+(facing-turn)*.36,-sway*.115+breath*.045);
        neck.position.y=47+breath*.85-landing*3;
        for(const eye of eyes) eye.scale.y=Math.min(1,.08+Math.abs(tick%213-190)/4);
        cloth.color.set(p.power>=3 || /fiery/.test(p.className)?0xffefd8:blue);
        if(p.star) cloth.color.setHSL(time*2%1,.95,.64);
        for(const {s,arm,shoe} of sides){
            // One foot plants while the other lifts and swings forward.
            const lift=Math.max(0,-s*Math.sin(phase))**2*run*(1-jump);
            arm.rotation.x=s*swing*.87-.12*run;
            arm.rotation.z=s*(.07+.52*jump);
            arm.position.y=34+s*sway*2;
            shoe.position.z=-4+s*swing*32;
            shoe.position.y=10+lift*19+(s>0?12:5)*jump;
            shoe.rotation.x=-s*swing*(.44*lift+.27*jump);
        }
        // Both trouser legs are fused into one STL. Blend motion below the hips.
        for(let i=0;i<base.length;i+=3){
            const weight=weights[i/3];
            const shoe=sides[base[i]<0?0:1].shoe;
            legs.array[i+1]=base[i+1]+(shoe.position.y-10)*weight;
            legs.array[i+2]=base[i+2]+(shoe.position.z+4)*weight;
        }
        legs.needsUpdate=true;
    }
    return {root,update,dispose(){
        scene.remove(root);
        geometry.forEach(g=>g.dispose());
        materials.forEach(m=>m.dispose());
    }};
}
