'use strict';

// Store only selected product options and quantity; prices always come from catalog.json.
window.WolfCart = (() => {
  const STORAGE_KEY='wolf.cart', ITEM_LIMIT=20, LINE_LIMIT=5;
  const feature=(node,name)=>{node.dataset.feature=name;return node;};
  let discountCode='',discountInput,config,catalog,language,t,el,localImage,headerButton,items=[],products=new Map(),drawer,overlay,linesNode,subtotalNode,counterNode,checkoutButton,errorNode;
  const salesEnabled=()=>config?.salesEnabled===true;
  const canSellProduct=product=>salesEnabled()&&product?.example!==true;
  const giftOptions=()=>config.gifts.enabled?config.gifts.options.filter(option=>option.active===true):[];
  const productNeedsGift=product=>!!(config.gifts.enabled&&product?.gift===true);
  function validSize(product,size){return typeof size==='string'&&product.sizes.includes(size);}
  function normalize(source){
    if(!Array.isArray(source))return [];
    const cleaned=[];
    for(const candidate of source){
      if(!candidate||typeof candidate!=='object'||typeof candidate.id!=='string')continue;
      const product=products.get(candidate.id);
      if(!product||product.active!==true||product.example===true||!validSize(product,candidate.size))continue;
      let qty=Number.isInteger(candidate.qty)?candidate.qty:1;qty=Math.max(1,Math.min(LINE_LIMIT,qty));
      let gift=productNeedsGift(product)?candidate.gift:null;
      if(productNeedsGift(product)&&!giftOptions().some(option=>option.id===gift))gift=null;
      if(!productNeedsGift(product))gift=null;
      const key=identity(candidate.id,candidate.size,gift),existing=cleaned.find(item=>identity(item.id,item.size,item.gift)===key);
      if(existing)existing.qty=Math.min(LINE_LIMIT,existing.qty+qty);
      else if(cleaned.length<ITEM_LIMIT)cleaned.push({id:candidate.id,size:candidate.size,gift,qty});
    }
    let units=0;return cleaned.filter(item=>{if(units>=ITEM_LIMIT)return false;item.qty=Math.min(item.qty,ITEM_LIMIT-units);units+=item.qty;return true;});
  }
  const identity=(id,size,gift)=>JSON.stringify([id,size,gift]);
  function persist(){items=normalize(items);try{localStorage.setItem(STORAGE_KEY,JSON.stringify(items));}catch{/* Keep the current cart usable when storage is unavailable. */}document.dispatchEvent(new CustomEvent('wolf:cart-change',{detail:{count:items.reduce((sum,item)=>sum+item.qty,0)}}));render();}
  function read(){try{items=normalize(JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]'));}catch{items=[];}try{localStorage.setItem(STORAGE_KEY,JSON.stringify(items));}catch{/* Storage can be disabled. */}}
  const subtotal=()=>items.reduce((sum,item)=>sum+(products.get(item.id)?.price||0)*item.qty,0);
  const formatPrice=value=>new Intl.NumberFormat(language,{style:'currency',currency:config.currency}).format(value);
  const giftLabel=id=>{const option=giftOptions().find(item=>item.id===id);return option?t(option.labelKey||option.id):'';};
  function setError(message){if(errorNode)errorNode.textContent=message;}
  function updateCounter(){if(counterNode)counterNode.textContent=String(items.reduce((sum,item)=>sum+item.qty,0));}
  function createDrawer(){
    overlay=el('button','cart-overlay');overlay.type='button';overlay.hidden=true;overlay.setAttribute('aria-label',t('close'));overlay.addEventListener('click',close);
    drawer=el('aside','cart-drawer');drawer.id='cart-drawer';drawer.setAttribute('aria-label',t('cart'));drawer.setAttribute('aria-modal','true');drawer.setAttribute('role','dialog');drawer.hidden=true;
    const head=el('div','cart-drawer-head');head.append(el('h2','',t('cart')));const closeButton=el('button','cart-close','×');closeButton.type='button';closeButton.setAttribute('aria-label',t('close'));closeButton.addEventListener('click',close);head.append(closeButton);
    linesNode=el('div','cart-lines');const summary=el('div','cart-summary');
    summary.append(el('p','cart-subtotal-label',t('subtotal')));subtotalNode=el('strong','cart-subtotal');summary.append(subtotalNode);
    summary.append(feature(el('p','cart-free-shipping',t('free')),'free-shipping'));
    if(window.WolfStore.isBR)summary.append(el('p','muted',t('importNotice')));
    errorNode=el('p','cart-error');errorNode.setAttribute('role','alert');summary.append(errorNode);
    const codeBox=el('details','cart-code');codeBox.append(el('summary','',t('discountHave')));discountInput=el('input');discountInput.type='text';discountInput.maxLength=40;discountInput.autocomplete='off';discountInput.placeholder=t('discountPlaceholder');discountInput.setAttribute('aria-label',t('discountPlaceholder'));try{discountCode=sessionStorage.getItem('wolf.discount')||'';}catch{}discountInput.value=discountCode;if(discountCode)codeBox.open=true;discountInput.addEventListener('input',()=>{discountCode=discountInput.value.trim();try{sessionStorage.setItem('wolf.discount',discountCode);}catch{}});codeBox.append(discountInput,el('p','cart-code-note muted',t('discountNote')));summary.append(codeBox);
    checkoutButton=el('button','primary wide',t('checkout'));checkoutButton.type='button';checkoutButton.addEventListener('click',checkout);summary.append(checkoutButton);
    const keepShopping=el('button','secondary wide continue-shopping',t('continueShopping'));keepShopping.type='button';keepShopping.addEventListener('click',close);summary.append(keepShopping,el('p','cart-keep-note muted',t('cartKeepNote')));
    drawer.append(head,linesNode,summary);document.body.append(overlay,drawer);
    drawer.addEventListener('keydown',event=>{if(event.key==='Escape')close();if(event.key==='Tab'){const focusable=[...drawer.querySelectorAll('button:not(:disabled),select:not(:disabled),a[href]')];if(!focusable.length)return;if(event.shiftKey&&document.activeElement===focusable[0]){event.preventDefault();focusable.at(-1).focus();}else if(!event.shiftKey&&document.activeElement===focusable.at(-1)){event.preventDefault();focusable[0].focus();}}});
  }
  function open(){if(!drawer)return;drawer.hidden=false;overlay.hidden=false;headerButton?.setAttribute('aria-expanded','true');document.body.classList.add('cart-open');drawer.querySelector('.cart-close')?.focus();}
  function close(){if(!drawer)return;drawer.hidden=true;overlay.hidden=true;headerButton?.setAttribute('aria-expanded','false');document.body.classList.remove('cart-open');document.querySelector('.cart-link')?.focus();}
  function row(item,index){
    const product=products.get(item.id),line=el('article','cart-line');
    const imagePath=product.images.map(localImage).find(Boolean);
    if(imagePath){const image=el('img','cart-line-image');image.src=imagePath;image.alt=typeof product.name==='string'?product.name:(product.name[language]||product.name.pl);line.append(image);}
    const detail=el('div','cart-line-detail');const productName=typeof product.name==='string'?product.name:(product.name[language]||product.name.pl);detail.append(el('h3','cart-line-name',productName),el('p','muted',`${t('size')}: ${item.size}`));
    if(productNeedsGift(product)){
      if(item.gift)detail.append(el('p','cart-gift-label',`${t('giftPrefix')}: ${giftLabel(item.gift)}`));
      const select=el('select','cart-gift-select');select.setAttribute('aria-label',`${t('giftTitle')}: ${productName}`);const placeholder=el('option','',t('chooseGift'));placeholder.value='';select.append(placeholder);
      giftOptions().forEach(option=>{const optionNode=el('option','',t(option.labelKey||option.id));optionNode.value=option.id;select.append(optionNode);});select.value=item.gift||'';
      select.addEventListener('change',()=>{items[index].gift=select.value||null;persist();});detail.append(select);
    }
    const controls=el('div','cart-line-controls');const quantity=el('label','sr-only',t('quantity'));const qty=el('input','cart-quantity');qty.type='number';qty.min='1';qty.max=String(LINE_LIMIT);qty.step='1';qty.value=String(item.qty);qty.setAttribute('aria-label',t('quantity'));qty.addEventListener('change',()=>changeQuantity(index,qty.value));quantity.htmlFor=`cart-qty-${index}`;qty.id=`cart-qty-${index}`;
    const remove=el('button','cart-remove',t('remove'));remove.type='button';remove.addEventListener('click',()=>removeItem(index));controls.append(quantity,qty,remove);detail.append(controls,el('strong','cart-line-price',formatPrice(product.price*item.qty)));line.append(detail);return line;
  }
  function render(){
    if(!drawer)return;updateCounter();linesNode.replaceChildren();items.forEach((item,index)=>linesNode.append(row(item,index)));
    if(!items.length)linesNode.append(el('p','empty-state',t('cartEmpty')));
    subtotalNode.textContent=formatPrice(subtotal());
    const blocked=items.some(item=>!canSellProduct(products.get(item.id))||(productNeedsGift(products.get(item.id))&&!giftOptions().some(option=>option.id===item.gift)));
    checkoutButton.disabled=!salesEnabled()||!items.length||blocked||checkoutButton.dataset.loading==='true';
    if(!salesEnabled())setError(t('salesUnavailable'));
    if(document.body.dataset.page==='cart')renderCartPage();
  }
  function renderCartPage(){
    const host=document.getElementById('cart-page-items');if(!host)return;host.replaceChildren();
    if(!items.length)host.append(el('p','empty-state',t('cartEmpty')));else items.forEach((item,index)=>host.append(row(item,index)));
    const value=document.getElementById('cart-page-subtotal');if(value)value.textContent=formatPrice(subtotal());
    const free=document.getElementById('cart-page-free');if(free)free.textContent=t('free');
    const notice=document.getElementById('cart-page-sales-status');if(notice)notice.textContent=salesEnabled()?'':t('salesUnavailable');
    const button=document.getElementById('cart-page-checkout');if(button){button.disabled=!salesEnabled()||!items.length||items.some(item=>!canSellProduct(products.get(item.id))||(productNeedsGift(products.get(item.id))&&!giftOptions().some(option=>option.id===item.gift)));}
  }
  function add(id,size,gift){
    if(!salesEnabled()){setError(t('salesUnavailable'));open();return false;}
    const product=products.get(id);if(product?.example===true){setError(t('exampleNotice'));open();return false;}if(!product||!product.active||!validSize(product,size)){setError(t('selectSizeError'));open();return false;}
    if(productNeedsGift(product)&&!giftOptions().some(option=>option.id===gift)){setError(t('selectGiftError'));open();return false;}
    const key=identity(id,size,productNeedsGift(product)?gift:null),existing=items.find(item=>identity(item.id,item.size,item.gift)===key);
    if(existing){if(existing.qty>=LINE_LIMIT||items.reduce((sum,item)=>sum+item.qty,0)>=ITEM_LIMIT){setError(t('cartLimitError'));open();return false;}existing.qty++;}
    else {if(items.length>=ITEM_LIMIT||items.reduce((sum,item)=>sum+item.qty,0)>=ITEM_LIMIT){setError(t('cartLimitError'));open();return false;}items.push({id,size,gift:productNeedsGift(product)?gift:null,qty:1});}
    setError('');persist();open();if(typeof wolfTrack==='function')wolfTrack(id,'add_to_cart');return true;
  }
  function changeQuantity(index,value){const qty=Number(value);if(!Number.isInteger(qty)||qty<1||qty>LINE_LIMIT)return render();const others=items.reduce((sum,item,i)=>sum+(i===index?0:item.qty),0);items[index].qty=Math.min(qty,ITEM_LIMIT-others);persist();}
  function removeItem(index){items.splice(index,1);persist();}
  async function checkout(){
    if(!salesEnabled()){setError(t('salesUnavailable'));return;}
    if(items.some(item=>!canSellProduct(products.get(item.id)))){setError(t('exampleNotice'));return;}
    if(!items.length||checkoutButton.disabled)return;
    if(typeof wolfTrack==='function')items.forEach(item=>wolfTrack(item.id,'checkout_start'));checkoutButton.dataset.loading='true';checkoutButton.textContent=t('checkoutLoading');checkoutButton.disabled=true;setError('');
    try{
      if(config.api.checkoutUrl.includes('['))throw new Error('checkout-config');const endpoint=new URL(config.api.checkoutUrl);
      if(!['https:','http:'].includes(endpoint.protocol)||endpoint.hostname.includes('['))throw new Error('checkout-config');
      const response=await fetch(endpoint.href,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:items.map(({id,size,qty,gift})=>({id,size,qty,gift})),locale:language,source:(typeof wolfSource==='function'?wolfSource():'direto'),...(discountCode?{discountCode}:{})}),signal:AbortSignal.timeout(20000)});
      if(!response.ok){let failure=null;try{failure=await response.json();}catch{}throw new Error(failure?.error==='invalid_code'?'invalid-code':'checkout-failed');}const data=await response.json();
      if(typeof data.url!=='string')throw new Error('checkout-failed');const target=new URL(data.url,endpoint);
      if(target.protocol!=='https:')throw new Error('checkout-failed');location.assign(target.href);
    }catch(error){setError(error.name==='TimeoutError'?t('checkoutTimeout'):error.message==='checkout-config'?t('checkoutConfigError'):error.message==='invalid-code'?t('discountInvalid'):t('checkoutError'));checkoutButton.dataset.loading='false';checkoutButton.textContent=t('checkout');checkoutButton.disabled=!salesEnabled()||!items.length||items.some(item=>!canSellProduct(products.get(item.id))||(productNeedsGift(products.get(item.id))&&!giftOptions().some(option=>option.id===item.gift)));}
  }
  function attachHeader(button){headerButton=button;button.addEventListener('click',event=>{event.preventDefault();setError('');open();});counterNode=button.querySelector('.cart-count');button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls','cart-drawer');button.setAttribute('aria-expanded','false');}
  function init(options){({config,catalog,language,t,el,localImage}=options);products=new Map(catalog.products.map(product=>[product.id,product]));read();createDrawer();window.addEventListener('storage',event=>{if(event.key===STORAGE_KEY){read();render();}});render();}
  function setLanguage(value,translate){language=value;t=translate;if(drawer){drawer.querySelector('.cart-drawer-head h2').textContent=t('cart');drawer.querySelector('.cart-close').setAttribute('aria-label',t('close'));const ks=drawer.querySelector('.continue-shopping');if(ks)ks.textContent=t('continueShopping');const kn=drawer.querySelector('.cart-keep-note');if(kn)kn.textContent=t('cartKeepNote');overlay.setAttribute('aria-label',t('close'));checkoutButton.textContent=t('checkout');const label=drawer.querySelector('.cart-subtotal-label'),shipping=drawer.querySelector('.cart-free-shipping');if(label)label.textContent=t('subtotal');if(shipping)shipping.textContent=t('free');}render();}
  function clear(){items=[];persist();render();}
  return {init,attachHeader,setLanguage,add,open,close,render,checkout,clear};
})();

