-- ============================================================================
--  Fijo Taller · esquema de base de datos para Supabase
--  Ejecutar una sola vez en: Supabase → SQL Editor → New query → Run
--  Es seguro volver a ejecutarlo sobre un proyecto recién creado.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Perfil del técnico (un registro por usuario de Auth)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  full_name text not null default '',
  workshop_name text not null default 'Fijo Taller',
  phone text,
  address text,
  currency text not null default 'ARS',
  ticket_prefix text not null default 'OT',
  default_warranty_days integer not null default 90,
  whatsapp_template text not null default 'Hola {cliente}, te escribo de {taller} por tu {equipo} (orden {ticket}).',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9._-]{3,32}$'),
  constraint profiles_currency_format check (currency ~ '^[A-Z]{3}$'),
  constraint profiles_warranty_range check (default_warranty_days between 0 and 3650)
);

create unique index if not exists profiles_username_unique
  on public.profiles (lower(username));

create or replace function public.normalize_profile_username()
returns trigger
language plpgsql
as $$
begin
  new.username = lower(trim(new.username));
  return new;
end;
$$;

drop trigger if exists profiles_set_username on public.profiles;
create trigger profiles_set_username
  before insert or update of username on public.profiles
  for each row execute function public.normalize_profile_username();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Clientes
-- ---------------------------------------------------------------------------
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  phone text not null,
  email text,
  address text,
  neighborhood text,
  province text,
  preferred_contact text not null default 'whatsapp'
    check (preferred_contact in ('whatsapp', 'call', 'email')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Instalaciones anteriores a la versión con provincia: agrega la columna sin borrar datos.
alter table public.clients add column if not exists province text;

create index if not exists clients_owner_idx on public.clients (owner_id);
create index if not exists clients_name_idx on public.clients (lower(name));

drop trigger if exists clients_set_updated_at on public.clients;
create trigger clients_set_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Equipos (lavarropas, heladeras, aires acondicionados...)
-- ---------------------------------------------------------------------------
create table if not exists public.equipment (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete restrict,
  type text not null default 'other'
    check (type in ('washing_machine', 'refrigerator', 'air_conditioner', 'other')),
  label text not null,
  brand text not null,
  model text,
  serial_number text,
  location text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint equipment_id_client_unique unique (id, client_id)
);

create index if not exists equipment_owner_idx on public.equipment (owner_id, client_id);

drop trigger if exists equipment_set_updated_at on public.equipment;
create trigger equipment_set_updated_at
  before update on public.equipment
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Repuestos
-- ---------------------------------------------------------------------------
create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  sku text,
  stock numeric(12, 2) not null default 0,
  min_stock numeric(12, 2) not null default 0,
  cost numeric(12, 2) not null default 0,
  price numeric(12, 2) not null default 0,
  supplier text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint inventory_stock_positive check (stock >= 0),
  constraint inventory_min_positive check (min_stock >= 0),
  constraint inventory_cost_positive check (cost >= 0),
  constraint inventory_price_positive check (price >= 0)
);

create index if not exists inventory_owner_idx on public.inventory_items (owner_id);

drop trigger if exists inventory_set_updated_at on public.inventory_items;
create trigger inventory_set_updated_at
  before update on public.inventory_items
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Órdenes de trabajo
-- ---------------------------------------------------------------------------
create table if not exists public.work_orders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ticket text not null unique,
  client_id uuid not null,
  equipment_id uuid not null,
  status text not null default 'pending'
    check (status in ('pending', 'scheduled', 'diagnosing', 'waiting_parts', 'repairing', 'ready', 'delivered', 'cancelled')),
  priority text not null default 'normal'
    check (priority in ('low', 'normal', 'high', 'urgent')),
  received_at timestamptz,
  promised_at timestamptz,
  visit_at timestamptz,
  delivered_at timestamptz,
  symptoms text not null,
  diagnosis text,
  work_performed text,
  parts_needed text,
  estimated_cost numeric(12, 2),
  final_cost numeric(12, 2),
  warranty_days integer not null default 90,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint work_orders_client_fk
    foreign key (client_id) references public.clients (id)
    on update cascade on delete restrict,
  constraint work_orders_equipment_fkey
    foreign key (equipment_id) references public.equipment (id)
    on update cascade on delete restrict,
  constraint work_orders_equipment_client_fk
    foreign key (equipment_id, client_id)
    references public.equipment (id, client_id)
    on update cascade on delete restrict,
  constraint work_orders_costs_positive check (
    (estimated_cost is null or estimated_cost >= 0) and
    (final_cost is null or final_cost >= 0)
  ),
  constraint work_orders_warranty_range check (warranty_days between 0 and 3650)
);

