/* AS VENDAS DO MÊS E O MÊS FECHADO (01/12/26). Guarda de GV2.cvMontar, GV2.cvFunil, GV2.cvVendasDoMes e GV2.render.cvVendas:
   a venda de fora do time entra na lista e não no funil, o upsell fica à parte, o estorno solto não desconta,
   a venda de 30/11 à noite é de novembro, e decisor/negociação de mês fechado saem de etapas_por_mes. Roda da raiz. */
const fs = require('fs');
const s = fs.readFileSync('template/cockpit.template.html', 'utf8').replace(/\r\n/g, '\n');
function pega(nome) {
  const i = s.indexOf('\n' + nome + ' = function');
  if (i < 0) throw new Error('sem ' + nome);
  const j = s.indexOf('\n};', i);
  return s.slice(i + 1, j + 3);
}
function linha(nome) {
  const i = s.indexOf('\n' + nome + ' = ');
  if (i < 0) throw new Error('sem ' + nome);
  return s.slice(i + 1, s.indexOf('\n', i + 1));
}
const GV2 = { render: {}, cv: { d: null, etapas: null, erro: null }, MESES: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'] };
const DATA = { usuarios: [{ ownerId: '9', nome: 'Julyan Ribeiro' }] };
let codigo = "GV2.FMT = { dia: new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }) };\n";
['GV2.diaDe', 'GV2.ddmm', 'GV2.rsCheio', 'GV2.pl', 'GV2.cvMesNome', 'GV2.cvMesNomeM'].forEach(function (n) { codigo += linha(n) + '\n'; });
['GV2.cvMesAnterior', 'GV2.cvMontar', 'GV2.cvFunil', 'GV2.cvVendasDoMes', 'GV2.render.cvVendas', 'GV2.cvMesesDoMenu', 'GV2.cvMenuMesHTML', 'GV2.cvFunilDaPessoa', 'GV2.cvBarrasHTML', 'GV2.render.cvPorPessoaDoMes'].forEach(function (n) { codigo += pega(n) + '\n'; });
codigo += linha('GV2.CV') + '\n';
/* GV2.CV ocupa mais de uma linha: fecha o objeto se a linha não fechou */
if (!/\};\s*$/.test(linha('GV2.CV'))) { const i = s.indexOf('\nGV2.CV = '); codigo = codigo.replace(linha('GV2.CV') + '\n', s.slice(i + 1, s.indexOf('};', i) + 2) + '\n'); }
GV2.e = function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
const estado = { recorte: 'time', mes: '2026-11' };
GV2.cvEstado = function () { return estado; };
GV2.cvMesAtual = function () { return '2026-12'; };
GV2.cvLer = function () {};
const pessoas = [{ id: '1', nome: 'Bruno Martins', iniciais: 'BM', funil_mes: { portas: 99 } }, { id: '2', nome: 'Sandro Brito', iniciais: 'SB', funil_mes: { portas: 77 } }];
GV2.cvPapel = function () { return 'pleno'; };
GV2.base = { agora: { iso: '2026-12-01' }, porId: { 1: pessoas[0], 2: pessoas[1] }, pessoas: pessoas };
GV2.cvDonos = function () { return estado.recorte === 'pessoa' ? [pessoas[1]] : pessoas; };
new Function('GV2', 'DATA', codigo)(GV2, DATA);

