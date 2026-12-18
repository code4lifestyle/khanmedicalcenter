-- Khan Medical schema
-- Run this once in the Supabase SQL editor (or via the Supabase CLI) before seed.sql.
-- The first account that signs up becomes an admin. Later accounts are staff.
-- Promote someone later with:
--   update public.profiles set role = 'admin' where id = '<user-uuid>';

create extension if not exists pgcrypto;

do $$ begin
  create type public.user_role as enum ('admin', 'staff');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.gender as enum ('male', 'female', 'other');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.bill_status as enum ('paid', 'unpaid');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.item_kind as enum ('medicine', 'material');
exception when duplicate_object then null;
end $$;

create sequence if not exists public.bill_number_seq;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role public.user_role not null default 'staff',
  created_at timestamptz not null default now()
);

create table if not exists public.medicines (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  generic_name text,
  brand text,
  strength text,
  manufacturer text,
  batch_number text,
  expiry_date date,
  purchase_price numeric(12, 2) not null default 0 check (purchase_price >= 0),
  selling_price numeric(12, 2) not null default 0 check (selling_price >= 0),
  quantity integer not null default 0 check (quantity >= 0),
  min_stock integer not null default 0 check (min_stock >= 0),
  is_low boolean generated always as (quantity <= min_stock) stored,
  category text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.treatment_materials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  generic_name text,
  brand text,
  strength text,
  manufacturer text,
  batch_number text,
  expiry_date date,
  purchase_price numeric(12, 2) not null default 0 check (purchase_price >= 0),
  selling_price numeric(12, 2) not null default 0 check (selling_price >= 0),
  quantity integer not null default 0 check (quantity >= 0),
  min_stock integer not null default 0 check (min_stock >= 0),
  is_low boolean generated always as (quantity <= min_stock) stored,
  category text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  age integer check (age is null or (age >= 0 and age <= 130)),
  gender public.gender,
  address text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  bill_number text not null unique,
  patient_id uuid references public.patients (id) on delete set null,
  customer_name text not null default 'Walk-in',
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  tax numeric(12, 2) not null default 0 check (tax >= 0),
  grand_total numeric(12, 2) not null default 0 check (grand_total >= 0),
  status public.bill_status not null default 'unpaid',
  notes text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.bill_items (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references public.bills (id) on delete cascade,
  item_kind public.item_kind not null,
  item_id uuid not null,
  item_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  line_total numeric(12, 2) not null check (line_total >= 0)
);

create table if not exists public.stock_adjustments (
  id uuid primary key default gen_random_uuid(),
  item_kind public.item_kind not null,
  item_id uuid not null,
  quantity_change integer not null check (quantity_change <> 0),
  reason text not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists medicines_name_idx on public.medicines (name);
create index if not exists medicines_low_idx on public.medicines (is_low);
create index if not exists medicines_expiry_idx on public.medicines (expiry_date);
create index if not exists materials_name_idx on public.treatment_materials (name);
create index if not exists materials_low_idx on public.treatment_materials (is_low);
create index if not exists materials_expiry_idx on public.treatment_materials (expiry_date);
create index if not exists patients_name_idx on public.patients (name);
create index if not exists patients_phone_idx on public.patients (phone);
create index if not exists bills_created_idx on public.bills (created_at desc);
create index if not exists bills_patient_idx on public.bills (patient_id);
create index if not exists bills_status_idx on public.bills (status);
create index if not exists bill_items_bill_idx on public.bill_items (bill_id);
create index if not exists stock_adjustments_item_idx on public.stock_adjustments (item_kind, item_id, created_at desc);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists medicines_touch on public.medicines;
create trigger medicines_touch
before update on public.medicines
for each row execute function public.touch_updated_at();

drop trigger if exists materials_touch on public.treatment_materials;
create trigger materials_touch
before update on public.treatment_materials
for each row execute function public.touch_updated_at();

drop trigger if exists patients_touch on public.patients;
create trigger patients_touch
before update on public.patients
for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_count integer;
  assigned_role public.user_role;
begin
  select count(*) into existing_count from public.profiles;
  if existing_count = 0 then
    assigned_role := 'admin';
  else
    assigned_role := 'staff';
  end if;

  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    assigned_role
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.adjust_stock(
  p_kind public.item_kind,
  p_item_id uuid,
  p_delta integer,
  p_reason text
) returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_qty integer;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if p_delta = 0 then
    raise exception 'Quantity change cannot be zero';
  end if;
  if p_reason is null or length(trim(p_reason)) < 3 then
    raise exception 'A reason of at least 3 characters is required';
  end if;

  if p_kind = 'medicine' then
    select quantity into v_qty from public.medicines where id = p_item_id for update;
  else
    select quantity into v_qty from public.treatment_materials where id = p_item_id for update;
  end if;

  if v_qty is null then
    raise exception 'Item not found';
  end if;
  if v_qty + p_delta < 0 then
    raise exception 'Stock cannot go below zero';
  end if;

  v_qty := v_qty + p_delta;

  if p_kind = 'medicine' then
    update public.medicines set quantity = v_qty where id = p_item_id;
  else
    update public.treatment_materials set quantity = v_qty where id = p_item_id;
  end if;

  insert into public.stock_adjustments (item_kind, item_id, quantity_change, reason, created_by)
  values (p_kind, p_item_id, p_delta, trim(p_reason), auth.uid());

  return v_qty;
end;
$$;

create or replace function public.create_invoice(
  p_patient_id uuid,
  p_customer_name text,
  p_discount numeric,
  p_tax_percent numeric,
  p_status public.bill_status,
  p_notes text,
  p_items jsonb
) returns public.bills
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_item jsonb;
  v_kind public.item_kind;
  v_id uuid;
  v_qty integer;
  v_name text;
  v_price numeric;
  v_stock integer;
  v_line numeric;
  v_lines jsonb := '[]'::jsonb;
  v_subtotal numeric := 0;
  v_discount numeric := coalesce(p_discount, 0);
  v_tax_percent numeric := coalesce(p_tax_percent, 0);
  v_tax numeric;
  v_total numeric;
  v_bill public.bills;
  v_number text;
  v_patient_name text;
  v_customer text;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Add at least one item';
  end if;
  if v_discount < 0 then
    raise exception 'Discount cannot be negative';
  end if;
  if v_tax_percent < 0 or v_tax_percent > 100 then
    raise exception 'Tax percent must be between 0 and 100';
  end if;

  if p_patient_id is not null then
    select name into v_patient_name from public.patients where id = p_patient_id;
    if v_patient_name is null then
      raise exception 'Patient not found';
    end if;
  end if;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_kind := (v_item->>'kind')::public.item_kind;
    v_id := (v_item->>'id')::uuid;
    v_qty := (v_item->>'quantity')::integer;

    if v_kind is null or v_id is null then
      raise exception 'Each item needs a type and id';
    end if;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Quantity must be at least 1';
    end if;

    if v_kind = 'medicine' then
      select name, selling_price, quantity into v_name, v_price, v_stock
      from public.medicines where id = v_id for update;
    else
      select name, selling_price, quantity into v_name, v_price, v_stock
      from public.treatment_materials where id = v_id for update;
    end if;

    if v_name is null then
      raise exception 'Item not found';
    end if;
    if v_stock < v_qty then
      raise exception 'Not enough stock for %', v_name;
    end if;

    v_line := round(v_price * v_qty, 2);
    v_subtotal := v_subtotal + v_line;
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'kind', v_kind,
      'id', v_id,
      'name', v_name,
      'quantity', v_qty,
      'price', v_price,
      'line', v_line
    ));
  end loop;

  if v_discount > v_subtotal then
    raise exception 'Discount cannot exceed the subtotal';
  end if;

  v_tax := round((v_subtotal - v_discount) * v_tax_percent / 100.0, 2);
  v_total := round(v_subtotal - v_discount + v_tax, 2);
  v_customer := coalesce(nullif(trim(p_customer_name), ''), v_patient_name, 'Walk-in');
  v_number := 'KM-' || to_char(now(), 'YYYYMMDD') || '-' || lpad(nextval('public.bill_number_seq')::text, 4, '0');

  insert into public.bills (
    bill_number, patient_id, customer_name, subtotal, discount, tax, grand_total, status, notes, created_by
  ) values (
    v_number,
    p_patient_id,
    v_customer,
    v_subtotal,
    v_discount,
    v_tax,
    v_total,
    coalesce(p_status, 'unpaid'),
    nullif(trim(coalesce(p_notes, '')), ''),
    auth.uid()
  )
  returning * into v_bill;

  for v_item in select value from jsonb_array_elements(v_lines)
  loop
    insert into public.bill_items (bill_id, item_kind, item_id, item_name, quantity, unit_price, line_total)
    values (
      v_bill.id,
      (v_item->>'kind')::public.item_kind,
      (v_item->>'id')::uuid,
      v_item->>'name',
      (v_item->>'quantity')::integer,
      (v_item->>'price')::numeric,
      (v_item->>'line')::numeric
    );

    perform public.adjust_stock(
      (v_item->>'kind')::public.item_kind,
      (v_item->>'id')::uuid,
      - (v_item->>'quantity')::integer,
      'Sale ' || v_number
    );
  end loop;

  return v_bill;
