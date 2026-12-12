// Original, reproducible pixel illustrations. No sampled reference pixels or external image inputs.
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
const rgb=c=>'#'+c.map(v=>Math.max(0,Math.min(255,v)).toString(16).padStart(2,'0')).join('');
const hash=(x,y)=>{const n=Math.sin(x*31.7+y*83.9)*48731.5;return n-Math.floor(n)};
class Pixels{
 constructor(){this.p=Array.from({length:64},()=>Array(64).fill(null))}
 put(x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&x<64&&y>=0&&y<64)this.p[y][x]=c}
 rect(x,y,w,h,c){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)this.put(i,j,c)}
 poly(points,c){for(let y=0;y<64;y++)for(let x=0;x<64;x++){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const[a,b]=points[i],[d,e]=points[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)inside=!inside}if(inside)this.put(x,y,typeof c==='function'?c(x,y):c)}}
 oval(cx,cy,rx,ry,light,dark){for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){const dx=(x-cx)/rx,dy=(y-cy)/ry;if(dx*dx+dy*dy<=1){const f=Math.max(0,Math.min(1,.36+dx*.18+dy*.28+(hash(x,y)-.5)*.15));this.put(x,y,Array.isArray(light)?rgb(mix(light,dark,f)):light)}}}
 line(points,color,width=1){for(let i=1;i<points.length;i++){const[a,b]=points[i-1],[c,d]=points[i],steps=Math.ceil(Math.hypot(c-a,d-b)*2);for(let n=0;n<=steps;n++)this.rect(Math.round(a+(c-a)*n/steps),Math.round(b+(d-b)*n/steps),width,width,color)}}
 curve(a,b,c,d,col,width=1){const ps=[];for(let i=0;i<=60;i++){const t=i/60,q=1-t;ps.push([q*q*q*a[0]+3*q*q*t*b[0]+3*q*t*t*c[0]+t*t*t*d[0],q*q*q*a[1]+3*q*q*t*b[1]+3*q*t*t*c[1]+t*t*t*d[1]])}this.line(ps,col,width)}
 svg(){let body='';for(let y=0;y<64;y++)for(let x=0;x<64;){const c=this.p[y][x];let end=x+1;while(end<64&&this.p[y][end]===c)end++;if(c)body+=`<path fill="${c}" d="M${x} ${y}h${end-x}v1H${x}z"/>`;x=end}return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" shape-rendering="crispEdges">${body}</svg>`}
}
export function shrimp(kind='red'){
 const p=new Pixels(),gold=kind==='gold',ghost=kind==='evil';
 const hi=gold?[255,224,96]:ghost?[248,248,255]:[255,64,111],lo=gold?[208,92,3]:ghost?[114,130,162]:[192,0,55],edge=gold?'#ab4e09':ghost?'#6b7796':'#940b43';
 p.line([[2,50],[14,50],[24,44],[40,44],[50,50],[62,50]],'#3a1646',3);
 p.oval(32,38,25,9,hi,lo);p.poly([[8,36],[14,24],[30,22],[34,30],[56,32],[58,40],[8,44]],edge);
 p.oval(28,34,20,7,hi,lo);
 p.rect(18,23,3,6,'#2a0f35');p.rect(32,23,3,6,'#2a0f35');
 for(const x of[19,33]){p.oval(x,18,3,3,[255,214,170],[214,150,110]);p.line([[x-3,20],[x-5,12]],'#ffd6aa',1);p.line([[x+3,20],[x+5,12]],'#ffd6aa',1)}
 p.oval(46,34,5,3,[255,255,255],[255,209,102]);
 for(const x of[14,46]){p.oval(x,50,5,5,[70,40,90],[20,8,28]);p.put(x,50,'#ffd166')}
 return p.svg();
}
export function fish(orange=false){const p=new Pixels(),hi=orange?[255,172,67]:[255,209,102],lo=orange?[174,62,10]:[214,110,20],edge=orange?'#a54c17':'#8a4a10';
 if(orange){p.oval(32,30,15,15,[255,236,214],[240,200,170]);p.oval(32,34,4,4,[230,40,70],[170,10,40]);p.rect(24,25,4,4,'#2a0f35');p.rect(37,25,4,4,'#2a0f35');p.line([[22,40],[27,45],[37,45],[42,40]],'#2a0f35',2);p.poly([[16,22],[22,12],[28,20]],'#ff7a1a');p.poly([[48,22],[42,12],[36,20]],'#ff7a1a');}
 else{p.poly([[6,48],[6,40],[18,40],[26,24],[38,18],[46,24],[50,40],[58,40],[58,48]],edge);p.poly([[10,46],[10,42],[20,42],[27,27],[38,21],[44,26],[48,42],[56,42],[56,46]],rgb(hi));p.line([[8,52],[56,52]],'#3a1646',3)}
 return p.svg();}
export function squid(){const p=new Pixels();p.curve([14,50],[14,6],[50,6],[50,50],'#ff2d50',5);p.curve([20,50],[20,16],[44,16],[44,50],'#ffb02e',3);p.rect(6,50,52,4,'#3a1646');p.oval(32,32,5,5,[255,214,170],[214,150,110]);p.line([[27,34],[22,26]],'#ffd6aa',1);p.line([[37,34],[42,26]],'#ffd6aa',1);return p.svg();}
export function angler(){const p=new Pixels();p.poly([[32,6],[40,26],[30,26],[38,58],[22,32],[32,32],[24,6]],'#ffb02e');p.poly([[32,12],[37,26],[29,26],[34,46],[26,30],[33,30],[28,12]],'#fff0a0');p.poly([[34,20],[44,30],[36,30],[42,42],[30,34],[38,34]],'#ff5a1a');return p.svg();}
