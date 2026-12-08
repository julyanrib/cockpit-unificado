/* A COMISSÃO NOVA, COM TERMÔMETRO (08/12/26). Guarda de GV2.C27 com um time INVENTADO: nenhum nome, dono ou valor de
   pessoa de verdade entra aqui (o repositório é público e comissão é dado de cada um).
   A conta: (tabela × 0,8 + 15% do MRR) × termômetro; garantia e bônus não mudam. Termômetro: das vendas que passaram do
   dia 90, quantas seguem clientes; sem venda na janela, × 1,0; com menos de 5, só conta para subir; não achado fica fora.
   Só o login outbound vê a gaveta.
   Roda da raiz: node scripts/testar-comissao-2027.js */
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
function bloco(nome) {
  const i = s.indexOf('\n' + nome + ' = {');
  if (i < 0) throw new Error('sem ' + nome);
  return s.slice(i + 1, s.indexOf('};', i) + 2);
}
const GV2 = { render: {} };
let codigo = "GV2.FMT = { dia: new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }) };\n";
['GV2.diaDe', 'GV2.CM', 'GV2.somaDias'].forEach(function (n) { codigo += linha(n) + '\n'; });
codigo += bloco('GV2.C27') + '\n';
['GV2.cvMontar', 'GV2.CM.mesDaSemana', 'GV2.CM.garantia', 'GV2.CM.montar', 'GV2.C27.pode', 'GV2.C27.faixa', 'GV2.C27.termo', 'GV2.C27.termometros', 'GV2.C27.montar', 'GV2.C27.vendas']
  .forEach(function (n) { codigo += pega(n) + '\n'; });
