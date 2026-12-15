'use strict';
window.WolfCatalog = (() => {
  async function load() {const response=await fetch(API_BASE+'/api/catalog');if(!response.ok)throw new Error('Could not load catalog');return response.json();}
  // Selo de escassez ('Ostatnia para' + 'Ktoś może Cię ubiec') em todos os produtos. Decisão do dono da loja: mantido ligado.
  // Com false, o selo so aparece quando restam poucos tamanhos de verdade.
  const SCARCITY_ALL_PRODUCTS = true;
  function create({catalog,config,language,t,el,img,link,button,feature,formatCentimeters,sizesFor,localImage,onAdd,onBuy}) {
    const label=value=>typeof value==='string'?value:(value?.[language]||value?.pl||'');
    const activeProducts=()=>catalog.products.filter(product=>product.active===true);
    const price=product=>new Intl.NumberFormat(language,{style:'currency',currency:product.currency}).format(product.price);
    // Modo admin (so para o dono): abra qualquer pagina com ?admin=1 para ver o ID da planilha em cada produto; ?admin=0 desliga.
    const adminMode=(()=>{try{const q=new URLSearchParams(location.search).get('admin');if(q==='1')localStorage.setItem('wolf.admin','1');if(q==='0')localStorage.removeItem('wolf.admin');return localStorage.getItem('wolf.admin')==='1';}catch{return false;}})();
    const adminTag=product=>{const tag=el('button','admin-id',`${product.id} · ${product.images.length} foto(s)`);tag.type='button';tag.title='Copiar ID';tag.addEventListener('click',async event=>{event.preventDefault();event.stopPropagation();try{await navigator.clipboard.writeText(product.id);tag.textContent='ID copiado ✓';}catch{}});return tag;};

    const deliveryBox=()=>{
      const box=el('div','delivery-box');const locale=window.WolfStore.dateLocale(language);
      const fmt=date=>date.toLocaleDateString(locale,{weekday:'long',day:'numeric',month:'long'});
      const today=new Date();const ship=new Date(today);ship.setDate(ship.getDate()+1);while([0,6].includes(ship.getDay()))ship.setDate(ship.getDate()+1);
      const latest=new Date(today),days=Number(config.shipping.deliveryMaxDays||14);
      // BR: o prazo e contado em dias uteis (feriados nao sao considerados).
      if(window.WolfStore.businessDays){for(let left=days;left>0;){latest.setDate(latest.getDate()+1);if(![0,6].includes(latest.getDay()))left--;}}
      else latest.setDate(latest.getDate()+days);
      const head=el('div','delivery-head');head.append(el('span','delivery-title',t('deliveryBoxTitle')),el('span','delivery-pill',t('deliveryBoxFree')));box.append(head);
      [['ordered',t('deliveryOrdered'),t('today')],['shipped',t('deliveryShipped'),fmt(ship)],['arrives',t('deliveryArrives'),t('deliveryUntil',{date:fmt(latest)})]].forEach(([kind,name,value])=>{const row=el('div','delivery-row delivery-'+kind);row.append(el('span','delivery-dot'),el('span','delivery-name',name),el('strong','delivery-value',value));box.append(row);});
      box.append(el('p','delivery-note',t('deliveryTracking')));return box;
    };
    const scarcityFor=product=>{if(window.WolfStore.isBR)return null;const n=product.sizes.length;if(n===1)return{pill:t('lastSize'),line:t('lastSizeLine')};if(n>1&&n<=3)return{pill:t('fewSizes',{count:n}),line:t('fewSizesLine')};if(SCARCITY_ALL_PRODUCTS)return{pill:t('lastPair'),line:t('lastSizeLine')};return null;};
    const rankOf=product=>Number(product.featuredPosition ?? product.featured_position ?? product.destaque);
    const categoryFor=product=>catalog.categories.find(category=>category.id===product.category);
    const imagePaths=product=>product.images.map(localImage).filter(Boolean).slice(0,7);
    function navigation(){return catalog.categories.flatMap(category=>{
      const type=category.attributes.find(attribute=>attribute.id==='type');
      return type?type.values.map(value=>({label:label(value.label),href:`sklep?cat=${encodeURIComponent(category.id)}&typ=${encodeURIComponent(value.id)}`})):[{label:label(category.label),href:`sklep?cat=${encodeURIComponent(category.id)}`}];
    });}
    function placeholder(key='photo') {const block=el('div','placeholder-photo');block.append(img('assets/img/symbol.png','','watermark'),el('span','',t(key)));return block;}
    function card(product){
      const card=el('article','product-card'),a=el('a','card-image');a.href=`produkt?p=${encodeURIComponent(product.slug)}`;
      const src=imagePaths(product)[0]?.replace('=w1200','=w520');a.append(src?img(src,label(product.name)):placeholder());a.setAttribute('aria-label',label(product.name));
      const copy=el('div','card-copy');copy.append(el('p','eyebrow card-brand',[/^n[aã]o informado$/i.test(product.brand||'')?'':product.brand,label(categoryFor(product)?.label)].filter(Boolean).join(' · ')),el('h3','',label(product.name)),el('p','price',price(product)),feature(el('p','free-tag',t('freeShort')),'free-shipping'));
      if(product.example)copy.append(el('p','preview-label muted',t('exampleNotice')));if(adminMode)copy.append(adminTag(product));card.append(a,copy);return card;
    }
    function selectField(caption,id,options,value='') {
      const field=el('div','field'),title=el('label','',caption),select=el('select');title.htmlFor=id;select.id=id;
      const all=el('option','',t('any'));all.value='';select.append(all);
      for(const option of options){const node=el('option','',option.label);node.value=option.id;select.append(node);}
      // Query values only select an existing option; unknown text never enters DOM.
      if(options.some(option=>option.id===value))select.value=value;
      field.append(title,select);return {field,select};
    }
    function filters(hero=false) {
      if(hero)return heroFilters();
      const query=new URLSearchParams(location.search),form=el('form',hero?'finder':'filters catalog-filters');form.action='sklep';
      const prefix=hero?'hero':'filter';
      const category=selectField(t('category'),`${prefix}-category`,catalog.categories.map(c=>({id:c.id,label:label(c.label)})),query.get('cat'));category.select.name='cat';form.append(category.field);
      const attributes=el('div','attribute-filters');form.append(attributes);
      const brand=selectField(t('brandFilter'),`${prefix}-brand`,[...new Set(activeProducts().map(p=>p.brand))].sort().map(id=>({id,label:id})),query.get('brand'));brand.select.name='brand';
      const size=selectField(t('size'),`${prefix}-size`,[]);size.select.name='size';
      const prices=[...new Set(activeProducts().map(p=>p.price))].sort((a,b)=>a-b).map(value=>({id:String(value),label:new Intl.NumberFormat(language,{style:'currency',currency:config.currency}).format(value)}));
      const min=selectField(t('minPrice'),`${prefix}-min`,prices,query.get('min')),max=selectField(t('maxPrice'),`${prefix}-max`,prices,query.get('max'));min.select.name='min';max.select.name='max';
      let attributeSelects=[];
      function refreshAttributes(initial=false) {
        attributes.replaceChildren();attributeSelects=[];
        const categories=category.select.value?catalog.categories.filter(c=>c.id===category.select.value):catalog.categories;
        const definitions=new Map();
        categories.forEach(c=>c.attributes.forEach(attribute=>{if(!definitions.has(attribute.id))definitions.set(attribute.id,{...attribute,values:[]});const target=definitions.get(attribute.id);attribute.values.forEach(value=>{if(!target.values.some(item=>item.id===value.id))target.values.push(value);});}));
        for(const attribute of definitions.values()){
          const name=attribute.id==='type'?'typ':`attr_${attribute.id}`;
          const field=selectField(label(attribute.label),`${prefix}-${attribute.id}`,attribute.values.map(v=>({id:v.id,label:label(v.label)})),initial?query.get(name):'');field.select.name=name;field.select.addEventListener('change',update);attributes.append(field.field);attributeSelects.push({id:attribute.id,select:field.select});
        }
        const allowed=new Map();
        const availableSizes=new Set(activeProducts().filter(product=>categories.some(category=>category.id===product.category)).flatMap(product=>product.sizes));
        categories.forEach(c=>sizesFor(c).forEach(row=>{if(availableSizes.has(row.eu)&&!allowed.has(row.eu))allowed.set(row.eu,`${row.eu} / ${formatCentimeters(row.cm)} ${t('cmUnit')}`);}));
        const previous=initial?query.get('size'):size.select.value;size.select.replaceChildren();const any=el('option','',t('allSizes'));any.value='';size.select.append(any);
        [...allowed].forEach(([id,text])=>{const option=el('option','',text);option.value=id;size.select.append(option);});if(allowed.has(previous))size.select.value=previous;
      }
      function update(){
        if(hero)return;
        const phrase=(query.get('q')||'').toLocaleLowerCase(language);
        const topMode=query.get('top')==='1';
        try{
          const parts=[];
          if(topMode)parts.push(t('hotTitle'));
          const typeId=attributeSelects.map(({select})=>select.value).find(Boolean);
          const chosen=catalog.categories.find(c=>c.id===category.select.value);
          const chosenValue=chosen?.attributes?.flatMap(a=>a.values).find(v=>v.id===typeId);
          if(chosenValue)parts.push(label(chosenValue.label));else if(chosen)parts.push(label(chosen.label));
          if(brand.select.value)parts.push(brand.select.value);
          const name=parts.join(' ')||t('shop');
          document.title=name+' — Wolf Store';
          let meta=document.head.querySelector('meta[name="description"]');if(!meta){meta=document.createElement('meta');meta.name='description';document.head.append(meta);}
          meta.content=t('seoShopDescription',{name});
        }catch{}
        const products=activeProducts().filter(product=>(!topMode||(Number.isInteger(rankOf(product))&&rankOf(product)>0))&&(!category.select.value||product.category===category.select.value)&&attributeSelects.every(({id,select})=>!select.value||product.attributes[id]===select.value)&&(!brand.select.value||product.brand===brand.select.value)&&(!size.select.value||product.sizes.includes(size.select.value))&&(!min.select.value||product.price>=Number(min.select.value))&&(!max.select.value||product.price<=Number(max.select.value))&&(!phrase||`${label(product.name)} ${product.brand}`.toLocaleLowerCase(language).includes(phrase)));
        const results=document.getElementById('results');if(!results)return;results.replaceChildren();if(topMode)products.sort((x,y)=>rankOf(x)-rankOf(y));products.forEach((product,index)=>{const c=card(product);if(topMode){const b=el('span','rank-badge',String(index+1));b.setAttribute('aria-label','Top '+(index+1));c.querySelector('.card-image')?.append(b);}results.append(c);});if(!products.length)results.append(el('p','empty-state',t('empty')));document.getElementById('result-count').textContent=t('count',{count:products.length});
        if(!config.shipping.freeShippingAll)results.querySelectorAll('[data-feature="free-shipping"]').forEach(node=>node.remove());
      }
      refreshAttributes(true);category.select.addEventListener('change',()=>{refreshAttributes();update();});
      [brand,size,min,max].forEach(field=>field.select.addEventListener('change',update));
      if(!hero)form.append(brand.field);form.append(size.field);if(!hero)form.append(min.field,max.field);
      const submit=el('button','primary',t('find'));submit.type='submit';form.append(submit);
      if(!hero)form.addEventListener('submit',event=>{event.preventDefault();update();});
      form.updateResults=update;return form;
    }
    function heroFilters(){
      const form=el('form','finder');form.action='sklep';
      const choices=catalog.categories.flatMap(category=>{const type=category.attributes.find(attribute=>attribute.id==='type');return type?type.values.map(value=>({id:`${category.id}:${value.id}`,label:label(value.label),category:category.id,type:value.id})):[{id:category.id,label:label(category.label),category:category.id,type:''}];});
      const surface=selectField(t('type'),'hero-type',choices),size=selectField(t('size'),'hero-size',[]);size.select.name='size';
      const cat=el('input'),typ=el('input');cat.type=typ.type='hidden';cat.name='cat';typ.name='typ';
      function refresh(){const chosen=choices.find(choice=>choice.id===surface.select.value);cat.value=chosen?.category||'';typ.value=chosen?.type||'';const categories=chosen?catalog.categories.filter(c=>c.id===chosen.category):catalog.categories;const products=activeProducts().filter(p=>(!chosen||p.category===chosen.category)&&(!chosen?.type||p.attributes.type===chosen.type));const available=new Set(products.flatMap(p=>p.sizes));const sizes=new Map();categories.forEach(c=>sizesFor(c).forEach(row=>{if(available.has(row.eu))sizes.set(row.eu,row);}));size.select.replaceChildren();const all=el('option','',t('allSizes'));all.value='';size.select.append(all);for(const row of sizes.values()){const option=el('option','',`${row.eu} / ${formatCentimeters(row.cm)} ${t('cmUnit')}`);option.value=row.eu;size.select.append(option);}}
      surface.select.addEventListener('change',refresh);refresh();const submit=el('button','primary',t('find'));submit.type='submit';form.append(surface.field,size.field,cat,typ,submit);return form;
    }
    function renderShop(main){const section=el('section','section wrap');section.append(el('p','eyebrow accent',t('collection')),el('h1','page-title',new URLSearchParams(location.search).get('top')==='1'?t('hotTitle'):t('shop')));const filter=filters(),count=el('p','muted');count.id='result-count';count.setAttribute('role','status');const results=el('div','product-grid');results.id='results';section.append(filter,count,link('reset','sklep','text-link'),results);main.append(section);filter.updateResults();}
    function renderProduct(main){
      const slug=new URLSearchParams(location.search).get('p');const product=activeProducts().find(p=>p.slug===slug)||activeProducts().find(p=>p.id===slug);
      if(product&&product.slug!==slug){try{history.replaceState(null,'','produkt?p='+encodeURIComponent(product.slug));}catch(e){}}
      const section=el('section','section wrap');section.append(link('shop','sklep','text-link'));main.append(section);
      if(!product){section.append(el('h1','page-title',t('notFound')));return;}
      if(typeof wolfTrack==='function')wolfTrack(product.id,'view');
      const category=categoryFor(product),layout=el('div','product-layout'),gallery=el('div','product-gallery'),paths=imagePaths(product);
      const stage=el('div','gallery-stage'),picture=paths.length?img(paths[0],label(product.name),'detail-image'):placeholder();stage.append(picture);gallery.append(stage);
      const thumbnails=el('div','gallery-thumbs'),thumbButtons=[];let current=0;
      // Troca a foto principal (dá a volta nas pontas) e destaca/rola até a miniatura correspondente.
      const show=(index,scroll=true)=>{if(!paths.length)return;current=(index+paths.length)%paths.length;picture.src=paths[current];if(counter)counter.textContent=`${current+1} / ${paths.length}`;
        thumbButtons.forEach((node,i)=>{node.classList.toggle('active',i===current);if(i===current)node.setAttribute('aria-current','true');else node.removeAttribute('aria-current');});
        if(scroll)thumbButtons[current].scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'});};
      let counter=null;
      if(paths.length>1){
        picture.draggable=false;counter=el('span','gallery-count',`1 / ${paths.length}`);
        const prev=button('‹',()=>show(current-1),'gallery-arrow gallery-prev'),next=button('›',()=>show(current+1),'gallery-arrow gallery-next');
        prev.setAttribute('aria-label',t('prevPhoto'));next.setAttribute('aria-label',t('nextPhoto'));
        stage.append(prev,next,counter);stage.tabIndex=0;
        stage.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'){event.preventDefault();show(current-1);}else if(event.key==='ArrowRight'){event.preventDefault();show(current+1);}});
        // Arrastar/deslizar a foto principal (dedo ou mouse)
        let startX=null;
        stage.addEventListener('pointerdown',event=>{if(event.target.closest('.gallery-arrow'))return;startX=event.clientX;});
        stage.addEventListener('pointerup',event=>{if(startX===null)return;const dx=event.clientX-startX;startX=null;if(Math.abs(dx)>40)show(current+(dx<0?1:-1));});
        stage.addEventListener('pointercancel',()=>{startX=null;});
        // Miniaturas: arrastar com o mouse para rolar (no celular o dedo já rola sozinho)
        let down=false,moved=false,originX=0,originLeft=0;
        thumbnails.addEventListener('mousedown',event=>{down=true;moved=false;originX=event.clientX;originLeft=thumbnails.scrollLeft;});
        window.addEventListener('mousemove',event=>{if(!down)return;const dx=event.clientX-originX;if(Math.abs(dx)>5)moved=true;thumbnails.scrollLeft=originLeft-dx;});
        window.addEventListener('mouseup',()=>{down=false;});
        thumbnails.addEventListener('click',event=>{if(moved){event.stopPropagation();event.preventDefault();moved=false;}},true);
      }
      paths.forEach((src,index)=>{const choose=button('',()=>show(index,false),'gallery-thumb');choose.setAttribute('aria-label',t('galleryPhoto',{number:index+1}));const thumb=img(src.replace('=w1200','=w200'),'');thumb.draggable=false;choose.append(thumb);thumbButtons.push(choose);thumbnails.append(choose);});
      if(thumbButtons.length)thumbButtons[0].classList.add('active');
      gallery.append(thumbnails);
      const copy=el('div','product-info');copy.append(el('p','eyebrow accent',product.brand),el('h1','page-title',label(product.name)),el('p','price',price(product)),feature(el('p','free-tag',t('freeShort')),'free-shipping'));
      if(product.example)copy.append(el('p','muted',t('exampleNotice')));
      const field=selectField(t('size'),'product-size',product.sizes.map(eu=>{const row=sizesFor(category).find(s=>s.eu===eu);return {id:eu,label:row?`${eu} / ${formatCentimeters(row.cm)} ${t('cmUnit')}`:eu};}));field.select.options[0].textContent=t('chooseSize');copy.append(field.field);if(window.WolfStore.isBR)copy.append(el('p','muted',t('sizeNoteBR')),el('p','muted',t('importNotice')));
      if(product.gift||category.gift){const gifts=feature(el('fieldset','gift-picker'),'gift');gifts.append(el('legend','',t('giftTitle')));const choices=el('div','gift-options');config.gifts.options.filter(option=>option.active).forEach(option=>{const label=el('label','gift-option'),radio=el('input');radio.type='radio';radio.name='gift';radio.value=option.id;radio.required=config.gifts.required;const giftSrc=localImage(option.image||option.photoUrl||option.photo_url||option.photo);label.append(radio,giftSrc?img(giftSrc,t(option.labelKey||option.id)):placeholder('giftPhoto'),el('strong','',t(option.labelKey||option.id)),el('span','gift-subtitle',t('giftSubtitle')));choices.append(label);});gifts.append(choices,el('p','muted',t('giftNote')));if(config.gifts.required)gifts.append(el('p','gift-required',t('giftRequired')));copy.append(gifts);}
      const pick=()=>[product.id,field.select.value,copy.querySelector('input[name="gift"]:checked')?.value||null];
      const remind=el('p','pick-warning','');remind.setAttribute('role','alert');remind.hidden=true;
      const warn=(msg,target)=>{remind.textContent=msg;remind.hidden=false;target.classList.remove('pulse');void target.offsetWidth;target.classList.add('pulse');target.scrollIntoView({behavior:'smooth',block:'center'});if(target.focus)target.focus({preventScroll:true});};
      const guard=()=>{if(!product.sizes.includes(field.select.value)){warn(t('pickSizeFirst'),field.select);return false;}if(product.gift&&config.gifts.enabled&&config.gifts.required&&!copy.querySelector('input[name="gift"]:checked')){warn(t('pickGiftFirst'),copy.querySelector('.gift-picker'));return false;}remind.hidden=true;return true;};
      const buyNow=button(t('buyNow'),()=>{if(guard())onBuy(...pick());},'primary wide buy-now');buyNow.disabled=false;
      const add=button(t('add'),()=>onAdd(...pick()),'secondary wide add-to-cart');add.disabled=false;add.setAttribute('aria-describedby','purchase-note');const noteKey=config.salesEnabled===true?(product.example?'exampleNotice':null):'salesUnavailable';const note=el('p','muted',noteKey?t(noteKey):'');note.id='purchase-note';
      const updatePurchase=()=>{const sizeSelected=product.sizes.includes(field.select.value);const giftSelected=product.gift&&config.gifts.enabled&&config.gifts.required?!!copy.querySelector('input[name="gift"]:checked'):true;add.disabled=config.salesEnabled!==true||product.example===true||!sizeSelected||!giftSelected;};
      field.select.addEventListener('change',updatePurchase);copy.querySelectorAll('input[name="gift"]').forEach(radio=>radio.addEventListener('change',updatePurchase));
      updatePurchase();
      field.select.addEventListener('change',()=>{remind.hidden=true;});copy.append(buyNow,remind,add,note,deliveryBox());
      const assure=el('ul','assurance');['assureDelivery','assureReturns','assureGift'].forEach(k=>assure.append(el('li','',t(k,{days:config.shipping.deliveryMaxDays}))));copy.append(assure);
      const guide=el('details','size-guide');guide.id='size-guide';guide.append(el('summary','',t('sizeGuide')));const how=el('div','measure-how');how.append(el('h3','',t('measureTitle')));const steps=el('ol');['measureStep1','measureStep2','measureStep3'].forEach(k=>steps.append(el('li','',t(k))));how.append(steps);const mImg=img('assets/img/size-measure.jpg',t('measureTitle'),'measure-img');mImg.addEventListener('error',()=>mImg.remove());how.append(mImg);guide.append(how);const table=el('table'),head=el('thead'),row=el('tr');['eu','cm'].forEach(key=>{const th=el('th','',t(key));th.scope='col';row.append(th);});head.append(row);const body=el('tbody');sizesFor(category).forEach(size=>{const row=el('tr');row.append(el('td','',size.eu),el('td','',formatCentimeters(size.cm)));body.append(row);});table.append(head,body);guide.append(table);if(sizesFor(category).length){copy.append(guide);const find=button(t('findSize'),()=>{guide.open=true;guide.scrollIntoView({behavior:'smooth',block:'center'});},'text-link find-size');field.field.append(find);}


      if(adminMode)copy.prepend(adminTag(product));
      const tags=el('div','hashtags');const addTag=(text,href)=>{const a=el('a','hashtag',text);a.href=href;tags.append(a);};
      if(Number.isInteger(rankOf(product))&&rankOf(product)>0)addTag('#Top10','sklep?top=1');
      if(product.brand&&!/^n[aã]o informado$/i.test(product.brand))addTag('#'+product.brand.replace(/\s+/g,''),'sklep?brand='+encodeURIComponent(product.brand));
      if(category)addTag('#'+label(category.label).replace(/\s+/g,''),'sklep?cat='+encodeURIComponent(category.id));
      product.sizes.slice(0,4).forEach(size=>addTag(t('hashSize',{size}),'sklep?size='+encodeURIComponent(size)));
      if(tags.children.length)copy.append(tags);
      const scarcity=scarcityFor(product);if(scarcity){const line=el('p','scarcity-line');line.append(el('span','scarcity-dot'),document.createTextNode(scarcity.line));field.field.before(el('span','scarcity-pill',scarcity.pill),line);}
      const shareUrl=location.href,shareTitle=label(product.name);const shareRow=el('div','share-row');
      const shareBtn=button(t('share'),async()=>{if(navigator.share){try{await navigator.share({title:shareTitle,url:shareUrl});}catch{}}else{try{await navigator.clipboard.writeText(shareUrl);shareBtn.textContent=t('linkCopied');setTimeout(()=>{shareBtn.textContent=t('share');},2000);}catch{}}},'text-link share-btn');
      const wa=el('a','text-link share-btn',t('shareWhatsapp'));wa.href='https://wa.me/?text='+encodeURIComponent(shareTitle+' '+shareUrl);wa.target='_blank';wa.rel='noopener';
      shareRow.append(shareBtn,wa);copy.append(shareRow);
      try{document.title=shareTitle+' | Wolf Store';const setMeta=(attr,key,val)=>{let m=document.head.querySelector(`meta[${attr}="${key}"]`);if(!m){m=document.createElement('meta');m.setAttribute(attr,key);document.head.append(m);}m.content=val;};const desc=shareTitle+' — '+t('delivery');setMeta('name','description',desc);setMeta('property','og:title',shareTitle);setMeta('property','og:description',desc);setMeta('property','og:type','product');const first=imagePaths(product)[0];if(first)setMeta('property','og:image',first);
      const ld=document.createElement('script');ld.type='application/ld+json';ld.textContent=JSON.stringify({'@context':'https://schema.org','@type':'Product',name:shareTitle,brand:{'@type':'Brand',name:product.brand},image:imagePaths(product),offers:{'@type':'Offer',priceCurrency:product.currency,price:String(product.price),availability:'https://schema.org/InStock',url:shareUrl}});document.head.append(ld);}catch{}
      layout.append(gallery,copy);section.append(layout);
      const related=activeProducts().filter(p=>p.id!==product.id&&p.category===product.category).sort((a,b)=>(b.brand===product.brand)-(a.brand===product.brand)).slice(0,8);
      if(related.length){const rel=el('section','related');rel.append(el('h2','',t('relatedTitle')));const track=el('div','product-track');related.forEach(p=>track.append(card(p)));rel.append(track);section.append(rel);}
    }
    return {label,activeProducts,navigation,card,filters,renderShop,renderProduct};
  }
  return {load,create};
})();
