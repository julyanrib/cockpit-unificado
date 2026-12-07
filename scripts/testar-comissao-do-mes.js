/* A COMISSÃO DO MÊS, DO TIME INTEIRO (07/12/26). Guarda de GV2.CM.montar com um time INVENTADO no formato de novembro
   (dez pessoas, 59 clientes de 44, quatro semanas de bônus). Nenhum nome, dono ou valor de pessoa de verdade entra aqui:
   o repositório é público e comissão é dado de cada um. A garantia de novato chega como a RPC comissao_garantias devolve.
   A semana de 30/11 é de dezembro; o upsell não conta cliente; sem o bônus lido, o total não aparece.
   Roda da raiz: node scripts/testar-comissao-do-mes.js */
const fs = require('fs');
const s = fs.readFileSync('template/cockpit.template.html', 'utf8').replace(/\r\n/g, '\n');
function pega(nome) {
  const i = s.indexOf('\n' + nome + ' = function');
  if (i < 0) throw new Error('sem ' + nome);
  return s.slice(i + 1, s.indexOf('\n};', i) + 3);
}
function linha(nome) {
  const i = s.indexOf('\n' + nome + ' = ');
  if (i < 0) throw new Error('sem ' + nome);
  return s.slice(i + 1, s.indexOf('\n', i + 1));
}
const GV2 = { render: {} };
let codigo = "GV2.FMT = { dia: new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }) };\n";
['GV2.diaDe', 'GV2.CM'].forEach(function (n) { codigo += linha(n) + '\n'; });
['GV2.cvMontar', 'GV2.CM.mesDaSemana', 'GV2.CM.garantia', 'GV2.CM.montar'].forEach(function (n) { codigo += pega(n) + '\n'; });
const TAB = JSON.parse(fs.readFileSync('data/comissionamento.json', 'utf8'));
const comissaoConfig = function () { return TAB; };
const comissaoFaixaDe = function (n) { return TAB.faixas.filter(function (f) { return n >= f.de && (f.ate == null || n <= f.ate); })[0]; };
const comissaoTotalDe = function (n) { return n * comissaoFaixaDe(n).porCliente; };
new Function('GV2', 'comissaoConfig', 'comissaoFaixaDe', 'comissaoTotalDe', codigo)(GV2, comissaoConfig, comissaoFaixaDe, comissaoTotalDe);

let falhas = 0;
const ok = function (c, m) { console.log((c ? 'OK    ' : 'FALHA ') + m); if (!c) falhas++; };
const ID = { a: '1', b: '2', c: '3', d: '4', e: '5', f: '6', g: '7', h: '8', i: '9', j: '10' };
const CLI = { a: 10, b: 10, c: 8, d: 8, e: 6, f: 7, g: 8, h: 2, i: 0, j: 0 };
const META = { a: 8, b: 8, c: 8, d: 6, e: 6, f: 2, g: 2, h: 2, i: 2, j: 0 };
const ev = [];
let k = 0;
Object.keys(CLI).forEach(function (q) {
  for (let i = 0; i < CLI[q]; i++) ev.push({ owner_id: ID[q], tipo: 'contrato', ref_em: '2026-11-' + String(3 + i * 2).padStart(2, '0') + 'T15:00:00Z', negocio_id: 'n' + (k++), negocio_nome: q + ' ' + i, valor: 300 });
});
ev[ev.length - 1].ref_em = '2026-12-01T01:30:00Z';                       // 30/11 às 22h30 de Brasília: é de novembro
ev.push({ owner_id: ID.b, tipo: 'contrato', ref_em: '2026-11-27T15:00:00Z', negocio_id: 'u1', negocio_nome: 'Upsell', valor: 150 },
  { owner_id: ID.b, tipo: 'estorno', ref_em: '2026-11-27T15:00:00Z', negocio_id: 'u1' });
