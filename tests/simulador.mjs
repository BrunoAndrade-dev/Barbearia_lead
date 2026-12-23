// Abre o site com um banco de teste em memória, sem tocar no Supabase real.
// Imita só as chamadas que o site usa. Tudo some ao fechar.
// Acesso de teste: felipe@bronx.test / teste-local
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { criarBanco, como, BARBEIRO, INTRUSO } from './banco.mjs';

const CONTAS = { 'felipe@bronx.test': BARBEIRO, 'outro@bronx.test': INTRUSO };
const SENHA = 'teste-local';
const PORTA = 54329;
const OPERADOR = { eq: '=', gte: '>=', lt: '<' };
const db = await criarBanco();

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const agora = () => Math.floor(Date.now() / 1000);
const jwt = (sub) => [b64({ alg: 'HS256', typ: 'JWT' }), b64({ sub, role: 'authenticated', aud: 'authenticated', exp: agora() + 3600 }), Buffer.from('teste').toString('base64url')].join('.');
const id = (s) => {
  if (!/^[a-z_]+$/.test(s)) throw new Error('nome inválido: ' + s);
  return '"' + s + '"';
};
const usuario = (uid) => ({
  id: uid, aud: 'authenticated', role: 'authenticated', email: Object.keys(CONTAS).find((e) => CONTAS[e] === uid),
  app_metadata: {}, user_metadata: {}, created_at: new Date(0).toISOString(),
});

function filtros(q, args) {
  const onde = [];
  for (const [k, v] of q) {
    if (['select', 'order', 'limit'].includes(k)) continue;
    const ponto = v.indexOf('.');
    const op = v.slice(0, ponto);
    const valor = v.slice(ponto + 1);
    if (op === 'in') {
      args.push(valor.slice(1, -1).split(',').map((x) => x.replaceAll('"', '')));
      onde.push('t.' + id(k) + '::text = any($' + args.length + '::text[])');
    } else {
      args.push(valor);
      onde.push('t.' + id(k) + ' ' + OPERADOR[op] + ' $' + args.length);
    }
  }
  return onde.length ? ' where ' + onde.join(' and ') : '';
}

const colunas = (s) => s.split(',').map((c) => {
  const m = c.match(/^([a-z_]+)\(([a-z_]+)\)$/);
  if (!m) return 't.' + id(c);
  return "(select json_build_object('" + m[2] + "', e." + id(m[2]) + ') from public.' + id(m[1]) + ' e where e.slug = t.servico) as ' + id(m[1]);
}).join(', ');

async function atender(req, res) {
  const url = new URL(req.url, 'http://x');
  const q = url.searchParams;
  const manda = (codigo, o) => {
    res.writeHead(codigo, { 'content-type': 'application/json' });
    res.end(o === undefined ? '' : JSON.stringify(o));
  };
  let corpo = '';
  for await (const p of req) corpo += p;
  try {
    const dados = corpo ? JSON.parse(corpo) : {};
    let sub = null;
    try { sub = JSON.parse(Buffer.from((req.headers.authorization ?? '').split('.')[1], 'base64url').toString()).sub; } catch {}

    if (url.pathname === '/auth/v1/token') {
      const uid = CONTAS[dados.email];
      if (!uid || dados.password !== SENHA) return manda(400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      return manda(200, { access_token: jwt(uid), token_type: 'bearer', expires_in: 3600, expires_at: agora() + 3600, refresh_token: 'teste', user: usuario(uid) });
    }
    if (url.pathname === '/auth/v1/user') return sub ? manda(200, usuario(sub)) : manda(401, { msg: 'sem sessão' });
    if (url.pathname === '/auth/v1/logout') return manda(204);

    const [, , , a, b] = url.pathname.split('/');
    const linhas = async (sql, args) => (await como(db, sub ? 'authenticated' : 'anon', sub, (t) => t.query(sql, args))).rows;
    if (a === 'rpc') {
      const nomes = Object.keys(dados);
      const r = await linhas('select * from public.' + id(b) + '(' + nomes.map((x, i) => id(x) + ' => $' + (i + 1)).join(', ') + ')', Object.values(dados));
      return manda(200, b === 'criar_reserva' ? r[0].criar_reserva : r);
    }
    const args = [];
    const sel = colunas(q.get('select') ?? '');
    let r;
    if (req.method === 'PATCH') {
      const [[k, v]] = Object.entries(dados);
      args.push(v);
      r = await linhas('update public.' + id(a) + ' t set ' + id(k) + ' = $1' + filtros(q, args) + ' returning ' + sel, args);
    } else {
      const ordem = q.get('order')?.split('.')[0];
      r = await linhas('select ' + sel + ' from public.' + id(a) + ' t' + filtros(q, args) + (ordem ? ' order by t.' + id(ordem) : ''), args);
    }
    manda(200, req.headers.accept?.includes('pgrst.object') ? r[0] : r);
  } catch (e) {
    manda(400, { message: e.message, code: e.code ?? 'P0001' });
  }
}

createServer(atender).listen(PORTA, '127.0.0.1', () => {
  const next = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '-p', process.env.PORT ?? '3000', '-H', '127.0.0.1'], {
    stdio: 'inherit',
    env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:' + PORTA, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_teste' },
  });
  next.on('exit', (c) => process.exit(c ?? 0));
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => next.kill(s));
});
