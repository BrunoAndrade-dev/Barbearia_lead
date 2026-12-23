-- Agenda da Bronx Barbearia.
-- O público só lê serviços, expediente e contatos. Nome e telefone de cliente
-- só o barbeiro vê. Reserva entra apenas pela função criar_reserva.

create schema if not exists private;

create type public.situacao as enum ('aguardando', 'confirmado', 'concluido', 'cancelado');

create table public.ajustes (
  id boolean primary key default true check (id),
  passo_minutos int not null default 60 check (passo_minutos between 10 and 240),
  antecedencia_minutos int not null default 60 check (antecedencia_minutos >= 0),
  dias_a_frente int not null default 30 check (dias_a_frente between 1 and 180),
  sobre text, endereco text, horario_texto text, whatsapp text, instagram text
);

create table public.servicos (
  slug text primary key,
  nome text not null,
  minutos int not null default 60 check (minutos between 10 and 480),
  preco_centavos int check (preco_centavos >= 0),
  ordem int not null default 0,
  ativo boolean not null default true
);

-- Pode haver mais de um turno no mesmo dia. 0 = domingo.
create table public.expediente (
  id bigint generated always as identity primary key,
  dia_semana int not null check (dia_semana between 0 and 6),
  abre time not null,
  fecha time not null,
  check (fecha > abre)
);

-- Folgas e pausas avulsas.
create table public.bloqueios (
  id bigint generated always as identity primary key,
  inicio timestamptz not null,
  fim timestamptz not null,
  motivo text,
  check (fim > inicio)
);

create table public.reservas (
  id uuid primary key default gen_random_uuid(),
  servico text not null references public.servicos (slug),
  inicio timestamptz not null,
  fim timestamptz not null,
  nome text not null check (char_length(nome) between 2 and 80),
  telefone text not null check (telefone ~ '^[0-9]{10,11}$'),
  situacao public.situacao not null default 'aguardando',
  criada_em timestamptz not null default now(),
  check (fim > inicio),
  -- Dois clientes nunca ficam no mesmo horário, mesmo clicando juntos.
  constraint sem_choque exclude using gist (tstzrange(inicio, fim) with &&) where (situacao <> 'cancelado')
);
create index reservas_telefone on public.reservas (telefone, inicio);

create table public.barbeiros (
  usuario uuid primary key references auth.users (id) on delete cascade
);

create function private.e_barbeiro() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.barbeiros where usuario = (select auth.uid()))
$$;

create function public.horarios(p_dia date, p_servico text)
returns table (inicio timestamptz, livre boolean)
language sql stable security definer set search_path = '' as $$
  with s as (select minutos from public.servicos where slug = p_servico and ativo),
       a as (select * from public.ajustes),
       g as (
         select t at time zone 'America/Sao_Paulo' as de,
                (t at time zone 'America/Sao_Paulo') + make_interval(mins => s.minutos) as ate
         from public.expediente e cross join s cross join a
         cross join lateral generate_series(
           p_dia + e.abre,
           p_dia + e.fecha - make_interval(mins => s.minutos),
           make_interval(mins => a.passo_minutos)) as t
         where e.dia_semana = extract(dow from p_dia)
       )
  select distinct g.de,
    g.de >= now() + make_interval(mins => a.antecedencia_minutos)
    and not exists (select 1 from public.reservas r
      where r.situacao <> 'cancelado' and tstzrange(r.inicio, r.fim) && tstzrange(g.de, g.ate))
    and not exists (select 1 from public.bloqueios b
      where tstzrange(b.inicio, b.fim) && tstzrange(g.de, g.ate))
  from g cross join a
  where p_dia between (now() at time zone 'America/Sao_Paulo')::date
                  and (now() at time zone 'America/Sao_Paulo')::date + a.dias_a_frente
  order by 1
$$;

