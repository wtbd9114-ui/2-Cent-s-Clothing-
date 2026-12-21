
const initialProducts = [
 {id:1,name:'Oversized Graphic Tee',category:'T-Shirts',price:850,old:1050,tag:'BESTSELLER',stock:20,size:['S','M','L','XL'],image:'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85',desc:'A relaxed everyday tee with a clean streetwear fit. Easy to layer, easy to wear.'},
 {id:2,name:'Essential Black Hoodie',category:'Hoodies',price:1450,old:0,tag:'NEW DROP',stock:15,size:['M','L','XL'],image:'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=85',desc:'A comfortable hoodie with a minimal look and an easy relaxed silhouette.'},
 {id:3,name:'Everyday Straight Pants',category:'Pants',price:1250,old:1490,tag:'20% OFF',stock:12,size:['28','30','32','34'],image:'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=85',desc:'Versatile everyday pants designed to pair with your favourite essentials.'},
 {id:4,name:'Classic White Tee',category:'T-Shirts',price:690,old:0,tag:'ESSENTIAL',stock:25,size:['S','M','L','XL'],image:'https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=900&q=85',desc:'A timeless wardrobe staple with a simple, clean finish.'},
 {id:5,name:'Street Layer Jacket',category:'Hoodies',price:1890,old:2190,tag:'LIMITED',stock:8,size:['M','L','XL'],image:'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=85',desc:'An easy outer layer to finish off a casual everyday fit.'},
 {id:6,name:'Relaxed Cargo Pants',category:'Pants',price:1590,old:0,tag:'POPULAR',stock:10,size:['30','32','34','36'],image:'https://images.unsplash.com/photo-1517445312882-bc9910d016b7?auto=format&fit=crop&w=900&q=85',desc:'A relaxed utility-inspired style with a comfortable everyday feel.'},
 {id:7,name:'Minimal Cap',category:'Accessories',price:490,old:0,tag:'JUST IN',stock:30,size:['One size'],image:'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=85',desc:'A simple finishing touch for an everyday outfit.'},
 {id:8,name:'Logo Print Tee',category:'T-Shirts',price:790,old:0,tag:'NEW',stock:18,size:['S','M','L','XL'],image:'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=900&q=85',desc:'A graphic-led tee made for everyday rotation.'}
];

const get = (k,d) => {
 try { return JSON.parse(localStorage.getItem(k)) ?? d; }
 catch { return d; }
};

let products = get('2c_products',initialProducts);
let cart = get('2c_cart',[]);
let orders = get('2c_orders',[]);
let activeCategory = 'All';

const money = n => '৳' + Number(n).toLocaleString('en-BD');

const save = () => {
 localStorage.setItem('2c_products',JSON.stringify(products));
 localStorage.setItem('2c_cart',JSON.stringify(cart));
 localStorage.setItem('2c_orders',JSON.stringify(orders));
};

const toast = t => {
 const el = document.getElementById('toast');
 if (!el) return;
 el.textContent = t;
 el.classList.add('show');
 setTimeout(() => el.classList.remove('show'),2300);
};

function renderProducts() {
 const q = document.getElementById('searchInput').value.toLowerCase();

 const list = products.filter(p =>
  (activeCategory === 'All' || p.category === activeCategory) &&
  p.name.toLowerCase().includes(q)
 );

 document.getElementById('productGrid').innerHTML = list.length
 ? list.map(p => `
  <article class="product-card">
   <div class="product-image" data-detail="${p.id}">
    <img src="${p.image}" alt="${p.name}" loading="lazy">
    <span class="tag">${p.tag || '2 CENTS'}</span>
    <button class="quick-add" data-add="${p.id}" ${Number(p.stock ?? 99) <= 0 ? 'disabled' : ''}>
     ${Number(p.stock ?? 99) <= 0 ? 'SOLD OUT' : 'QUICK ADD +'}
    </button>
   </div>
   <div class="product-info">
    <div><h3>${p.name}</h3><p>${p.category}</p></div>
    <div class="price">
     ${p.old ? `<span class="old-price">${money(p.old)}</span>` : ''}
     ${money(p.price)}
    </div>
   </div>
  </article>
 `).join('')
 : '<div class="empty">No products found. Try another search.</div>';
}

