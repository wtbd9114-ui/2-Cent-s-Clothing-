// Shared store: products, payment methods and orders live in Supabase (all devices see them)
const samples=initialProducts;let payments=[{name:'Cash on Delivery',info:''}],fromDb=false;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const uuid=v=>/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(v)?v:null;
const byId=id=>products.find(p=>String(p.id)===String(id));
const inBag=id=>cart.filter(x=>String(x.id)===String(id)).reduce((a,x)=>a+x.qty,0);
addToCart=(id,size)=>{const p=byId(id);if(!p)return;if(inBag(id)>=p.stock){toast('No more stock available');return}const key=p.id+'-'+size,f=cart.find(x=>x.key===key);if(f)f.qty++;else cart.push({key,id:p.id,name:p.name,price:p.price,image:p.image,size,qty:1});updateCart();toast('Added to your bag')};
showDetail=id=>{const p=byId(id);if(!p)return;$('productDetail').innerHTML=`<img src="${esc(p.image)}" alt=""><div class="detail-copy"><p class="eyebrow">${esc(p.category)}</p><h2>${esc(p.name)}</h2><div class="price">${money(p.price)}</div><p>${esc(p.desc)}</p><p class="stock-note">${p.stock>0?p.stock+' in stock':'Out of stock'}</p><select id="detailSize">${p.size.map(s=>`<option>${esc(s)}</option>`).join('')}</select><button class="btn yellow full" id="detailAdd" ${p.stock>0?'':'disabled'}>Add to bag</button></div>`;openModal('productModal');$('detailAdd').onclick=()=>{addToCart(p.id,$('detailSize').value);closeAll()}};
// quantity + button with string ids
$('cartItems').addEventListener('click',e=>{const b=e.target.closest('[data-qty]');if(!b)return;e.stopPropagation();const i=cart.find(x=>x.key===b.dataset.qty),d=Number(b.dataset.delta);if(!i)return;if(d>0&&inBag(i.id)>=(byId(i.id)?.stock??0)){toast('No more stock available');return}i.qty+=d;if(i.qty<1)cart=cart.filter(x=>x!==i);updateCart()});
closeAll=()=>{$('overlay').classList.remove('show');document.querySelectorAll('.drawer,.modal,.admin-panel').forEach(x=>x.classList.remove('open'))};
$('overlay').onclick=closeAll;
async function loadStore(){
  if(!sb)return;
  const {data,error}=await sb.from('products').select('*').eq('is_active',true).order('created_at',{ascending:false});
  if(error){toast('Products could not load');return}
  fromDb=data.length>0;
  products=fromDb?data.map(r=>({id:r.id,name:r.name,category:r.category,price:+r.price,old:+r.compare_at_price,tag:r.tag,stock:r.stock,size:r.sizes,image:r.image_url,desc:r.description})):samples;
  cart=cart.filter(x=>byId(x.id)).map(x=>({...x,price:byId(x.id).price}));
  const s=await sb.from('store_settings').select('value').eq('key','payments').maybeSingle();
  if(s.data?.value?.list?.length)payments=s.data.value.list;
  drawPayments();renderProducts();updateCart();
}
function drawPayments(){const s=$('checkoutForm').payment;s.innerHTML=payments.map(p=>`<option value="${esc(p.name)}">${esc(p.name+(p.info?' — '+p.info:''))}</option>`).join('')}
const row=p=>({name:p.name,category:p.category,price:p.price,compare_at_price:p.old||0,tag:p.tag||'NEW',stock:p.stock,sizes:p.size,image_url:p.image,description:p.desc||''});
const shrink=file=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const k=Math.min(1,800/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.8))};i.onerror=no;i.src=URL.createObjectURL(file)});
const done=async(error,msg,tab)=>{if(error){toast(error.message);return}await loadStore();renderAdmin(tab);toast(msg)};
const box=(title,body)=>`<div class="admin-box"><h3>${title}</h3>${body}</div>`;
renderAdmin=async tab=>{
  const el=$('adminContent');
  if(tab==='products'){
    el.innerHTML=`<h1>Products</h1>`+box('Add / edit product',`<form class="admin-form" id="pf"><input type="hidden" name="id"><label>Name<input name="name" required></label><label>Category<select name="category"><option>T-Shirts</option><option>Hoodies</option><option>Pants</option><option>Accessories</option></select></label><label>Price (BDT)<input name="price" type="number" min="1" required></label><label>Old price<input name="old" type="number" min="0"></label><label>Image URL<input name="image"></label><label>Or upload photo<input name="file" type="file" accept="image/*"></label><label>Stock<input name="stock" type="number" min="0" value="10" required></label><label>Sizes (comma)<input name="size" value="S,M,L,XL"></label><label class="wide">Description<input name="desc"></label><button class="btn yellow">Save product</button></form>`)
    +box('Current products',fromDb?`<table class="admin-table">${products.map(p=>`<tr><td>${esc(p.name)}</td><td>${money(p.price)}</td><td>${p.stock}</td><td><button class="small-btn" data-edit="${p.id}">Edit</button> <button class="small-btn" data-del="${p.id}">Delete</button></td></tr>`).join('')}</table>`:'<p>Database is empty; the shop is showing samples.</p><button class="small-btn" id="imp">Import sample products</button>');
    const f=$('pf');
    f.onsubmit=async e=>{e.preventDefault();const d=new FormData(f),old=byId(d.get('id'));try{const file=f.elements.file.files[0],image=file?await shrink(file):d.get('image')||old?.image;if(!image){toast('Add a photo');return}const r=row({name:d.get('name'),category:d.get('category'),price:+d.get('price'),old:+d.get('old'),tag:old?.tag,stock:+d.get('stock'),size:d.get('size').split(',').map(s=>s.trim()).filter(Boolean),image,desc:d.get('desc')});const q=uuid(d.get('id'))?sb.from('products').update(r).eq('id',d.get('id')):sb.from('products').insert(r);done((await q).error,'Product saved','products')}catch{toast('Could not read that photo')}};
    el.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const p=byId(b.dataset.edit),x=f.elements;for(const k of ['id','name','category','price','old','stock','desc'])x[k].value=p[k]??'';x.size.value=p.size.join(',');x.image.value=p.image.startsWith('data:')?'':p.image;f.scrollIntoView()});
    el.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(confirm('Delete this product?'))done((await sb.from('products').delete().eq('id',b.dataset.del)).error,'Deleted','products')});
    if($('imp'))$('imp').onclick=async()=>done((await sb.from('products').insert(samples.map(row))).error,'Imported','products');
  }else if(tab==='settings'){
    el.innerHTML=`<h1>Payment methods</h1>`+box('Active methods',payments.map((p,i)=>`<p>${esc(p.name)} ${esc(p.info)} <button class="small-btn" data-rm="${i}">Remove</button></p>`).join(''))+box('Add method',`<form class="admin-form" id="pm"><label>Name<input name="name" required placeholder="bKash"></label><label>Number / instruction<input name="info" placeholder="Send Money: 01XXXXXXXXX"></label><button class="btn yellow">Add</button></form>`);
    const put=async list=>{const {error}=await sb.from('store_settings').upsert({key:'payments',value:{list}});if(!error)payments=list;done(error,'Saved','settings')};
    $('pm').onsubmit=e=>{e.preventDefault();const d=new FormData(e.target);put([...payments,{name:d.get('name'),info:d.get('info')}])};
    el.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>payments.length>1?put(payments.filter((_,i)=>i!=b.dataset.rm)):toast('Keep at least one method'));
  }else{
    const {data,error}=await sb.from('orders').select('*,order_items(*)').order('created_at',{ascending:false});
    if(error){el.innerHTML=`<p>${esc(error.message)}</p>`;return}
    el.innerHTML=`<h1>${tab==='orders'?'Orders':'Overview'}</h1>`+(tab==='orders'?box('All orders',`<table class="admin-table">${data.map(o=>`<tr><td>${new Date(o.created_at).toLocaleString()}</td><td>${esc(o.customer_name)}<br>${esc(o.phone)}<br>${esc(o.delivery_address)}</td><td>${o.order_items.map(i=>esc(`${i.product_name} (${i.selected_size}) ×${i.quantity} @${i.unit_price}`)).join('<br>')}<br>${esc(o.customer_note)}</td><td>${money(o.total)}<br>${esc(o.payment_method)}</td></tr>`).join('')||'<tr><td>No orders yet.</td></tr>'}</table>`):box('Totals',`<p>${fromDb?products.length:0} products · ${data.length} orders</p>`));
  }
};
$('checkoutForm').onsubmit=async e=>{
  e.preventDefault();const form=e.target,f=new FormData(form);
  if(!user){closeAll();toast('Please log in to order');openAuth();return}
  if(!cart.length)return;const btn=form.querySelector('button');btn.disabled=true;
  const mine=await sb.from('orders').select('id',{count:'exact',head:true}).eq('user_id',user.id);
  const sub=cart.reduce((a,x)=>a+x.price*x.qty,0),first=!mine.error&&mine.count===0&&f.get('coupon').trim().toUpperCase()==='FIRST20',total=first?Math.round(sub*.8):sub,id=crypto.randomUUID();
  let {error}=await sb.from('orders').insert({id,user_id:user.id,customer_name:f.get('name'),phone:f.get('phone'),delivery_address:f.get('address'),payment_method:f.get('payment'),customer_note:f.get('note'),subtotal:sub,discount_amount:sub-total,total});
  if(!error)({error}=await sb.from('order_items').insert(cart.map(x=>({order_id:id,product_id:uuid(x.id),product_name:x.name,unit_price:x.price,quantity:x.qty,selected_size:x.size}))));
  btn.disabled=false;if(error){toast('Order failed: '+error.message);return}
  cart=[];updateCart();form.reset();closeAll();toast('Order placed. Total '+money(total));
};
$('navAccount').onclick=e=>{e.preventDefault();openAuth()};
$('navAdmin').onclick=e=>{e.preventDefault();openAuth(true)};
loadStore();
