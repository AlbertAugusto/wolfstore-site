'use strict';
const API_BASE='https://n8n-wolfstore-api.sulcxk.easypanel.host';

// Contador anonimo (so numeros agregados, sem cookie nem identificador): produto visto / adicionado ao carrinho.
function wolfTrack(productId,event){
  try{
    if(navigator.webdriver||!productId)return;
    if(event==='view'){const key='wt_'+productId;if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,'1');}
    fetch(API_BASE+'/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({productId,event}),keepalive:true}).catch(()=>{});
  }catch(e){}
}
