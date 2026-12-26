(() => {
  const canvas=document.getElementById('glyphs');
  if(!canvas)return;
  const ctx=canvas.getContext('2d',{alpha:false});
  const image=new Image(), maskImage=new Image();
  image.src='assets/background-source.jpg';
  maskImage.src='assets/background-mask.png';

  const ramp=" .,:;!|/\\()[]{}<>+=-*#%@0123456789";
  let width=0,height=0,dpr=1,cellW=3.65,cellH=5.35;
  let sourceCanvas,sourceCtx,maskCanvas,maskCtx,sourcePixels,maskPixels;
  let baseCanvas,baseCtx,ready=false,nextBlink=0,blinkStart=0,blinkValue=0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

  function imageRect(){
    const size=width<600?Math.min(width*1.35,height*1.15):Math.min(width*0.82,height*1.36);
    return {x:(width-size)/2,y:(height-size)/2-height*0.012,w:size,h:size};
  }
  function resize(){
    dpr=Math.min(window.devicePixelRatio||1,2);
    width=window.innerWidth;height=window.innerHeight;
    cellW=width<600?3.2:3.65;cellH=width<600?4.8:5.35;
    canvas.width=Math.ceil(width*dpr);canvas.height=Math.ceil(height*dpr);
    canvas.style.width=width+'px';canvas.style.height=height+'px';
    baseCanvas=document.createElement('canvas');
    baseCanvas.width=canvas.width;baseCanvas.height=canvas.height;
    baseCtx=baseCanvas.getContext('2d',{alpha:false});
    if(ready)renderBase();
    else{ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#071b17';ctx.fillRect(0,0,width,height);}
  }
  function prepare(){
    const sw=1200,sh=Math.round(sw*image.height/image.width);
    sourceCanvas=document.createElement('canvas');sourceCanvas.width=sw;sourceCanvas.height=sh;
    sourceCtx=sourceCanvas.getContext('2d',{willReadFrequently:true});
    sourceCtx.drawImage(image,0,0,sw,sh);
    sourcePixels=sourceCtx.getImageData(0,0,sw,sh);
    maskCanvas=document.createElement('canvas');maskCanvas.width=sw;maskCanvas.height=sh;
    maskCtx=maskCanvas.getContext('2d',{willReadFrequently:true});
    maskCtx.drawImage(maskImage,0,0,sw,sh);
    maskPixels=maskCtx.getImageData(0,0,sw,sh);
    ready=true;resize();
  }
  function renderBase(){
    const out=baseCtx;out.setTransform(dpr,0,0,dpr,0,0);
    out.fillStyle='#071b17';out.fillRect(0,0,width,height);
    const rect=imageRect(),src=sourcePixels.data,mask=maskPixels.data;
    const sw=sourcePixels.width,sh=sourcePixels.height;
    out.font=width<600?'5.8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace':'6.2px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    out.textAlign='center';out.textBaseline='middle';
    const cols=Math.ceil(width/cellW),rows=Math.ceil(height/cellH);
    for(let gy=0;gy<rows;gy++){
      const cy=gy*cellH+cellH/2,ny=(cy-rect.y)/rect.h;
      if(ny<0||ny>=1)continue;
      const py=clamp(Math.floor(ny*(sh-1)),0,sh-1);
      for(let gx=0;gx<cols;gx++){
        const cx=gx*cellW+cellW/2,nx=(cx-rect.x)/rect.w;
        if(nx<0||nx>=1)continue;
        const px=clamp(Math.floor(nx*(sw-1)),0,sw-1),i=(py*sw+px)*4;
        const maskAlpha=mask[i]/255;
        if(maskAlpha<0.018)continue;
        const r=src[i],g=src[i+1],b=src[i+2];
        const lum=(0.2126*r+0.7152*g+0.0722*b)/255;
        const ink=clamp((0.97-lum)*2.1,0,1);
        const tone=clamp(0.08+ink*0.92,0,1);
        const band=clamp(Math.floor(tone*ramp.length),0,ramp.length-1);
        const glyph=ramp[band];
        if(glyph===' ')continue;
        const mix=0.24+ink*0.76;
        const rr=Math.round(54+mix*126),gg=Math.round(92+mix*145),bb=Math.round(68+mix*119);
        const opacity=(0.16+ink*0.74)*maskAlpha;
        out.fillStyle=`rgba(${rr},${gg},${bb},${opacity})`;
        out.fillText(glyph,cx,cy);
      }
    }
    drawToScreen(0);
  }
  function drawBlink(amount){
    if(amount<=0)return;
    const rect=imageRect();
    const eyes=[{x:0.30,y:0.405,w:0.19},{x:0.49,y:0.36,w:0.19}];
    ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.strokeStyle=`rgba(190,239,190,${0.68*amount})`;
    ctx.lineWidth=1.2+amount*.7;ctx.lineCap='round';
    for(const eye of eyes){
      const x1=rect.x+eye.x*rect.w,x2=x1+eye.w*rect.w,y=rect.y+eye.y*rect.h;
      ctx.beginPath();ctx.moveTo(x1,y);ctx.quadraticCurveTo((x1+x2)/2,y-.01*rect.h*amount,x2,y);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawToScreen(blink){
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
    if(baseCanvas)ctx.drawImage(baseCanvas,0,0);
    if(blink>0)drawBlink(blink);
  }
  function animate(now){
    if(!nextBlink)nextBlink=now+5200+Math.random()*2600;
    if(!blinkStart&&now>=nextBlink){blinkStart=now;nextBlink=now+5200+Math.random()*3600;}
    if(blinkStart){
      const t=(now-blinkStart)/210;
      if(t>=1){blinkStart=0;blinkValue=0;}
      else blinkValue=t<.42?t/.42:t<.58?1:(1-t)/.42;
    }
    if(blinkStart||animate.wasBlinking)drawToScreen(blinkValue);
    animate.wasBlinking=!!blinkStart;
    requestAnimationFrame(animate);
  }
  image.onload=()=>{if(maskImage.complete&&maskImage.naturalWidth)prepare();};
  maskImage.onload=()=>{if(image.complete&&image.naturalWidth)prepare();};
  image.onerror=()=>{canvas.style.display='none';};
  window.addEventListener('resize',resize,{passive:true});
  resize();requestAnimationFrame(animate);
  const year=document.getElementById('year');if(year)year.textContent=new Date().getFullYear();

  document.querySelectorAll('.brand-cdn').forEach(img=>{
    let fallbackTried=false;
    img.addEventListener('error',()=>{
      if(!fallbackTried){
        fallbackTried=true;
        img.src=`https://cdn.jsdelivr.net/npm/simple-icons@v16.41.0/icons/${img.dataset.slug}.svg`;
      }else{
        img.style.display='none';
        const fallback=img.nextElementSibling;
        if(fallback)fallback.style.display='grid';
      }
    });
  });
})();