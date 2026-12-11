(() => {
  const paths = {
    frost:'M12 1v22M8 4l4 3 4-3M8 20l4-3 4 3M2.5 6.5l19 11M3 11l4.5-1.6L7 5M17 19l-.5-4.4L21 13M2.5 17.5l19-11M3 13l4.5 1.6L7 19M17 5l-.5 4.4L21 11',
    trophy:'M6 3h12v5a6 6 0 1 1-12 0ZM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 14v6M8 21h8',
    sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
    muted:'M3 9h4l5-5v16l-5-5H3ZM16 10l5 5m-5 0 5-5',
    expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
    arrow:'M4 12h16m-6-6 6 6-6 6',
    external:'M6 18 18 6M7 6h11v11',
    back:'M20 12H4m6-6-6 6 6 6',
    users:'M16 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M13 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM17 4q5 3 0 6m1 4q4 1 3 6',
  };
  JJ.icon = name => `<svg class="line-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="${paths[name]}"/></svg>`;
  JJ.brand = title => `<div class="brand">${JJ.icon('frost')}${JJ.esc(!title || title === 'Jingle Jungle Party' ? 'Sush’s Christmas Party' : title)}</div>`;
  JJ.headline = `<h1 class="holiday-title" data-k="party-logo" aria-label="Sush’s Christmas Party">
    <span class="party-name">Sush’s</span>
    <span class="party-mark"><img src="/assets/christmas-party.webp" width="1942" height="809" alt="Christmas Party" fetchpriority="high">
    <span class="glint" aria-hidden="true"></span><span class="glint" aria-hidden="true"></span></span>
  </h1>`;
  JJ.order = ['beans','antler','sketchy','mafia','bluff','room','office'];
  // Keep the original eight portrait positions independent of the playable games.
  const portraits = ['beans','crush','bluff','room','office','antler','sketchy','mafia'];
  JJ.cover = id => {
    const i = portraits.indexOf(id);
    return `<span aria-hidden="true" class="poster" style="--x:${i%4*100/3}%;--y:${i>=4 ? 100 : 0}%"></span>`;
  };

  // Cache the luminous arc at device resolution. Only the snowfall and
  // scintillating tips need to move between frames.
  JJ.snow = canvas => {
    const ctx = canvas.getContext('2d'), sky = document.createElement('canvas');
    const bg = sky.getContext('2d'), rand = Math.random;
    let w,h,ratio,heavy=false,last=0;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const flakes = Array.from({length:200}, () => [rand(),rand(),rand(),rand()]);
    function resize() {
      w = innerWidth; h = innerHeight; ratio = Math.min(2,devicePixelRatio);
      canvas.width = sky.width = Math.round(w*ratio);
      canvas.height = sky.height = Math.round(h*ratio);
      ctx.scale(ratio,ratio); bg.scale(ratio,ratio);
      bg.translate(w/2,h*.76);
      bg.globalCompositeOperation='lighter';
      const glow = (x,y,a,b,color) => {
        bg.save(); bg.translate(x,y); bg.scale(a,b);
        const g = bg.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,color); g.addColorStop(1,'transparent');
        bg.fillStyle=g; bg.fillRect(-1,-1,2,2); bg.restore();
      };
      glow(0,0,w*.65,h*.48,'#0649c67a');
      for(let i=0;i<12000;i++){
        const u = rand()-.5, bias = Math.pow(rand(),3);
        const x = u*w, y = h*(u*u*.86 + bias*(rand()-.24)*.38);
        const r = (.3 + rand()**5*1.4);
        bg.fillStyle=i%11 ? '#559eff' : '#fff3ce';
        bg.globalAlpha=(1-bias*.6)*(.065+rand()**3*.77);
        bg.beginPath(); bg.arc(x,y,r,0,7); bg.fill();
      }
      bg.globalAlpha=1;
      glow(0,0,w*.43,7,'#488fff');
      for (const side of [-1,1]) {
        const x = side*w*.29, y = h*.072;
        glow(x,y,65,54,'#106cff'); glow(x,y,61,2,'#b2dfff'); glow(x,y,2,40,'white'); glow(x,y,10,10,'white');
      }
      // A strand of vintage bulbs curves between the two ends of the masthead.
      const narrow = w < 890;
      const span = narrow ? w * 1.05 : Math.min(w * .49, h * 1.1);
      const drop = Math.min(h * .07, span * .12);
      const top = narrow ? 62 : -12;
      const bulbs = Math.max(9, Math.round(span / 44));
      bg.save();
      bg.translate(0, top - h*.76);
      bg.strokeStyle = '#8675568c';
      bg.lineWidth = 1.3;
      bg.beginPath(); bg.moveTo(-span/2, 0);
      bg.quadraticCurveTo(0, drop * 2, span/2, 0); bg.stroke();
      for(let i=0;i<bulbs;i++) {
        const u = (i+.5)/bulbs - .5;
        const x = span*u, y = drop*(1-4*u*u);
        const color = ['#ffad3c','#ff455b','#ffcf70','#39cb99'][i%4];
        bg.save(); bg.translate(x,y); bg.rotate(u*.68);
        bg.fillStyle='#886c44'; bg.fillRect(-2,0,4,5);
        glow(0,9,24,27,color+'68'); glow(0,9,9,12,color);
        bg.fillStyle = color;
        bg.beginPath(); bg.ellipse(0,9,3.2,5.3,0,0,Math.PI*2); bg.fill();
        bg.fillStyle = '#fffde9'; bg.beginPath(); bg.ellipse(0,9,1.5,3,0,0,Math.PI*2); bg.fill();
        bg.restore();
      }
      bg.restore();
      draw(0);
    }
    function draw(t) {
      ctx.clearRect(0,0,w,h);
      ctx.drawImage(sky,0,0,w,h);
      ctx.fillStyle='white';
      for (const [x,y,s,a] of flakes.slice(0,heavy ? 200 : Math.min(165,w/5))) {
        ctx.globalAlpha=.36+.28*Math.cos(a*100+t*.0015);
        ctx.beginPath(); ctx.arc(x*w+14*Math.sin(t*.0005+a*8),(y*h+t*(.006+s*.017))%h,.5+s*1.8,0,7);ctx.fill();
      }
      ctx.globalAlpha=1;
    }
    function frame(t) {
      if (!reduced.matches && t-last>40) { draw(t); last=t; }
      requestAnimationFrame(frame);
    }
    addEventListener('resize',resize); resize(); requestAnimationFrame(frame);
    return {heavy(value){heavy=value;}};
  };
})();
