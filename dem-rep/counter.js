// Đếm Mike Tyson push-up từ 33 điểm cơ thể (MediaPipe Pose), máy đặt ngang hông.
// Một rep = hít xuống (D), rồi co người về tường (T), rồi mở hông ra lại. P = tư thế duỗi, chỉ để hiển thị.
(function(root){
const ang=(a,b,c)=>{const u=[a.x-b.x,a.y-b.y],v=[c.x-b.x,c.y-b.y];
  return Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/((Math.hypot(...u)*Math.hypot(...v))||1))))*180/Math.PI};
const SIDES=[[11,13,15,23,25,27],[12,14,16,24,26,28]];
const LEVELS={easy:12,normal:0,strict:-12};
class Counter{
  constructor(level){this.k=LEVELS[level]||0;this.reps=0;this.side=0;this.s=null;this.cand='';this.n=0;this.phase='';
    this.down=this.pend=this.lead=false;this.first=this.last=null;this.frames=this.seen=this.mv=this.skip=this.dT=this.hs=0;this.okT=-1e9;this.anc=null;this.range=[];this.gr=[];this.hits={P:0,D:0,T:0}}
  update(lm,w,h,t){
    const r={seen:false,phase:this.phase,rep:false,down:this.down||this.pend,tuck:this.pend};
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
    // Tay và chân phải cách nhau cỡ một thân người đang chống đẩy, và nằm trọn trong khung hình
    const span=Math.hypot(wr.x-an.x,wr.y-an.y)/torso,sc=Math.max(torso,(this.anc?.t||0)*.8);
    const inside=p.every(q=>q.x>-.04*w&&q.x<1.04*w&&q.y>-.04*h&&q.y<1.04*h);
    const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)/sc;
    // Tay chân có còn ở đúng chỗ lúc hít xuống không (bò, đi ngang thì sẽ lệch)
    const moved=this.anc?Math.max(gap(wr,this.anc.wr),gap(an,this.anc.an)):0;
    // Lấy đường từ chân tới tay làm mặt sàn: mỗi khớp nằm ở đâu dọc sàn (0 = chân, 1 = tay) và cao bao nhiêu so với thân
    const fx=wr.x-an.x,fy=wr.y-an.y,F=Math.hypot(fx,fy)||1;
    const on=q=>({s:((q.x-an.x)*fx+(q.y-an.y)*fy)/F/F,h:((q.x-an.x)*fy-(q.y-an.y)*fx)/F/torso});
    const S=on(sh),I=on(hi),N=on(kn),up=S.h<0?-1:1;for(const q of[S,I,N])q.h*=up;
    r.geo=[S,I,N];
    r.span=span;r.moved=moved;
    r.angles=this.s.map(Math.round);
    [I.s,I.h,S.s,S.h,N.s,span].forEach((v,i)=>{const m=this.gr[i]??=[v,v];m[0]=Math.min(m[0],v);m[1]=Math.max(m[1],v)});
    r.angles.forEach((v,i)=>{const m=this.range[i]??=[v,v];m[0]=Math.min(m[0],v);m[1]=Math.max(m[1],v)});
    const e=k/200; // nới vị trí theo mức
    // Dáng chống đẩy: tay chân chống sàn, gối ở khoảng 1/3 quãng từ chân tới tay, vai và hông cao hơn sàn
    const base=inside&&span>1.55-k/80&&span<4.2&&N.s>.17-e&&N.s<.42+e&&N.h>-.12-e&&I.h>-.05&&S.h>.05;
    if(base){if(t-this.okT>700)this.drop();this.okT=t}else if(t-this.okT>700)this.drop();
    if(this.down&&t-this.dT>6000)this.drop();
    let c='';
    if(base){
      if(I.s<.38+e&&I.h>.48-e&&I.h<1.3&&S.s>.4&&S.s<.95+e&&S.h<1.15&&A>112-k&&H<122+k&&K<146+k&&R>68-k)c='T';
      else if(I.s>.53-e&&I.s<.82+e&&I.h<.7+e&&S.s>.88-e&&S.s<1.4&&S.h<.8+e&&H>132-k&&K>126-k&&(E<112+k||R<66+k))c='D';
      else if(I.s>.38&&S.s>.7&&S.h>.7&&H>120-k&&K>126-k&&E>128-k)c='P';
    }
    if(c===this.cand)this.n++;else{this.cand=c;this.n=1}
    const far=.55+k/80;
    if((this.down||this.pend)&&moved>far){if(++this.mv>=2)this.drop()}else this.mv=0;
    if(c&&this.n>=2&&c!==this.phase){
      this.phase=c;this.hits[c]++;
      if(c==='D'){if(this.pend)this.hit(t,r);this.down=true;this.dT=t;this.hs=I.s;this.anc={wr,an,t:torso};this.first??=t}
      if(c==='T'){if(this.down&&this.hs-I.s<.15)this.drop();if(this.down){this.down=false;this.pend=true}else if(!this.reps&&!this.pend)this.lead=true;if(this.lead)this.first??=t}
    }
    // Co xong, hông mở ra lại là tròn một rep; không bắt dừng ở tư thế duỗi thẳng
    if(this.pend&&base&&c!=='T'&&(H>126-k/2||I.s>.5))this.hit(t,r);
    if(this.down&&c==='D')this.hs=Math.max(this.hs,I.s);
    r.phase=c?this.phase:'';r.down=this.down||this.pend;r.tuck=this.pend;this.now=t;
    return r;
  }
  // Rời tư thế giữa chừng: bỏ nhịp dở. Riêng nhịp cuối của set đang tập (đã có rep trước đó) thì vẫn tính
  drop(){if(this.reps&&(this.pend||(this.down&&this.lead)))this.hit(this.okT);else if(this.down||this.pend)this.skip++;this.down=this.pend=this.lead=false;this.anc=null;this.phase='';this.mv=0}
  hit(t,r){this.reps++;this.pend=false;this.last=t;if(r)r.rep=true}
  // Khi bấm Stop: tính nốt rep cuối đang co, hoặc rep cuối của người tập co trước, hít sau
  finish(){if(this.pend||(this.down&&this.lead&&this.reps)){this.down=false;this.hit(this.now)}return this.reps}
  get report(){const n=['Khuỷu','Hông','Gối','Nách','Tầm tay'];
    return `Thấy người ${this.frames?Math.round(this.seen/this.frames*100):0}% của ${this.frames} hình. Hít ${this.hits.D}, co ${this.hits.T}, duỗi ${this.hits.P}, bỏ vì sai tư thế ${this.skip}. `+
      this.range.map((m,i)=>`${n[i]} ${m[0]}-${m[1]}`).join(', ')+'. Vị trí '+this.gr.map(m=>m.map(v=>v.toFixed(2)).join('~')).join(', ')}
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
