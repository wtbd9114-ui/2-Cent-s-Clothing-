-- Run AFTER supabase-schema.sql and login-setup.sql
create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); oid uuid := gen_random_uuid(); it record; pr public.products;
  sub numeric := 0; disc numeric := 0; fee numeric := 0;
  method text := coalesce(p->>'payment',''); ref text := trim(coalesce(p->>'reference',''));
begin
  if uid is null then raise exception 'Please log in'; end if;
  if trim(coalesce(p->>'name',''))='' or trim(coalesce(p->>'phone',''))='' or trim(coalesce(p->>'address',''))='' then raise exception 'Name, phone and address are required'; end if;
  if coalesce(jsonb_array_length(p->'items'),0)=0 then raise exception 'Your bag is empty'; end if;
  if method <> 'Cash on Delivery' then
    if not exists (select 1 from public.store_settings s, jsonb_array_elements(s.value->'list') m where s.key='payments' and m->>'name'=method) then raise exception 'Payment method not available'; end if;
    if ref='' then raise exception 'Enter the transaction ID'; end if;
  end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));
  select coalesce((value->>(case when p->>'area'='inside' then 'inside_dhaka' else 'outside_dhaka' end))::numeric,0) into fee from public.store_settings where key='delivery';
  fee := coalesce(fee,0);
  insert into public.orders(id,user_id,customer_name,phone,delivery_address,payment_method,payment_reference,customer_note,subtotal,total)
  values(oid,uid,p->>'name',p->>'phone',p->>'address',method,ref,coalesce(p->>'note',''),0,0);
  for it in select * from jsonb_to_recordset(p->'items') as x(id uuid, size text, qty int) order by id loop
    select * into pr from public.products where id=it.id and is_active for update;
    if not found then raise exception 'A product is no longer available'; end if;
    if it.qty is null or it.qty<1 or pr.stock<it.qty then raise exception 'Not enough stock: %', pr.name; end if;
    update public.products set stock=stock-it.qty where id=pr.id;
    insert into public.order_items(order_id,product_id,product_name,unit_price,quantity,selected_size) values(oid,pr.id,pr.name,pr.price,it.qty,coalesce(it.size,''));
    sub := sub + pr.price*it.qty;
  end loop;
  if upper(trim(coalesce(p->>'coupon','')))='FIRST20' and not exists(select 1 from public.orders where user_id=uid and id<>oid and status<>'cancelled') then disc := round(sub*0.2); end if;
  update public.orders set subtotal=sub, discount_amount=disc, delivery_charge=fee, total=sub-disc+fee where id=oid;
  return jsonb_build_object('total', sub-disc+fee);
end $$;
revoke execute on function public.place_order(jsonb) from public, anon;
grant execute on function public.place_order(jsonb) to authenticated;
-- orders can now only be created through place_order
drop policy if exists "Customers create own orders" on public.orders;
drop policy if exists "Customers create own order items" on public.order_items;
-- cancelling returns stock; a cancelled order stays cancelled
create or replace function public.on_order_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status='cancelled' and new.status<>'cancelled' then raise exception 'Cancelled order cannot be reopened'; end if;
  if new.status='cancelled' and old.status<>'cancelled' then
    update public.products pr set stock=pr.stock+i.q from (select product_id, sum(quantity) q from public.order_items where order_id=new.id group by product_id) i where pr.id=i.product_id;
  end if;
  return new;
end $$;
drop trigger if exists order_status on public.orders;
create trigger order_status before update of status on public.orders for each row execute function public.on_order_status();
