import type {ProjectileEntity} from './combatEngine';
import {graphics,detail} from './performance';
import {preferences} from './preferences';

type View={left:number;top:number;width:number;height:number};
const vertex=`#version 300 es
layout(location=0) in vec4 motion;
layout(location=1) in vec4 tint;
layout(location=2) in vec2 props;
uniform vec2 size;
out vec2 uv;
flat out vec4 shade;
flat out vec2 kind;
void main(){
  vec2 corners[4]=vec2[4](vec2(-1,-1),vec2(1,-1),vec2(-1,1),vec2(1,1));
  float r=tint.w;
  uv=corners[gl_VertexID]*vec2(max(24.,2.*r),2.*r);
  if(props.y>0.&&uv.x<0.)uv.x=min(uv.x,-6.*r);
  vec2 v=motion.zw/max(length(motion.zw),0.001);
  if(dot(v,v)<.1)v=vec2(1,0);
  vec2 at=motion.xy+mat2(v,vec2(-v.y,v.x))*uv;
  gl_Position=vec4((at/size*2.-1.)*vec2(1,-1),0.,1.);
  shade=tint;kind=props;
}`;
const fragment=`#version 300 es
precision highp float;
in vec2 uv;
flat in vec4 shade;
flat in vec2 kind;
uniform float t;
out vec4 pixel;
void main(){
  float r=shade.w;
  float a=0.;
  vec3 c=shade.rgb;
  if(kind.y>0.&&uv.x<0.&&abs(uv.y)<1.5)a=max(0.,.58+uv.x/(10.*r));
  if(kind.x<.5){
    if(length(uv/vec2(1.45,.72))<r)a=1.;
    if(length(uv-vec2(2,0))<r*.4)c=vec3(1.);
  }else if(kind.x<1.5){
    if(abs(uv.y)<1.6&&uv.x>=-20.&&uv.x<=2.)a=1.;
    if(uv.x>=0.&&uv.x<=11.-abs(uv.y)*2.){a=1.;c=vec3(1.,.97,.78);}
    if(uv.x< -12.&&uv.x> -22.&&abs(uv.y)<(-12.-uv.x)*.52)a=1.;
  }else{
    vec2 q=abs(mat2(cos(t),sin(t),-sin(t),cos(t))*uv);
    if(length(q)<=1.7*r)a=max(a,.32);
    if(abs(max(q.x,q.y)-r)<1.)a=1.;
    if(length(q)<r*.58){c=vec3(1.);a=1.;}
  }
  pixel=vec4(c*a,a);
}`;

function createRenderer(){
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:true,depth:false,antialias:false,failIfMajorPerformanceCaveat:true});
  if(!gl)return null;
  const program=gl.createProgram()!;
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
    const s=gl.createShader(type)!;
    gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(program,s);gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);
  const size=gl.getUniformLocation(program,'size'),time=gl.getUniformLocation(program,'t');
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,i===2?2:4,gl.FLOAT,false,40,i*16);
    gl.vertexAttribDivisor(i,1);
  }
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  let vertices=new Float32Array(640*10);
  return (ctx:CanvasRenderingContext2D,shots:ProjectileEntity[],v:View,seconds:number)=>{
    if(gl.isContextLost())return false;
    const w=Math.min(ctx.canvas.width,2048),h=Math.min(ctx.canvas.height,1536);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(size,v.width,v.height);gl.uniform1f(time,seconds*8);
    if(shots.length*10>vertices.length)vertices=new Float32Array(shots.length*12);
    let n=0;
    for(const p of shots){
      const x=p.x-v.left,y=p.y-v.top;
      if(x< -128||y< -128||x>v.width+128||y>v.height+128)continue;
      const rgb=p.color.length===7&&p.color[0]==='#'?parseInt(p.color.slice(1),16):0xffffff;
      vertices[n++]=x;vertices[n++]=y;vertices[n++]=p.vx;vertices[n++]=p.vy;
      vertices[n++]=(rgb>>16)/255;vertices[n++]=((rgb>>8)&255)/255;vertices[n++]=(rgb&255)/255;
      vertices[n++]=p.radius;vertices[n++]=p.shape==='arrow'?1:p.shape==='orb'?2:0;
      vertices[n++]=Number(p.fromPlayer&&detail());
    }
    if(n){
      gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STREAM_DRAW,0,n);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n/10);
      ctx.drawImage(canvas,v.left,v.top,v.width,v.height);
    }
    return !gl.isContextLost();
  };
}
let batch:ReturnType<typeof createRenderer>|undefined;
export function drawSalvo(ctx:CanvasRenderingContext2D,shots:ProjectileEntity[],v:View,time:number){
  graphics.backend='Canvas 2D';
  if(!preferences.gpu||shots.length<80||typeof WebGL2RenderingContext==='undefined')return false;
  try{
    if(batch===undefined)batch=createRenderer();
    if(batch?.(ctx,shots,v,time)){graphics.backend='WebGL 2';return true}
  }catch{batch=null}
  return false;
}