end;
$$;

create or replace function public.restore_stock_on_bill_delete()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  r record;
begin
  for r in select * from public.bill_items where bill_id = old.id
  loop
    if r.item_kind = 'medicine' then
      update public.medicines
      set quantity = quantity + r.quantity
      where id = r.item_id;
    else
      update public.treatment_materials
      set quantity = quantity + r.quantity
      where id = r.item_id;
    end if;

    if found then
      insert into public.stock_adjustments (item_kind, item_id, quantity_change, reason, created_by)
      values (r.item_kind, r.item_id, r.quantity, 'Invoice ' || old.bill_number || ' deleted', auth.uid());
    end if;
  end loop;
  return old;
end;
$$;

drop trigger if exists bills_restore_stock on public.bills;
create trigger bills_restore_stock
before delete on public.bills
for each row execute function public.restore_stock_on_bill_delete();

alter table public.profiles enable row level security;
alter table public.medicines enable row level security;
alter table public.treatment_materials enable row level security;
alter table public.patients enable row level security;
alter table public.bills enable row level security;
alter table public.bill_items enable row level security;
alter table public.stock_adjustments enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
for select to authenticated using (true);

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
for update to authenticated
using (id = auth.uid() or public.is_admin())
with check (
  public.is_admin()
  or (
    id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  )
);