const ev = [
  /* outubro: 2 clientes, 1 estorno solto (não desconta) */
  { owner_id: '1', tipo: 'contrato', ref_em: '2026-10-10T15:00:00Z', negocio_id: 'a1', negocio_nome: 'Casa A', valor: 300 },
  { owner_id: '2', tipo: 'contrato', ref_em: '2026-10-20T15:00:00Z', negocio_id: 'a2', negocio_nome: 'Casa B', valor: 200 },
  { owner_id: '1', tipo: 'estorno', ref_em: '2026-10-21T15:00:00Z', negocio_id: null, negocio_nome: '', valor: null },
  { owner_id: '1', tipo: 'demo_realizada', ref_em: '2026-10-05T15:00:00Z', negocio_id: 'a1', negocio_nome: 'Casa A' },
  { owner_id: '2', tipo: 'demo_realizada', ref_em: '2026-10-06T15:00:00Z', negocio_id: 'a2', negocio_nome: 'Casa B' },
  { owner_id: '2', tipo: 'demo_realizada', ref_em: '2026-10-07T15:00:00Z', negocio_id: 'a9', negocio_nome: 'Casa Z' },
  { owner_id: '2', tipo: 'demo_realizada', ref_em: '2026-10-08T15:00:00Z', negocio_id: 'a8', negocio_nome: 'Casa Y' },
  /* novembro: 3 do time + 1 do gestor (fora do time) + 1 upsell (contrato e estorno no mesmo instante) + estorno solto */
  { owner_id: '1', tipo: 'contrato', ref_em: '2026-11-16T22:03:11Z', negocio_id: 'b1', negocio_nome: "Jonny's Burguer", valor: 549 },
  { owner_id: '1', tipo: 'contrato', ref_em: '2026-11-30T17:53:02Z', negocio_id: 'b2', negocio_nome: 'Mares Caraíva', valor: 175 },
  { owner_id: '2', tipo: 'contrato', ref_em: '2026-11-30T22:41:01Z', negocio_id: 'b3', negocio_nome: 'Sillas <Lanches>', valor: 229 },
  { owner_id: '9', tipo: 'contrato', ref_em: '2026-11-30T23:46:47Z', negocio_id: 'b4', negocio_nome: 'Réu Lanches', valor: 399 },
  { owner_id: '1', tipo: 'estorno', ref_em: '2026-11-27T16:27:13Z', negocio_id: 'u1', negocio_nome: 'Upsell', valor: null },
  { owner_id: '1', tipo: 'contrato', ref_em: '2026-11-27T16:27:13Z', negocio_id: 'u1', negocio_nome: 'Upsell', valor: 119 },
  { owner_id: '2', tipo: 'estorno', ref_em: '2026-11-04T16:18:43Z', negocio_id: null, negocio_nome: '', valor: null },
  /* venda de 30/11 às 22h42 de Brasília (01/12 em UTC) é de novembro */
  { owner_id: '2', tipo: 'contrato', ref_em: '2026-12-01T01:42:22Z', negocio_id: 'b5', negocio_nome: 'Padella', valor: 275 },
  { owner_id: '1', tipo: 'demo_realizada', ref_em: '2026-11-10T15:00:00Z', negocio_id: 'b1', negocio_nome: "Jonny's" },
  { owner_id: '1', tipo: 'demo_realizada', ref_em: '2026-11-11T15:00:00Z', negocio_id: 'b2', negocio_nome: 'Mares' },
  { owner_id: '2', tipo: 'demo_realizada', ref_em: '2026-11-12T15:00:00Z', negocio_id: 'b3', negocio_nome: 'Sillas' },
  { owner_id: '2', tipo: 'demo_realizada', ref_em: '2026-11-13T15:00:00Z', negocio_id: 'b5', negocio_nome: 'Padella' }
];
const vis = [{ owner_id: '1', ref_em: '2026-11-10T15:00:00Z' }, { owner_id: '2', ref_em: '2026-11-11T15:00:00Z' }, { owner_id: '9', ref_em: '2026-11-11T15:00:00Z' }];
GV2.cv.d = GV2.cvMontar(ev, vis, function (o) { return o === '1' || o === '2'; });
let falhas = 0;
function ok(c, t) { if (!c) falhas++; console.log((c ? 'ok   ' : 'FALHA') + ' ' + t); }

const V = GV2.cvVendasDoMes('2026-11', null);
ok(V.n === 5, 'novembro: 5 clientes novos, com a venda do gestor e a de 30/11 à noite (' + V.n + ')');
ok(V.upsells.length === 1 && V.mrrUpsell === 119, 'o upsell fica à parte, com o MRR dele');
ok(V.mrr === 549 + 175 + 229 + 399 + 275, 'MRR novo soma só os clientes novos (' + V.mrr + ')');
ok(V.foraDoTime === 1, 'uma venda de fora do time de hoje');
ok(V.melhorDia === '2026-11-30' && V.melhorN === 4, 'melhor dia: 4 em 30/11 (' + V.melhorN + ' em ' + V.melhorDia + ')');
ok(V.porDono[0].dono === '1' || V.porDono[0].dono === '2', 'quem vendeu mais vem primeiro');
const f = GV2.cvFunil(pessoas, '2026-11');
ok(f[4] === 4, 'o funil do time continua contando só o time: 4 (' + f[4] + ')');
ok(f[1] === null && f[3] === null, 'sem a leitura das etapas, decisor e negociação seguem não medidos');
GV2.cv.etapas = { '2026-11': { 1: [10, 6], 2: [7, 4], 9: [3, 3] } };
const f2 = GV2.cvFunil(pessoas, '2026-11');
ok(f2[1] === 17 && f2[3] === 10, 'com a leitura: decisor 17 e negociação 10, só do time (' + f2[1] + ' e ' + f2[3] + ')');
const O = GV2.cvVendasDoMes('2026-10', null);
ok(O.n === 2, 'outubro: o estorno solto não desconta (' + O.n + ')');

