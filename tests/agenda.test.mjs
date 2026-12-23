import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { criarBanco, como, BARBEIRO, INTRUSO } from './banco.mjs';
let db, segunda, domingo;
const anon = (sql, p) => como(db, 'anon', null, (t) => t.query(sql, p));
const user = (uid, sql, p) => como(db, 'authenticated', uid, (t) => t.query(sql, p));
const reservar = (hora, fone, nome = 'Cliente Teste', serv = 'fade', dia = segunda) =>
  anon('select public.criar_reserva($1, $2, $3, $4) id', [serv, `${dia}T${hora}:00-03:00`, nome, fone]);
const livres = async (dia = segunda, serv = 'fade') => (await anon('select * from public.horarios($1, $2)', [dia, serv])).rows;
before(async () => {
  db = await criarBanco();
  const d = new Date(Date.now() + 3 * 864e5); while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1);
  segunda = d.toISOString().slice(0, 10); d.setUTCDate(d.getUTCDate() + 6); domingo = d.toISOString().slice(0, 10);
});
test('dia aberto tem 9 horários, domingo nenhum, pausa de almoço respeitada', async () => {
  const h = await livres();
  assert.equal(h.length, 9); assert.ok(h.every((x) => x.livre));
  assert.ok(!h.some((x) => new Date(x.inicio).toISOString().includes('T15:00')));
  assert.equal((await livres(domingo)).length, 0);
});
test('reserva ocupa o horário e um segundo cliente é recusado', async () => {
  await reservar('10:00', '(11) 90000-0001');
  assert.equal((await livres()).filter((x) => !x.livre).length, 1);
  await assert.rejects(reservar('10:00', '11900000002'), /ocupado/);
});
test('choque é barrado pela própria tabela', async () => {
  await assert.rejects(db.query(`insert into public.reservas (servico, inicio, fim, nome, telefone) values ('fade', $1, $2, 'Outro', '11900000009')`,
    [`${segunda}T10:30:00-03:00`, `${segunda}T11:30:00-03:00`]), /sem_choque/);
});
test('recusa passado, domingo, fora da grade e serviço inexistente', async () => {
  await assert.rejects(reservar('10:00', '11900000003', 'Ana', 'fade', '2020-01-06'), /ocupado/);
  await assert.rejects(reservar('10:00', '11900000003', 'Ana', 'fade', domingo), /ocupado/);
  await assert.rejects(reservar('11:17', '11900000003'), /ocupado/);
  await assert.rejects(reservar('11:00', '11900000003', 'Ana', 'moicano'), /ocupado/);
});
test('valida nome e telefone e tira o 55', async () => {
  await assert.rejects(reservar('11:00', '11900000003', ' '), /nome/);
  await assert.rejects(reservar('11:00', '123'), /telefone/);
  const { rows } = await reservar('11:00', '+55 11 90000-0004');
  assert.equal((await db.query('select telefone from public.reservas where id = $1', [rows[0].id])).rows[0].telefone, '11900000004');
});
test('no máximo dois horários futuros por telefone', async () => {
  await reservar('13:00', '11900000005'); await reservar('14:00', '11900000005');
  await assert.rejects(reservar('15:00', '11900000005'), /limite/);
});
test('público e usuário comum não veem nem alteram clientes', async () => {
  await assert.rejects(anon('select * from public.reservas'), /permission denied/);
  await assert.rejects(anon(`insert into public.reservas (servico, inicio, fim, nome, telefone) values ('fade', now(), now() + interval '1 hour', 'Xis', '11900000000')`), /permission denied/);
  assert.equal((await user(INTRUSO, 'select * from public.reservas')).rows.length, 0);
  assert.equal((await user(INTRUSO, `update public.reservas set situacao = 'cancelado' returning id`)).rows.length, 0);
  await assert.rejects(user(INTRUSO, `insert into public.barbeiros values ('${INTRUSO}')`), /permission denied/);
  assert.equal((await user(INTRUSO, 'update public.servicos set preco_centavos = 1 returning slug')).rows.length, 0);
});
test('barbeiro vê, cancela, e o horário volta', async () => {
  const { rows } = await user(BARBEIRO, 'select * from public.reservas order by inicio');
  assert.ok(rows.length >= 4);
  await user(BARBEIRO, `update public.reservas set situacao = 'cancelado' where id = $1`, [rows[0].id]);
  assert.equal((await livres())[1].livre, true);
  await assert.rejects(user(BARBEIRO, `update public.reservas set nome = 'Trocado'`), /permission denied/);
});
test('bloqueio fecha a agenda', async () => {
  await user(BARBEIRO, 'insert into public.bloqueios (inicio, fim) values ($1, $2)', [`${segunda}T16:00:00-03:00`, `${segunda}T19:00:00-03:00`]);
  assert.equal((await livres()).slice(6).filter((x) => x.livre).length, 0);
});