create function public.criar_reserva(p_servico text, p_inicio timestamptz, p_nome text, p_telefone text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_nome text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
  v_fone text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
  v_id uuid;
begin
  if char_length(v_fone) in (12, 13) and left(v_fone, 2) = '55' then v_fone := substr(v_fone, 3); end if;
  if char_length(v_nome) not between 2 and 80 then raise exception 'nome'; end if;
  if v_fone !~ '^[1-9][0-9]{9,10}$' then raise exception 'telefone'; end if;

  -- No máximo dois horários futuros por telefone.
  perform pg_advisory_xact_lock(hashtext(v_fone));
  if (select count(*) from public.reservas
      where telefone = v_fone and inicio > now() and situacao in ('aguardando', 'confirmado')) >= 2 then
    raise exception 'limite';
  end if;

  if not exists (
    select 1 from public.horarios((p_inicio at time zone 'America/Sao_Paulo')::date, p_servico) h
    where h.inicio = p_inicio and h.livre) then
    raise exception 'ocupado';
  end if;

  insert into public.reservas (servico, inicio, fim, nome, telefone)
  select slug, p_inicio, p_inicio + make_interval(mins => minutos), v_nome, v_fone
  from public.servicos where slug = p_servico
  returning id into v_id;
  return v_id;
exception when exclusion_violation then
  raise exception 'ocupado';
end $$;

alter table public.ajustes enable row level security;
alter table public.servicos enable row level security;
alter table public.expediente enable row level security;
alter table public.bloqueios enable row level security;
alter table public.reservas enable row level security;
alter table public.barbeiros enable row level security;

create policy "todos leem" on public.ajustes for select to anon, authenticated using (true);
create policy "todos leem" on public.servicos for select to anon, authenticated using (true);
create policy "todos leem" on public.expediente for select to anon, authenticated using (true);
create policy "barbeiro altera" on public.ajustes for update to authenticated using ((select private.e_barbeiro())) with check ((select private.e_barbeiro()));
create policy "barbeiro altera" on public.servicos for update to authenticated using ((select private.e_barbeiro())) with check ((select private.e_barbeiro()));
create policy "barbeiro gerencia" on public.bloqueios for all to authenticated using ((select private.e_barbeiro())) with check ((select private.e_barbeiro()));
create policy "barbeiro ve" on public.reservas for select to authenticated using ((select private.e_barbeiro()));
create policy "barbeiro altera" on public.reservas for update to authenticated using ((select private.e_barbeiro())) with check ((select private.e_barbeiro()));
create policy "ve a si mesmo" on public.barbeiros for select to authenticated using (usuario = (select auth.uid()));

revoke all on all tables in schema public from anon, authenticated;
grant select on public.ajustes, public.servicos, public.expediente to anon, authenticated;
grant update on public.ajustes, public.servicos to authenticated;
grant select, insert, update, delete on public.bloqueios to authenticated;
grant select on public.reservas, public.barbeiros to authenticated;
grant update (situacao) on public.reservas to authenticated;

revoke execute on function public.horarios(date, text), public.criar_reserva(text, timestamptz, text, text), private.e_barbeiro() from public;
grant execute on function public.horarios(date, text), public.criar_reserva(text, timestamptz, text, text) to anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.e_barbeiro() to authenticated;

-- Valores iniciais. Duração, expediente e preços são provisórios.
insert into public.ajustes default values;
insert into public.servicos (slug, nome, ordem) values
  ('fade', 'Corte degradê', 1), ('platinado', 'Platinado', 2), ('luzes', 'Luzes', 3),
  ('barba-cheia', 'Barba cheia', 4), ('barba-italiana', 'Barba italiana', 5), ('corte-e-barba', 'Corte e barba', 6);
insert into public.expediente (dia_semana, abre, fecha)
  select d, t.abre::time, t.fecha::time from generate_series(1, 6) d, (values ('09:00', '12:00'), ('13:00', '19:00')) t(abre, fecha);