function updateCart() {
 const count = cart.reduce((a,x) => a+x.qty,0);
 const total = cart.reduce((a,x) => a+x.price*x.qty,0);

 document.getElementById('cartCount').textContent = count;
 document.getElementById('bagCount').textContent = '('+count+')';
 document.getElementById('cartTotal').textContent = money(total);
 document.getElementById('checkoutTotal').textContent = money(total);

 document.getElementById('cartItems').innerHTML = cart.length
 ? cart.map(x => `
  <div class="cart-row">
   <img src="${x.image}" alt="">
   <div>
    <h4>${x.name}</h4>
    <p>Size: ${x.size} · ${money(x.price)}</p>
    <div class="qty">
     <button data-qty="${x.key}" data-delta="-1">−</button>
     ${x.qty}
     <button data-qty="${x.key}" data-delta="1">+</button>
    </div>
   </div>
   <button class="remove" data-remove="${x.key}">Remove</button>
  </div>
 `).join('')
 : '<div class="empty">Your bag is waiting for something good.</div>';

 save();
}

function addToCart(id,size) {
 const p = products.find(x => x.id === Number(id));
 if (!p) return;

 if (Number(p.stock ?? 99) <= 0) {
  toast('This item is out of stock');
  return;
 }

 const key = p.id + '-' + size;
 const found = cart.find(x => x.key === key);

 if (found) found.qty++;
 else cart.push({
  key,id:p.id,name:p.name,price:p.price,
  image:p.image,size,qty:1
 });

 updateCart();
 toast('Added to your bag');
}

function showDetail(id) {
 const p = products.find(x => x.id === Number(id));
 if (!p) return;

 document.getElementById('productDetail').innerHTML = `
  <img src="${p.image}" alt="${p.name}">
  <div class="detail-copy">
   <p class="eyebrow">${p.category} / 2 CENTS</p>
   <h2>${p.name}</h2>
   <div class="price">
    ${money(p.price)}
    ${p.old ? `<span class="old-price">${money(p.old)}</span>` : ''}
   </div>
   <p>${p.desc || 'Everyday style from 2 Cents Clothing.'}</p>
   <p class="stock-note">
    ${Number(p.stock ?? 99) > 0 ? `${p.stock} in stock` : 'Currently out of stock'}
   </p>
   <label class="eyebrow" for="detailSize">SELECT SIZE</label>
   <select id="detailSize">
    ${(p.size || ['S','M','L','XL']).map(s => `<option>${s}</option>`).join('')}
   </select>
   <button class="btn yellow full" id="detailAdd"
    ${Number(p.stock ?? 99) <= 0 ? 'disabled' : ''}>
    ${Number(p.stock ?? 99) <= 0 ? 'Sold out' : 'Add to bag ↗'}
   </button>
  </div>
 `;

 openModal('productModal');

 document.getElementById('detailAdd').onclick = () => {
  addToCart(p.id,document.getElementById('detailSize').value);
  closeAll();
 };
}

function openDrawer() {
 document.getElementById('overlay').classList.add('show');
 document.getElementById('cartDrawer').classList.add('open');
}

function openModal(id) {
 document.getElementById('overlay').classList.add('show');
 document.getElementById(id).classList.add('open');
}

function closeAll() {
 document.getElementById('overlay').classList.remove('show');
 document.querySelectorAll('.drawer,.modal').forEach(x => x.classList.remove('open'));
}

