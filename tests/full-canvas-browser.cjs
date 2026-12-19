/* Full-route material audit. Isolated source build; no API writes or real accounts. */
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const {buildPages}=require('../scripts/build-pages.cjs');
(async()=>{
 const output=fs.mkdtempSync(path.join(os.tmpdir(),'atelier-canvas-'));buildPages({output});
 const missing='du-an/qa/loi-duong-dan/khong-ton-tai/';
 const server=http.createServer((req,res)=>{try{const urlPath=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/Web-Design(?=\/)/,'');if(urlPath==='/'+missing){res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(path.join(output,'404.html')));return;}let f=path.resolve(output,'.'+urlPath);if(!f.startsWith(output+path.sep)&&f!==output)throw Error();if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.setHeader('Content-Type',({'.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.woff2':'font/woff2'})[path.extname(f)]||'text/html; charset=utf-8');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';let browser,writes=0;
 const routes=['','dich-vu/','dich-vu/thiet-ke-noi-that.html','dich-vu/thi-cong-noi-that.html','dich-vu/tu-van-trang-tri.html','du-an/','catalog.html','catalog/','kien-thuc.html','kien-thuc/ho-so-vat-lieu-noi-that-can-doi-chieu/','privacy.html','bai-viet.html'];
 const utilities=['404.html','payment-return.html','register.html','complete-profile.html','reset-password.html','set-password.html'];
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  const context=await browser.newContext({reducedMotion:'reduce'});await context.route('**/*',r=>{if(!['GET','HEAD'].includes(r.request().method()))writes++;return r.request().url().startsWith(base)?r.continue():r.abort();});
  const page=await context.newPage();
  for(const width of [320,390,1024,1440]){
   await page.setViewportSize({width,height:900});
   for(const route of [...routes,...utilities]){
    await page.goto(base+route);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,route+' '+width+' overflow');
    const canvas=await page.locator('body').evaluate(el=>{const c=getComputedStyle(el,'::before');return{position:c.position,content:c.content,height:c.height,image:c.backgroundImage};});
    assert.equal(canvas.position,'fixed',route+' continuous canvas');assert.notEqual(canvas.content,'none');assert.equal(parseFloat(canvas.height),900);
    if(utilities.includes(route)){assert.ok(canvas.image.includes('workspace-backdrop.svg'));assert.equal(await page.locator('main').evaluate(el=>parseFloat(getComputedStyle(el).borderTopLeftRadius))>=20,true);}
    if(route===''){
     for(const selector of ['.turnkey-advantages>.wrap','.consult-copy','.consult-card','.footer','.process .step','.hero-story']){
      const colors=await page.locator(selector).first().evaluate(el=>{const c=getComputedStyle(el);return[c.backgroundColor,c.backgroundImage,c.color,c.borderColor];});
      for(const value of colors)for(const m of value.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g)){const r=+m[1],g=+m[2],b=+m[3];if(m[4]!==undefined&&+m[4]<.05)continue;assert.ok(!(g>Math.max(r,b)+2||(r-b>5&&g-b>3)),selector+' must use neutral UI colors: '+m[0]);}
     }

     for(const section of ['.intro','.projects','.services','.process','.estimate-section','.inspiration','.consult'])assert.equal(await page.locator(section).evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)',section+' old solid section removed');
     for(const panel of ['.intro>.wrap','.projects>.wrap','.process>.wrap','.estimate-panel','.consult-card'])assert.match(await page.locator(panel).evaluate(el=>getComputedStyle(el).backgroundColor),/^rgba\(/,panel+' translucent material');
     await page.locator('#contact').scrollIntoViewIfNeeded();assert.equal(await page.locator('#lead-form').isVisible(),true);assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el,'::before').position),'fixed');
    }
    if(route==='kien-thuc/ho-so-vat-lieu-noi-that-can-doi-chieu/')assert.match(await page.locator('.article-wrap').evaluate(el=>getComputedStyle(el).backgroundColor),/^rgba\(/);
    if(route==='dich-vu/')assert.match(await page.locator('.card').first().evaluate(el=>getComputedStyle(el).backgroundColor),/^rgba\(/);
    if(route==='privacy.html'||route==='bai-viet.html')assert.match(await page.locator('main').evaluate(el=>getComputedStyle(el).backgroundColor),/^rgba\(/,'Reading/legal page uses a glass frame');
    if(route==='catalog.html')assert.match(await page.locator('.toolbar').evaluate(el=>getComputedStyle(el).backgroundColor),/^rgba\(/);
   }
  }
  await page.setViewportSize({width:390,height:844});
  for(const mount of ['', 'Web-Design/']){
   const mounted=base+mount, url=mounted+missing;
   const [stylesheet,missingPage]=await Promise.all([page.waitForResponse(r=>r.url().startsWith(mounted+'assets/utility-glass.css?'),{timeout:8000}),page.goto(url)]);
   assert.equal(missingPage.status(),404,url);
   assert.equal(stylesheet.status(),200,url+' stylesheet');
   assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el,'::before').position),'fixed',url+' canvas');
   const keyboardPage=await context.newPage();
   try{
    await keyboardPage.setViewportSize({width:390,height:844});
    assert.equal((await keyboardPage.goto(url)).status(),404,url);
    assert.equal(await keyboardPage.evaluate(()=>innerWidth),390,url+' mobile viewport');
    assert.equal(await keyboardPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,url+' overflow');
    for(const [key,label] of [['Tab','Về trang chủ'],['Tab','Xem catalog'],['Shift+Tab','Về trang chủ'],['Tab','Xem catalog']]){
     await keyboardPage.keyboard.press(key);
     const link=keyboardPage.getByRole('link',{name:label,exact:true});
     assert.equal(await link.evaluate(el=>el===document.activeElement),true,url+' '+key+' '+label);
     const box=await link.boundingBox();
     assert.ok(box && box.x>=-1 && box.x+box.width<=391 && box.y>=-1 && box.y+box.height<=845,url+' focused link must be visible');
    }
    const [response]=await Promise.all([keyboardPage.waitForNavigation(),keyboardPage.keyboard.press('Enter')]);
    assert.equal(response.status(),200);
    assert.equal(keyboardPage.url(),mounted+'catalog.html');
   }finally{await keyboardPage.close();}
   for(const [label,target] of [['Về trang chủ',''],['Xem catalog','catalog.html']]){
    await page.goto(url);
    const [response]=await Promise.all([page.waitForNavigation(),page.getByRole('link',{name:label,exact:true}).click()]);
    assert.equal(response.status(),200);
    assert.equal(page.url(),mounted+target);
   }
  }
  const nojs=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});await nojs.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const p=await nojs.newPage();await p.goto(base+'register.html');assert.equal(await p.locator('form').isVisible(),true);await p.goto(base+'reset-password.html');assert.equal(await p.locator('#request-form').isVisible(),true);
  await page.goto(base);const cdp=await context.newCDPSession(page);await cdp.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value:'reduce'},{name:'prefers-reduced-motion',value:'reduce'}]});assert.equal(await page.locator('.intro>.wrap').evaluate(el=>getComputedStyle(el).backdropFilter),'none','Reduced-transparency avoids backdrop work');assert.equal(await page.locator('.intro>.wrap').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(245, 247, 250)','Reduced-transparency uses an opaque content surface');
  assert.equal(writes,0);console.log('Full canvas PASS: 18 public/utility routes x 4 widths, fixed full-viewport background through scroll, transparent sections, glass cards/filters/forms, no-JS account forms, reduced transparency, no API writes.');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
