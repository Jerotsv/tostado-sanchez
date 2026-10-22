-- ============================================================
-- Tostado Sánchez · Esquema inicial
-- Pegar en Supabase → SQL Editor → Run
-- Es idempotente: se puede ejecutar varias veces.
-- ============================================================

-- ---------- 1. Perfiles ----------
create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    nombre text not null default '',
    rol text not null default 'miembro' check (rol in ('admin', 'miembro')),
    created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- ---------- Helper: ¿el usuario es admin? ----------
-- security definer para evitar recursión de RLS en profiles
create or replace function public.es_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
    select exists (
        select 1 from public.profiles
        where id = auth.uid() and rol = 'admin'
    );
$$;

grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;

drop policy if exists "perfiles: leer" on public.profiles;
create policy "perfiles: leer" on public.profiles
    for select to authenticated using (true);

drop policy if exists "perfiles: editar propio" on public.profiles;
create policy "perfiles: editar propio" on public.profiles
    for update to authenticated
    using (auth.uid() = id)
    with check (auth.uid() = id);

drop policy if exists "perfiles: admin edita" on public.profiles;
create policy "perfiles: admin edita" on public.profiles
    for update to authenticated
    using (public.es_admin())
    with check (public.es_admin());

-- Crear perfil automáticamente al crear un usuario en Auth
create or replace function public.crear_perfil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.profiles (id, nombre)
    values (
        new.id,
        coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email, '@', 1))
    )
    on conflict (id) do nothing;

    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.crear_perfil();

-- Rellenar perfiles de usuarios que ya existían
insert into public.profiles (id, nombre)
select u.id, split_part(u.email, '@', 1)
from auth.users u
on conflict (id) do nothing;

-- El primer usuario creado pasa a ser admin
update public.profiles
set rol = 'admin'
where id = (select id from auth.users order by created_at asc limit 1);

-- ---------- 2. Personas ----------
create table if not exists public.personas (
    id uuid primary key default gen_random_uuid(),
    nombre text not null,
    created_at timestamptz not null default now()
);

alter table public.personas enable row level security;

grant select, insert, update, delete on public.personas to authenticated;

drop policy if exists "personas: leer" on public.personas;
create policy "personas: leer" on public.personas
    for select to authenticated using (true);

drop policy if exists "personas: escribir" on public.personas;
create policy "personas: escribir" on public.personas
    for all to authenticated using (true) with check (true);

-- ---------- 3. Etiquetas (álbumes / eventos) ----------
create table if not exists public.etiquetas (
    id uuid primary key default gen_random_uuid(),
    nombre text not null unique,
    created_at timestamptz not null default now()
);

alter table public.etiquetas enable row level security;

grant select, insert, update, delete on public.etiquetas to authenticated;

drop policy if exists "etiquetas: leer" on public.etiquetas;
create policy "etiquetas: leer" on public.etiquetas
    for select to authenticated using (true);

drop policy if exists "etiquetas: escribir" on public.etiquetas;
create policy "etiquetas: escribir" on public.etiquetas
    for all to authenticated using (true) with check (true);

-- ---------- 4. Recuerdos (fotos y vídeos) ----------
create table if not exists public.recuerdos (
    id uuid primary key default gen_random_uuid(),
    tipo text not null default 'foto' check (tipo in ('foto', 'video')),
    titulo text not null default '',
    descripcion text not null default '',
    fecha date,
    archivo text not null,
    duracion integer,
    subido_por uuid references auth.users(id) on delete set null,
    created_at timestamptz not null default now()
);

alter table public.recuerdos enable row level security;

grant select, insert, update, delete on public.recuerdos to authenticated;

drop policy if exists "recuerdos: leer" on public.recuerdos;
create policy "recuerdos: leer" on public.recuerdos
    for select to authenticated using (true);

drop policy if exists "recuerdos: subir" on public.recuerdos;
create policy "recuerdos: subir" on public.recuerdos
    for insert to authenticated
    with check (subido_por = auth.uid());

