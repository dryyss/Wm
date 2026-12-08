const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const url = process.env.PREVIEW_URL || 'http://127.0.0.1:4321/';
const out = process.env.SCREEN_DIR;

(async () => {
  const b = await chromium.launch();
  try {
    await Promise.all([[390,844,true],[900,1000,true],[1440,900,false],[320,640,true]].map(async ([width,height,touch]) => {
      const p=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)});
      await p.goto(url); await p.evaluate(()=>document.fonts.ready);
      await p.waitForSelector('#seuil.fini',{state:'attached'});
      assert.equal(await p.locator('.marque img').getAttribute('src'),'assets/logo-or.png');
      assert.equal(await p.locator('.credit-agence').getAttribute('href'),'https://magar-developpement.fr/');
      const logo=await p.request.get(new URL('assets/magar-logo.svg',url).href);
      assert.ok(logo.ok() && (await logo.text()).includes('<svg'));
      await p.click('#heroPause');
      const layout=await p.evaluate(()=> {
        const q=s=>document.querySelector(s), rect=s=>q(s).getBoundingClientRect();
        return {width:innerWidth, overflow:document.documentElement.scrollWidth,
          photo:rect('#heroPile').width, height:rect('.hero').height, type:getComputedStyle(q('h1')).fontFamily,
          overlaps:rect('.hero-bas').top < rect('#heroPile').bottom, outline:getComputedStyle(q('.contour')).clipPath};
      });
      assert.equal(layout.overflow,layout.width); assert.equal(layout.overlaps,false);
      assert.match(layout.type,/Bricolage/); assert.match(layout.outline,/inset/);
      assert.ok(layout.photo > width*(width<700 ? .60 : .27),JSON.stringify(layout));
      if(out && [390,900,1440].includes(width)) await p.screenshot({path:path.join(out,`croquez-${width}.jpg`),quality:87});
      const initial=await p.locator('#heroNom').textContent();
      const initialColor=await p.evaluate(()=>getComputedStyle(document.body).backgroundColor);
      if(touch) {
        const session=await p.context().newCDPSession(p);
        const r=await p.locator('#heroPile').boundingBox();
        const fromX=r.x+r.width*.73,y=r.y+r.height*.46;
        await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:fromX,y}]});
        await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:fromX-r.width*.48,y}]});
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      } else await p.click('#heroSuite');
      await p.waitForFunction(a=>document.querySelector('#heroNom').textContent!==a,initial,{timeout:3500});
      await p.waitForFunction(a=>getComputedStyle(document.body).backgroundColor!==a,initialColor);
      const duration=await p.locator('#heroPile img.on').evaluate(e=>parseFloat(getComputedStyle(e).transitionDuration));
      assert.ok(duration>=1.3);
      await p.evaluate(()=>{document.querySelector('#pieces').scrollIntoView();});
      if(touch) {
        const palette=await p.evaluate(async()=>{
          const track=document.querySelector('.pieces-fixe'),cards=[...document.querySelectorAll('.piece')];
          const x=i=>cards[i].offsetLeft+cards[i].offsetWidth/2-track.clientWidth/2;
          track.style.scrollSnapType='none';
          track.scrollTop=0;window.scrollTo({top:document.querySelector('#pieces').offsetTop,behavior:'instant'});
          const value=async pos=>{track.scrollLeft=pos;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return document.body.style.getPropertyValue('--fond');};
          return [await value(x(0)),await value((x(0)+x(1))/2),await value(x(1))];
        });
        assert.equal(new Set(palette).size,3,`Galerie ${width}px : ${palette}`);
      }
      assert.deepEqual(errors,[]);
      console.log(width+'px : '+JSON.stringify(layout));
      await p.close();
    }));
    const p=await b.newPage({reducedMotion:'reduce'}); const errors=[];
    p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
    await p.waitForSelector('#seuil.fini',{state:'attached'});assert.equal(await p.locator('#heroPause').isVisible(),false);
    await p.click('#heroSuite');assert.equal(await p.locator('#heroNom').textContent(),'La Pêche');
    assert.deepEqual(errors,[]);await p.close();
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
