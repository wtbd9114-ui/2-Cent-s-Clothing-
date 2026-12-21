// Delivery charge, server-side checkout, order status, password reset, new order alert
let delivery={inside_dhaka:0,outside_dhaka:0};
const cf=$('checkoutForm');
cf.payment.closest('label').insertAdjacentHTML('beforebegin','<label>Delivery area<select name="area"><option value="inside">Inside Dhaka</option><option value="outside">Outside Dhaka</option></select></label>');
cf.payment.closest('label').insertAdjacentHTML('afterend','<label>Transaction ID (if paid by mobile banking)<input name="reference"></label>');
const showTotal=()=>{const fee=+delivery[cf.area.value+'_dhaka']||0,s=cart.reduce((a,x)=>a+x.price*x.qty,0);$('checkoutTotal').textContent=money(payable(s)+fee)+(fee?' (delivery '+money(fee)+')':'')};
const baseCart=updateCart;updateCart=()=>{baseCart();showTotal()};
cf.area.onchange=showTotal;
async function loadDelivery(){const {data}=await sb.from('store_settings').select('value').eq('key','delivery').maybeSingle();if(data)delivery=data.value;showTotal()}
cf.onsubmit=async e=>{
  e.preventDefault();const f=new FormData(cf);
  if(!user){closeAll();toast('Please log in to order');openAuth();return}
  if(cart.some(x=>!uuid(x.id))){toast('These sample items cannot be ordered yet');return}
  const btn=cf.querySelector('button');btn.disabled=true;
  const {data,error}=await sb.rpc('place_order',{p:{...Object.fromEntries(f),items:cart.map(x=>({id:x.id,size:x.size,qty:x.qty}))}});
  btn.disabled=false;if(error){toast(error.message);return}
  cart=[];cf.reset();updateCart();closeAll();await loadStore();toast('Order placed. Total '+money(data.total));
};
const baseAdmin=renderAdmin;
renderAdmin=async tab=>{
  await baseAdmin(tab);const el=$('adminContent');
  if(tab==='settings'){
    el.insertAdjacentHTML('beforeend',box('Delivery charge (BDT)',`<form class="admin-form" id="df"><label>Inside Dhaka<input name="inside_dhaka" type="number" min="0" value="${+delivery.inside_dhaka}"></label><label>Outside Dhaka<input name="outside_dhaka" type="number" min="0" value="${+delivery.outside_dhaka}"></label><button class="btn yellow">Save</button></form>`));
    $('df').onsubmit=async e=>{e.preventDefault();const d=new FormData(e.target),value={inside_dhaka:+d.get('inside_dhaka'),outside_dhaka:+d.get('outside_dhaka')};const {error}=await sb.from('store_settings').upsert({key:'delivery',value});if(!error)delivery=value;toast(error?error.message:'Saved')};
  }
  if(tab==='orders'){
    const {data}=await sb.from('orders').select('id,status,payment_reference,created_at').order('created_at',{ascending:false});
    el.querySelectorAll('.admin-table tr').forEach((tr,i)=>{const o=data?.[i];if(!o)return;const td=tr.insertCell();td.innerHTML=`<select>${['pending','confirmed','processing','shipped','delivered','cancelled'].map(s=>`<option ${s===o.status?'selected':''}>${s}</option>`).join('')}</select><br>${o.payment_reference?'TrxID: '+esc(o.payment_reference):''}`;const s=td.querySelector('select');s.disabled=o.status==='cancelled';s.onchange=async()=>{const {error}=await sb.from('orders').update({status:s.value}).eq('id',o.id);toast(error?error.message:'Status updated');await loadStore();renderAdmin('orders')}});
  }
};
// forgot password
$('authSwitch').insertAdjacentHTML('afterend','<button class="small-btn" id="forgot" type="button">Forgot password?</button><form id="newPass" class="checkout-form" style="display:none"><label>New password<input name="password" type="password" minlength="8" required></label><button class="btn yellow full">Set new password</button></form>');
const baseDraw=drawAuth;drawAuth=()=>{baseDraw();$('newPass').style.display='none';$('forgot').style.display=user?'none':''};
$('forgot').onclick=async()=>{const email=$('authForm').email.value.trim();if(!email){say('Type your email first.');return}const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});say(error?error.message:'Check your email for the reset link.')};
$('newPass').onsubmit=async e=>{e.preventDefault();const {error}=await sb.auth.updateUser({password:new FormData(e.target).get('password')});if(error){say(error.message);return}e.target.reset();closeAll();toast('Password changed')};
sb?.auth.onAuthStateChange(ev=>{if(ev==='PASSWORD_RECOVERY')setTimeout(()=>{openModal('authModal');['authForm','profileForm','authSwitch','forgot','authLogout'].forEach(i=>$(i).style.display='none');$('newPass').style.display='';say('Choose a new password.')},500)});
// new order alert while the site is open for an admin
let seen=null;
setInterval(async()=>{if(!isAdmin()){seen=null;return}const {count,error}=await sb.from('orders').select('id',{count:'exact',head:true});if(error)return;if(seen!==null&&count>seen){toast('New order received');document.title='(New order) 2 Cents'}seen=count},30000);
if(sb)loadDelivery();