drop policy if exists "recuerdos: editar" on public.recuerdos;
create policy "recuerdos: editar" on public.recuerdos
    for update to authenticated
    using (subido_por = auth.uid() or public.es_admin())
    with check (subido_por = auth.uid() or public.es_admin());

drop policy if exists "recuerdos: borrar" on public.recuerdos;
create policy "recuerdos: borrar" on public.recuerdos
    for delete to authenticated
    using (public.es_admin());

-- ---------- 5. Relaciones ----------
create table if not exists public.recuerdo_personas (
    recuerdo_id uuid not null references public.recuerdos(id) on delete cascade,
    persona_id uuid not null references public.personas(id) on delete cascade,
    primary key (recuerdo_id, persona_id)
);

alter table public.recuerdo_personas enable row level security;
grant select, insert, delete on public.recuerdo_personas to authenticated;

drop policy if exists "recuerdo_personas: leer" on public.recuerdo_personas;
create policy "recuerdo_personas: leer" on public.recuerdo_personas
    for select to authenticated using (true);

drop policy if exists "recuerdo_personas: escribir" on public.recuerdo_personas;
create policy "recuerdo_personas: escribir" on public.recuerdo_personas
    for all to authenticated using (true) with check (true);

create table if not exists public.recuerdo_etiquetas (
    recuerdo_id uuid not null references public.recuerdos(id) on delete cascade,
    etiqueta_id uuid not null references public.etiquetas(id) on delete cascade,
    primary key (recuerdo_id, etiqueta_id)
);

alter table public.recuerdo_etiquetas enable row level security;
grant select, insert, delete on public.recuerdo_etiquetas to authenticated;

drop policy if exists "recuerdo_etiquetas: leer" on public.recuerdo_etiquetas;
create policy "recuerdo_etiquetas: leer" on public.recuerdo_etiquetas
    for select to authenticated using (true);

drop policy if exists "recuerdo_etiquetas: escribir" on public.recuerdo_etiquetas;
create policy "recuerdo_etiquetas: escribir" on public.recuerdo_etiquetas
    for all to authenticated using (true) with check (true);

-- ---------- 6. Storage (bucket privado) ----------
insert into storage.buckets (id, name, public)
values ('recuerdos', 'recuerdos', false)
on conflict (id) do nothing;

drop policy if exists "recuerdos storage: leer" on storage.objects;
create policy "recuerdos storage: leer" on storage.objects
    for select to authenticated
    using (bucket_id = 'recuerdos');

drop policy if exists "recuerdos storage: subir" on storage.objects;
create policy "recuerdos storage: subir" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'recuerdos');

drop policy if exists "recuerdos storage: borrar" on storage.objects;
create policy "recuerdos storage: borrar" on storage.objects
    for delete to authenticated
    using (bucket_id = 'recuerdos' and (owner = auth.uid() or public.es_admin()));

-- ---------- 7. Cartas e historias ----------
create table if not exists public.cartas (
    id uuid primary key default gen_random_uuid(),
    tipo text not null default 'carta' check (tipo in ('carta', 'historia')),
    titulo text not null default '',
    autor text not null default '',
    destinatario text not null default '',
    fecha date,
    contenido text not null default '',
    escrito_por uuid references auth.users(id) on delete set null,
    created_at timestamptz not null default now()
);

alter table public.cartas enable row level security;

grant select, insert, update, delete on public.cartas to authenticated;

drop policy if exists "cartas: leer" on public.cartas;
create policy "cartas: leer" on public.cartas
    for select to authenticated using (true);

drop policy if exists "cartas: escribir" on public.cartas;
create policy "cartas: escribir" on public.cartas
    for insert to authenticated
    with check (escrito_por = auth.uid());

drop policy if exists "cartas: editar" on public.cartas;
create policy "cartas: editar" on public.cartas
    for update to authenticated
    using (escrito_por = auth.uid() or public.es_admin())
    with check (escrito_por = auth.uid() or public.es_admin());

drop policy if exists "cartas: borrar" on public.cartas;
create policy "cartas: borrar" on public.cartas
    for delete to authenticated
    using (escrito_por = auth.uid() or public.es_admin());

