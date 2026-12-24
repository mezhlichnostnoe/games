'use strict';
// A build includes one provider. Opening game/index.html directly is offline.
let provider=null;
function deadline(promise,limit=7000){
  let timer;
  return Promise.race([promise,new Promise((_,reject)=>{
    timer=setTimeout(()=>reject(Error('Platform timeout')),limit)
  })]).finally(()=>clearTimeout(timer))
}
function notifyPlatform(fn){
  try{Promise.resolve(fn()).catch(console.warn)}catch(error){console.warn(error)}
}
function track(event,value){
  notifyPlatform(()=>sdk?.goal?.(event,value))
}
// All providers expose asynchronous showAd(kind, grant). Only the provider
// knows which response is proof of completion. Closing is never proof.
// Optional store: catalog(), owns(id), buy(id) for durable products only.
// No store requests are made until a game explicitly offers a product.
