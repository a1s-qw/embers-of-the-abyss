// Point buckets with conservative radius expansion. Sort candidates in spawn
// order to preserve original pierce, splash and chain target priorities.
type Point={x:number;y:number};
const cell=(n:number)=>Math.floor(n/96);
const key=(x:number,y:number)=>y*65536+x;
export class Grid<T extends Point>{
  private bins=new Map<number,number[]>();
  private active:number[][]=[];
  private radius=0;
  private order=new WeakMap<T,number>();
  private items:T[]=[];
  private scratch:number[]=[];
  build(items:T[],radius:(item:T)=>number){
    for(const b of this.active)b.length=0;
    this.active.length=0;
    this.items=items;this.radius=0;
    for(let i=0;i<items.length;i++){
      const m=items[i];
      this.order.set(m,i);this.add(i,m);
      this.radius=Math.max(this.radius,radius(m));
    }
  }
  private add(i:number,p:Point){
    const k=key(cell(p.x),cell(p.y));
    let b=this.bins.get(k);
    if(!b){b=[];this.bins.set(k,b)}
    if(!b.length)this.active.push(b);
    b.push(i);
  }
  moved(m:T,x:number,y:number){
    const old=key(cell(x),cell(y));
    if(old===key(cell(m.x),cell(m.y)))return;
    const i=this.order.get(m);
    if(i===undefined||this.items[i]!==m)return;
    const b=this.bins.get(old);
    if(!b)return;
    const at=b.indexOf(i);
    if(at<0)return;
    b.splice(at,1);this.add(i,m);
  }
  query(x:number,y:number,r:number,out:T[]){
    r+=this.radius;
    out.length=0;
    const indices=this.scratch;indices.length=0;
    for(let j=cell(y-r);j<=cell(y+r);j++){
      for(let i=cell(x-r);i<=cell(x+r);i++){
        const b=this.bins.get(key(i,j));
        if(b)for(let n=0;n<b.length;n++)indices.push(b[n]);
      }
    }
    if(indices.length>1)indices.sort((a,b)=>a-b);
    for(const i of indices)out.push(this.items[i]);
    return out;
  }
}
export function compact<T extends {life:number}>(items:T[],pool?:T[],limit=0){
  let j=0;
  for(let i=0;i<items.length;i++){
    const e=items[i];
    if(e.life>0)items[j++]=e;
    else if(pool&&pool.length<limit)pool.push(e);
  }
  items.length=j;
}
