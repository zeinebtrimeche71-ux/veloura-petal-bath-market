-- VELOURA normalized Supabase schema.
-- Paste this into Supabase Dashboard -> SQL Editor -> New query -> Run.
-- It creates only structure, policies and server functions. No customer data or secrets are included.
-- The old single-row veloura_state table is removed; all data lives in relational tables.

-- ---------------------------------------------------------------------------
-- Utility: keep the category tree acyclic.
-- ---------------------------------------------------------------------------
create or replace function public.veloura_categories_prevent_cycle()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_parent_id text := new.parent_id;
  v_steps integer := 0;
begin
  if v_parent_id is null then
    return new;
  end if;

  while v_parent_id is not null loop
    if v_parent_id = new.id then
      raise exception 'A category cannot be nested inside itself';
    end if;
    v_steps := v_steps + 1;
    if v_steps > 100 then
      raise exception 'Category parent chain is too deep';
    end if;
    select parent_id into v_parent_id from public.categories where id = v_parent_id;
  end loop;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
drop table if exists public.veloura_state;

create table if not exists public.veloura_meta (
  id text primary key check (id = 'main'),
  version integer not null default 2,
  created_at timestamptz not null default now(),
  settings jsonb not null default '{}'::jsonb,
  counters jsonb not null default '{"order":1}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id text primary key,
  slug text not null unique,
  name text not null,
  blurb text not null default '',
  image text not null default '',
  image_path text not null default '',
  i18n jsonb not null default '{}'::jsonb,
  parent_id text references public.categories(id) on delete set null,
  active boolean not null default true,
  featured boolean not null default false,
  display_order integer not null default 0,
  seo_title text not null default '',
  seo_description text not null default '',
  created_at timestamptz not null,
  updated_at timestamptz not null,
  constraint categories_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint categories_not_self_parent check (parent_id is null or parent_id <> id)
);

drop trigger if exists categories_prevent_cycle on public.categories;
create trigger categories_prevent_cycle
before insert or update of parent_id on public.categories
for each row execute function public.veloura_categories_prevent_cycle();

create index if not exists categories_public_idx on public.categories (active, display_order);
create index if not exists categories_parent_idx on public.categories (parent_id);

create table if not exists public.products (
  id text primary key,
  slug text not null unique,
  name text not null,
  category text not null references public.categories(id) on delete restrict,
  price numeric(12, 3) not null check (price >= 0),
  compare_at_price numeric(12, 3),
  image text not null default '',
  image_path text not null default '',
  short text not null default '',
  description text not null default '',
  ingredients text[] not null default '{}',
  benefits text[] not null default '{}',
  size text not null default '',
  rating numeric(3, 2) not null default 0,
  reviews integer not null default 0,
  tags text[] not null default '{}',
  promo_eligible boolean not null default false,
  stock integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 0,
  status text not null default 'active' check (status in ('active', 'draft', 'archived')),
  visible boolean not null default true,
  featured boolean not null default false,
  i18n jsonb not null default '{}'::jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  constraint products_tags_check check (tags <@ array['bestseller', 'new']::text[])
);

create index if not exists products_public_idx on public.products (status, visible, featured);
create index if not exists products_category_idx on public.products (category);
create index if not exists products_slug_idx on public.products (slug);

create table if not exists public.customers (
  id text primary key,
  name text not null,
  email text not null unique,
  phone text not null default '',
  city text not null default '',
  password_hash text not null,
  salt text not null,
  created_at timestamptz not null,
  last_login_at timestamptz
);

