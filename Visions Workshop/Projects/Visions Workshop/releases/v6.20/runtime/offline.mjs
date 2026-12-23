import { createServer } from 'node:http';
import worker from './dist/server/index.js';

const value=process.argv[2] ?? '4174';
const port=Number(value);
if (!/^\d+$/.test(value) || !Number.isInteger(port) || port<0 || port>65535)
  throw new Error('Invalid local port.');
const host='127.0.0.1';
let origin;
const DB={
  prepare(){return {bind(){return this},async first(){return null},async all(){return {results:[]}}};},
  async batch(rows){return rows.map(()=>({results:[]}));}
};
const server=createServer(async (req,res)=>{
  if(req.method!=='GET'&&req.method!=='HEAD'){
    res.writeHead(405,{Allow:'GET, HEAD','Cache-Control':'no-store'}).end('Offline reference is read-only.');
    return;
  }
  try {
    if(!req.url?.startsWith('/') || req.url.startsWith('//')){
      res.writeHead(400).end(); return;
    }
    const response=await worker.fetch(new Request(origin+req.url,{method:'GET'}),{DB});
    const headers=new Headers(response.headers);
    headers.set('Cache-Control','no-store');
    headers.delete('set-cookie');
    res.writeHead(response.status,Object.fromEntries(headers));
    res.end(req.method==='HEAD'?undefined:Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500,{'Cache-Control':'no-store'}).end('Offline route could not be loaded.');
    else res.destroy();
  }
});
server.on('error',error=>{
  console.error(error.code==='EADDRINUSE'?'Port '+port+' is already in use. Stop that preview or run Start Offline.cmd with a different port.':error.message);
  process.exitCode=1;
});
server.listen(port,host,()=>{
  origin='http://'+host+':'+server.address().port;
  console.log('Visions Workshop Offline v6.20: '+origin+'/');
});