drop policy if exists medicines_select on public.medicines;
create policy medicines_select on public.medicines for select to authenticated using (true);
drop policy if exists medicines_insert on public.medicines;
create policy medicines_insert on public.medicines for insert to authenticated with check (true);
drop policy if exists medicines_update on public.medicines;
create policy medicines_update on public.medicines for update to authenticated using (true) with check (true);
drop policy if exists medicines_delete on public.medicines;
create policy medicines_delete on public.medicines for delete to authenticated using (public.is_admin());

drop policy if exists materials_select on public.treatment_materials;
create policy materials_select on public.treatment_materials for select to authenticated using (true);
drop policy if exists materials_insert on public.treatment_materials;
create policy materials_insert on public.treatment_materials for insert to authenticated with check (true);
drop policy if exists materials_update on public.treatment_materials;
create policy materials_update on public.treatment_materials for update to authenticated using (true) with check (true);
drop policy if exists materials_delete on public.treatment_materials;
create policy materials_delete on public.treatment_materials for delete to authenticated using (public.is_admin());

drop policy if exists patients_select on public.patients;
create policy patients_select on public.patients for select to authenticated using (true);
drop policy if exists patients_insert on public.patients;
create policy patients_insert on public.patients for insert to authenticated with check (true);
drop policy if exists patients_update on public.patients;
create policy patients_update on public.patients for update to authenticated using (true) with check (true);
drop policy if exists patients_delete on public.patients;
create policy patients_delete on public.patients for delete to authenticated using (public.is_admin());

drop policy if exists bills_select on public.bills;
create policy bills_select on public.bills for select to authenticated using (true);
drop policy if exists bills_insert on public.bills;
create policy bills_insert on public.bills for insert to authenticated with check (true);
drop policy if exists bills_update on public.bills;
create policy bills_update on public.bills for update to authenticated using (true) with check (true);
drop policy if exists bills_delete on public.bills;
create policy bills_delete on public.bills for delete to authenticated using (public.is_admin());

drop policy if exists bill_items_select on public.bill_items;
create policy bill_items_select on public.bill_items for select to authenticated using (true);
drop policy if exists bill_items_insert on public.bill_items;
create policy bill_items_insert on public.bill_items for insert to authenticated with check (true);
drop policy if exists bill_items_delete on public.bill_items;
create policy bill_items_delete on public.bill_items for delete to authenticated using (public.is_admin());

drop policy if exists stock_select on public.stock_adjustments;
create policy stock_select on public.stock_adjustments for select to authenticated using (true);
drop policy if exists stock_insert on public.stock_adjustments;
create policy stock_insert on public.stock_adjustments for insert to authenticated with check (auth.uid() = created_by);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.medicines to authenticated;
grant select, insert, update, delete on public.treatment_materials to authenticated;
grant select, insert, update, delete on public.patients to authenticated;
grant select, insert, update, delete on public.bills to authenticated;
grant select, insert, delete on public.bill_items to authenticated;
grant select, insert on public.stock_adjustments to authenticated;
grant usage, select on sequence public.bill_number_seq to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.adjust_stock(public.item_kind, uuid, integer, text) to authenticated;
grant execute on function public.create_invoice(uuid, text, numeric, numeric, public.bill_status, text, jsonb) to authenticated;
