import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {watch} from 'node:fs';
import {realpath,stat} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';

const DB={
  prepare(){return {bind(){return this},async first(){return null},async all(){return {results:[]}}}},
  async batch(rows){return rows.map(()=>({results:[]}))}
};

if(!isMainThread){
  const {origin,entry}=workerData;
  const runtime=(await import(pathToFileURL(entry).href)).default;
  const perform=path=>runtime.fetch(new Request(new URL(path,origin)),{DB});
  const probe=await perform('/');
  if(probe.status!==200||!probe.headers.get('content-type')?.includes('text/html'))
    throw Error('Fresh bundle did not serve its home page.');
  // Finish consuming the smoke response so readiness means the page rendered.
  await probe.arrayBuffer();
  parentPort.on('message',async ({id,path})=>{
    try{
      const response=await perform(path);
      const bytes=new Uint8Array(await response.arrayBuffer());
      parentPort.postMessage({id,status:response.status,headers:[...response.headers],bytes},[bytes.buffer]);
    }catch{parentPort.postMessage({id,status:502,headers:[],bytes:new TextEncoder().encode('The offline preview could not render this route.')});}
  });
  parentPort.postMessage({ready:true});
}else{
  const args=process.argv.slice(2);
  const value=(flag,fallback)=>args.includes(flag)?args[args.indexOf(flag)+1]:fallback;
  const project=await realpath(resolve(value('--project','.sites-checkout')));
  const port=Number(value('--port','4174'));
  if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid local preview port.');
  const origin='http://127.0.0.1:'+port, entry=resolve(project,'dist/server/index.js');
  const stats=async()=>{const a=await stat(entry);return [a.size,a.mtimeMs].join(':')};
  let active=null,pendingBuild=false,pendingReload=false,processing=false,scheduleTimer=null,lastBuild='ready',revision=0,stopping=false;
  const watchers=[],lanes=new Set();
  let seq=0;

  function launch(){
    return new Promise((ok,fail)=>{
      const thread=new Worker(new URL(import.meta.url),{workerData:{origin,entry}});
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
    if(signature!==currentSignature||stopping){
      candidate.retire=true;void candidate.thread.terminate();
      if(!stopping)schedule();
      return;
    }
    candidate.signature=signature;candidate.revision=++revision;
    const previous=active; active=candidate;
    if(previous){previous.retire=true;if(!previous.requests.size)void previous.thread.terminate();}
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
    if(processing||stopping)return;
    clearTimeout(scheduleTimer);
    scheduleTimer=setTimeout(async()=>{
      processing=true;
      const rebuild=pendingBuild;pendingBuild=false;pendingReload=false;
      try{
        if(rebuild){lastBuild='building';await build();}
        await activate();lastBuild='ready';
      }catch(error){lastBuild='failed';console.error('Keeping the last good bundle: '+error.message);}
      finally{
        processing=false;
        if(pendingBuild||pendingReload)schedule();
      }
    },350);
  }
  function load(path,lane){
    return new Promise((resolve,reject)=>{
      if(lane.failed){reject(Error('Preview renderer is unavailable.'));return;}
      const id=++seq;
      const timer=setTimeout(()=>{
        lane.requests.delete(id);
        reject(Error('The route took too long.'));
        if(lane.retire&&!lane.requests.size)void lane.thread.terminate();
      },15000);
      lane.requests.set(id,{resolve,reject,timer});
      try{lane.thread.postMessage({id,path});}
      catch(error){clearTimeout(timer);lane.requests.delete(id);reject(error);}
    });
  }

  await activate();
  watchers.push(watch(dirname(entry),(_event,file)=>{if(!file||String(file).toLowerCase()==='index.js'){if(!processing)schedule();}}));
  if(args.includes('--watch-source'))watchers.push(watch(resolve(project,'worker'),{recursive:true},()=>schedule(true)));
  const server=createServer(async(req,res)=>{
    const headers={'cache-control':'no-store'};
    if(req.method!=='GET'){res.writeHead(405,{...headers,allow:'GET'}).end('This offline preview is read-only.');return;}
    if(!req.url?.startsWith('/')||req.url.startsWith('//')){res.writeHead(400,headers).end('Invalid local path.');return;}
    const path=new URL(req.url,origin);
    if(path.origin!==origin){res.writeHead(400,headers).end('Invalid local path.');return;}
    if(path.pathname==='/_offline/status'){
      res.writeHead(200,{...headers,'content-type':'application/json; charset=utf-8'});
      res.end(JSON.stringify({revision:active?.revision??0,build:lastBuild,sourceWatching:args.includes('--watch-source')}));
      return;
    }
    try{
      const current=active;
      const r=await load(path.pathname+path.search,current);
      const outgoing=Object.fromEntries(r.headers);
      for(const key of ['etag','last-modified','content-length','cache-control'])delete outgoing[key];
      res.writeHead(r.status,{...outgoing,...headers,'x-workshop-local-revision':String(current.revision)}).end(r.bytes);
    }catch{res.writeHead(503,headers).end('The offline preview is temporarily unavailable.');}
  });
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{
    stopping=true;clearTimeout(scheduleTimer);for(const w of watchers)w.close();
    server.close(()=>{for(const lane of lanes){lane.retire=true;void lane.thread.terminate();}});
  });
  server.listen(port,'127.0.0.1',()=>console.log('Local Workshop review: '+origin));
}