ev.push({ owner_id: ID.a, tipo: 'contrato', ref_em: '2026-12-02T15:00:00Z', negocio_id: 'dz', negocio_nome: 'Dezembro', valor: 300 });
const D = GV2.cvMontar(ev, [], function () { return true; });
const bonus = [['2026-10-26', ID.c], ['2026-11-02', ID.g], ['2026-11-09', ID.c], ['2026-11-16', ID.b], ['2026-11-23', ID.e], ['2026-11-30', ID.c]]
  .map(function (b) { return { semana: b[0], owner_id: b[1], pontos: 300 }; });
const pessoas = Object.keys(ID).map(function (q) { return { id: ID[q], nome: q, iniciais: q.slice(0, 2), meta: META[q] }; });
const GAR = { '2026-11': { '8': 750, '9': 750, '10': 1000 } };
const R = GV2.CM.montar('2026-11', pessoas, D, bonus, GAR);
const de = function (q) { return R.linhas.filter(function (x) { return x.id === ID[q]; })[0]; };
const ESPERADO = { a: 5000, b: 5250, c: 3450, g: 3450, d: 3200, f: 2100, e: 2050, h: 750, i: 750, j: 1000 };
Object.keys(ESPERADO).forEach(function (q) { ok(de(q).total === ESPERADO[q], q + ': R$ ' + de(q).total + ' (esperado R$ ' + ESPERADO[q] + ')'); });
ok(de('b').clientes === 10 && de('b').upsells === 1 && de('b').mrr === 3150, 'o upsell soma MRR e não conta cliente');
ok(de('a').clientes === 10, 'a venda de dezembro fica fora de novembro');
ok(de('c').semanas.join() === '2026-11-09', 'a semana de 26/10 é de outubro e a de 30/11 é de dezembro');
ok(de('h').usaGarantia && de('h').variavel === 500 && de('h').base === 750, 'novato com 2 clientes: a tabela dá R$ 500 e vale a garantia de R$ 750');
ok(!de('a').usaGarantia && de('a').garantia === 0, 'quem não tem garantia não ganha garantia');
ok(R.linhas[0].id === ID.b && R.linhas[R.linhas.length - 1].total === 750, 'a folha vai do maior total para o menor');
ok(R.time.clientes === 59 && R.time.meta === 44 && R.time.pct === 134, 'o time: 59 clientes de 44 = 134%');
ok(R.time.bonus === 1000 && R.time.semanas === 4 && R.time.total === 5000 + 5250 + 3450 + 3450 + 3200 + 2100 + 2050 + 750 + 750 + 1000, 'o time: R$ 1.000 de bônus em 4 semanas e o total soma as pessoas');
const semB = GV2.CM.montar('2026-11', pessoas, D, null, GAR);
const semG = GV2.CM.montar('2026-11', pessoas, D, bonus, {});
ok(semG.linhas.filter(function (x) { return x.id === ID.h; })[0].total === 500, 'garantia não lida: o novato aparece só com a tabela');
ok(semB.linhas.every(function (x) { return x.total === null && x.bonus === null; }) && semB.time.total === null, 'bônus não lido: nenhum total aparece');
const dez = GV2.CM.montar('2026-12', pessoas, D, bonus, GAR);
ok(dez.linhas.filter(function (x) { return x.id === ID.c; })[0].bonus === 250 && dez.linhas.filter(function (x) { return x.id === ID.h; })[0].garantia === 0, 'dezembro: a semana de 30/11 entra, e sem bloco de garantia não há garantia');
/* a tela liga as peças */
ok(s.includes('data-gv2="cv:pg:comissao">Comissão</button>'), 'o botão Comissão no topo da aba Pessoas');
ok(s.includes("} else if (k === 'comissao') {") && s.includes("if (a === 'cm' && GV2.CM"), 'a gaveta e a troca de mês estão ligadas');
ok(/garantia: GV2\.CM \? GV2\.CM\.garantia\(m, eu\) : 0/.test(s), 'os meses de trás de uma pessoa também levam a garantia');
ok(s.includes("supa.rpc('comissao_garantias')") && !/"garantias"/.test(fs.readFileSync('data/comissionamento.json', 'utf8')), 'a garantia vem do banco, nunca do repositório público');
console.log(falhas ? '\n' + falhas + ' FALHA(S)' : '\nTudo certo.');
process.exit(falhas ? 1 : 0);