// General storefront events
document.addEventListener('click',e => {
 const a = e.target.closest('[data-add]');

 if (a) {
  e.stopPropagation();
  const p = products.find(x => x.id === Number(a.dataset.add));
  if (p) addToCart(a.dataset.add,p.size?.[0] || 'One size');
  return;
 }

 const d = e.target.closest('[data-detail]');
 if (d) {
  showDetail(d.dataset.detail);
  return;
 }

 const q = e.target.closest('[data-qty]');
 if (q) {
  const item = cart.find(x => x.key === q.dataset.qty);
  if (item) {
   item.qty += Number(q.dataset.delta);
   if (item.qty <= 0) cart = cart.filter(x => x !== item);
   updateCart();
  }
  return;
 }

 const r = e.target.closest('[data-remove]');
 if (r) {
  cart = cart.filter(x => x.key !== r.dataset.remove);
  updateCart();
  return;
 }

 if (e.target.closest('[data-close]')) closeAll();
});

document.getElementById('filters').onclick = e => {
 const b = e.target.closest('[data-category]');
 if (!b) return;

 activeCategory = b.dataset.category;
 document.querySelectorAll('.filter').forEach(x =>
  x.classList.toggle('active',x === b)
 );
 renderProducts();
};

document.getElementById('searchInput').oninput = renderProducts;
document.getElementById('cartOpen').onclick = openDrawer;

document.getElementById('checkoutOpen').onclick = () => {
 if (!cart.length) {
  toast('Your bag is empty');
  return;
 }
 closeAll();
 openModal('checkoutModal');
};

document.getElementById('overlay').onclick = closeAll;

document.getElementById('searchToggle').onclick = () => {
 document.getElementById('searchWrap').scrollIntoView({
  behavior:'smooth',block:'center'
 });
 document.getElementById('searchInput').focus();
};

document.getElementById('menuToggle').onclick = () =>
 document.querySelector('.topbar nav').classList.toggle('show');

document.getElementById('copyCoupon').onclick = () => {
 navigator.clipboard?.writeText('FIRST20');
 toast('Code FIRST20 copied');
};

document.getElementById('newsletterForm').onsubmit = e => {
 e.preventDefault();
 toast('Thanks for signing up!');
 e.target.reset();
};

document.getElementById('year').textContent = new Date().getFullYear();

// Checkout
document.getElementById('checkoutForm').onsubmit = e => {
 e.preventDefault();

 const f = new FormData(e.target);

 cart.forEach(item => {
  const product = products.find(p => p.id === item.id);
  if (product) {
   product.stock = Math.max(0,Number(product.stock ?? 99)-item.qty);
  }
 });

 orders.unshift({
  id:'2C-'+Date.now().toString().slice(-6),
  name:f.get('name'),
  phone:f.get('phone'),
  address:f.get('address'),
  payment:f.get('payment'),
  note:f.get('note'),
  items:cart,
  total:cart.reduce((a,x) => a+x.price*x.qty,0),
  date:new Date().toLocaleString()
 });

 cart = [];
 save();
 updateCart();
 closeAll();
 e.target.reset();
 toast('Demo order saved in this browser');
};

// Admin navigation
document.querySelector('.admin-side').onclick = e => {
 const b = e.target.closest('[data-tab]');
 if (!b) return;

 document.querySelectorAll('.admin-tab').forEach(x =>
  x.classList.toggle('active',x === b)
 );

 renderAdmin(b.dataset.tab);
};

