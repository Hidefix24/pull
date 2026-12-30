// Solid shapes as flat lists of triangles [x,y,z]. x runs along the barrel, y up, z to the right-hand side.
const TAU=Math.PI*2;
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const same=(a,b)=>Math.abs(a[0]-b[0])<1e-7 && Math.abs(a[1]-b[1])<1e-7;
export const area=ring=>ring.reduce((sum,p,i)=>{
  const q=ring[(i+1)%ring.length];
  return sum+(p[0]*q[1]-q[0]*p[1])/2;
},0);

// Points are [x,y,rounding]. A corner too tight for the bevel stays sharp.
function rounded(points,b) {
  return points.flatMap((p,i)=>{
    const r=p[2];
    if(!r || r<b*2) return [[p[0],p[1]]];
    const n=points.length;
    const [from,to]=[points[(i+n-1)%n],points[(i+1)%n]].map(q=>{
      const l=Math.hypot(q[0]-p[0],q[1]-p[1]);
      return [p[0]+(q[0]-p[0])*r/l,p[1]+(q[1]-p[1])*r/l];
    });
    return [0,.25,.5,.75,1].map(t=>[0,1].map(k=>(1-t)**2*from[k]+2*t*(1-t)*p[k]+t*t*to[k]));
  });
}

// Moves a ring towards the material, which lies on its left.
export function inset(ring,b) {
  return ring.map((p,i)=>{
    const n=ring.length, a=ring[(i+n-1)%n], c=ring[(i+1)%n];
    const l=Math.hypot(p[0]-a[0],p[1]-a[1]), m=Math.hypot(c[0]-p[0],c[1]-p[1]);
    const u=[(a[1]-p[1])/l,(p[0]-a[0])/l], v=[(p[1]-c[1])/m,(c[0]-p[0])/m];
    const k=b/Math.max(.4,1+u[0]*v[0]+u[1]*v[1]);
    return [p[0]+(u[0]+v[0])*k,p[1]+(u[1]+v[1])*k];
  });
}

function crosses(a,b,c,d) {
  if(same(a,c)||same(a,d)||same(b,c)||same(b,d)) return false;
  return cross(a,b,c)*cross(a,b,d)<=0 && cross(c,d,a)*cross(c,d,b)<=0;
}

// Does the way from corner i to q start inside the material? Tells apart the copies of a corner that bridges leave.
function opens(ring,i,q) {
  const n=ring.length, a=ring[(i+n-1)%n], p=ring[i], c=ring[(i+1)%n];
  const l=cross(a,p,q)>1e-12, r=cross(p,c,q)>1e-12;
  return cross(a,p,c)>0?l&&r:l||r;
}

// Ear clipping. Holes are first joined to the outline by their shortest free bridge.
export function triangulate(outer,holes=[]) {
  let ring=outer.slice();
  let left=holes.slice();
  while(left.length) {
    const edges=[ring,...left].flatMap(r=>r.map((p,i)=>[p,r[(i+1)%r.length]]));
    const bridges=left.flatMap(h=>ring.flatMap((p,i)=>h.map((q,j)=>({h,i,j,p,q,d:Math.hypot(p[0]-q[0],p[1]-q[1])}))));
    bridges.sort((a,b)=>a.d-b.d);
    const {h,i,j}=bridges.find(({h,i,j,p,q})=>opens(ring,i,q) && opens(h,j,p) && !edges.some(([a,b])=>crosses(p,q,a,b)));
    ring=[...ring.slice(0,i+1),...h.slice(j),...h.slice(0,j+1),...ring.slice(i)];
    left=left.filter(x=>x!==h);
  }
  const out=[];
  while(ring.length>3) {
    const n=ring.length;
    let ear=-1;
    for(const slack of [-1e-9,1e-9]) {
      ear=ring.findIndex((p,i)=>{
        const a=ring[(i+n-1)%n], c=ring[(i+1)%n];
        if(cross(a,p,c)<=1e-10) return false;
        return !ring.some(q=>!same(q,a)&&!same(q,p)&&!same(q,c) &&
          cross(a,p,q)>slack && cross(p,c,q)>slack && cross(c,a,q)>slack);
      });
      if(ear>=0) break;
    }
    // Only straight or folded corners are left: they carry no surface.
    if(ear<0) ear=ring.findIndex((p,i)=>Math.abs(cross(ring[(i+n-1)%n],p,ring[(i+1)%n]))<=1e-10);
    if(ear<0) throw new Error('outline crosses itself');
    out.push([ring[(ear+n-1)%n],ring[ear],ring[(ear+1)%n]]);
    ring.splice(ear,1);
  }
  out.push(ring);
  return out;
}

const quad=(a,b,c,d)=>[a,b,c,a,c,d];
export const move=(tris,x,y=0,z=0)=>tris.map(p=>[p[0]+x,p[1]+y,p[2]+z]);

