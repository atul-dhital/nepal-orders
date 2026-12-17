const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,});
 try{
 for (const width of [1100,375]){
 const p=await b.newPage({viewport:{width,height:760}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('file://'+process.cwd()+'/walkthrough.html');
 const step=async(id,count,status)=>{await p.click('#'+id);assert.equal(await p.textContent('#count'),''+count);if(status)assert.ok((await p.textContent('li b')).startsWith(''+status));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)};
 await step('race',1,200);assert.equal(await p.locator('li b').filter({hasText:'201'}).count(),1);
 if(width>500)await p.screenshot({path:'retry.png',clip:{x:0,y:0,width,height:await p.locator('main').evaluate(e=>e.offsetHeight)}});
 await step('race',1,200);await step('change',1,409);await step('read',1,404);await step('other',2,201);await step('read',2,200);await step('reader',2,403);await step('reset',0);await step('change',1,201);await step('race',1,409);assert.deepEqual(errors,[]);console.log(width,'passed');
 }
 }finally{await b.close()}
})();