codigo += linha('GV2.C27.termoDe') + '\n';
const TAB = JSON.parse(fs.readFileSync('data/comissionamento.json', 'utf8'));
const comissaoConfig = function () { return TAB; };
const comissaoFaixaDe = function (n) { return TAB.faixas.filter(function (f) { return n >= f.de && (f.ate == null || n <= f.ate); })[0]; };
const comissaoTotalDe = function (n) { return n * comissaoFaixaDe(n).porCliente; };
const sessao = { atual: null };
new Function('GV2', 'comissaoConfig', 'comissaoFaixaDe', 'comissaoTotalDe', 'S',
  codigo.replace(/typeof sessaoAtual !== 'undefined' && !!sessaoAtual && String\(sessaoAtual\.email/, "!!S.atual && String(S.atual.email"))(GV2, comissaoConfig, comissaoFaixaDe, comissaoTotalDe, sessao);

let falhas = 0;
const ok = function (c, m) { console.log((c ? 'OK    ' : 'FALHA ') + m); if (!c) falhas++; };

/* 1 · a régua */
ok(GV2.C27.termo(10, 9).m === 1.2 && GV2.C27.termo(10, 8).m === 1.1 && GV2.C27.termo(10, 7).m === 1 && GV2.C27.termo(10, 6).m === 0.85 && GV2.C27.termo(10, 5).m === 0.7, 'régua: 90% × 1,2 · 80% × 1,1 · 70% × 1,0 · 60% × 0,85 · 50% × 0,7');
ok(GV2.C27.termo(0, 0).n === 0 && GV2.C27.termo(0, 0).pct === null && /regra de hoje/.test(GV2.C27.termo(0, 0).regra), 'sem cliente no dia 90: sem termômetro, regra de hoje');
ok(GV2.C27.termo(4, 1).m === 1 && GV2.C27.termo(4, 1).bruto === 0.7 && /só conta para subir/.test(GV2.C27.termo(4, 1).regra), 'menos de 5 na janela e termômetro baixo: fica em × 1,0');
ok(GV2.C27.termo(4, 4).m === 1.2, 'menos de 5 na janela e termômetro alto: sobe');
ok(GV2.C27.termo(5, 3).m === 0.85, 'com 5 na janela, o termômetro conta inteiro');

/* 2 · a janela: só vendas que passaram do dia 90; não achado fica fora */
const hoje = '2026-12-08';
const L = [
  { dono: '1', fechou: '2026-09-09', fica: true }, { dono: '1', fechou: '2026-09-10', fica: false },   // 09/09 fez 90 dias hoje e entra; 10/09 ainda não
  { dono: '1', fechou: '2026-07-01', fica: true }, { dono: '1', fechou: '2026-07-02', fica: false }, { dono: '1', fechou: '2026-07-03', fica: null },
  { dono: '2', fechou: '2026-08-01', fica: true }
];
const T = GV2.C27.termometros(L, hoje);
ok(T.ate === '2026-09-09' && T.porDono['1'].n === 3, 'a janela fecha em hoje − 90 dias e o não achado não conta');
ok(T.porDono['1'].ficou === 2 && T.porDono['1'].pct === 67 && T.porDono['1'].m === 1, 'pessoa 1: 2 de 3 = 67%, menos de 5: × 1,0');
ok(T.fora === 1 && T.time.n === 4 && T.time.ficou === 3, 'time: 3 de 4 e uma venda fora da conta');
const T2 = GV2.C27.termometros(L.concat([{ dono: '7', fechou: '2026-08-01', fica: false }, { dono: '1', fechou: '2026-06-10', fica: false }]), hoje, { '1': 1, '2': 1 });
ok(T2.time.n === 4 && !T2.porDono['7'], 'o total do Field ignora quem não é do Field (o Inside também vende)');
ok(T2.porDono['1'].n === 3, 'a janela abre em hoje − 180 dias: a venda de 10/06 já ficou de fora');
const rob = fs.readFileSync('scripts/fetch-hubspot.js', 'utf8');
ok(rob.includes("PIPELINES: ['87106112', '87367429'], CHURN: '1122729590', ESTORNO: '1154518702'") && rob.includes("properties: ['vendedor', 'createdate', 'dealstage', 'pipeline', 'data_do_cancelamento']"), 'o robô lê o pós-venda (Onboarding e Sucesso) pelo vendedor, com a data do cancelamento');
ok(/clienteQueFica.posVenda = pv/.test(rob) && /GV2.C27.posVenda = function/.test(s), 'o pós-venda viaja em DATA.clienteQueFica.posVenda e a tela lê de lá');
const VV = GV2.C27.vendas({ vendas: [
  { dono: '1', entrou: '2026-07-01', churn: true, cancelou: '2026-09-29' },   // dia 90: saiu
  { dono: '1', entrou: '2026-07-01', churn: true, cancelou: '2026-09-30' },   // dia 91: chegou ao dia 90, ficou
  { dono: '1', entrou: '2026-07-01', churn: true, cancelou: null },           // churn sem data: saiu
  { dono: '1', entrou: '2026-07-01', estorno: true },                         // estorno: fora da conta
  { dono: '1', entrou: '2026-07-01' }] });
ok(VV.map(function (v) { return v.fica; }).join() === 'false,true,false,,true', 'régua do Projeto: cancelou até o dia 90 saiu; depois do dia 90 conta como ficou; estorno fica fora');
ok(GV2.C27.termoDe(T, '9').m === 1 && GV2.C27.termoDe(T, '9').n === 0, 'quem não tem venda na janela fica em × 1,0');

/* 3 · a folha nova em cima da folha de hoje */
const ev = [];
let k = 0;
[['1', 6, 450], ['2', 6, 300], ['3', 2, 300]].forEach(function (p) {
  for (let i = 0; i < p[1]; i++) ev.push({ owner_id: p[0], tipo: 'contrato', ref_em: '2026-11-' + String(3 + i * 3).padStart(2, '0') + 'T15:00:00Z', negocio_id: 'n' + (k++), negocio_nome: p[0] + ' ' + i, valor: p[2] });
});
const D = GV2.cvMontar(ev, [], function () { return true; });
const bonus = [{ semana: '2026-11-09', owner_id: '1', pontos: 300 }];
const pessoas = [{ id: '1', nome: 'a', meta: 6 }, { id: '2', nome: 'b', meta: 6 }, { id: '3', nome: 'c', meta: 2 }];
const R = GV2.CM.montar('2026-11', pessoas, D, bonus, { '2026-11': { '3': 750 } });
const TT = { porDono: { '1': GV2.C27.termo(10, 9), '2': GV2.C27.termo(10, 6) }, time: GV2.C27.termo(20, 15) };
const N = GV2.C27.montar(R, TT);
const de = function (id) { return N.linhas.filter(function (x) { return x.id === id; })[0]; };
const f6 = comissaoTotalDe(6);
const a = de('1'), b = de('2'), c = de('3');
ok(a.parteCli === Math.round(f6 * 0.8) && a.parteMrr === Math.round(2700 * 0.15), 'a: tabela × 0,8 e 15% de R$ 2.700');
ok(a.nova === Math.round((Math.round(f6 * 0.8) + 405) * 1.2) && a.totalNovo === a.nova + 250, 'a: soma × 1,2 e o bônus da semana entra inteiro');
ok(a.dif === a.totalNovo - (f6 + 250), 'a: a diferença compara com a regra de hoje');
ok(b.nova === Math.round((Math.round(f6 * 0.8) + 270) * 0.85) && b.dif < 0, 'b: plano barato e 60% de termômetro ganha menos');
ok(c.usaGarNova && c.baseNova === 750 && c.dif === 0, 'c: a garantia de novato segura o mínimo e não muda');
ok(N.linhas[0].id === '1', 'a folha nova vai do maior total para o menor');
ok(N.time.novo === a.totalNovo + b.totalNovo + c.totalNovo && N.time.ganham === 1 && N.time.perdem === 1, 'o time: soma as pessoas e conta quem ganha e quem perde');
const pessoasN = [{ id: '1', nome: 'a', meta: 6 }, { id: '9', nome: 'novo', meta: 6 }];
const ev9 = []; for (let i = 0; i < 10; i++) ev9.push({ owner_id: '9', tipo: 'contrato', ref_em: '2026-11-' + String(3 + i * 2).padStart(2, '0') + 'T15:00:00Z', negocio_id: 'z' + i, negocio_nome: 'z' + i, valor: 300 });
const N9 = GV2.C27.montar(GV2.CM.montar('2026-11', pessoasN, GV2.cvMontar(ev9, [], function () { return true; }), [], {}), TT);
const nv = N9.linhas.filter(function (x) { return x.id === '9'; })[0];
ok(nv.semTermo && nv.nova === comissaoTotalDe(10) && nv.dif === 0, 'novato sem termômetro com 10 clientes: recebe a regra de hoje inteira, sem perder nada');
const semTab = GV2.C27.montar({ mes: '2026-11', linhas: [{ id: '1', nome: 'a', variavel: null, mrr: 100, garantia: 0, bonus: 0, total: null, base: null, clientes: 1 }] }, TT);
ok(semTab.linhas[0].totalNovo === null && semTab.time.novo === null, 'sem a tabela, nenhum valor inventado');

/* 4 · só o login outbound vê */
sessao.atual = null; ok(!GV2.C27.pode(), 'sem login, não vê');
sessao.atual = { email: 'alguem@takeat.app' }; ok(!GV2.C27.pode(), 'outro login, não vê');
sessao.atual = { email: ' Outbound@Takeat.app ' }; ok(GV2.C27.pode(), 'o login outbound vê');
ok(/GV2\.C27 && GV2\.C27\.pode\(\) \? '<button type="button" class="cv-bt" data-gv2="cv:pg:comissao27">/.test(s), 'o botão Comissão 2027 só sai com o login certo');
ok(/k === 'comissao27'\) \{\n    if \(!GV2\.C27 \|\| !GV2\.C27\.pode\(\)\) return '';/.test(s), 'a gaveta não abre para outro login nem pela rota');

/* 5 · nenhum valor de pessoa no código */
const c27 = s.slice(s.indexOf('\nGV2.C27 = {'), s.indexOf('\nGV2.MC = (function'));
ok(!/R\$ ?[0-9]/.test(c27.replace(/R\$ ' \+ GV2\.CM\.PREMIO/g, '')), 'a tela não traz valor em reais escrito no código');

console.log(falhas ? '\n' + falhas + ' FALHA(S)' : '\nTudo certo.');
process.exit(falhas ? 1 : 0);
