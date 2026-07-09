export class Renderer {
  constructor(canvas, assets) {
    this.canvas = canvas; this.ctx = canvas.getContext("2d", { alpha: false });
    this.assets = assets; this.dpr = 1; this.w = 0; this.h = 0;
    this.grassPattern = null; addEventListener("resize", () => this.resize()); this.resize();
  }
  resize() {
    this.dpr = Math.min(2.5, devicePixelRatio || 1); this.w = innerWidth; this.h = innerHeight;
    this.canvas.width = Math.floor(this.w * this.dpr); this.canvas.height = Math.floor(this.h * this.dpr);
    this.canvas.style.width = `${this.w}px`; this.canvas.style.height = `${this.h}px`;
    this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0); this.makeGrass();
  }
  makeGrass() {
    const c = document.createElement("canvas"); c.width = c.height = 96; const g = c.getContext("2d");
    g.fillStyle = "#126b32"; g.fillRect(0,0,96,96);
    for (let y=0;y<96;y+=6){ g.fillStyle = y%12 ? "#147638" : "#0f5b2b"; g.fillRect(0,y,96,6); }
    for (let i=0;i<260;i++){ g.fillStyle = `rgba(255,255,255,${Math.random()*0.08})`; g.fillRect(Math.random()*96,Math.random()*96,1,1); }
    this.grassPattern = this.ctx.createPattern(c,"repeat");
  }
  draw(game) {
    const ctx = this.ctx, cam = game.camera;
    const ox = clamp(this.w/2 - cam.x, this.w - game.pitch.w - 30, 30), oy = clamp(this.h/2 - cam.y, this.h - game.pitch.h - 30, 30);
    ctx.setTransform(this.dpr,0,0,this.dpr,0,0); ctx.clearRect(0,0,this.w,this.h);
    ctx.save(); ctx.translate(ox, oy); this.pitch(game); this.entities(game); ctx.restore(); this.particles(game, ox, oy);
  }
  pitch(game) {
    const ctx=this.ctx,w=game.pitch.w,h=game.pitch.h;
    const grass=this.assets.grass;
    if (grass?.ok && !this.grassImgPattern) this.grassImgPattern = ctx.createPattern(grass.img,"repeat");
    ctx.fillStyle = this.grassImgPattern || this.grassPattern; ctx.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=170){ctx.fillStyle=x/170%2<1?"#ffffff08":"#00000008";ctx.fillRect(x,0,170,h);}
    ctx.strokeStyle="#f4fff0";ctx.lineWidth=5;ctx.globalAlpha=.95;ctx.strokeRect(12,12,w-24,h-24);
    line(ctx,w/2,12,w/2,h-12); circle(ctx,w/2,h/2,118); circle(ctx,w/2,h/2,5,true);
    ctx.strokeRect(12,h/2-210,235,420);ctx.strokeRect(12,h/2-118,90,236);ctx.strokeRect(w-247,h/2-210,235,420);ctx.strokeRect(w-102,h/2-118,90,236);
    ctx.fillStyle="#e9eef0";ctx.fillRect(-34,h/2-128,46,256);ctx.fillRect(w-12,h/2-128,46,256);
    ctx.strokeStyle="#ffffff70";ctx.lineWidth=2;for(let y=h/2-120;y<h/2+120;y+=16){line(ctx,-30,y,10,y+10);line(ctx,w-10,y,w+30,y+10);}
    ctx.globalAlpha=1;
  }
  entities(game) {
    game.drawOrder.sort((a,b)=>a.y-b.y);
    for (const p of game.drawOrder) this.player(p);
    this.ball(game.ball);
  }
  player(p) {
    const ctx=this.ctx, a=this.assetFor(p), bob=Math.sin(p.bob)*3, moving=Math.hypot(p.vx,p.vy)>20;
    ctx.fillStyle="#0007"; ellipse(ctx,p.x,p.y+17,19,7,true);
    ctx.save(); ctx.translate(p.x,p.y+bob); if(p.face<0) ctx.scale(-1,1);
    if (a?.ok) { const sw = 58 * (a.img.naturalWidth / a.img.naturalHeight); ctx.drawImage(a.img, -sw/2, -45, sw, 58); }
    else {
      ctx.fillStyle=p.team==="ESP"?"#d71920":"#233cba"; ctx.beginPath(); ctx.roundRect(-15,-28,30,34,8); ctx.fill();
      ctx.fillStyle=p.keeper?"#36d174":"#ffd95f"; ctx.fillRect(-13,-18,26,8);
      ctx.fillStyle="#f0c49c"; circle(ctx,0,-38,10,true);
      ctx.strokeStyle="#111";ctx.lineWidth=5;line(ctx,-8,4,-13,22+(moving?bob:0));line(ctx,8,4,14,22-(moving?bob:0));line(ctx,-15,-12,-25,-2);line(ctx,15,-12,24,-4);
      ctx.scale(p.face<0?-1:1,1); ctx.fillStyle="#fff"; ctx.font="bold 11px Arial"; ctx.textAlign="center"; ctx.fillText(p.id,0,-8);
    }
    ctx.restore();
    if (p.human) { ctx.strokeStyle="#ffd95f";ctx.lineWidth=3;circle(ctx,p.x,p.y,28); }
  }
  assetFor(p){ if(p.team==="ESP") return p.human?this.assets.yamal:(p.keeper?this.assets.keeper:this.assets.mate); return p.keeper?this.assets.keeperRival:this.assets.rival; }
  ball(b) {
    const ctx=this.ctx, r=10 + b.z*0.012, sx=1+b.squash*.35, sy=1-b.squash*.25;
    ctx.fillStyle="#0006"; ellipse(ctx,b.x+b.z*.08,b.y+11+b.z*.18,10/(1+b.z*.012),4/(1+b.z*.01),true);
    ctx.save(); ctx.translate(b.x,b.y-b.z); ctx.scale(sx,sy);
    if(this.assets.ball?.ok) ctx.drawImage(this.assets.ball.img,-r,-r,r*2,r*2);
    else { ctx.fillStyle="#fff";circle(ctx,0,0,r,true);ctx.fillStyle="#111";for(let i=0;i<5;i++){circle(ctx,Math.cos(i*1.26)*r*.45,Math.sin(i*1.26)*r*.45,r*.18,true);} }
    ctx.restore();
  }
  particles(game, ox, oy) {
    const ctx=this.ctx; ctx.save();
    for (const p of game.particles) if(p.life>0){ctx.globalAlpha=Math.min(1,p.life*3);ctx.fillStyle=p.c;ctx.fillRect(p.x+ox,p.y+oy,3,3);}
    for (const p of game.confetti) if(p.life>0){ctx.globalAlpha=Math.min(1,p.life);ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,8,5);}
    ctx.globalAlpha=1;ctx.restore();
  }
}
function line(ctx,x1,y1,x2,y2){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function circle(ctx,x,y,r,fill=false){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);fill?ctx.fill():ctx.stroke();}
function ellipse(ctx,x,y,rx,ry,fill=false){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);fill?ctx.fill():ctx.stroke();}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
