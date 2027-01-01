// Đếm Mike Tyson push-up từ 33 điểm cơ thể (MediaPipe Pose), máy đặt ngang hông.
// Một rep = hít xuống (D) + co người về tường (T), rồi trở về tư thế duỗi thẳng (P).
(function(root){
const ang=(a,b,c)=>{const u=[a.x-b.x,a.y-b.y],v=[c.x-b.x,c.y-b.y];
  return Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/((Math.hypot(...u)*Math.hypot(...v))||1))))*180/Math.PI};
const SIDES=[[11,13,15,23,25,27],[12,14,16,24,26,28]];
const LEVELS={easy:12,normal:0,strict:-12};
class Counter{
  constructor(level){this.k=LEVELS[level]||0;this.reps=0;this.side=0;this.s=null;this.cand='';this.n=0;this.phase='';
    this.down=this.tuck=false;this.first=this.last=null}
  update(lm,w,h,t){
    const r={seen:false,phase:this.phase,rep:false,down:this.down,tuck:this.tuck};
    if(!lm)return r;
    const vis=SIDES.map(s=>Math.min(...s.map(i=>lm[i].visibility??1))+s.reduce((a,i)=>a+(lm[i].visibility??1),0)/6);
    if(vis[1-this.side]>vis[this.side]+.25){this.side=1-this.side;this.s=null}
    const ids=SIDES[this.side],p=ids.map(i=>({x:lm[i].x*w,y:lm[i].y*h,v:lm[i].visibility??1}));
    r.ids=ids;
    if(p.some(q=>q.v<.3))return r;
    r.seen=true;
    const [sh,el,wr,hi,kn,an]=p,torso=Math.hypot(sh.x-hi.x,sh.y-hi.y)||1;
    const now=[ang(sh,el,wr),ang(sh,hi,kn),ang(hi,kn,an)];
    this.s=this.s?this.s.map((v,i)=>v+(now[i]-v)*.6):now;
    const [E,H,K]=this.s,k=this.k;
    r.angles=this.s.map(Math.round);
    const handsDown=Math.abs(wr.y-an.y)<torso*.65;              // tay và chân cùng nằm trên sàn
    const tilt=Math.atan2(Math.abs(sh.y-an.y),Math.abs(sh.x-an.x))*180/Math.PI;
    let c='';
    if(handsDown){
      if(H<108+k&&K<122+k&&E>132-k)c='T';
      else if(tilt<40&&H>132-k&&K>128-k&&E<108+k)c='D';
      else if(tilt<45&&H>146-k&&K>144-k&&E>144-k)c='P';
    }
    if(c===this.cand)this.n++;else{this.cand=c;this.n=1}
    if(c&&this.n>=2&&c!==this.phase){
      this.phase=c;
      if(c==='D')this.down=true;
      if(c==='T')this.tuck=true;
      if(c!=='P'){this.first??=t}
      if(c==='P'&&this.down&&this.tuck){this.reps++;this.down=this.tuck=false;this.last=t;r.rep=true}
    }
    r.phase=c?this.phase:'';r.down=this.down;r.tuck=this.tuck;
    return r;
  }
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