create table if not exists public.orders (
  id text primary key,
  number text not null unique,
  invoice_number text not null,
  status text not null check (status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')),
  payment_status text not null check (payment_status in ('awaiting_collection', 'unpaid', 'paid', 'refunded')),
  locale text not null default 'en' check (locale in ('en', 'ar', 'fr')),
  payment_method text not null default 'cod' check (payment_method in ('cod', 'card')),
  customer_id text references public.customers(id) on delete set null,
  -- Delivery details are a snapshot so later account edits never rewrite an order.
  customer jsonb not null,
  subtotal numeric(12, 3) not null,
  discount numeric(12, 3) not null,
  delivery numeric(12, 3) not null,
  total numeric(12, 3) not null,
  currency text not null default 'TND',
  add_on_applied boolean not null default false,
  timeline jsonb not null default '[]'::jsonb,
  internal_note text not null default '',
  tracking_number text,
  is_demo boolean not null default false,
  created_at timestamptz not null,
  updated_at timestamptz not null
);

create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_customer_idx on public.orders (customer_id);

create table if not exists public.order_items (
  id text primary key,
  order_id text not null references public.orders(id) on delete cascade,
  product_id text not null,
  slug text not null,
  name text not null,
  image text not null default '',
  size text not null default '',
  unit_price numeric(12, 3) not null,
  qty integer not null check (qty > 0),
  line_total numeric(12, 3) not null,
  promo_eligible boolean not null default false,
  i18n jsonb not null default '{}'::jsonb,
  item_index integer not null default 0
);

create index if not exists order_items_order_idx on public.order_items (order_id, item_index);

create table if not exists public.messages (
  id text primary key,
  name text not null,
  email text not null,
  subject text not null default '',
  body text not null default '',
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at timestamptz not null
);

create table if not exists public.subscribers (
  id text primary key,
  email text not null unique,
  source text not null default '',
  created_at timestamptz not null
);

create table if not exists public.reviews (
  id text primary key,
  product_slug text not null,
  product_name text not null default '',
  author text not null,
  city text not null default '',
  rating integer not null check (rating between 1 and 5),
  text text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null
);

create index if not exists reviews_public_idx on public.reviews (status, created_at desc);
create index if not exists reviews_product_idx on public.reviews (product_slug);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- Public visitors may read only active catalogue data and approved reviews.
-- Everything else is reachable only through server functions using service_role.
-- ---------------------------------------------------------------------------
alter table public.veloura_meta enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.messages enable row level security;
alter table public.subscribers enable row level security;
alter table public.reviews enable row level security;

revoke all on table public.veloura_meta, public.customers, public.orders, public.order_items,
  public.messages, public.subscribers from anon, authenticated;
revoke all on table public.categories, public.products, public.reviews from anon, authenticated;

grant select on table public.categories to anon, authenticated;
grant select on table public.products to anon, authenticated;
grant select on table public.reviews to anon, authenticated;
grant all on table public.veloura_meta, public.categories, public.products, public.customers,
  public.orders, public.order_items, public.messages, public.subscribers, public.reviews to service_role;

drop policy if exists "public reads active categories" on public.categories;
create policy "public reads active categories"
on public.categories for select to anon, authenticated
using (active = true);

drop policy if exists "public reads active products" on public.products;
create policy "public reads active products"
on public.products for select to anon, authenticated
using (status = 'active');

drop policy if exists "public reads approved reviews" on public.reviews;
create policy "public reads approved reviews"
on public.reviews for select to anon, authenticated
using (status = 'approved');

-- ---------------------------------------------------------------------------
-- State reader: reconstructs the exact application document from normalized tables.
-- ---------------------------------------------------------------------------
create or replace function public.veloura_read_state()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select
    case
      when not exists (select 1 from public.veloura_meta where id = 'main') then null::jsonb
      else jsonb_build_object(
        'version', (select version from public.veloura_meta where id = 'main'),
        'createdAt', (select created_at from public.veloura_meta where id = 'main'),
        'settings', coalesce((select settings from public.veloura_meta where id = 'main'), '{}'::jsonb),
        'counters', coalesce((select counters from public.veloura_meta where id = 'main'), '{"order":1}'::jsonb),
        'categories', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', id,
            'slug', slug,
            'name', name,
            'blurb', blurb,
            'image', image,
            'imagePath', image_path,
            'i18n', i18n,
            'parentId', parent_id,
            'active', active,
            'featured', featured,
            'displayOrder', display_order,
            'seoTitle', seo_title,
            'seoDescription', seo_description,
            'createdAt', created_at,
            'updatedAt', updated_at
          ) order by display_order, name)
          from public.categories
        ), '[]'::jsonb),
        'products', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', id,
            'slug', slug,
            'name', name,
            'category', category,
            'price', price,
            'compareAtPrice', compare_at_price,
            'image', image,
            'imagePath', image_path,
            'short', short,
            'description', description,
            'ingredients', to_jsonb(ingredients),
            'benefits', to_jsonb(benefits),
            'size', size,
            'rating', rating,
            'reviews', reviews,
            'tags', to_jsonb(tags),
            'promoEligible', promo_eligible,
            'stock', stock,
            'lowStockThreshold', low_stock_threshold,
            'status', status,
            'visible', visible,
            'featured', featured,
            'i18n', i18n,
            'createdAt', created_at,
            'updatedAt', updated_at
          ) order by slug)
          from public.products
        ), '[]'::jsonb),
        'customers', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', id,
            'name', name,
            'email', email,
            'phone', phone,
            'city', city,
            'createdAt', created_at,
            'lastLoginAt', last_login_at,
            'passwordHash', password_hash,
            'salt', salt
          ) order by created_at)
          from public.customers
        ), '[]'::jsonb),
        'orders', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', o.id,
            'number', o.number,
            'invoiceNumber', o.invoice_number,
            'status', o.status,
            'paymentStatus', o.payment_status,
            'locale', o.locale,
            'paymentMethod', o.payment_method,
            'customerId', o.customer_id,
            'customer', o.customer,
            'items', coalesce((
              select jsonb_agg(jsonb_build_object(
                'productId', i.product_id,
                'slug', i.slug,
                'name', i.name,
                'image', i.image,
                'size', i.size,
                'unitPrice', i.unit_price,
                'qty', i.qty,
                'lineTotal', i.line_total,
                'promoEligible', i.promo_eligible,
                'i18n', i.i18n
              ) order by i.item_index)
              from public.order_items i where i.order_id = o.id
            ), '[]'::jsonb),
            'subtotal', o.subtotal,
            'discount', o.discount,
            'delivery', o.delivery,
            'total', o.total,
            'currency', o.currency,
            'addOnApplied', o.add_on_applied,
            'timeline', o.timeline,
            'internalNote', o.internal_note,
            'trackingNumber', o.tracking_number,
            'createdAt', o.created_at,
            'updatedAt', o.updated_at,
            'isDemo', o.is_demo
          ) order by o.created_at desc)
          from public.orders o
        ), '[]'::jsonb),
        'messages', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', id,
            'name', name,
            'email', email,
            'subject', subject,
            'body', body,
            'status', status,
            'createdAt', created_at
          ) order by created_at desc)
          from public.messages
        ), '[]'::jsonb),
        'subscribers', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', id,
            'email', email,
            'source', source,
            'createdAt', created_at
          ) order by created_at desc)
          from public.subscribers
        ), '[]'::jsonb),
        'reviews', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', id,
            'productSlug', product_slug,
            'productName', product_name,
            'author', author,
            'city', city,
            'rating', rating,
            'text', text,
            'status', status,
            'createdAt', created_at
          ) order by created_at desc)
          from public.reviews
        ), '[]'::jsonb)
      )
    end;
