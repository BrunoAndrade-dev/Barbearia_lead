import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exemplos, horarios, reservar } from '../lib/demo.ts';
const agora = Date.parse('2026-12-23T08:30:00-03:00'), hoje = '2026-12-23';
const pedido = (h, telefone = '(11) 90000-0001', dia = '2026-12-24') => ({ servico: 'Luzes', inicio: new Date(`${dia}T${h}:00-03:00`).toISOString(), nome: 'Teste', telefone });
test('demonstração: reserva aparece e bloqueia o horário', () => {
  const r = reservar(exemplos(hoje), pedido('09:00'), agora);
  assert.equal(r.lista.length, 9);
  assert.equal(horarios(r.lista, '2026-12-24', agora).filter((h) => !h.livre).length, 3);
  assert.equal(reservar(r.lista, pedido('09:00'), agora).ocupado, true);
});
test('demonstração: recusa telefone ruim, domingo, passado e hora fora da grade', () => {
  for (const p of [pedido('09:00', '123'), pedido('09:00', undefined, '2026-12-27'), pedido('09:00', undefined, hoje), pedido('12:00')]) assert.ok(reservar([], p, agora).erro);
});
test('demonstração: cancelar libera', () => {
  const l = exemplos(hoje).map((r) => ({ ...r, situacao: 'cancelado' }));
  assert.equal(horarios(l, '2026-12-24', agora).every((h) => h.livre), true);
});
