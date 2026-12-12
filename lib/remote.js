'use strict';
const {randomBytes, randomInt}=require('node:crypto');
const QRCode=require('qrcode');

// A phone operates the signed-in display. It never receives a host login
// token, a player identity, speaker commands or the underlying game state.
module.exports=function remoteHub(phoneUrl){
  let display, phone, pin, expires=0, resume, attempts=0;
  const send=(ws,m)=>{if(ws?.readyState===1)ws.send(JSON.stringify(m));};
  function release(){
    pin=resume=null;
    send(phone,{t:'unpaired'});
    phone=null;
    send(display,{t:'phoneStatus',paired:false});
  }
  function attach(ws){
    if(display && display!==ws)release();
    display=ws;
    ws.once('close',()=>{
      if(display!==ws)return;
      display=null;release();
    });
  }
  async function fromScreen(ws,m){
    if(ws!==display)return;
    if(m.t==='pairPhone'){
      if(resume)return send(display,{t:'phoneStatus',paired:true});
      const code=pin=String(randomInt(100000,1000000));
      attempts=0;expires=Date.now()+120000;
      const url=phoneUrl();
      const qr=await QRCode.toString(url+'#'+code,{type:'svg',margin:2});
      if(display===ws && pin===code)send(display,{t:'phoneCode',code,url,qr});
    }
    if(m.t==='unpairPhone')release();
    if(m.t==='cancelPhone')pin=null;
    if(m.t==='phoneState')send(phone,m);
  }
  function connect(ws,setup){
    send(ws,{t:'prompt'});
    ws.on('message',raw=>{
      let m;try{m=JSON.parse(raw);}catch{return;}
      if(!m || typeof m!=='object')return;
      if(m.t==='pair'){
        if(!display)return send(ws,{t:'prompt',error:'Open the host screen on the display and choose Phone remote.'});
        const restored=resume && m.token===resume;
        if(!restored){
          if(resume)return send(ws,{t:'prompt',error:'A phone is already paired. Disconnect it on the display first.'});
          if(!pin || Date.now()>expires || attempts>=5)return send(ws,{t:'prompt',error:'Choose Phone remote on the display for a fresh code.'});
          if(m.code!==pin){attempts++;return send(ws,{t:'prompt',error:'Incorrect code. Check the six digits on the display.'});}
        }
        if(phone && phone!==ws)send(phone,{t:'unpaired'});
        phone=ws;pin=null;
        resume=randomBytes(32).toString('hex');
        send(ws,{t:'paired',token:resume});
        send(display,{t:'phoneStatus',paired:true});
        return;
      }
      if(phone!==ws)return;
      if(setup && m.t==='phoneAction' && ['getSetup','saveSetup'].includes(m.action?.t))return setup(ws,m.action);
      if(m.t==='unpair')release();
      if(m.t==='phoneAction' && m.action && typeof m.action==='object')send(display,m);
    });
    ws.once('close',()=>{if(ws===phone)phone=null;});
  }
  return {attach,connect,fromScreen};
};

// Lets a running party from before remote support finish without a restart.
// Only accepts the local display and phones served by that party's origin.
if(require.main===module){
  const {WebSocketServer}=require('ws');
  const os=require('node:os');
  const port=Number(process.env.PORT||3212);
  const ip=Object.values(os.networkInterfaces()).flat().find(i=>i.family==='IPv4'&&!i.internal&&/^(192\.168\.|10\.)/.test(i.address))?.address;
  const hub=module.exports(()=>`http://${ip||'localhost'}:${port}/remote.html`);
  const wss=new WebSocketServer({port:port+1,path:'/ws',maxPayload:128*1024});
  wss.on('listening',()=>console.log('Remote for active party',port,'listening on',port+1));
  wss.on('connection',(ws,req)=>{
    const url=new URL(req.url,'http://localhost');
    const host=req.headers.host.split(':')[0];
    if(!['localhost','127.0.0.1',...Object.values(os.networkInterfaces()).flat().map(i=>i.address)].includes(host)
      || req.headers.origin!=='http://'+host+':'+port)return ws.close(1008);
    const role=url.searchParams.get('role');
    if(role==='remote')return hub.connect(ws);
    if(role!=='display'||!['localhost','127.0.0.1'].includes(host)||
       !['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress))return ws.close(1008);
    hub.attach(ws);
    ws.on('message',raw=>{
      let m;try{m=JSON.parse(raw);}catch{return;}
      if(m?.t)hub.fromScreen(ws,m);
    });
  });
}
