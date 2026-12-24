import {createServer} from 'node:http';
import {randomBytes,timingSafeEqual} from 'node:crypto';
const LOCAL_CSS=".workshop-local-card{box-sizing:border-box;border:1px solid #6c789b;border-radius:.55rem;margin:.65rem .35rem;padding:.55rem;min-width:0;color:inherit}.workshop-local-card h2{font:inherit;font-weight:700;margin:0 0 .3rem}.workshop-local-card p{font-size:.82rem;margin:.25rem 0;overflow-wrap:anywhere}.workshop-local-actions{display:flex;flex-wrap:wrap;gap:.35rem;padding-top:.35rem}.workshop-local-card button{font:inherit;font-size:.8rem;padding:.25rem .5rem;cursor:pointer}.workshop-local-card button:disabled{cursor:default}.workshop-local-card a{color:inherit;text-decoration:underline}.workshop-local-offline{font:1rem system-ui;color:#edf1fa;background:#141a29;padding:2rem;max-width:45rem;margin:auto}.workshop-local-offline a{color:#d7e2ff}.workshop-local-offline .workshop-local-card{margin:1rem 0;padding:1rem}", LOCAL_JS="(()=>{const box=document.querySelector('[data-workshop-local]');if(!box)return;\nconst status=box.querySelector('[data-local-state]'), updates=box.querySelector('[data-local-updates]'), note=box.querySelector('[data-local-note]'), deploy=box.querySelector('[data-local-action=\"deploy\"]'), toggle=box.querySelector('[data-local-action=\"toggle\"]');\nlet current=null,busy=false,reloadWhenReady=false;\nasync function read(){\n try{\n  const r=await fetch('/_offline/status',{cache:'no-store'});if(!r.ok)throw Error();\n  const s=await r.json();current=s;\n  const label=s.state==='online'?'Wiki online':s.state==='offline'?'Wiki offline':'Starting wiki';\n  const build=s.revision?' · Build '+s.revision:'';\n  if(status.textContent!==label+build)status.textContent=label+build;\n  updates.textContent=s.build==='building'?'Applying local changes…':s.build==='failed'?'Build failed. Last good build kept.':s.updatesAvailable?'Local updates available':'No pending local updates';\n  deploy.disabled=busy||s.state!=='online'||s.build==='building';\n  toggle.disabled=busy||s.state==='starting';\n  toggle.textContent=s.state==='online'?'Stop wiki':'Start wiki';\n  if(reloadWhenReady&&s.state==='online'){window.location.reload();return;}\n }catch{status.textContent='Local controls unavailable';toggle.disabled=deploy.disabled=true;}\n}\nasync function act(action){\n if(busy||!current)return;busy=true;toggle.disabled=deploy.disabled=true;note.textContent='';\n try{\n  const r=await fetch('/_offline/control/'+action,{method:'POST',headers:{'X-Workshop-Control':current.token}});\n  if(!r.ok)throw Error('Could not '+(action==='deploy'?'apply the update':action+' the wiki')+'. Try again.');\n  if(action==='stop'){window.location.reload();return;}\n  if(action==='start'){reloadWhenReady=true;note.textContent='Starting the wiki…';}\n  if(action==='deploy'){note.textContent='Build queued. Refresh when ready to see the new version.';}\n }catch(e){note.textContent=e.message;} finally{busy=false;await read();}\n}\ndeploy.addEventListener('click',()=>act('deploy'));toggle.addEventListener('click',()=>act(current?.state==='online'?'stop':'start'));\nvoid read();setInterval(read,2000);\n})();", CARD="<section class=\"workshop-local-card\" aria-label=\"Local Workshop server\" data-workshop-local><h2>Local Workshop</h2><p data-local-state role=\"status\">Checking local server…</p><p data-local-updates></p><div class=\"workshop-local-actions\"><button type=\"button\" data-local-action=\"deploy\" disabled>Apply local updates</button><button type=\"button\" data-local-action=\"toggle\" disabled>Start wiki</button></div><p data-local-note aria-live=\"polite\"></p></section>", ASSETS="<link rel=\"stylesheet\" href=\"/_offline/panel.css\"><script src=\"/_offline/panel.js\" defer></script>", RECOVERY="<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>Visions Workshop is offline</title><link rel=\"stylesheet\" href=\"/_offline/panel.css\"><script src=\"/_offline/panel.js\" defer></script></head><body class=\"workshop-local-offline\"><main><h1>Visions Workshop is offline</h1><p>Choose Start wiki below. This page will return to the wiki when it’s ready.</p><section class=\"workshop-local-card\" aria-label=\"Local Workshop server\" data-workshop-local><h2>Local Workshop</h2><p data-local-state role=\"status\">Checking local server…</p><p data-local-updates></p><div class=\"workshop-local-actions\"><button type=\"button\" data-local-action=\"deploy\" disabled>Apply local updates</button><button type=\"button\" data-local-action=\"toggle\" disabled>Start wiki</button></div><p data-local-note aria-live=\"polite\"></p></section><p>If the local controls aren’t running, open <strong>Start Workshop 4200.cmd</strong> from your Workshop folder or <a href=\"/_offline/launcher.cmd\" download>get the Windows launcher</a> and open it in Windows.</p></main></body></html>";
import {spawn} from 'node:child_process';
import {watch} from 'node:fs';
import {readFile,realpath,stat,unlink} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';