// An outline in x and y, from z0 to z1, with its edges broken by b.
export function slab(points,z0,z1,{b=.03,holes=[]}={}) {
  if(z0>z1) [z0,z1]=[z1,z0];
  b=Math.min(b,(z1-z0)*.45);
  const turn=(r,way)=>area(r)*way<0?r.reverse():r;
  const rings=[turn(rounded(points,b),1),...holes.map(h=>turn(rounded(h,b),-1))];
  const caps=b?rings.map(r=>inset(r,b)):rings;
  const out=[];
  rings.forEach((r,k)=>r.forEach((p,i)=>{
    const j=(i+1)%r.length, q=r[j], s=caps[k][i], t=caps[k][j];
    out.push(...quad([...p,z0+b],[...q,z0+b],[...q,z1-b],[...p,z1-b]));
    if(b) {
      out.push(...quad([...s,z0],[...t,z0],[...q,z0+b],[...p,z0+b]));
      out.push(...quad([...p,z1-b],[...q,z1-b],[...t,z1],[...s,z1]));
    }
  }));
  for(const [p,q,r] of triangulate(caps[0],caps.slice(1))) {
    out.push([...p,z1],[...q,z1],[...r,z1],[...p,z0],[...r,z0],[...q,z0]);
  }
  return out;
}
// The same with the outline in z and y, from x0 to x1.
export const across=(points,x0,x1,o)=>slab(points,-x1,-x0,o).map(([x,y,z])=>[-z,y,x]);
export const box=(x0,x1,y0,y1,z0,z1,b=.02)=>slab([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],z0,z1,{b});
const circle=(x,y,r,n)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i/n*TAU),y+r*Math.sin(i/n*TAU)]);
export const disc=(x,y,r,z0,z1,{b=.02,n=16}={})=>slab(circle(x,y,r,n),z0,z1,{b});
export const ring=circle;

// Turned on a lathe round a line along x. The profile is [x,radius].
export function turned(list,y,{z=0,n=24}={}) {
  const out=[];
  const at=([x,r],i)=>[x,y+r*Math.cos(i/n*TAU),z+r*Math.sin(i/n*TAU)];
  for(let k=1;k<list.length;k++) for(let i=0;i<n;i++) {
    const [p,q]=[list[k-1],list[k]];
    if(p[1]>1e-6) out.push(at(p,i),at(q,i),at(p,i+1));
    if(q[1]>1e-6) out.push(at(p,i+1),at(q,i),at(q,i+1));
  }
  return out;
}

// A smooth body through cross-sections: [[x,y] of its one edge,[x,y] of the other,half width]. e: 1 is an ellipse, less is boxier.
export function loft(list,{n=24,e=.72,steps=4}={}) {
  const flat=list.map(([a,b,w])=>[...a,...b,w]), at=i=>flat[Math.max(0,Math.min(flat.length-1,i))], rows=[];
  for(let i=0;i<flat.length-1;i++) for(let j=0;j<steps+(i===flat.length-2);j++) {
    const t=j/steps, [p,q,r,s]=[-1,0,1,2].map(k=>at(i+k));
    rows.push(q.map((v,k)=>v+t*(r[k]-p[k]+t*(2*p[k]-5*v+4*r[k]-s[k]+t*(3*(v-r[k])+s[k]-p[k])))/2));
  }
  const bend=v=>Math.sign(v)*Math.abs(v)**e;
  const rings=rows.map(([a,b,c,d,w])=>Array.from({length:n},(_,i)=>{
    const k=bend(Math.round(Math.cos(i/n*TAU)*1e9)/1e9)/2;
    return [(a+c)/2+(a-c)*k,(b+d)/2+(b-d)*k,w*bend(Math.round(Math.sin(i/n*TAU)*1e9)/1e9)];
  }));
  const out=[];
  for(let k=1;k<rings.length;k++) for(let i=0;i<n;i++) out.push(...quad(rings[k-1][i],rings[k-1][(i+1)%n],rings[k][(i+1)%n],rings[k][i]));
  for(const [ring,back] of [[rings[0],true],[rings.at(-1),false]]) for(let i=1;i<n-1;i++) out.push(ring[0],ring[back?i+1:i],ring[back?i:i+1]);
  return out;
}

export function coil([x0,y0],[x1,y1],r,turns,wire) {
  const l=Math.hypot(x1-x0,y1-y0), ux=(x1-x0)/l, uy=(y1-y0)/l, steps=turns*10, out=[];
  const at=(i,k)=>{
    const a=i/10*TAU, b=k/4*TAU, q=r+wire*Math.cos(b), s=i/steps*l+wire*Math.sin(b), h=q*Math.cos(a);
    return [x0+ux*s-uy*h,y0+uy*s+ux*h,q*Math.sin(a)];
  };
  for(let i=0;i<steps;i++) for(let k=0;k<4;k++) out.push(...quad(at(i,k),at(i+1,k),at(i+1,k+1),at(i,k+1)));
  return out;
}

// One normal per corner. Faces that meet at less than `crease` radians share it.
export function normals(tris,crease=.6) {
  const faces=[], corners=new Map(), limit=Math.cos(crease);
  const key=p=>p.map(v=>Math.round(v*1e4)).join();
  for(let i=0;i<tris.length;i+=3) {
    const [a,b,c]=[tris[i],tris[i+1],tris[i+2]];
    const u=b.map((v,k)=>v-a[k]), v=c.map((w,k)=>w-a[k]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const l=Math.hypot(...n)||1;
    const face={n,unit:n.map(w=>w/l)};
    faces.push(face);
    for(const p of [a,b,c]) {
      const id=key(p);
      if(!corners.has(id)) corners.set(id,[]);
      corners.get(id).push(face);
    }
  }
  return tris.map((p,i)=>{
    const {unit}=faces[Math.floor(i/3)], sum=[0,0,0];
    for(const f of corners.get(key(p)))
      if(f.unit[0]*unit[0]+f.unit[1]*unit[1]+f.unit[2]*unit[2]>=limit) for(let k=0;k<3;k++) sum[k]+=f.n[k];
    const l=Math.hypot(...sum);
    return l?sum.map(v=>v/l):unit;
  });
}