$$;

-- ---------------------------------------------------------------------------
-- State writer: atomically replaces all normalized tables from an application document.
-- Used by the server adapter so existing services keep calling commit(db).
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- Atomic checkout: validates stock, decrements it and writes order + items.
-- The application still computes totals; this RPC prevents overselling races.
-- ---------------------------------------------------------------------------
create or replace function public.veloura_place_order(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order jsonb := payload->'order';
  v_lines jsonb := coalesce(payload->'lines', '[]'::jsonb);
  v_line jsonb;
  v_item jsonb;
  v_product public.products%rowtype;
  v_slug text;
  v_qty integer;
  v_order_id text := v_order->>'id';
  v_seq integer;
  v_number text;
  v_invoice text;
  v_row record;
begin
  if not exists (select 1 from public.veloura_meta where id = 'main') then
    return jsonb_build_object('ok', false, 'code', 'closed');
  end if;

  if coalesce((select settings->>'storeOpen' from public.veloura_meta where id = 'main'), 'true')::boolean = false then
    return jsonb_build_object('ok', false, 'code', 'closed');
  end if;

  -- Serialise concurrent checkouts against the same catalogue.
  perform pg_advisory_xact_lock(hashtext('veloura-order'));

  -- Generate the sequence and numbers inside the lock so concurrent checkouts
  -- cannot receive the same order number.
  select coalesce((counters->>'order')::integer, 1)
  into v_seq
  from public.veloura_meta
  where id = 'main';
  v_number := 'VLR-' || extract(year from now())::text || '-' || lpad(v_seq::text, 4, '0');
  v_invoice := 'INV-' || lpad(v_seq::text, 4, '0');

  for v_line in select elem from jsonb_array_elements(v_lines) as t(elem) loop
    v_slug := v_line->>'slug';
    v_qty := coalesce((v_line->>'qty')::integer, 0);

    select * into v_product from public.products where slug = v_slug for update;
    if not found or v_product.status <> 'active' then
      return jsonb_build_object('ok', false, 'code', 'invalid');
    end if;
    if v_qty <= 0 or v_qty > 20 then
      return jsonb_build_object('ok', false, 'code', 'invalid');
    end if;
    if v_product.stock < v_qty then
      return jsonb_build_object(
        'ok', false,
        'code', 'stock',
        'product', v_product.name,
        'stock', v_product.stock
      );
    end if;

    update public.products
    set stock = stock - v_qty, updated_at = now()
    where id = v_product.id;
  end loop;

  insert into public.orders (
    id, number, invoice_number, status, payment_status, locale, payment_method, customer_id,
    customer, subtotal, discount, delivery, total, currency, add_on_applied, timeline,
    internal_note, tracking_number, is_demo, created_at, updated_at
  )
  values (
    v_order_id,
    v_number,
    v_invoice,
    coalesce(v_order->>'status', 'pending'),
    coalesce(v_order->>'paymentStatus', 'awaiting_collection'),
    coalesce(v_order->>'locale', 'en'),
    coalesce(v_order->>'paymentMethod', 'cod'),
    nullif(v_order->>'customerId', ''),
    coalesce(v_order->'customer', '{}'::jsonb),
    coalesce((v_order->>'subtotal')::numeric, 0),
    coalesce((v_order->>'discount')::numeric, 0),
    coalesce((v_order->>'delivery')::numeric, 0),
    coalesce((v_order->>'total')::numeric, 0),
    coalesce(v_order->>'currency', 'TND'),
    coalesce((v_order->>'addOnApplied')::boolean, false),
    coalesce(v_order->'timeline', '[]'::jsonb),
    coalesce(v_order->>'internalNote', ''),
    nullif(v_order->>'trackingNumber', ''),
    coalesce((v_order->>'isDemo')::boolean, false),
    coalesce((v_order->>'createdAt')::timestamptz, now()),
    coalesce((v_order->>'updatedAt')::timestamptz, now())
  );

  for v_row in
    select elem, ord
    from jsonb_array_elements(coalesce(v_order->'items', '[]'::jsonb)) with ordinality as t(elem, ord)
  loop
    v_item := v_row.elem;
    insert into public.order_items (
      id, order_id, product_id, slug, name, image, size, unit_price, qty, line_total,
      promo_eligible, i18n, item_index
    )
    values (
      concat(v_order_id, '-item-', v_row.ord),
      v_order_id,
      coalesce(v_item->>'productId', ''),
      coalesce(v_item->>'slug', ''),
      coalesce(v_item->>'name', ''),
      coalesce(v_item->>'image', ''),
      coalesce(v_item->>'size', ''),
      coalesce((v_item->>'unitPrice')::numeric, 0),
      coalesce((v_item->>'qty')::integer, 1),
      coalesce((v_item->>'lineTotal')::numeric, 0),
      coalesce((v_item->>'promoEligible')::boolean, false),
      coalesce(v_item->'i18n', '{}'::jsonb),
      v_row.ord::integer
    );
  end loop;

  update public.veloura_meta
  set
    counters = jsonb_set(counters, '{order}', to_jsonb(v_seq + 1)),
    updated_at = now()
  where id = 'main';

  return jsonb_build_object(
    'ok', true,
    'order', v_order,
    'number', v_number,
    'invoiceNumber', v_invoice
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Function and storage permissions
-- ---------------------------------------------------------------------------
revoke all on function public.veloura_categories_prevent_cycle() from public, anon, authenticated;
revoke all on function public.veloura_read_state() from public, anon, authenticated;
revoke all on function public.veloura_replace_state(jsonb) from public, anon, authenticated;
revoke all on function public.veloura_place_order(jsonb) from public, anon, authenticated;
grant execute on function public.veloura_categories_prevent_cycle() to service_role;
grant execute on function public.veloura_read_state() to service_role;
grant execute on function public.veloura_replace_state(jsonb) to service_role;
grant execute on function public.veloura_place_order(jsonb) to service_role;

-- ---------------------------------------------------------------------------
-- Image storage: public read, server-role writes only.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'catalogue-images',
  'catalogue-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Catalogue images are public" on storage.objects;
create policy "Catalogue images are public"
on storage.objects
for select
to public
using (bucket_id = 'catalogue-images');