function renderAdmin(tab) {
 const el = document.getElementById('adminContent');

 if (tab === 'overview') {
  el.innerHTML = `
   <p class="eyebrow">STORE OVERVIEW</p>
   <h1>Good evening, 2 Cents.</h1>
   <p>Here is what's happening in your demo store.</p>

   <div class="stat-grid">
    <div class="stat"><small>PRODUCTS</small><b>${products.length}</b></div>
    <div class="stat"><small>DEMO ORDERS</small><b>${orders.length}</b></div>
    <div class="stat"><small>LOW STOCK ITEMS</small><b>${products.filter(p => Number(p.stock ?? 99) <= 5).length}</b></div>
    <div class="stat"><small>ITEMS IN BAG</small><b>${cart.reduce((a,x) => a+x.qty,0)}</b></div>
   </div>

   <div class="admin-box">
    <h3>Quick actions</h3>
    <button class="btn yellow" onclick="renderAdmin('products')">Add a product +</button>
    <button class="small-btn" onclick="renderAdmin('orders')">View orders</button>
   </div>

   <div class="admin-box">
    <h3>Store note</h3>
    <p style="color:#aab1b8;font-size:12px;line-height:1.7">
     This is a front-end demo dashboard. Products and demo orders are stored in this browser. Connect a secure backend before accepting real customer orders or payments.
    </p>
   </div>
  `;
 }

 if (tab === 'products') {
  el.innerHTML = `
   <p class="eyebrow">CATALOGUE MANAGEMENT</p>
   <h1>Products & offers</h1>
   <p>Add new items or edit product photos, prices, sizes and stock.</p>

   <div class="admin-box">
    <h3 id="productFormTitle">Add new product</h3>

    <form class="admin-form" id="addProductForm">
     <input type="hidden" name="id">

     <label>Product name
      <input name="name" required placeholder="e.g. Classic Polo Shirt">
     </label>

     <label>Category
      <select name="category">
       <option>T-Shirts</option>
       <option>Hoodies</option>
       <option>Pants</option>
       <option>Accessories</option>
      </select>
     </label>

     <label>Price (BDT)
      <input name="price" type="number" min="1" required>
     </label>

     <label>Compare-at price (optional)
      <input name="old" type="number" min="0">
     </label>

     <label>Product image URL
      <input name="image" placeholder="https://…">
     </label>

     <label>Upload product photo
      <input name="imageFile" type="file" accept="image/*">
     </label>

     <label>Stock quantity
      <input name="stock" type="number" min="0" value="10" required>
     </label>

     <label>Sizes (comma separated)
      <input name="size" value="S,M,L,XL">
     </label>

     <label class="wide">Short description
      <input name="desc" placeholder="Product details">
     </label>

     <div class="wide" id="imagePreview"></div>

     <div class="wide" style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn yellow" id="saveProductBtn">Save product ↗</button>
      <button type="button" class="small-btn" id="cancelEdit" style="display:none">Cancel edit</button>
     </div>
    </form>
   </div>

   <div class="admin-box">
    <h3>Current products (${products.length})</h3>

    <table class="admin-table">
     <thead>
      <tr><th>Product</th><th>Price</th><th>Stock</th><th>Actions</th></tr>
     </thead>
     <tbody>
      ${products.map(p => `
       <tr>
        <td>
         <div style="display:flex;align-items:center;gap:8px">
          <img src="${p.image}" alt="" style="width:38px;height:44px;object-fit:cover;border-radius:5px">
          <span>${p.name}<br><small>${p.category}</small></span>
         </div>
        </td>
        <td>${money(p.price)}</td>
        <td>${Number(p.stock ?? 99)}</td>
        <td>
         <button class="small-btn" onclick="editProduct(${p.id})">Edit</button>
         <button class="small-btn" onclick="deleteProduct(${p.id})">Delete</button>
        </td>
       </tr>
      `).join('')}
     </tbody>
    </table>
   </div>
  `;

  const form = document.getElementById('addProductForm');
  let imageData = '';

  form.imageFile.onchange = () => {
   const file = form.imageFile.files[0];
   if (!file) return;

   if (file.size > 1500000) {
    toast('Please choose an image under 1.5 MB');
    form.imageFile.value = '';
    return;
   }

   const reader = new FileReader();

   reader.onload = () => {
    imageData = reader.result;
    document.getElementById('imagePreview').innerHTML =
     `<img src="${imageData}" alt="Preview" style="width:110px;height:120px;object-fit:cover;border-radius:8px">`;
   };

   reader.readAsDataURL(file);
  };

  form.onsubmit = e => {
   e.preventDefault();

   const f = new FormData(form);
   const id = f.get('id');
   const existing = products.find(p => p.id === Number(id));

   const image = imageData || f.get('image') || existing?.image;

   if (!image) {
    toast('Add an image URL or upload a photo');
    return;
   }

   const item = {
    id:existing ? existing.id : Date.now(),
    name:f.get('name'),
    category:f.get('category'),
    price:Number(f.get('price')),
    old:Number(f.get('old')) || 0,
    image,
    stock:Number(f.get('stock')),
    size:f.get('size').split(',').map(x => x.trim()).filter(Boolean),
    desc:f.get('desc'),
    tag:existing?.tag || 'NEW'
   };

   if (existing) {
    products = products.map(p => p.id === existing.id ? item : p);
   } else {
    products.unshift(item);
   }

   save();
   renderProducts();
   renderAdmin('products');
   toast(existing ? 'Product updated' : 'Product added');
  };

  document.getElementById('cancelEdit').onclick = () => renderAdmin('products');
 }

 if (tab === 'orders') {
  el.innerHTML = `
   <p class="eyebrow">ORDER MANAGEMENT</p>
   <h1>Customer orders</h1>
   <p>Orders submitted from this browser demo.</p>

   <div class="admin-box">
    <table class="admin-table">
     <thead>
      <tr><th>Order</th><th>Customer</th><th>Phone</th><th>Total</th><th>Payment</th></tr>
     </thead>
     <tbody>
      ${orders.length ? orders.map(o => `
       <tr>
        <td>${o.id}<br><small>${o.date}</small></td>
        <td>${o.name}<br><small>${o.address}</small></td>
        <td>${o.phone}</td>
        <td>${money(o.total)}</td>
        <td>${o.payment}</td>
       </tr>
      `).join('') : '<tr><td colspan="5">No demo orders yet.</td></tr>'}
     </tbody>
    </table>
   </div>
  `;
 }

 if (tab === 'settings') {
  el.innerHTML = `
   <p class="eyebrow">STORE SETTINGS</p>
   <h1>Store settings</h1>
   <p>Basic store details and offer setup.</p>

   <div class="admin-box">
    <h3>Current campaign</h3>

    <form class="admin-form" id="offerForm">
     <label>Offer title
      <input name="title" value="20% OFF YOUR FIRST ORDER">
     </label>

     <label>Discount code
      <input name="code" value="FIRST20">
     </label>

     <label>Discount percentage
      <input name="discount" type="number" value="20" min="1" max="90">
     </label>

     <label>Offer status
      <select name="status">
       <option>Active</option>
       <option>Paused</option>
      </select>
     </label>

     <button class="btn yellow">Save offer settings ↗</button>
    </form>
   </div>

   <div class="admin-box">
    <h3>Store contact</h3>
    <p style="font-size:12px;color:#aab1b8">
     Add your official phone number, email, social links and delivery policy here when you connect the live store.
    </p>
   </div>
  `;

  document.getElementById('offerForm').onsubmit = e => {
   e.preventDefault();
   toast('Offer settings saved in demo');
  };
 }
}