-- Instalaciones anteriores: agrega fecha de visita para órdenes agendadas.
alter table public.work_orders add column if not exists visit_at timestamptz;

create index if not exists work_orders_owner_status_idx on public.work_orders (owner_id, status);
create index if not exists work_orders_owner_promised_idx on public.work_orders (owner_id, promised_at);
create index if not exists work_orders_client_idx on public.work_orders (client_id);
create index if not exists work_orders_equipment_idx on public.work_orders (equipment_id);

-- Ticket automático: OT-YYMMDD-XXXX
create or replace function public.generate_work_order_ticket()
returns trigger
language plpgsql
as $$
declare
  v_prefix text;
begin
  if new.owner_id is null then
    new.owner_id = auth.uid();
  end if;

  if new.ticket is null or btrim(new.ticket) = '' then
    select coalesce(nullif(btrim(ticket_prefix), ''), 'OT')
      into v_prefix
      from public.profiles
     where id = new.owner_id;

    new.ticket = coalesce(v_prefix, 'OT') || '-' || to_char(now(), 'YYMMDD') || '-' ||
      upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));
  end if;

  if new.status = 'delivered' and new.delivered_at is null then
    new.delivered_at = now();
  end if;

  return new;
end;
$$;

drop trigger if exists work_orders_before_insert on public.work_orders;
create trigger work_orders_before_insert
  before insert on public.work_orders
  for each row execute function public.generate_work_order_ticket();

drop trigger if exists work_orders_set_updated_at on public.work_orders;
create trigger work_orders_set_updated_at
  before update on public.work_orders
  for each row execute function public.set_updated_at();

create or replace function public.touch_delivery_date()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'delivered' and new.delivered_at is null then
    new.delivered_at = now();
  end if;
  return new;
end;
$$;

drop trigger if exists work_orders_set_delivered on public.work_orders;
create trigger work_orders_set_delivered
  before update of status on public.work_orders
  for each row execute function public.touch_delivery_date();