const DB={
  prepare(){return {bind(){return this},async first(){return null},async all(){return {results:[]}}}},
  async batch(rows){return rows.map(()=>({results:[]}))}
};

if(!isMainThread){
  const {origin,entry,personalReference}=workerData;
  const runtime=(await import(pathToFileURL(entry).href)).default;
  const perform=(path,owner=false,body,graphHandoff=false)=>runtime.fetch(new Request(new URL(path,origin),
    body!==undefined?{method:'POST',headers:{'content-type':'application/json',...(graphHandoff?{'X-Workbench-Record-Graph':'1'}:{})},body}:
      owner?{headers:{'oai-authenticated-user-email':'owner@local-workshop.invalid'}}:undefined),
    owner?{DB,WORKSHOP_OWNER_EMAIL:'owner@local-workshop.invalid',...(personalReference?{WORKSHOP_LOCAL_REFERENCE:'1'}:{})}:{DB});
  const probe=await perform('/');
  if(probe.status!==200||!probe.headers.get('content-type')?.includes('text/html'))
    throw Error('Fresh bundle did not serve its home page.');
  // Finish consuming the smoke response so readiness means the page rendered.
  await probe.arrayBuffer();
  parentPort.on('message',async ({id,path,owner,body,graphHandoff})=>{
    try{
      const response=await perform(path,owner,body,graphHandoff);
      const bytes=new Uint8Array(await response.arrayBuffer());
      parentPort.postMessage({id,status:response.status,headers:[...response.headers],bytes},[bytes.buffer]);
    }catch{parentPort.postMessage({id,status:502,headers:[],bytes:new TextEncoder().encode('The offline preview could not render this route.')});}
  });
  parentPort.postMessage({ready:true});
}else{
  const args=process.argv.slice(2);
  const value=(flag,fallback)=>args.includes(flag)?args[args.indexOf(flag)+1]:fallback;
  if(Number(process.versions.node.split('.')[0])<22)throw Error('The local Workshop requires Node.js 22 or later.');
  const projectPath=value('--project',fileURLToPath(new URL('./.sites-checkout/',import.meta.url)));
  const project=await realpath(resolve(projectPath)).catch(()=>{throw Error('Workshop source not found. Keep .sites-checkout beside offline-console-4200.mjs or pass --project <path>.');});
  const port=Number(value('--port','4174'));
  if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid local preview port.');
  const origin='http://127.0.0.1:'+port, entry=resolve(project,'dist/server/index.js');
  const builder=resolve(project,'worker/build.mjs');
  const hasBundle=await stat(entry).then(x=>x.isFile(),()=>false);
  if(!hasBundle&&!await stat(builder).then(x=>x.isFile(),()=>false))throw Error('No built Workshop bundle or worker/build.mjs in '+project);
  if(args.includes('--check')){
    console.log(JSON.stringify({project,origin,bundle:hasBundle?'ready':'build on first start',schedulesRequired:false}));
    process.exit(0);
  }
  if(!hasBundle){
    console.log('Building the Workshop for this checkout...');
    await new Promise((done,fail)=>{
      const child=spawn(process.execPath,[builder],{cwd:project,stdio:'inherit',windowsHide:true});
      child.once('error',fail);
      child.once('exit',code=>code===0?done():fail(Error('Workshop build returned '+code)));
    });
  }
  const stats=async()=>{const a=await stat(entry);return [a.size,a.mtimeMs].join(':')};
  let active=null,pendingBuild=false,pendingReload=false,processing=false,scheduleTimer=null,lastBuild='ready',revision=0,stopping=false;
  const watchers=[],lanes=new Set();
  const controlToken=randomBytes(32).toString('hex');
  // Only the personal 4200 launcher opts in. The key is outside the checkout,
  // and browser persistence is exact-origin, not a cookie shared across ports.
  const ownerDir=port===4200&&process.env.LOCALAPPDATA?resolve(process.env.LOCALAPPDATA,'VisionsWorkshop4200'):null;
  const ownerKey=ownerDir?(await readFile(resolve(ownerDir,'session.key'),'utf8').catch(()=>'' )).trim():'';
  const secretPattern=/^[a-f0-9]{64}$/;
  const validSecret=(provided,expected)=>typeof provided==='string'&&secretPattern.test(provided)&&secretPattern.test(expected)&&
    timingSafeEqual(Buffer.from(provided),Buffer.from(expected));
  const ownerReadPath=p=>p==='/'||p==='/wbel'||p.startsWith('/wbel/')||p==='/party-formation'||
    p==='/matchup-lab'||p==='/units'||/^\/pages\/[a-z0-9-]+$/.test(p);
  const pairScript=`(async()=>{
    const state=document.getElementById('status');
    const ticket=location.hash.slice(1);
    history.replaceState(null,'',location.pathname);
    if(!/^[a-f0-9]{64}$/.test(ticket)){state.textContent='This private setup link is missing or expired.';return;}
    try {
      const registration=await navigator.serviceWorker.register('/_offline/wbel-worker.js',{scope:'/'});
      const active=(await navigator.serviceWorker.ready).active;
      if(!active)throw Error();
      const response=await fetch('/_offline/wbel/activate',{method:'POST',headers:{'x-workshop-pair':ticket},cache:'no-store'});
      if(!response.ok){state.textContent='This private setup link is missing or expired.';return;}
      const secret=await response.text();
      const channel=new MessageChannel();
      channel.port1.onmessage=ev=>{
        if(ev.data===true)location.replace('/wbel');else state.textContent='Could not save browser access.';
      };
      registration.active?.postMessage({secret},[channel.port2]);
    }catch{state.textContent='Could not set up local WBEL for this browser.';}
  })();`;
  const ownerWorker=`const cache='workshop-owner-4200-v1', slot='/_offline/owner-browser-key';
  self.addEventListener('install', ev=>ev.waitUntil(self.skipWaiting()));
  self.addEventListener('activate',ev=>ev.waitUntil(self.clients.claim()));
  self.addEventListener('message',ev=>{
    if(ev.source?.url!==self.location.origin+'/_offline/wbel/pair'||!ev.ports[0])return;
    ev.waitUntil((async()=>{const token=ev.data?.secret;
      if(!/^[a-f0-9]{64}$/.test(token||'')){ev.ports[0].postMessage(false);return;}
      try{await (await caches.open(cache)).put(slot,new Response(token));ev.ports[0].postMessage(true);}
      catch{ev.ports[0].postMessage(false);}
    })());
  });
  self.addEventListener('fetch',ev=>{
    const url=new URL(ev.request.url);
    if(ev.request.method!=='GET'||url.origin!==self.location.origin||
       !(url.pathname==='/'||url.pathname==='/wbel'||url.pathname.startsWith('/wbel/')||
         ['/party-formation','/matchup-lab','/units'].includes(url.pathname)||/^\\/pages\\/[a-z0-9-]+$/.test(url.pathname)))return;
    ev.respondWith((async()=>{
      let token='';
      try{token=(await (await (await caches.open(cache)).match(slot))?.text())||'';}catch{}
      if(!token)return fetch(ev.request);
      const headers=new Headers(ev.request.headers);
      headers.set('x-workshop-preview-owner',token);
      return fetch(new Request(ev.request,{headers,redirect:'manual'}));
    })());
  });`;
  let enabled=true, controlState='starting';
  const retire=lane=>{if(!lane)return;lane.retire=true;if(!lane.requests.size)void lane.thread.terminate();};
  let seq=0;

  function launch(){
    return new Promise((ok,fail)=>{
      const thread=new Worker(new URL(import.meta.url),{workerData:{origin,entry,personalReference:port===4200}});
      const lane={thread,requests:new Map(),retire:false,failed:false,signature:null,revision:null};
      lanes.add(lane);
      const deadline=setTimeout(()=>error(Error('Fresh bundle did not become ready.')),20000);
      let ready=false;
      function error(err){
        if(lane.failed)return;
        lane.failed=true;
        clearTimeout(deadline);
        if(!ready)fail(err);
        for(const {reject,timer} of lane.requests.values()){clearTimeout(timer);reject(err);}
        lane.requests.clear();
        void thread.terminate();
      }
      thread.once('error',error);
      thread.once('exit',()=>{lanes.delete(lane);if(!lane.retire)error(Error('Preview renderer exited.'));});
      thread.on('message',r=>{
        if(r.ready&&!ready&&!lane.failed){ready=true;clearTimeout(deadline);ok(lane);return;}
        const waiter=lane.requests.get(r.id);if(!waiter)return;
        lane.requests.delete(r.id);clearTimeout(waiter.timer);waiter.resolve(r);
        if(lane.retire&&!lane.requests.size)void thread.terminate();
      });
    });
  }
  async function activate(){
    const signature=await stats();
    if(active?.signature===signature&&!active.failed)return;
    const candidate=await launch();
    const currentSignature=await stats().catch(()=>null);
    if(signature!==currentSignature||stopping||!enabled){
      candidate.retire=true;void candidate.thread.terminate();
      if(!stopping&&enabled)schedule();
      return;
    }
    candidate.signature=signature;candidate.revision=++revision;
    const previous=active; active=candidate;controlState='online';
    retire(previous);
    console.log('Offline preview loaded revision '+revision);
  }
  function build(){
    return new Promise((done,fail)=>{
      const child=spawn(process.execPath,['worker/build.mjs'],{cwd:project,stdio:'inherit',windowsHide:true});
      child.once('error',fail);
      child.once('exit',code=>code===0?done():fail(Error('Build returned '+code)));
    });
  }
  function schedule(needsBuild=false){
    pendingBuild=pendingBuild||needsBuild;
    pendingReload=true;
    if(processing||stopping||!enabled)return;
    clearTimeout(scheduleTimer);
    scheduleTimer=setTimeout(async()=>{
      processing=true;
      const rebuild=pendingBuild;pendingBuild=false;pendingReload=false;
      try{
        if(rebuild){lastBuild='building';await build();}
        await activate();lastBuild='ready';
      }catch(error){lastBuild='failed';if(!active)controlState='offline';console.error('Keeping the last good bundle: '+error.message);}
      finally{
        processing=false;
        if(enabled&&(pendingBuild||pendingReload))schedule();
      }
    },350);
  }
  function load(path,lane,owner=false,body,graphHandoff=false){
    return new Promise((resolve,reject)=>{
      if(lane.failed){reject(Error('Preview renderer is unavailable.'));return;}
      const id=++seq;
      const timer=setTimeout(()=>{
        lane.requests.delete(id);
        reject(Error('The route took too long.'));
        if(lane.retire&&!lane.requests.size)void lane.thread.terminate();
      },15000);
      lane.requests.set(id,{resolve,reject,timer});
      try{lane.thread.postMessage({id,path,owner,body,graphHandoff});}
      catch(error){clearTimeout(timer);lane.requests.delete(id);reject(error);}
    });
  }

  try{await activate();}catch(error){lastBuild='failed';controlState='offline';console.error('Preview needs recovery: '+error.message);}
  watchers.push(watch(dirname(entry),(_event,file)=>{if(!file||String(file).toLowerCase()==='index.js'){if(!processing)schedule();}}));
  if(args.includes('--watch-source'))watchers.push(watch(resolve(project,'worker'),{recursive:true},()=>schedule(true)));
  // This route is on the exact loopback-only Personal Preview, never the public Worker.
  const reviewZip=port===4200?await import(pathToFileURL(resolve(project,'scripts/workbench-review-zip-local.mjs')).href)
    .then(mod=>mod.makeWorkbenchReviewZipHandler(async()=>{
      const lane=active;
      if(!lane)return null;
      const reply=await load('/_offline/wotv-record-workbench/data',lane,true);
      if(reply.status!==200||lane!==active)return null;
      const model=JSON.parse(Buffer.from(reply.bytes).toString('utf8'));
      return {revision:model.revision,files:model.files};
    })).catch(()=>null):null;
  const server=createServer(async(req,res)=>{
    const headers={'cache-control':'no-store'};
    headers['x-content-type-options']='nosniff';
    const host=new URL(origin).host;
    if(req.headers.host!==host||req.socket.remoteAddress!=='127.0.0.1'){res.writeHead(403,headers).end('Local Workshop only.');return;}
    let path;
    try{
      if(!req.url?.startsWith('/')||req.url.startsWith('//'))throw Error();
      path=new URL(req.url,origin);
      if(path.origin!==origin)throw Error();
    }catch{res.writeHead(400,headers).end('Invalid local path.');return;}
    const baseHeaders={...headers,'referrer-policy':'same-origin','content-security-policy':"default-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'"};
    if(path.pathname.startsWith('/_offline/reference/')){
      const site=req.headers['sec-fetch-site'];
      const allowed=port===4200&&(!req.headers.origin||req.headers.origin===origin)&&
        (!site||site==='none'||site==='same-origin');
      if(!allowed){res.writeHead(403,baseHeaders).end('Local reference only.');return;}
      if(req.method!=='GET'){res.writeHead(405,baseHeaders).end('Read only.');return;}
      const endpoints=new Map([['catalog.json','application/json'],['report.js','application/javascript'],
        ['report.css','text/css'],['method.txt','text/plain'],['roster.csv','text/csv'],['offense.csv','text/csv'],['defense.csv','text/csv']]);
      const filename=path.pathname.slice('/_offline/reference/'.length),type=endpoints.get(filename);
      if(!type){res.writeHead(404,baseHeaders).end();return;}
      const data=await readFile(new URL('./.openai/local-reference-pen/'+filename,import.meta.url)).catch(()=>null);
      if(!data){res.writeHead(404,baseHeaders).end('Local reference snapshot missing.');return;}
      res.writeHead(200,{...baseHeaders,'content-type':type+'; charset=utf-8',
        'cross-origin-resource-policy':'same-origin','x-robots-tag':'noindex, nofollow'}).end(data);return;
    }
    if(path.pathname.startsWith('/_offline/wbel/')||path.pathname==='/_offline/wbel-worker.js'){
      if(!secretPattern.test(ownerKey)){res.writeHead(404,baseHeaders).end('Not available.');return;}
      if(path.pathname==='/_offline/wbel/activate'){
        if(req.method!=='POST'||req.headers.origin!==origin||
          (req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')||
          req.headers['transfer-encoding']||(req.headers['content-length']&&req.headers['content-length']!=='0')){
          res.writeHead(403,baseHeaders).end('Local pairing only.');return;
        }
        const path=resolve(ownerDir,'pair.json');
        const pending=await readFile(path,'utf8').then(x=>JSON.parse(x)).catch(()=>null);
        if(!pending||!Number.isSafeInteger(pending.expires)||pending.expires<Date.now()||
          !validSecret(req.headers['x-workshop-pair'],pending.ticket)||!await unlink(path).then(()=>true).catch(()=>false)){
          res.writeHead(403,baseHeaders).end('Pairing unavailable.');return;
        }
        res.writeHead(200,{...baseHeaders,'content-type':'text/plain; charset=utf-8'}).end(ownerKey);return;
      }
      if(req.method!=='GET'){res.writeHead(405,baseHeaders).end();return;}
      if(path.pathname==='/_offline/wbel/pair'){
        res.writeHead(200,{...baseHeaders,'content-type':'text/html; charset=utf-8'}).end(
          '<!doctype html><html lang="en"><meta charset="utf-8"><title>Enable local WBEL</title><h1>Enable local WBEL</h1><p id="status" role="status">Setting up private access for this browser…</p><script src="/_offline/wbel/pair.js" defer></script></html>');return;
      }
      const sw=path.pathname==='/_offline/wbel-worker.js';
      if(!sw&&path.pathname!=='/_offline/wbel/pair.js'){res.writeHead(404,baseHeaders).end();return;}
      res.writeHead(200,{...baseHeaders,'content-type':'application/javascript; charset=utf-8',...(sw?{'service-worker-allowed':'/'}:{})}).end(sw?ownerWorker:pairScript);return;
    }
    if(path.pathname.startsWith('/_offline/control/')){
      if(req.method!=='POST'){res.writeHead(405,{...headers,allow:'POST'}).end();return;}
      const got=req.headers['x-workshop-control'];
      if(req.headers.origin!==origin||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')||
        typeof got!=='string'||!/^[a-f0-9]{64}$/.test(got)||!timingSafeEqual(Buffer.from(got),Buffer.from(controlToken))||
        req.headers['transfer-encoding']||(req.headers['content-length']&&req.headers['content-length']!=='0')){
        res.writeHead(403,{...headers,connection:'close'}).end('Local controls require this Workshop page.');return;
      }
      const verb=path.pathname.slice('/_offline/control/'.length);
      if(verb==='stop'){
        enabled=false; controlState='offline'; clearTimeout(scheduleTimer); retire(active); active=null;
      }else if(verb==='start'){
        if(!active){enabled=true;controlState='starting';schedule(lastBuild==='failed');}
      }else if(verb==='deploy'){
        if(controlState!=='online'||processing){res.writeHead(409,headers).end('The wiki is not ready to rebuild.');return;}
        schedule(true);
      }else{res.writeHead(404,headers).end();return;}
      res.writeHead(202,{...headers,'content-type':'application/json'}).end(JSON.stringify({state:controlState}));return;
    }
    if(path.pathname==='/_offline/wotv-record-workbench/review-zip'){
      if(!reviewZip){
        return res.writeHead(port===4200?503:404,{...baseHeaders,'content-type':'application/json; charset=utf-8'}).end(JSON.stringify({error:'Local Workbench ZIP validation is unavailable.'}));
      }
      return await reviewZip(req,res);
    }
    if(port===4200&&req.method==='POST'&&req.url==='/unit-builder/import'){
      const reply=(status,message)=>res.writeHead(status,{...baseHeaders,'content-type':'application/json; charset=utf-8',connection:'close'})
        .end(JSON.stringify({error:message}));
      if(req.headers.origin!==origin||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'))
        return reply(403,'Open the import preview from this local Workshop.');
      if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type']||''))
        return reply(415,'Choose or paste a Workshop JSON export.');
      const graphHandoff=req.headers['x-workbench-record-graph']==='1';
      const maxBytes=graphHandoff?2*1024*1024:32768,rawLength=req.headers['content-length'];
      const tooLarge=graphHandoff?'This private TEST graph exceeds the local transfer limit.':'This party file is too large (32 KB max).';
      if(req.headers['transfer-encoding']||typeof rawLength!=='string'||!/^\d+$/.test(rawLength))
        return reply(411,'A bounded JSON request is required.');
      const expected=Number(rawLength);
      if(!Number.isSafeInteger(expected)||expected>maxBytes)return reply(413,tooLarge);
      const lane=active;
      if(!lane)return reply(503,'Start the local Workshop before importing.');
      try{
        req.setTimeout(5000,()=>req.destroy());
        const chunks=[];let bytes=0;
        for await(const chunk of req){
          bytes+=chunk.length;
          if(bytes>expected||bytes>maxBytes)return reply(413,tooLarge);
          chunks.push(chunk);
        }
        if(bytes!==expected)return reply(400,'The party file is incomplete.');
        const result=await load('/unit-builder/import',lane,false,Buffer.concat(chunks,bytes),graphHandoff);
        const type=new Map(result.headers).get('content-type');
        if(!type?.startsWith('application/json'))return reply(502,'Could not validate this build.');
        return res.writeHead(result.status,{...baseHeaders,'content-type':type,'x-workshop-local-revision':String(lane.revision)}).end(result.bytes);
      }catch{
        if(!res.headersSent&&!res.destroyed)return reply(503,'Could not validate this build. Try again.');
        return;
      }
    }
    if(req.method!=='GET'){res.writeHead(405,{...headers,allow:'GET'}).end('This offline preview is read-only.');return;}
    if(path.pathname==='/_offline/status'){
      res.writeHead(200,{...baseHeaders,'content-type':'application/json; charset=utf-8'});
      res.end(JSON.stringify({state:controlState,revision:active?.revision??revision,build:lastBuild,updatesAvailable:pendingBuild||pendingReload||processing||lastBuild==='failed',sourceWatching:args.includes('--watch-source'),token:controlToken}));
      return;
    }
    if(path.pathname==='/_offline/panel.js'||path.pathname==='/_offline/panel.css'){
      const script=path.pathname.endsWith('.js');
      res.writeHead(200,{...baseHeaders,'content-type':script?'application/javascript; charset=utf-8':'text/css; charset=utf-8'}).end(script?LOCAL_JS:LOCAL_CSS);return;
    }
    if(path.pathname==='/_offline/launcher.cmd'){
      res.writeHead(200,{...baseHeaders,'content-type':'application/octet-stream','content-disposition':'attachment; filename="Start Workshop 4200.cmd"'}).end(await readFile(new URL('./Start Workshop 4200.cmd',import.meta.url)));return;
    }
    if(!active){
      if(path.pathname.startsWith('/api/')||/\.[a-z0-9]+$/i.test(path.pathname)){res.writeHead(503,headers).end('The wiki is offline.');return;}
      res.writeHead(503,{...baseHeaders,'content-type':'text/html; charset=utf-8','retry-after':'5'}).end(RECOVERY);return;
    }
    try{
      const current=active;
      // 4200 is the owner's loopback-only copy, not a distributable build.
      // Allow user-visible top-level navigation, including a link from another site.
      // Cross-origin fetches, iframes, other ports and writes do not gain this role.
      const browserSite=req.headers['sec-fetch-site'];
      const documentNavigation=req.headers['sec-fetch-mode']==='navigate'&&req.headers['sec-fetch-dest']==='document';
      const owner=port===4200&&(!req.headers.origin||req.headers.origin===origin)&&
        (!browserSite||browserSite==='none'||browserSite==='same-origin'||documentNavigation);
      const r=await load(path.pathname+path.search,current,owner);
      const outgoing=Object.fromEntries(r.headers);
      for(const key of ['etag','last-modified','content-length','cache-control'])delete outgoing[key];
      let out=r.bytes;
      if(r.status===200&&outgoing['content-type']?.startsWith('text/html')&&!outgoing['content-encoding']){
        const html=Buffer.from(out).toString('utf8');
        const begin=html.indexOf('id="workshop-sidebar"');
        const anchor=begin<0?-1:html.indexOf('</aside>',begin);
        if(anchor>=0&&html.includes('</head>'))out=html.slice(0,anchor).concat(CARD,html.slice(anchor)).replace('</head>',ASSETS+'</head>');
      }
      res.writeHead(r.status,{...outgoing,...headers,'x-workshop-local-revision':String(current.revision)}).end(out);
    }catch{res.writeHead(503,headers).end('The offline preview is temporarily unavailable.');}
  });
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{
    stopping=true;clearTimeout(scheduleTimer);for(const w of watchers)w.close();
    server.close(()=>{for(const lane of lanes){lane.retire=true;void lane.thread.terminate();}});
  });
  server.listen(port,'127.0.0.1',()=>console.log('Local Workshop review: '+origin));
}
