// Isolated public UI acceptance. No production APIs, messages, AI calls or writes.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const {buildPages}=require('../scripts/build-pages.cjs');
(async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'atelier-experience-'));buildPages({output:root});
 const server=http.createServer((req,res)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(file!==root&&!file.startsWith(root+path.sep))throw Error();if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');res.setHeader('Content-Type',({'.css':'text/css','.js':'application/javascript','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png'})[path.extname(file)]||'text/html; charset=utf-8');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port+'/';let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});const ctx=await browser.newContext(),page=await ctx.newPage(),errors=[];page.setDefaultTimeout(12000);let writes=0,videos=0;
  page.on('pageerror',e=>{if(e.message!=='Transition was aborted because of invalid state. ViewTransition opt-in disabled')errors.push(e.message);});
  await ctx.route('**/*',r=>{if(r.request().method()!=='GET')writes++;if(/\.(mp4|webm)(?:\?|$)/.test(r.request().url()))videos++;return r.request().url().startsWith(base)?r.continue():r.abort();});
  for(const width of [1440,1024,390,320])for(const route of ['', 'dich-vu/','dich-vu/thiet-ke-noi-that.html','dich-vu/thi-cong-noi-that.html','dich-vu/tu-van-trang-tri.html','du-an/','catalog.html','catalog/','kien-thuc.html','kien-thuc/ho-so-vat-lieu-noi-that-can-doi-chieu/','privacy.html']){
   await page.setViewportSize({width,height:900});await page.goto(base+route);assert.equal(await page.locator('h1').isVisible(),true,route);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,route+' overflow '+width);
   assert.equal(await page.locator('link[href*="public-experience.css"]').count(),1,route);assert.equal(await page.locator('script[src*="public-experience.js"]').count(),1,route);
   if(route.startsWith('dich-vu/')){assert.equal(await page.locator('.atelier-service-visual').isVisible(),true);assert.match(await page.locator('.atelier-service-visual figcaption').textContent(),/minh họa/);}
   if(width===390&&route==='dich-vu/'){await page.locator('.public-menu summary').click();assert.equal(await page.locator('.public-menu[open] nav').isVisible(),true);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Open menu overflow');await page.keyboard.press('Escape');assert.equal(await page.locator('.public-menu').getAttribute('open'),null);assert.equal(await page.locator('.public-menu summary').evaluate(x=>x===document.activeElement),true);await page.locator('.public-menu summary').click();await page.mouse.click(5,850);assert.equal(await page.locator('.public-menu').getAttribute('open'),null);}
  }
  await page.setViewportSize({width:390,height:844});await page.goto(base);const rail=page.locator('.service-grid'),controls=page.locator('.service-grid + .atelier-rail-controls');await rail.scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('.service-grid').dataset.atelierReveal!=='pending');assert.equal(await controls.isVisible(),true);assert.equal(await controls.locator('button').first().isDisabled(),true);await controls.locator('button').last().click();await page.waitForFunction(()=>document.querySelector('.service-grid').scrollLeft>30&&!document.querySelector('.service-grid + .atelier-rail-controls button').disabled);assert.equal(await controls.locator('button').first().isEnabled(),true);await rail.evaluate(x=>x.scrollTo({left:0,behavior:'instant'}));await page.waitForFunction(()=>document.querySelector('.service-grid').scrollLeft<1);await rail.focus();await page.keyboard.press('ArrowRight');await page.waitForFunction(()=>document.querySelector('.service-grid').scrollLeft>0);assert.equal(await page.locator('#hero-video').getAttribute('src'),null);
  await page.goto(base);assert.ok(await page.locator('[data-atelier-reveal=pending]').count()>0);await page.emulateMedia({reducedMotion:'reduce'});await page.waitForFunction(()=>document.querySelectorAll('[data-atelier-reveal=pending]').length===0);assert.equal(await rail.evaluate(x=>getComputedStyle(x).transitionDuration),'0s');
  const nojs=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:844}});await nojs.route('**/*',r=>r.request().url().startsWith(base)&&!r.request().url().endsWith('.woff2')?r.continue():r.abort());const fallback=await nojs.newPage();await fallback.goto(base+'dich-vu/');assert.equal(await fallback.locator('h1').isVisible(),true);await fallback.locator('.public-menu summary').click();assert.equal(await fallback.locator('.public-menu nav').isVisible(),true);assert.equal(await fallback.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);await fallback.goto(base);assert.equal(await fallback.locator('.atelier-discover-grid a').count(),4);await fallback.locator('.service-grid').scrollIntoViewIfNeeded();assert.equal(await fallback.locator('.service').first().isVisible(),true);assert.equal(await fallback.locator('[data-atelier-reveal]').count(),0);
  // Keep this scenario offline from any non-local service.
  const privacyContext=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  await privacyContext.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  try{
   const privacy=await privacyContext.newPage();
   assert.equal((await privacy.goto(base+'privacy.html')).status(),200);
   const contents=privacy.getByRole('navigation',{name:'Mục lục quyền riêng tư'});
   const rights=contents.getByRole('link',{name:'Quyền của bạn',exact:true});
   assert.equal(await rights.count(),1);
   let focused=false;
   for(let i=0;i<40&&!focused;i++){
    await privacy.keyboard.press('Tab');
    focused=await rights.evaluate(el=>document.activeElement===el);
   }
   assert.equal(focused,true,'Tab phải đến liên kết Quyền của bạn');
   await privacy.keyboard.press('Enter');
   await privacy.waitForURL(base+'privacy.html#quyen-cua-ban');
   const heading=privacy.getByRole('heading',{name:'6. Quyền của bạn',exact:true});
   assert.equal(await heading.evaluate(el=>document.activeElement===el),true,'Đích liên kết phải nhận focus');
   const box=await heading.boundingBox();
   assert.ok(box && box.y>=-1 && box.y+box.height<=844,'Tiêu đề đích phải nằm trong vùng nhìn sau khi cuộn');
   assert.equal(await privacy.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Mục lục quyền riêng tư: tràn ngang ở 390 px');
   console.log('Privacy TOC PASS: Chromium 390 px, JavaScript disabled, Tab and Enter to rights heading, focus and scroll, no overflow, local requests only.');
  }finally{await privacyContext.close();}
  const failedScript=await browser.newContext({viewport:{width:390,height:844}});await failedScript.route('**/*',r=>r.request().url().includes('public-experience.js')||!r.request().url().startsWith(base)?r.abort():r.continue());const p=await failedScript.newPage();await p.goto(base+'kien-thuc.html');await p.locator('.knowledge-card').last().scrollIntoViewIfNeeded();assert.equal(await p.locator('.knowledge-card').last().isVisible(),true);assert.equal(await p.locator('[data-atelier-reveal=pending]').count(),0);
  assert.equal(writes,0);assert.equal(videos,0);assert.deepEqual(errors,[]);console.log('Public experience PASS: 11 routes at 320/390/1024/1440, menu Escape/outside click/focus, native touch rails and buttons, reduced-motion change, no-JS/font failure/script failure, no overflow/API writes/autoplay video.');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