function editProduct(id) {
 const p = products.find(x => x.id === Number(id));
 if (!p) return;

 renderAdmin('products');

 const f = document.getElementById('addProductForm');

 f.elements.id.value = p.id;
 f.elements.name.value = p.name;
 f.elements.category.value = p.category;
 f.elements.price.value = p.price;
 f.elements.old.value = p.old || '';
 f.elements.image.value = p.image;
 f.elements.stock.value = p.stock ?? 99;
 f.elements.size.value = (p.size || []).join(',');
 f.elements.desc.value = p.desc || '';

 document.getElementById('productFormTitle').textContent = 'Edit product';
 document.getElementById('saveProductBtn').textContent = 'Update product ↗';
 document.getElementById('cancelEdit').style.display = 'inline-block';

 document.getElementById('imagePreview').innerHTML =
  `<img src="${p.image}" alt="Current product" style="width:110px;height:120px;object-fit:cover;border-radius:8px">`;
}

function deleteProduct(id) {
 if (!confirm('Delete this product?')) return;

 products = products.filter(p => p.id !== id);
 save();
 renderProducts();
 renderAdmin('products');
}

// Initial storefront rendering
renderProducts();
updateCart();


// ==========================================
// SUPABASE AUTHENTICATION
// ==========================================

const supabaseClient = window.supabase?.createClient(
 window.SUPABASE_URL,
 window.SUPABASE_PUBLISHABLE_KEY
);

