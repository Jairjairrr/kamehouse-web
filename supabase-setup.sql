-- Kamehouse · configuración de Supabase
-- Flujo: el alumno sube un PDF -> queda "pendiente" -> el club lo revisa y lo aprueba o rechaza.
-- Pegar completo en: Supabase > SQL Editor > New query > Run
-- Se puede ejecutar más de una vez sin duplicar nada.

-- 1) Tablas -------------------------------------------------------------

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.alumnos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  nombre text not null,
  cedula text,
  disciplina text,
  nivel text,
  fecha_ingreso date,
  created_at timestamptz not null default now()
);

create table if not exists public.certificados (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.alumnos(id) on delete cascade,
  titulo text not null,
  fecha date,
  archivo_path text not null,  -- ruta en el bucket: <alumno_id>/<archivo>.pdf
  created_at timestamptz not null default now()
);

-- Columnas de revisión
alter table public.certificados add column if not exists estado text not null default 'pendiente';
alter table public.certificados add column if not exists revisado_por uuid references auth.users(id) on delete set null;
alter table public.certificados add column if not exists revisado_at timestamptz;
alter table public.certificados add column if not exists motivo_rechazo text;

do $$
begin
  alter table public.certificados drop constraint if exists certificados_estado_check;
  alter table public.certificados add constraint certificados_estado_check
    check (estado in ('pendiente', 'aprobado', 'rechazado'));
end $$;

-- 2) Función para saber si quien consulta es administrador ---------------

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

grant execute on function public.is_admin() to authenticated;

-- Lista de administradores para el panel. Lee auth.users con permisos elevados
-- y solo devuelve datos si quien consulta ya es administrador.
create or replace function public.listar_admins()
returns table (user_id uuid, email text, creado_en timestamptz)
language sql
security definer
set search_path = public
stable
as $$
  select a.user_id, u.email, u.created_at
  from public.admins a
  join auth.users u on u.id = a.user_id
  where public.is_admin()
  order by u.email;
$$;

grant execute on function public.listar_admins() to authenticated;

-- Cuando un alumno se registra solo, su ficha se crea automáticamente
-- con los datos que escribió en el formulario. No hay que pegar UIDs a mano.
create or replace function public.handle_new_alumno()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.alumnos (user_id, nombre, cedula, disciplina, nivel, fecha_ingreso)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'nombre', ''), split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data->>'cedula', ''),
    nullif(new.raw_user_meta_data->>'disciplina', ''),
    nullif(new.raw_user_meta_data->>'nivel', ''),
    nullif(new.raw_user_meta_data->>'fecha_ingreso', '')::date
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_alumno();

-- 3) Seguridad por filas (RLS): sin esto los datos quedarían públicos ----

alter table public.admins       enable row level security;
alter table public.alumnos      enable row level security;
alter table public.certificados enable row level security;

-- Permisos de tabla. RLS decide qué filas puede ver cada usuario;
-- estos GRANT solo permiten que el rol autenticado llegue a consultarlas.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.alumnos to authenticated;
grant select, insert, update, delete on public.certificados to authenticated;

-- admins: sin políticas = nadie la lee desde la web (solo la función is_admin)

-- alumnos
drop policy if exists "alumno ve su ficha" on public.alumnos;
create policy "alumno ve su ficha" on public.alumnos
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "admin gestiona alumnos" on public.alumnos;
create policy "admin gestiona alumnos" on public.alumnos
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- certificados: el alumno ve los suyos (incluso pendientes y rechazados)
drop policy if exists "alumno ve sus certificados" on public.certificados;
create policy "alumno ve sus certificados" on public.certificados
  for select to authenticated
  using (
    public.is_admin()
    or alumno_id in (select id from public.alumnos where user_id = auth.uid())
  );

-- el alumno SOLO puede crear certificados suyos y SIEMPRE en estado pendiente
drop policy if exists "alumno sube certificado" on public.certificados;
create policy "alumno sube certificado" on public.certificados
  for insert to authenticated
  with check (
    estado = 'pendiente'
    and alumno_id in (select id from public.alumnos where user_id = auth.uid())
  );

-- el alumno puede retirar un certificado que aún no fue aprobado
drop policy if exists "alumno retira certificado no aprobado" on public.certificados;
create policy "alumno retira certificado no aprobado" on public.certificados
  for delete to authenticated
  using (
    estado in ('pendiente', 'rechazado')
    and alumno_id in (select id from public.alumnos where user_id = auth.uid())
  );

-- el club gestiona todos y es el único que puede cambiar el estado
drop policy if exists "admin gestiona certificados" on public.certificados;
create policy "admin gestiona certificados" on public.certificados
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4) Almacenamiento privado para los archivos ----------------------------

insert into storage.buckets (id, name, public)
values ('certificados', 'certificados', false)
on conflict (id) do nothing;

drop policy if exists "alumno lee sus archivos" on storage.objects;
create policy "alumno lee sus archivos" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'certificados'
    and (
      public.is_admin()
      or (storage.foldername(name))[1] in (
        select id::text from public.alumnos where user_id = auth.uid()
      )
    )
  );

drop policy if exists "alumno sube sus archivos" on storage.objects;
create policy "alumno sube sus archivos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'certificados'
    and (storage.foldername(name))[1] in (
      select id::text from public.alumnos where user_id = auth.uid()
    )
  );

drop policy if exists "alumno borra sus archivos pendientes" on storage.objects;
create policy "alumno borra sus archivos pendientes" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'certificados'
    and (storage.foldername(name))[1] in (
      select id::text from public.alumnos where user_id = auth.uid()
    )
  );

drop policy if exists "admin sube archivos" on storage.objects;
create policy "admin sube archivos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'certificados' and public.is_admin());

drop policy if exists "admin edita archivos" on storage.objects;
create policy "admin edita archivos" on storage.objects
  for update to authenticated
  using (bucket_id = 'certificados' and public.is_admin());

drop policy if exists "admin borra archivos" on storage.objects;
create policy "admin borra archivos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'certificados' and public.is_admin());

-- 5) Hacerte administrador ------------------------------------------------
-- Primero crea tu usuario en Authentication > Users > Add user,
-- luego cambia el correo y ejecuta SOLO esta línea:
--
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'TU_CORREO@gmail.com';