-- ---------------------------------------------------------------------------
-- Repuestos usados por orden (descuenta stock automáticamente)
-- ---------------------------------------------------------------------------
create table if not exists public.order_parts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  order_id uuid not null references public.work_orders (id) on delete cascade,
  item_id uuid references public.inventory_items (id) on delete set null,
  description text not null,
  quantity numeric(12, 2) not null default 1 check (quantity > 0),
  unit_cost numeric(12, 2) not null default 0 check (unit_cost >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists order_parts_order_idx on public.order_parts (order_id);
create index if not exists order_parts_owner_idx on public.order_parts (owner_id);

drop trigger if exists order_parts_set_updated_at on public.order_parts;
create trigger order_parts_set_updated_at
  before update on public.order_parts
  for each row execute function public.set_updated_at();

create or replace function public.apply_part_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.item_id is not null then
      update public.inventory_items
         set stock = stock - new.quantity, updated_at = now()
       where id = new.item_id and owner_id = new.owner_id;
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    if old.item_id is not null then
      update public.inventory_items
         set stock = stock + old.quantity, updated_at = now()
       where id = old.item_id and owner_id = old.owner_id;
    end if;
    return old;
  else
    if old.item_id is not null then
      update public.inventory_items
         set stock = stock + old.quantity, updated_at = now()
       where id = old.item_id and owner_id = old.owner_id;
    end if;
    if new.item_id is not null then
      update public.inventory_items
         set stock = stock - new.quantity, updated_at = now()
       where id = new.item_id and owner_id = new.owner_id;
    end if;
    return new;
  end if;
end;
$$;

drop trigger if exists order_parts_stock on public.order_parts;
create trigger order_parts_stock
  after insert or update or delete on public.order_parts
  for each row execute function public.apply_part_stock();

-- ---------------------------------------------------------------------------
-- Pagos / señas
-- ---------------------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  order_id uuid not null references public.work_orders (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  method text not null default 'cash'
    check (method in ('cash', 'transfer', 'card', 'mercadopago', 'other')),
  paid_at timestamptz not null default now(),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payments_order_idx on public.payments (order_id);
create index if not exists payments_owner_paid_idx on public.payments (owner_id, paid_at);

drop trigger if exists payments_set_updated_at on public.payments;
create trigger payments_set_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Agenda / tareas
-- ---------------------------------------------------------------------------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  details text,
  due_at timestamptz,
  done boolean not null default false,
  done_at timestamptz,
  order_id uuid references public.work_orders (id) on delete set null,
  client_id uuid references public.clients (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tasks_owner_due_idx on public.tasks (owner_id, due_at);

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Seguridad a nivel de fila (RLS): cada técnico ve solo sus datos
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.equipment enable row level security;
alter table public.work_orders enable row level security;
alter table public.inventory_items enable row level security;
alter table public.order_parts enable row level security;
alter table public.payments enable row level security;
alter table public.tasks enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select using (id = auth.uid());

drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles
  for insert with check (id = auth.uid());

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists clients_all on public.clients;
create policy clients_all on public.clients
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists equipment_all on public.equipment;
create policy equipment_all on public.equipment
  for all
  using (owner_id = auth.uid())
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from public.clients c
       where c.id = client_id and c.owner_id = auth.uid()
    )
  );

drop policy if exists inventory_all on public.inventory_items;
create policy inventory_all on public.inventory_items
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists work_orders_all on public.work_orders;
create policy work_orders_all on public.work_orders
  for all
  using (owner_id = auth.uid())
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from public.clients c
       where c.id = client_id and c.owner_id = auth.uid()
    )
    and exists (
      select 1 from public.equipment e
       where e.id = equipment_id
         and e.owner_id = auth.uid()
         and e.client_id = client_id
    )
  );

drop policy if exists order_parts_all on public.order_parts;
create policy order_parts_all on public.order_parts
  for all
  using (owner_id = auth.uid())
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from public.work_orders o
       where o.id = order_id and o.owner_id = auth.uid()
    )
  );

drop policy if exists payments_all on public.payments;
create policy payments_all on public.payments
  for all
  using (owner_id = auth.uid())
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from public.work_orders o
       where o.id = order_id and o.owner_id = auth.uid()
    )
  );

drop policy if exists tasks_all on public.tasks;
create policy tasks_all on public.tasks
  for all
  using (owner_id = auth.uid())
  with check (
    owner_id = auth.uid()
    and (order_id is null or exists (
      select 1 from public.work_orders o
       where o.id = order_id and o.owner_id = auth.uid()
    ))
    and (client_id is null or exists (
      select 1 from public.clients c
       where c.id = client_id and c.owner_id = auth.uid()
    ))
  );

-- ---------------------------------------------------------------------------
-- Login por nombre de usuario
-- El formulario pide "Usuario" y la app resuelve el email interno con esta
-- función. Solo devuelve el email, nunca la contraseña.
-- ---------------------------------------------------------------------------
create or replace function public.login_email(p_username text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select u.email
    from public.profiles p
    join auth.users u on u.id = p.id
   where lower(p.username) = lower(btrim(coalesce(p_username, '')))
   limit 1;
$$;

revoke all on function public.login_email(text) from public;
grant execute on function public.login_email(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Permisos de tablas para los roles de Supabase
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.profiles to authenticated;
revoke all on public.profiles from anon;
revoke all on public.clients, public.equipment, public.work_orders,
  public.inventory_items, public.order_parts, public.payments, public.tasks
  from anon;

-- Listo. Ahora creá el usuario técnico con:
--   node scripts/setup.mjs