let authMode = 'login';
let currentAuthUser = null;
let adminLoginRequested = false;

function authToast(message) {
 if (typeof toast === 'function') toast(message);
 else alert(message);
}

// Authentication modal
function openAuth(mode = 'login', adminIntent = false) {
 if (!supabaseClient) {
  authToast('Supabase configuration could not load.');
  return;
 }

 authMode = mode;
 adminLoginRequested = adminIntent;

 document.getElementById('authTitle').textContent =
  adminIntent
   ? 'Admin login'
   : mode === 'signup'
    ? 'Create customer account'
    : 'Customer login';

 document.getElementById('authSwitch').style.display =
  adminIntent ? 'none' : '';

 document.getElementById('authLogout').style.display =
  currentAuthUser ? '' : 'none';

 document.getElementById('authSubmit').textContent =
  mode === 'signup' ? 'Create account' : 'Login';

 document.querySelector('#authForm [name="fullName"]').style.display =
  mode === 'signup' ? '' : 'none';

 document.getElementById('authMessage').>Add a product +</button> <button class="small-btn" onclick="renderAdmin('orders')">View orders</button></div><div class="admin-box"><h3>Store note</h3><p style="color:#aab1b8;font-size:12px;line-height:1.7">This is a front-end demo dashboard. Products and demo orders are stored in this browser. Connect a secure backend before accepting real customer orders or payments.</p></div>`}
if(tab==='products'){el.innerHTML=`<p class="eyebrow">CATALOGUE MANAGEMENT</p><h1>Products & offers</h1><p>Add new items or edit product photos, prices, sizes and stock.</p><div class="admin-box"><h3 id="productFormTitle">Add new product</h3><form class="admin-form" id="addProductForm"><input type="hidden" name="id"><label>Product name<input name="name" required placeholder="e.g. Classic Polo Shirt"></label><label>Category<select name="category"><option>T-Shirts</option><option>Hoodies</option><option>Pants</option><option>Accessories</option></select></label><label>Price (BDT)<input name="price" type="number" min="1" required></label><label>Compare-at price (optional)<input name="old" type="number" min="0"></label><label>Product image URL<input name="image" placeholder="https://…"></label><label>Upload product photo<input name="imageFile" type="file" accept="image/*"></label><label>Stock quantity<input name="stock" type="number" min="0" value="10" required></label><label>Sizes (comma separated)<input name="size" value="S,M,L,XL"></label><label class="wide">Short description<input name="desc" placeholder="Product details"></label><div class="wide" id="imagePreview"></div><div class="wide" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn yellow" id="saveProductBtn">Save product ↗</button><button type="button" class="small-btn" id="cancelEdit" style="display:none">Cancel edit</button></div></form></div><div class="admin-box"><h3>Current products (${products.length})</h3><table class="admin-table"><thead><tr><th>Product</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead><tbody>${products.map(p=>`<tr><td><div style="display:flex;align-items:center;gap:8px"><img src="${p.image}" alt="" style="width:38px;height:44px;object-fit:cover;border-radius:5px"><span>${p.name}<br><small>${p.category}</small></span></div></td><td>${money(p.price)}</td><td>${Number(p.stock??99)}</td><td><button class="small-btn" onclick="editProduct(${p.id})">Edit</button> <button class="small-btn" onclick="deleteProduct(${p.id})">Delete</button></td></tr>`).join('')}</tbody></table></div>`;let form=document.getElementById('addProductForm');let imageData='';form.imageFile.onchange=()=>{let file=form.imageFile.files[0];if(!file)return;if(file.size>1500000){toast('Please choose an image under 1.5 MB');form.imageFile.value='';return}let reader=new FileReader();reader.onload=()=>{imageData=reader.result;document.getElementById('imagePreview').innerHTML=`<img src="${imageData}" alt="Preview" style="width:110px;height:120px;object-fit:cover;border-radius:8px">`};reader.readAsDataURL(file)};form.onsubmit=e=>{e.preventDefault();let f=new FormData(form),id=f.get('id'),existing=products.find(p=>p.id===Number(id));let image=imageData||f.get('image')||existing?.image;if(!image){toast('Add an image URL or upload a photo');return}let item={id:existing?existing.id:Date.now(),name:f.get('name'),category:f.get('category'),price:Number(f.get('price')),old:Number(f.get('old'))||0,image,stock:Number(f.get('stock')),size:f.get('size').split(',').map(x=>x.trim()).filter(Boolean),desc:f.get('desc'),tag:existing?.tag||'NEW'};if(existing)products=products.map(p=>p.id===existing.id?item:p);else products.unshift(item);save();renderProducts();renderAdmin('products');toast(existing?'Product updated':'Product added')};document.getElementById('cancelEdit').onclick=()=>renderAdmin('products');}
if(tab==='orders'){el.innerHTML=`<p class="eyebrow">ORDER MANAGEMENT</p><h1>Customer orders</h1><p>Orders submitted from this browser demo.</p><div class="admin-box"><table class="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Phone</th><th>Total</th><th>Payment</th></tr></thead><tbody>${orders.length?orders.map(o=>`<tr><td>${o.id}<br><small>${o.date}</small></td><td>${o.name}<br><small>${o.address}</small></td><td>${o.phone}</td><td>${money(o.total)}</td><td>${o.payment}</td></tr>`).join(''):'<tr><td colspan="5">No demo orders yet.</td></tr>'}</tbody></table></div>`}
if(tab==='settings'){el.innerHTML=`<p class="eyebrow">STORE SETTINGS</p><h1>Store settings</h1><p>Basic store details and offer setup.</p><div class="admin-box"><h3>Current campaign</h3><form class="admin-form" id="offerForm"><label>Offer title<input name="title" value="20% OFF YOUR FIRST ORDER"></label><label>Discount code<input name="code" value="FIRST20"></label><label>Discount percentage<input name="discount" type="number" value="20" min="1" max="90"></label><label>Offer status<select name="status"><option>Active</option><option>Paused</option></select></label><button class="btn yellow">Save offer settings ↗</button></form></div><div class="admin-box"><h3>Store contact</h3><p style="font-size:12px;color:#aab1b8">Add your official phone number, email, social links and delivery policy here when you connect the live store.</p></div>`;document.getElementById('offerForm').onsubmit=e=>{e.preventDefault();toast('Offer settings saved in demo')};}}
function editProduct(id){let p=products.find(x=>x.id===Number(id));if(!p)return;renderAdmin('products');let f=document.getElementById('addProductForm');f.elements.id.value=p.id;f.elements.name.value=p.name;f.elements.category.value=p.category;f.elements.price.value=p.price;f.elements.old.value=p.old||'';f.elements.image.value=p.image;f.elements.stock.value=p.stock??99;f.elements.size.value=(p.size||[]).join(',');f.elements.desc.value=p.desc||'';document.getElementById('productFormTitle').textContent='Edit product';document.getElementById('saveProductBtn').textContent='Update product ↗';document.getElementById('cancelEdit').style.display='inline-block';document.getElementById('imagePreview').innerHTML=`<img src="${p.image}" alt="Current product" style="width:110px;height:120px;object-fit:cover;border-radius:8px">`;}
function deleteProduct(id){if(!confirm('Delete this product?'))return;products=products.filter(p=>p.id!==id);save();renderProducts();renderAdmin('products')}
renderProducts();updateCart();


