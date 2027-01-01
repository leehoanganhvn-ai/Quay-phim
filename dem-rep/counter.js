// Đếm Mike Tyson push-up từ 33 điểm cơ thể (MediaPipe Pose), máy đặt ngang hông.
// Một rep = hít xuống (D) + co người về tường (T), rồi trở về tư thế duỗi thẳng (P).
(function(root){
const ang=(a,b,c)=>{const u=[a.x-b.x,a.y-b.y],v=[c.x-b.x,c.y-b.y];
  return Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/((Math.hypot(...u)*Math.hypot(...v))||1))))*180/Math.PI};
const SIDES=[[11,13,15,23,25,27],[12,14,16,24,26,28]];
const LEVELS={easy:12,normal:0,strict:-12};
class Counter{
  constructor(level){this.k=LEVELS[level]||0;this.reps=0;this.side=0;this.s=null;this.cand='';this.n=0;this.phase='';
    this.down=this.tuck=false;this.first=this.last=null;this.frames=this.seen=0;this.range=[];this.hits={P:0,D:0,T:0}}
  update(lm,w,h,t){
    const r={seen:false,phase:this.phase,rep:false,down:this.down,tuck:this.tuck};
    if(!lm)return r;
    // Nhìn ngang thì hai bên cơ thể gần trùng nhau: mỗi khớp lấy bên nào thấy rõ hơn
    const V=i=>lm[i].visibility??1;
    const sumV=SIDES.map(q=>q.reduce((a,i)=>a+V(i),0));
    if(sumV[1-this.side]>sumV[this.side]+.6)this.side=1-this.side;
    const ids=SIDES[this.side].map((i,j)=>{const o=SIDES[1-this.side][j];return V(i)<.5&&V(o)>V(i)+.2?o:i});
    const p=ids.map(i=>({x:lm[i].x*w,y:lm[i].y*h,v:V(i)}));
    r.ids=ids;this.frames++;
    if(p.slice(0,5).some(q=>q.v<.15))return r;
    r.seen=true;this.seen++;
    const [sh,el,wr,hi,kn,an]=p,torso=Math.hypot(sh.x-hi.x,sh.y-hi.y)||1;
    // Khuỷu, hông, gối, nách (hông-vai-cổ tay) và tầm với tay so với thân. Không phụ thuộc hướng cầm máy.
    const now=[ang(sh,el,wr),ang(sh,hi,kn),ang(hi,kn,an),ang(hi,sh,wr),Math.hypot(sh.x-wr.x,sh.y-wr.y)/torso*100];
    this.s=this.s?this.s.map((v,i)=>v+(now[i]-v)*.6):now;
    const [E,H,K,A,R]=this.s,k=this.k;
    r.angles=this.s.map(Math.round);
    r.angles.forEach((v,i)=>{const m=this.range[i]??=[v,v];m[0]=Math.min(m[0],v);m[1]=Math.max(m[1],v)});
    let c='';
    if(A>112-k&&H<122+k&&K<138+k&&R>68-k)c='T';
    else if(H>132-k&&K>126-k&&A<112+k){
      if(E<112+k||R<66+k)c='D';
      else if(A>35&&H>138-k&&E>128-k&&R>78-k)c='P';
    }
    if(c===this.cand)this.n++;else{this.cand=c;this.n=1}
    if(c&&this.n>=2&&c!==this.phase){
      this.phase=c;this.hits[c]++;
      if(c==='D')this.down=true;
      if(c==='T')this.tuck=true;
      if(c!=='P'){this.first??=t}
      if(c==='P'&&this.down&&this.tuck){this.reps++;this.down=this.tuck=false;this.last=t;r.rep=true}
    }
    r.phase=c?this.phase:'';r.down=this.down;r.tuck=this.tuck;
    return r;
  }
  get report(){const n=['Khuỷu','Hông','Gối','Nách','Tầm tay'];
    return `Thấy người ${this.frames?Math.round(this.seen/this.frames*100):0}% của ${this.frames} hình. Hít ${this.hits.D}, co ${this.hits.T}, duỗi ${this.hits.P}. `+
      this.range.map((m,i)=>`${n[i]} ${m[0]}-${m[1]}`).join(', ')}
  get seconds(){return this.reps&&this.last?Math.max(1,Math.round((this.last-this.first)/1000)):0}
}
// Dáng mẫu: dùng cho hình minh họa và để kiểm tra bộ đếm
const POSES={ // vai, khuỷu, cổ tay, hông, gối, cổ chân — gốc ở chân tường, y hướng lên
  P:[[1.37,.57],[1.38,.28],[1.38,0],[.885,.383],[.49,.23],[.1,.08]],
  D:[[1.43,.2],[1.19,.28],[1.38,0],[.93,.17],[.51,.13],[.1,.08]],
  T:[[.87,.27],[1.13,.15],[1.38,0],[.38,.44],[.52,.06],[.1,.08]]};
const mix=(a,b,f)=>POSES[a].map((p,i)=>p.map((v,j)=>v+(POSES[b][i][j]-v)*f));
root.RepCounter=Counter;root.POSES=POSES;root.mixPose=mix;
if(typeof module!=='undefined')module.exports={Counter,POSES,mix};
})(typeof window!=='undefined'?window:globalThis);
