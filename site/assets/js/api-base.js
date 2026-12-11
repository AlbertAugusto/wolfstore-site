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

// Origem da visita (utm_source ou site de referencia), guardada so durante a sessao do navegador.
function wolfSource(){
  try{
    let src=sessionStorage.getItem('wt_src');
    if(src)return src;
    const q=new URLSearchParams(location.search).get('utm_source');
    if(q)src=q;
    else if(document.referrer){try{const h=new URL(document.referrer).hostname.replace(/^www\./,'');src=h===location.hostname.replace(/^www\./,'')?'direto':h;}catch(e){}}
    src=(src||'direto').toLowerCase().replace(/[^a-z0-9._-]/g,'').slice(0,40)||'direto';
    sessionStorage.setItem('wt_src',src);
    if(!navigator.webdriver)fetch(API_BASE+'/api/track-visit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({source:src}),keepalive:true}).catch(()=>{});
    return src;
  }catch(e){return 'direto';}
}
wolfSource();