// --- Supabase Authentication: customer accounts + protected admin entry ---
const supabaseClient = window.supabase?.createClient(
  window.SUPABASE_URL,
  window.SUPABASE_PUBLISHABLE_KEY
);
let authMode = 'login';
let currentAuthUser = null;
function authToast(message){ if(typeof toast==='function') toast(message); else alert(message); }
function openAuth(mode='login', adminIntent=false){
  if(!supabaseClient){authToast('Supabase configuration could not load.');return;}
  authMode=mode;
  document.getElementById('authTitle').textContent = adminIntent ? 'Admin login' : (mode==='signup'?'Create customer account':'Customer login');
  document.getElementById('authSwitch').style.display=adminIntent?'none':'';
  document.getElementById('authLogout').style.display=currentAuthUser?'':'none';
  document.getElementById('authSubmit').textContent=mode==='signup'?'Create account':'Login';
  document.querySelector('#authForm [name="fullName"]').style.display=mode==='signup'?'':'none';
  document.getElementById('authMessage').textContent=adminIntent
    ? 'Sign in with the email and password of an admin account.'
    : 'Sign in or create an account to manage your customer profile.';
  document.getElementById('profileInfo').textContent=currentAuthUser
    ? `Signed in: ${currentAuthUser.email}` : '';
  openModal('authModal');
}
async function refreshAuth(){
  if(!supabaseClient)return;
  const {data:{session}}=await supabaseClient.auth.getSession();
  currentAuthUser=session?.user||null;
  const b=document.getElementById('accountOpen');
  if(b)b.textContent=currentAuthUser?'My Account':'Account';
}
document.getElementById('accountOpen')?.addEventListener('click',async()=>{
  await refreshAuth();openAuth('login',false);
});
document.getElementById('adminOpen')?.addEventListener('click',async()=>{
  await refreshAuth();
  if(!currentAuthUser){openAuth('login',true);return;}
  if(currentAuthUser.app_metadata?.role!=='admin'){
    openAuth('login',true);
    document.getElementById('authMessage').textContent='This account is not an admin. Ask the store owner to grant admin access securely.';
    return;
  }
  document.getElementById('adminPanel').classList.add('open');renderAdmin('overview');
});
document.getElementById('footerAdmin')?.addEventListener('click',async e=>{
  e.preventDefault();document.getElementById('adminOpen').click();
});
document.getElementById('authSwitch')?.addEventListener('click',()=>{
  authMode=authMode==='login'?'signup':'login';
  document.getElementById('authTitle').textContent=authMode==='signup'?'Create customer account':'Customer login';
  document.getElementById('authSubmit').textContent=authMode==='signup'?'Create account':'Login';
  document.querySelector('#authForm [name="fullName"]').style.display=authMode==='signup'?'':'none';
  document.getElementById('authSwitch').textContent=authMode==='signup'?'Already have an account? Login':'Need an account? Sign up';
});
document.getElementById('authForm')?.addEventListener('submit',async e=>{
  e.preventDefault();
  if(!supabaseClient){authToast('Supabase is not configured.');return;}
  const f=new FormData(e.target),email=String(f.get('email')).trim(),password=String(f.get('password'));
  const fullName=String(f.get('fullName')||'').trim();
  const submit=document.getElementById('authSubmit');submit.disabled=true;
  try{
    if(authMode==='signup'){
      const {data,error}=await supabaseClient.auth.signUp({email,password,options:{data:{full_name:fullName}}});
      if(error)throw error;
      if(data.session){currentAuthUser=data.user;authToast('Account created and signed in.');closeAll();}
      else{document.getElementById('authMessage').textContent='Account created. Check your email to confirm, then log in.';}
    }else{
      const {data,error}=await supabaseClient.auth.signInWithPassword({email,password});
      if(error)throw error;
      currentAuthUser=data.user;
      if(document.getElementById('adminTitle') && currentAuthUser.app_metadata?.role!=='admin'){
        authToast('Login successful. This account is a customer account, not an admin.');
      }else{authToast('Login successful.');closeAll();}
    }
    await refreshAuth();
  }catch(err){document.getElementById('authMessage').textContent=err.message||'Authentication failed.';}
  finally{submit.disabled=false;}
});
document.getElementById('authLogout')?.addEventListener('click',async()=>{
  const {error}=await supabaseClient.auth.signOut();
  if(error){authToast(error.message);return;}
  currentAuthUser=null;await refreshAuth();closeAll();authToast('Logged out.');
});
supabaseClient?.auth.onAuthStateChange((_event,session)=>{
  currentAuthUser=session?.user||null;
  const b=document.getElementById('accountOpen');if(b)b.textContent=currentAuthUser?'My Account':'Account';
});
refreshAuth();
