/* CLIENTES EM RISCO (09/12/26). Guarda de GV2.RISCO com clientes e donos INVENTADOS (o repositório é público).
   O que se prova: quem ainda não fez 90 dias vem primeiro e marcado "pesa no score"; o executivo só vê os dele; o
   gestor vê todos, agrupados por pessoa; sem dado do robô, a tela diz que ainda não chegou (não mostra "nenhum");
   e o corte do servidor (montar-dados) entrega ao executivo só os clientes dele.
   Roda da raiz: node scripts/testar-carteira-risco.js */
const fs = require('fs');
const s = fs.readFileSync('template/cockpit.template.html', 'utf8').replace(/\r\n/g, '\n');
const i = s.indexOf('\nGV2.RISCO = { DIAS: 90 };');
if (i < 0) throw new Error('sem GV2.RISCO');
const codigo = s.slice(i + 1, s.indexOf('\nGV2.MH = { st: {}', i));
let falhas = 0;
const ok = function (c, m) { console.log((c ? 'OK    ' : 'FALHA ') + m); if (!c) falhas++; };
const esc = function (v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
function monta(DATA) {
  const GV2 = { e: esc, rsCheio: function (v) { return 'R$ ' + Math.round(Number(v) || 0).toLocaleString('pt-BR'); },
    pl: function (n, a, b) { return n + ' ' + (n === 1 ? a : b); }, agoraBR: function () { return { iso: '2026-12-09' }; },
    base: { porId: { '11': { nome: 'Pessoa Um' }, '22': { nome: 'Pessoa Dois' } } } };
  new Function('GV2', 'DATA', codigo)(GV2, DATA);
  return GV2;
}
const D = { carteiraRisco: { lidoEm: '2026-12-09T18:00:00Z', clientes: [
  { id: '1', nome: 'Bar Antigo', dono: '11', entrou: '2026-03-01', etapa: 'Risco', mrr: 300 },
  { id: '2', nome: 'Bar Novo', dono: '11', entrou: '2026-11-20', etapa: 'Pré-cancelamento', mrr: 250, cancela: '2026-12-20' },
  { id: '3', nome: 'Bar Do Meio', dono: '11', entrou: '2026-10-01', etapa: 'Risco', mrr: 400 },
  { id: '4', nome: 'Bar Dia 90', dono: '22', entrou: '2026-09-10', etapa: 'Risco', mrr: 200 },
  { id: '5', nome: 'Bar <script>', dono: '22', entrou: '2026-09-11', etapa: 'Risco', mrr: 0 },
  { id: '6', nome: 'Cliente do Inside', dono: '77', entrou: '2026-12-01', etapa: 'Risco', mrr: 500 }
] } };
const G = monta(D);
const L1 = G.RISCO.lista('11');
ok(L1.length === 3 && L1.every(function (c) { return c.dono === '11'; }), 'executivo: só os clientes dele');
ok(L1[0].nome === 'Bar Novo' && L1[1].nome === 'Bar Do Meio' && L1[2].nome === 'Bar Antigo', 'antes do dia 90 primeiro, do mais novo; depois os outros');
ok(L1[0].d === 19 && L1[0].prova && !L1[2].prova, 'conta o dia desde a entrada no pós-venda');
const L2 = G.RISCO.lista('22');
ok(L2[0].nome === 'Bar <script>' && L2[0].d === 89 && L2[0].prova && L2[1].d === 90 && !L2[1].prova, 'dia 89 ainda pesa; dia 90 já passou');
const hE = G.RISCO.htmlDe('11');
ok(/dia 19 de 90</.test(hE) && !/Bar Dia 90/.test(hE), 'a tela do executivo marca o dia e não mostra cliente de outro');
ok(/cancela 20\/12/.test(hE) && /Pré-cancelamento/.test(hE), 'mostra o pré-cancelamento e a data de cancelamento');
ok(/record\/0-3\/2"/.test(hE), 'cada cliente abre o negócio no HubSpot');
ok(/<b>2<\/b>antes do dia 90/.test(hE) && /R\$ 950/.test(hE), 'resumo: 2 antes do dia 90 e R$ 950 de mensalidade');
const hT = G.RISCO.htmlTime();
ok(hT.indexOf('Pessoa Um') > -1 && hT.indexOf('Pessoa Dois') > -1 && hT.indexOf('Pessoa Um') < hT.indexOf('Pessoa Dois'), 'gestor: todos, por pessoa, quem tem mais antes do dia 90 primeiro');
ok(!/Bar <script>/.test(hT) && /Bar &lt;script>/.test(hT), 'nome do cliente vai escapado');
ok(!/Cliente do Inside/.test(hT) && /<b>5<\/b>em risco no total/.test(hT), 'gestor: só o time Field; cliente de quem não está no time fica fora');
/* a mensagem do WhatsApp */
const W = G.RISCO.mensagem('11', 'Pessoa Um da Silva');
ok(/^\*Pessoa, seus clientes em risco no pós-venda\*/.test(W), 'mensagem: abre pelo primeiro nome, em negrito');
ok(W.indexOf('1. Bar Novo — dia 19') > -1 && W.indexOf('2. Bar Do Meio') > -1 && W.indexOf('• Bar Antigo') > -1, 'mensagem: antes do dia 90 numerados primeiro, os outros depois');
ok(/_pré-cancelamento, cancela 20\/12_/.test(W) && /\*3 clientes · R\$ 950 de mensalidade\*/.test(W), 'mensagem: marca o pré-cancelamento e fecha com o total');
ok(!/Bar Dia 90/.test(W), 'mensagem: só os clientes da pessoa');
ok(/Nenhum cliente/.test(G.RISCO.mensagem('99', 'Fulano')), 'mensagem: sem cliente em risco, diz que não há');
ok(/data-gv2="rkwa:11"/.test(hT) && /data-gv2="rkwa:22"/.test(hT) && /data-mc="rkwa"/.test(hE), 'botão do WhatsApp por executivo (gestor) e na lista do executivo');
ok(!/href="https:\/\/wa\.me/.test(hT + hE), 'o botão não é link wa.me (o interceptador do app o desviaria)');
/* o clique do gestor (data-gv2="rkwa:<dono>") passa pelo GV2.pessoasClique e abre o wa.me com a mensagem */
const abertos = [];
global.window = { open: function (u) { abertos.push(u); } };
const devolveu = G.pessoasClique('rkwa', ['rkwa', '11']);
ok(devolveu === true && abertos.length === 1 && abertos[0].indexOf('https://wa.me/?text=') === 0
  && decodeURIComponent(abertos[0].slice(20)) === G.RISCO.mensagem('11', 'Pessoa Um'), 'clique do gestor abre o WhatsApp com a mensagem da pessoa');
ok(G.pessoasClique('outro', ['outro']) === false, 'outros comandos da Pessoas seguem para quem já tratava');
delete global.window;
ok(G.RISCO.contaProva() === 3, 'o selo do botão conta os 3 antes do dia 90');
ok(/nenhum cliente seu/i.test(G.RISCO.htmlDe('99')), 'executivo sem cliente em risco: diz que não há');
const V = monta({});
ok(V.RISCO.lista('11') === null && /ainda não trouxe/.test(V.RISCO.htmlDe('11')) && /ainda não trouxe/.test(V.RISCO.htmlTime()), 'sem dado do robô: diz que ainda não chegou, não que está vazio');
/* o corte do servidor */
const md = fs.readFileSync('scripts/montar-dados.js', 'utf8');
ok(/carteiraRisco: hubspot\.carteiraRisco \|\| null/.test(md), 'montar-dados entrega a carteira em risco ao gestor');
ok(/carteiraRisco: dados\.carteiraRisco \? \{ lidoEm: dados\.carteiraRisco\.lidoEm, clientes: \(dados\.carteiraRisco\.clientes \|\| \[\]\)\.filter\(c => String\(c\.dono\) === meuId\)/.test(md), 'montar-dados corta para o executivo: só os dele');
const fh = fs.readFileSync('scripts/fetch-hubspot.js', 'utf8');
ok(/'162508352': 'Risco'/.test(fh) && /'1308818229': 'Pré-cancelamento'/.test(fh) && /'1395758353': 'Risco'/.test(fh) && /carteiraRisco,/.test(fh), 'o robô lê Risco, Risco do onboarding e Pré-cancelamento e grava no snapshot');
console.log(falhas ? falhas + ' FALHA(S)' : 'todas as conferências passaram');
process.exit(falhas ? 1 : 0);