let html = '';
try { html = GV2.render.cvVendas(); } catch (er) { ok(false, 'o cartão lançou erro: ' + er.message); }
ok(/As vendas de novembro/.test(html) && /mês fechado/.test(html), 'o cartão diz o mês e que está fechado');
ok(/outubro: 2/.test(html), 'mostra o mês anterior ao lado');
ok(/Sillas &lt;Lanches&gt;/.test(html), 'o nome do cliente é escapado');
ok(/Julyan Ribeiro/.test(html) && /fora do time de hoje/.test(html), 'a venda do gestor aparece com o nome e a marca');
ok(/1 upsell/.test(html) && /4 clientes de quem está no time hoje \+ 1 de fora/.test(html), 'as notas explicam o upsell e a diferença para o funil');
estado.recorte = 'pessoa';
const hp = GV2.render.cvVendas();
ok(/Ver os 2 clientes/.test(hp) && !/Réu Lanches/.test(hp), 'no recorte de uma pessoa entram só as vendas dela');
estado.mes = '2026-09'; estado.recorte = 'time';
ok(/Nenhum cliente novo em setembro/.test(GV2.render.cvVendas()), 'mês sem venda não quebra');
GV2.cv.d = null;
ok(/Lendo as vendas/.test(GV2.render.cvVendas()), 'antes de a leitura chegar, avisa que está lendo');
/* os meses anteriores (01/12/26): o seletor, o funil de uma pessoa num mês e a lista por pessoa do mês fechado */
GV2.cv.d = GV2.cvMontar(ev, vis, function (o) { return o === '1' || o === '2'; });
GV2.cv.etapas = { '2026-11': { 1: [10, 6], 2: [7, 4] } };
estado.recorte = 'time'; estado.mes = '2026-11';
ok(GV2.cvMesesDoMenu().join(',') === '2026-12,2026-11,2026-10', 'o seletor lista o mês correndo e só os meses que têm dado (' + GV2.cvMesesDoMenu().join(',') + ')');
estado.menu = true;
ok(/data-gv2="cv:mes:2026-10"/.test(GV2.cvMenuMesHTML()) && !/cv:mes:2026-09/.test(GV2.cvMenuMesHTML()), 'o menu oferece outubro e não oferece mês vazio');
estado.menu = false;
const fp = GV2.cvFunilDaPessoa(pessoas[0], '2026-11');
ok(fp.portas === 1 && fp.decisor === 10 && fp.demo === 2 && fp.proposta === 6 && fp.fechado === 2, 'o funil do Bruno em novembro é o de novembro: ' + JSON.stringify(fp));
ok(GV2.cvFunilDaPessoa(pessoas[0], '2026-12').portas === 99 && GV2.cvFunilDaPessoa(pessoas[0], null).portas === 99, 'no mês correndo continua o funil_mes da base');
const pm = GV2.render.cvPorPessoaDoMes('2026-11', pessoas);
ok(/Por pessoa · novembro/.test(pm) && pm.indexOf('2 clientes · R$ 724') > 0, 'a lista por pessoa diz o mês, os clientes e o MRR de cada um');
ok(pm.indexOf('2 clientes · R$ 724') > 0 && pm.indexOf('2 clientes · R$ 504') > 0, 'cada pessoa com o resultado dela: Bruno R$ 724, Sandro R$ 504');
ok(!/99 portas/.test(pm), 'as barras não usam o funil do mês correndo');
GV2.cv.d = null;
ok(/Lendo novembro/.test(GV2.render.cvPorPessoaDoMes('2026-11', pessoas)), 'antes de a leitura chegar, a lista avisa que está lendo');
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
process.exit(falhas ? 1 : 0);
