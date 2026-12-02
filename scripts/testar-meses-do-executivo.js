/* OS MESES DE TRÁS DE UMA PESSOA (02/12/26). Guarda de GV2.MH.montar e GV2.MH.html: só os eventos do dono entram,
   o mês correndo fica fora, o upsell soma MRR e não conta como cliente, a venda de 30/11 à noite é de novembro,
   o variável sai da tabela de comissão sobre os clientes do mês, e decisor/negociação sem medição saem como
   "não medido". O bônus da semana entra no mês em que caiu a maior parte da semana e soma no total. Roda da raiz: node scripts/testar-meses-do-executivo.js */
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
['GV2.cvMesAnterior', 'GV2.cvMontar', 'GV2.MH.semanasDe', 'GV2.MH.montar', 'GV2.MH.html'].forEach(function (n) { codigo += pega(n) + '\n'; });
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

/* o bônus: novembro tem 4 semanas (o dono levou 2; numa delas a linha foi corrigida à mão para 370 e o placar guardado
   ainda diz 432); a semana de 26/10 a 01/11 é de outubro; a de 30/11 a 06/12 é de dezembro (mês correndo: fica fora) */
const B = function (sem, dono, pts, meus) { return { semana: sem, owner_id: dono, pontos: pts, detalhe: { linhas: [{ owner_id: dono, pontos: dono === '1' ? 432 : pts }, { owner_id: dono === '1' ? '2' : '1', pontos: meus }] } }; };
const bonus = [B('2026-10-26', '2', 800, 120), B('2026-11-02', '1', 370, 90), B('2026-11-09', '2', 500, 210), B('2026-11-16', '1', 300, 80), B('2026-11-23', '2', 410, 55), B('2026-11-30', '2', 400, 999)];
const L = GV2.MH.montar(ev, vis, etapas, '1', '2026-12', bonus);
const nov = L.find(function (x) { return x.mes === '2026-11'; }), out = L.find(function (x) { return x.mes === '2026-10'; });
ok(L.length === 2 && L[0].mes === '2026-11', 'só meses fechados com registro, do mais novo para o mais velho (dezembro, correndo, fica fora)');
ok(nov.clientes === 11, 'novembro: 11 clientes (10 + a venda de 30/11 às 22h30); o upsell e a venda do colega não contam');
ok(nov.upsells === 1 && nov.mrr === 10 * 300 + 200 + 150, 'o upsell soma no MRR e aparece à parte');
ok(nov.portas === 30 && nov.demos === 4, 'portas e demos são só as do dono');
ok(nov.decisor === 12 && nov.negociacao === 6, 'decisor e negociação vêm de etapas_por_mes, na linha do dono');
ok(nov.variavel === 11 * 500 && nov.porCliente === 500, 'variável de novembro: 11 clientes na faixa de R$ 500 = R$ 5.500');
ok(out.clientes === 1 && out.variavel === 250 && out.decisor === null && out.negociacao === null && out.portas === null, 'outubro: 1 cliente a R$ 250; etapa sem medição e mês sem nenhuma porta ficam como não medido');
ok(GV2.MH.montar(ev, vis, etapas, '3', '2026-12', bonus).length === 0, 'dono sem evento: nenhuma linha');
ok(nov.semanas === 4 && nov.ganhou === 2 && nov.bonus === 500, 'novembro: 4 semanas fechadas, o dono levou 2 = R$ 500 de bônus');
ok(nov.pontos === 370 + 210 + 300 + 55, 'a semana de 30/11 não entra em novembro; pontos do mês: o número gravado nas semanas que levou (370, não os 432 do placar guardado) e o do placar nas outras');
ok(nov.total === 5500 + 500, 'total de novembro = variável + bônus = R$ 6.000');
ok(out.semanas === 1 && out.ganhou === 0 && out.bonus === 0 && out.pontos === 120 && out.total === 250, 'a semana de 26/10 a 01/11 é de outubro; sem levar a semana o bônus é zero e o total é o variável');
const semB = GV2.MH.montar(ev, vis, etapas, '1', '2026-12', null).find(function (x) { return x.mes === '2026-11'; });
ok(semB.bonusLido === false && semB.bonus === null && semB.total === null && semB.variavel === 5500, 'bônus não lido: o total não aparece (não vira "variável só" calado)');
const antes = GV2.MH.montar(ev, vis, etapas, '1', '2026-12', []).find(function (x) { return x.mes === '2026-11'; });
ok(antes.bonusLido === true && antes.bonus === null && antes.pontos === null && antes.total === 5500, 'mês sem semana gravada (antes do bônus): bônus não medido e o total é o variável');

GV2.MH.st['1'] = { d: L, erro: null };
const tab = GV2.MH.html('1', 'funil'), din = GV2.MH.html('1', 'dinheiro');
ok(/<th scope="row">Novembro<\/th><td class="num">30<\/td><td class="num">12<\/td><td class="num">4<\/td><td class="num">6<\/td><td class="num"><b>11<\/b><small> \+1 upsell<\/small>/.test(tab), 'a tabela: mês, portas, decisor, demos, negociação e clientes na ordem do funil');
ok(tab.includes('<td class="num">935</td><td class="num">R$ 5.500</td><td class="num">R$ 500<small> 2 semanas</small></td><td class="num"><b>R$ 6.000</b></td></tr>'), 'a tabela fecha com pontos, variável, bônus (quantas semanas) e o total');
ok(tab.includes('<th>Pontos</th><th>Variável</th><th>Bônus</th><th>Total</th>'), 'os títulos das colunas novas');
ok(/R\$ 5\.500/.test(tab) && /não medido/.test(tab), 'a tabela traz o variável e marca o que não foi medido');
ok(/<b>Novembro<\/b><small>11 clientes a R\$ 500 \+ bônus de 2 semanas, R\$ 500<\/small><small>935 pts · 4 demos · 30 portas<\/small><\/span><b class="num">R\$ 6\.000<\/b>/.test(din), 'a lista do Hoje: o total do mês, de onde veio e o que foi feito');
ok(/<b>Outubro<\/b><small>1 cliente a R\$ 250<\/small>/.test(din), 'mês sem semana ganha: a conta não fala de bônus');
ok(/cada semana conta no mês em que caiu a maior parte dela/.test(tab), 'a nota diz a regra do bônus');
GV2.MH.st['6'] = { d: [semB], erro: null };
ok(/sem o bônus/.test(GV2.MH.html('6', 'dinheiro')) && /Não li o bônus da semana agora/.test(GV2.MH.html('6', 'funil')) && /<b>—<\/b><\/td><\/tr>/.test(GV2.MH.html('6', 'funil')), 'bônus não lido: a tela diz, e o total fica em branco');
ok(/Pela data de cada venda/.test(tab) && /Pela data de cada venda/.test(din), 'as duas dizem a regra da conta');
ok(/Lendo os meses anteriores/.test(GV2.MH.html('7', 'funil')), 'sem leitura ainda: diz que está lendo');
GV2.MH.st['8'] = { d: null, erro: 'tempo esgotado' };
ok(/Não li os meses anteriores agora \(tempo esgotado\)/.test(GV2.MH.html('8', 'funil')), 'leitura que falhou: diz que não leu, não mostra zero');
GV2.MH.st['9'] = { d: [], erro: null };
ok(/Ainda não há mês fechado com registro/.test(GV2.MH.html('9', 'dinheiro')), 'sem mês fechado: diz isso');

if (falhas) { console.log('\n' + falhas + ' falha(s)'); process.exit(1); }
console.log('\nmeses do executivo: tudo certo');
