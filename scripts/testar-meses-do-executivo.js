/* OS MESES DE TRÁS DE UMA PESSOA (02/12/26). Guarda de GV2.MH.montar e GV2.MH.html: só os eventos do dono entram,
   o mês correndo fica fora, o upsell soma MRR e não conta como cliente, a venda de 30/11 à noite é de novembro,
   o variável sai da tabela de comissão sobre os clientes do mês, e decisor/negociação sem medição saem como
   "não medido". Roda da raiz: node scripts/testar-meses-do-executivo.js */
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
const GV2 = { render: {}, MESES: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'] };
let codigo = "GV2.FMT = { dia: new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }) };\n";
['GV2.diaDe', 'GV2.rsCheio', 'GV2.pl', 'GV2.cvMesNome', 'GV2.cvMesNomeM', 'GV2.MH'].forEach(function (n) { codigo += linha(n) + '\n'; });
['GV2.cvMesAnterior', 'GV2.cvMontar', 'GV2.MH.montar', 'GV2.MH.html'].forEach(function (n) { codigo += pega(n) + '\n'; });
const i = s.indexOf('\nGV2.CV = ');
codigo += s.slice(i + 1, s.indexOf('};', i) + 2) + '\n';
GV2.e = function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
/* a tabela de comissão de hoje (data/comissionamento.json), modelo retroativo */
const FAIXAS = [[0, 250], [6, 300], [8, 400], [10, 500], [15, 550]];
const faixa = function (n) { let f = FAIXAS[0]; FAIXAS.forEach(function (x) { if (n >= x[0]) f = x; }); return { porCliente: f[1] }; };
const comissaoConfig = function () { return { faixas: FAIXAS }; };
const comissaoFaixaDe = faixa;
const comissaoTotalDe = function (n) { return n * faixa(n).porCliente; };
new Function('GV2', 'comissaoConfig', 'comissaoFaixaDe', 'comissaoTotalDe', codigo)(GV2, comissaoConfig, comissaoFaixaDe, comissaoTotalDe);

let falhas = 0;
const ok = function (c, m) { console.log((c ? 'OK    ' : 'FALHA ') + m); if (!c) falhas++; };
const C = function (o, dia, id, nome, valor) { return { owner_id: o, tipo: 'contrato', ref_em: dia, negocio_id: id, negocio_nome: nome, valor: valor }; };
const ev = [];
for (let k = 0; k < 10; k++) ev.push(C('1', '2026-11-' + String(k + 3).padStart(2, '0') + 'T15:00:00Z', 'n' + k, 'Casa ' + k, 300));
ev.push(C('1', '2026-12-01T01:30:00Z', 'n30', 'Casa da noite', 200));                    // 30/11 22:30 de Brasília: novembro
ev.push(C('1', '2026-11-20T15:00:00Z', 'u1', 'Upsell', 150), { owner_id: '1', tipo: 'estorno', ref_em: '2026-11-20T15:00:00Z', negocio_id: 'u1' });
ev.push(C('2', '2026-11-10T15:00:00Z', 'x1', 'Casa do colega', 999));                    // de outro dono
ev.push(C('1', '2026-12-01T15:00:00Z', 'd1', 'Casa de dezembro', 400));                  // mês correndo: fora
ev.push(C('1', '2026-10-10T15:00:00Z', 'o1', 'Casa de outubro', 250));
for (let k = 0; k < 4; k++) ev.push({ owner_id: '1', tipo: 'demo_realizada', ref_em: '2026-11-0' + (k + 2) + 'T15:00:00Z', negocio_id: 'dm' + k, negocio_nome: 'Demo ' + k });
const vis = [];
for (let k = 0; k < 30; k++) vis.push({ owner_id: '1', tipo: 'visita_provada', ref_em: '2026-11-10T1' + (k % 9) + ':00:00Z' });
vis.push({ owner_id: '2', tipo: 'visita_provada', ref_em: '2026-11-10T15:00:00Z' });
const etapas = { '2026-11': { 1: [12, 6], 2: [9, 9] } };

const L = GV2.MH.montar(ev, vis, etapas, '1', '2026-12');
const nov = L.find(function (x) { return x.mes === '2026-11'; }), out = L.find(function (x) { return x.mes === '2026-10'; });
ok(L.length === 2 && L[0].mes === '2026-11', 'só meses fechados com registro, do mais novo para o mais velho (dezembro, correndo, fica fora)');
ok(nov.clientes === 11, 'novembro: 11 clientes (10 + a venda de 30/11 às 22h30); o upsell e a venda do colega não contam');
ok(nov.upsells === 1 && nov.mrr === 10 * 300 + 200 + 150, 'o upsell soma no MRR e aparece à parte');
ok(nov.portas === 30 && nov.demos === 4, 'portas e demos são só as do dono');
ok(nov.decisor === 12 && nov.negociacao === 6, 'decisor e negociação vêm de etapas_por_mes, na linha do dono');
ok(nov.variavel === 11 * 500 && nov.porCliente === 500, 'variável de novembro: 11 clientes na faixa de R$ 500 = R$ 5.500');
ok(out.clientes === 1 && out.variavel === 250 && out.decisor === null && out.negociacao === null && out.portas === null, 'outubro: 1 cliente a R$ 250; etapa sem medição e mês sem nenhuma porta ficam como não medido');
ok(GV2.MH.montar(ev, vis, etapas, '3', '2026-12').length === 0, 'dono sem evento: nenhuma linha');

GV2.MH.st['1'] = { d: L, erro: null };
const tab = GV2.MH.html('1', 'funil'), din = GV2.MH.html('1', 'dinheiro');
ok(/<th scope="row">Novembro<\/th><td class="num">30<\/td><td class="num">12<\/td><td class="num">4<\/td><td class="num">6<\/td><td class="num"><b>11<\/b><small> \+1 upsell<\/small>/.test(tab), 'a tabela: mês, portas, decisor, demos, negociação e clientes na ordem do funil');
ok(/R\$ 5\.500/.test(tab) && /não medido/.test(tab), 'a tabela traz o variável e marca o que não foi medido');
ok(/<b>Novembro<\/b><small>11 clientes a R\$ 500 · 4 demos · 30 portas<\/small><\/span><b class="num">R\$ 5\.500<\/b>/.test(din), 'a lista do Hoje: o mês, de onde veio e quanto rendeu');
ok(/Pela data de cada venda/.test(tab) && /Pela data de cada venda/.test(din), 'as duas dizem a regra da conta');
ok(/Lendo os meses anteriores/.test(GV2.MH.html('7', 'funil')), 'sem leitura ainda: diz que está lendo');
GV2.MH.st['8'] = { d: null, erro: 'tempo esgotado' };
ok(/Não li os meses anteriores agora \(tempo esgotado\)/.test(GV2.MH.html('8', 'funil')), 'leitura que falhou: diz que não leu, não mostra zero');
GV2.MH.st['9'] = { d: [], erro: null };
ok(/Ainda não há mês fechado com registro/.test(GV2.MH.html('9', 'dinheiro')), 'sem mês fechado: diz isso');

if (falhas) { console.log('\n' + falhas + ' falha(s)'); process.exit(1); }
console.log('\nmeses do executivo: tudo certo');
