-- One-line fix: recreates only veloura_replace_state with explicit DELETE filters.
-- Paste into Supabase SQL Editor -> New query -> Run.

create or replace function public.veloura_replace_state(state jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if state is null or jsonb_typeof(state) <> 'object' then
    raise exception 'Invalid VELOURA state';
  end if;

  -- Explicit WHERE clauses keep this compatible with hosts that reject
  -- unfiltered DELETE statements (including inside SECURITY DEFINER functions).
  delete from public.order_items where true;
  delete from public.orders where true;
  delete from public.products where true;
  delete from public.messages where true;
  delete from public.subscribers where true;
  delete from public.reviews where true;
  delete from public.categories where true;
  delete from public.customers where true;
  delete from public.veloura_meta where true;

  insert into public.veloura_meta (id, version, created_at, settings, counters, updated_at)
  values (
    'main',
    coalesce((state->>'version')::integer, 2),
    coalesce((state->>'createdAt')::timestamptz, now()),
    coalesce(state->'settings', '{}'::jsonb),
    coalesce(state->'counters', '{"order":1}'::jsonb),
    now()
  );

  insert into public.customers (id, name, email, phone, city, password_hash, salt, created_at, last_login_at)
  select
    e->>'id',
    coalesce(e->>'name', ''),
    coalesce(e->>'email', ''),
    coalesce(e->>'phone', ''),
    coalesce(e->>'city', ''),
    coalesce(e->>'passwordHash', ''),
    coalesce(e->>'salt', ''),
    coalesce((e->>'createdAt')::timestamptz, now()),
    nullif(e->>'lastLoginAt', '')::timestamptz
  from jsonb_array_elements(coalesce(state->'customers', '[]'::jsonb)) as e;

  -- Insert categories first without parents, then apply parent links.
  insert into public.categories (
    id, slug, name, blurb, image, image_path, i18n, parent_id, active, featured,
    display_order, seo_title, seo_description, created_at, updated_at
  )
  select
    e->>'id',
    coalesce(e->>'slug', e->>'id'),
    coalesce(e->>'name', ''),
    coalesce(e->>'blurb', ''),
    coalesce(e->>'image', ''),
    coalesce(e->>'imagePath', e->>'image', ''),
    coalesce(e->'i18n', '{}'::jsonb),
    null,
    coalesce((e->>'active')::boolean, true),
    coalesce((e->>'featured')::boolean, false),
    coalesce((e->>'displayOrder')::integer, 0),
    coalesce(e->>'seoTitle', ''),
    coalesce(e->>'seoDescription', ''),
    coalesce((e->>'createdAt')::timestamptz, now()),
    coalesce((e->>'updatedAt')::timestamptz, now())
  from jsonb_array_elements(coalesce(state->'categories', '[]'::jsonb)) as e;

  update public.categories c
  set parent_id = nullif(e->>'parentId', '')
  from jsonb_array_elements(coalesce(state->'categories', '[]'::jsonb)) as e
  where c.id = e->>'id' and nullif(e->>'parentId', '') is not null;

  insert into public.products (
    id, slug, name, category, price, compare_at_price, image, image_path, short, description,
    ingredients, benefits, size, rating, reviews, tags, promo_eligible, stock,
    low_stock_threshold, status, visible, featured, i18n, created_at, updated_at
  )
  select
    e->>'id',
    coalesce(e->>'slug', e->>'id'),
    coalesce(e->>'name', ''),
    e->>'category',
    coalesce((e->>'price')::numeric, 0),
    nullif(e->>'compareAtPrice', '')::numeric,
    coalesce(e->>'image', ''),
    coalesce(e->>'imagePath', e->>'image', ''),
    coalesce(e->>'short', ''),
    coalesce(e->>'description', ''),
    coalesce(array(select jsonb_array_elements_text(coalesce(e->'ingredients', '[]'::jsonb))), '{}'),
    coalesce(array(select jsonb_array_elements_text(coalesce(e->'benefits', '[]'::jsonb))), '{}'),
    coalesce(e->>'size', ''),
    coalesce((e->>'rating')::numeric, 0),
    coalesce((e->>'reviews')::integer, 0),
    coalesce(array(select jsonb_array_elements_text(coalesce(e->'tags', '[]'::jsonb))), '{}'),
    coalesce((e->>'promoEligible')::boolean, false),
    coalesce((e->>'stock')::integer, 0),
    coalesce((e->>'lowStockThreshold')::integer, 0),
    coalesce(e->>'status', 'active'),
    coalesce((e->>'visible')::boolean, true),
    coalesce((e->>'featured')::boolean, false),
    coalesce(e->'i18n', '{}'::jsonb),
    coalesce((e->>'createdAt')::timestamptz, now()),
    coalesce((e->>'updatedAt')::timestamptz, now())
  from jsonb_array_elements(coalesce(state->'products', '[]'::jsonb)) as e;

  insert into public.orders (
    id, number, invoice_number, status, payment_status, locale, payment_method, customer_id,
    customer, subtotal, discount, delivery, total, currency, add_on_applied, timeline,
    internal_note, tracking_number, is_demo, created_at, updated_at
  )
  select
    e->>'id',
    coalesce(e->>'number', e->>'id'),
    coalesce(e->>'invoiceNumber', ''),
    coalesce(e->>'status', 'pending'),
    coalesce(e->>'paymentStatus', 'awaiting_collection'),
    coalesce(e->>'locale', 'en'),
    coalesce(e->>'paymentMethod', 'cod'),
    nullif(e->>'customerId', ''),
    coalesce(e->'customer', '{}'::jsonb),
    coalesce((e->>'subtotal')::numeric, 0),
    coalesce((e->>'discount')::numeric, 0),
    coalesce((e->>'delivery')::numeric, 0),
    coalesce((e->>'total')::numeric, 0),
    coalesce(e->>'currency', 'TND'),
    coalesce((e->>'addOnApplied')::boolean, false),
    coalesce(e->'timeline', '[]'::jsonb),
    coalesce(e->>'internalNote', ''),
    nullif(e->>'trackingNumber', ''),
    coalesce((e->>'isDemo')::boolean, false),
    coalesce((e->>'createdAt')::timestamptz, now()),
    coalesce((e->>'updatedAt')::timestamptz, now())
  from jsonb_array_elements(coalesce(state->'orders', '[]'::jsonb)) as e;

  insert into public.order_items (
    id, order_id, product_id, slug, name, image, size, unit_price, qty, line_total,
    promo_eligible, i18n, item_index
  )
  select
    concat(o.elem->>'id', '-item-', item.ord),
    o.elem->>'id',
    coalesce(item.elem->>'productId', ''),
    coalesce(item.elem->>'slug', ''),
    coalesce(item.elem->>'name', ''),
    coalesce(item.elem->>'image', ''),
    coalesce(item.elem->>'size', ''),
    coalesce((item.elem->>'unitPrice')::numeric, 0),
    coalesce((item.elem->>'qty')::integer, 1),
    coalesce((item.elem->>'lineTotal')::numeric, 0),
    coalesce((item.elem->>'promoEligible')::boolean, false),
    coalesce(item.elem->'i18n', '{}'::jsonb),
    item.ord::integer
  from jsonb_array_elements(coalesce(state->'orders', '[]'::jsonb)) with ordinality as o(elem, ord)
  cross join lateral jsonb_array_elements(coalesce(o.elem->'items', '[]'::jsonb)) with ordinality as item(elem, ord);

  insert into public.messages (id, name, email, subject, body, status, created_at)
  select
    e->>'id',
    coalesce(e->>'name', ''),
    coalesce(e->>'email', ''),
    coalesce(e->>'subject', ''),
    coalesce(e->>'body', ''),
    coalesce(e->>'status', 'new'),
    coalesce((e->>'createdAt')::timestamptz, now())
  from jsonb_array_elements(coalesce(state->'messages', '[]'::jsonb)) as e;

  insert into public.subscribers (id, email, source, created_at)
  select
    e->>'id',
    coalesce(e->>'email', ''),
    coalesce(e->>'source', ''),
    coalesce((e->>'createdAt')::timestamptz, now())
  from jsonb_array_elements(coalesce(state->'subscribers', '[]'::jsonb)) as e;

  insert into public.reviews (id, product_slug, product_name, author, city, rating, text, status, created_at)
  select
    e->>'id',
    coalesce(e->>'productSlug', ''),
    coalesce(e->>'productName', ''),
    coalesce(e->>'author', ''),
    coalesce(e->>'city', ''),
    coalesce((e->>'rating')::integer, 5),
    coalesce(e->>'text', ''),
    coalesce(e->>'status', 'pending'),
    coalesce((e->>'createdAt')::timestamptz, now())
  from jsonb_array_elements(coalesce(state->'reviews', '[]'::jsonb)) as e;
end;
$$;

revoke all on function public.veloura_replace_state(jsonb) from public, anon, authenticated;
grant execute on function public.veloura_replace_state(jsonb) to service_role;

