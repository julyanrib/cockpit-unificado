// scripts/testar-inside.js — a área Inside (lib/inside.mjs, que a Edge cockpit-inside do APP importa).
//
// Prova, com um HubSpot de mentira que responde negócios conhecidos:
//   1. lead = negócio criado no dia, sem Prospecta IA, sem TESTE e sem UPSELL;
//   2. conversa = entrou em Oportunidade; demo = entrou em Demonstração (o Inside não marca
//      demo como reunião); cliente = a PRIMEIRA entrada em Ganho/Onboarding cair na janela;
//   3. a squad só conta venda do mês (Onboarding em dezembro de um Ganho de novembro não conta);
//   4. o módulo só lê: nenhum PATCH/PUT/DELETE.
// Rode: node scripts/testar-inside.js

const fs = require('fs');
const path = require('path');

let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALHA') + ' ' + msg); if (!cond) falhas++; };

// 11/12/2026 14:00 em São Paulo = 17:00 UTC
const AGORA = Date.UTC(2026, 11, 11, 17, 0, 0);
const iso = (d, h, m) => new Date(Date.UTC(2026, 11, d, h + 3, m || 0)).toISOString();
const isoNov = (d, h) => new Date(Date.UTC(2026, 10, d, h + 3)).toISOString();
const CAIO = '92669210';

const negociosCaio = [
  // hoje: 3 leads de verdade
  { id: '1', dealname: 'Bar do Zé', dealstage: 'appointmentscheduled', createdate: iso(11, 13, 58) },
  { id: '2', dealname: 'Pizza Boa', dealstage: 'qualifiedtobuy', createdate: iso(11, 9), hs_v2_date_entered_qualifiedtobuy: iso(11, 9, 20) },
  { id: '3', dealname: 'Sushi Já', dealstage: 'decisionmakerboughtin', createdate: iso(11, 8), hs_v2_date_entered_qualifiedtobuy: iso(11, 8, 30), hs_v2_date_entered_decisionmakerboughtin: iso(11, 10) },
  // hoje, mas NÃO é lead: Prospecta, teste e upsell
  { id: '4', dealname: 'Lanchonete X · Prospecta', dealstage: '1505283494', createdate: iso(11, 7) },
  { id: '5', dealname: 'TESTE UGC - não ligar', dealstage: 'appointmentscheduled', createdate: iso(11, 7) },
  { id: '6', dealname: 'UPSELL TEKA', dealstage: '94669416', createdate: iso(11, 7), hs_v2_date_entered_94669416: iso(11, 8) },
  // do mês: demo e venda em dias passados
  { id: '7', dealname: 'Terminal Point', dealstage: 'closedwon', createdate: iso(8, 15), hs_v2_date_entered_qualifiedtobuy: iso(8, 15, 30), hs_v2_date_entered_decisionmakerboughtin: iso(8, 16), hs_v2_date_entered_94669416: iso(8, 16, 10), hs_v2_date_entered_closedwon: iso(8, 16, 20) },
  // Ganho em novembro, Onboarding em dezembro: NÃO é venda de dezembro
  { id: '8', dealname: 'Garcia Conveniência', dealstage: 'closedwon', createdate: isoNov(26, 17), hs_v2_date_entered_94669416: isoNov(26, 18), hs_v2_date_entered_closedwon: iso(9, 9) },
  // venda de hoje
  { id: '9', dealname: 'Benille', dealstage: '94669416', createdate: iso(3, 10), hs_v2_date_entered_94669416: iso(11, 11) }
];
const ganhosSquad = [
  { id: '7', dealname: 'Terminal Point', hubspot_owner_id: CAIO, amount: '6216', hs_v2_date_entered_94669416: iso(8, 16, 10), hs_v2_date_entered_closedwon: iso(8, 16, 20) },
  { id: '8', dealname: 'Garcia Conveniência', hubspot_owner_id: CAIO, hs_v2_date_entered_94669416: isoNov(26, 18), hs_v2_date_entered_closedwon: iso(9, 9) },
  { id: '9', dealname: 'Benille', hubspot_owner_id: CAIO, amount: '525', hs_v2_date_entered_94669416: iso(11, 11) },
  { id: '6', dealname: 'UPSELL TEKA', hubspot_owner_id: CAIO, hs_v2_date_entered_94669416: iso(11, 8) },
  { id: '20', dealname: 'Clara Restaurant', hubspot_owner_id: '84336401', amount: '299', hs_v2_date_entered_94669416: iso(11, 13, 8) },
  { id: '21', dealname: 'Casarão Café', hubspot_owner_id: '380489311', hs_v2_date_entered_94669416: iso(11, 12, 41) },
  { id: '22', dealname: 'Na Brasa Beach', hubspot_owner_id: '380489311', hs_v2_date_entered_94669416: iso(3, 19, 32) }
];
const tarefas = [
  { id: 't1', hs_task_subject: 'D1 - Ligação', hs_timestamp: iso(11, 8), hs_task_status: 'COMPLETED' },
  { id: 't2', hs_task_subject: 'NEGOCIAÇÃO 2 - Pizza Boa', hs_timestamp: iso(11, 15), hs_task_status: 'NOT_STARTED' }
];

const chamadas = [];
const pagina = lista => ({ results: lista.map(p => ({ id: p.id, properties: p })), total: lista.length });
const hsSearch = async (tipo, corpo) => {
  chamadas.push({ tipo, corpo });
  if (tipo === 'meetings') return pagina([]);
  if (tipo === 'tasks') return pagina(tarefas);
  if (tipo === 'deals') {
    const dono = (corpo.filterGroups[0].filters.find(f => f.propertyName === 'hubspot_owner_id') || {}).value;
    return pagina(dono ? negociosCaio : ganhosSquad);
  }
  throw new Error('tipo inesperado ' + tipo);
};
const hsGet = async caminho => {
  const id = caminho.split('/').pop();
  if (id === CAIO) return { firstName: 'Caio', lastName: 'Caiado' };
  throw new Error('HubSpot 403'); // como se o token não tivesse escopo de owners
};

(async () => {
  const INSIDE = await import('../lib/inside.mjs');
  const d = await INSIDE.diaDoCloser(hsSearch, hsGet, CAIO, AGORA);

  ok(d.hoje.leads === 3, 'leads de hoje = 3 (sem Prospecta, sem TESTE, sem UPSELL): ' + d.hoje.leads);
  ok(d.hoje.conversas === 2, 'conversas de hoje = 2 (entraram em Oportunidade): ' + d.hoje.conversas);
  ok(d.hoje.demos === 1, 'demos de hoje = 1 (entrou em Demonstração): ' + d.hoje.demos);
  ok(d.hoje.clientes === 1, 'clientes de hoje = 1 (Benille; o upsell não conta): ' + d.hoje.clientes);
  ok(d.mes.clientes === 2, 'clientes do mês = 2 (Terminal Point + Benille; Garcia foi Ganho em novembro): ' + d.mes.clientes);
  ok(d.mes.demos === 2, 'demos do mês = 2: ' + d.mes.demos);
  ok(d.taxaFecha === 100, 'das demos do mês, 100% fecharam (2 de 2): ' + d.taxaFecha);

  ok(d.leadNovo && d.leadNovo.nome === 'Bar do Zé', 'lead novo = o MQL criado há 2 min: ' + (d.leadNovo && d.leadNovo.nome));

  ok(d.squad.clientesMes === 5, 'squad no mês = 5 (sem upsell, sem o Ganho de novembro): ' + d.squad.clientesMes);
  const caio = d.squad.ranking.find(r => r.eu);
  ok(caio && caio.clientes === 2, 'no placar, o Caio tem 2: ' + (caio && caio.clientes));
  ok(d.squad.ranking[0].clientes >= d.squad.ranking[d.squad.ranking.length - 1].clientes, 'placar em ordem decrescente');
  ok(d.squad.ultimaVenda && d.squad.ultimaVenda.nome === 'Clara Restaurant', 'última venda da squad = a mais recente (Clara, 13h08): ' + (d.squad.ultimaVenda && d.squad.ultimaVenda.nome));
  ok(d.nome === 'Caio Caiado', 'nome do dono vem da API de owners quando ela responde');
  ok(d.squad.ranking.some(r => !r.eu && r.nome === null), 'sem escopo de owners, o colega fica sem nome (não quebra)');

  // v2: carteira e a squad do líder
  ok(d.carteira.every(c => !/teste|upsell|prospecta/i.test(c.nome)), 'carteira sem TESTE, upsell e Prospecta');
  ok(d.carteira.length && d.carteira.every(c => c.semPasso === true), 'negócio sem notes_next_activity_date conta como sem próximo passo');
  const caioSq = d.squad.closers.find(c => c.eu);
  ok(caioSq && caioSq.clientes === 2, 'na tabela da squad, o Caio tem 2 clientes');
  ok(d.squad.closers.every(c => c.conversao === null || (c.conversao >= 0)), 'conversão nunca negativa, e nula sem demo');
  ok(chamadas.length <= 12, 'no máximo 12 buscas por leitura (429): ' + chamadas.length);

  // a busca do mês cabe no HubSpot: no máximo 5 grupos de filtro
  ok(chamadas.every(c => (c.corpo.filterGroups || []).length <= 5), 'nenhuma busca passa de 5 grupos de filtro');

  const J = INSIDE.janelas(AGORA);
  ok(J.uteis === 23 && J.uteisAteHoje === 9, 'dezembro/26: 23 dias úteis, hoje é o 9º: ' + J.uteis + ' / ' + J.uteisAteHoje);
  ok(new Date(J.hoje).toISOString() === '2026-12-11T03:00:00.000Z', 'o dia começa à meia-noite de São Paulo');

  ok(!/method: '(PATCH|PUT|DELETE)'/.test(fs.readFileSync(path.join(__dirname, '..', 'lib', 'inside.mjs'), 'utf8')), 'lib/inside.js não escreve no HubSpot');


  // ── squad ao vivo (12/12): leads da última hora e o dia de cada dono ──
  const comDono = negociosCaio.map(n => Object.assign({ hubspot_owner_id: CAIO }, n));
  let tentativas = 0;
  const hsSquad = async (tipo, corpo) => {
    if (tentativas++ === 0) throw new Error('HubSpot deals respondeu 429');
    return pagina(comDono);
  };
  const novos = await INSIDE.leadsNovos(hsSquad, AGORA);
  ok(tentativas === 2, 'leadsNovos: depois de um 429, tenta de novo e lê');
  ok(novos.every(n => !/teste|upsell|prospecta/i.test(n.nome)), 'leadsNovos sem TESTE, upsell e Prospecta');
  ok(novos.every(n => n.ownerId === CAIO && n.criadoEm), 'leadsNovos traz o dono e a hora de criação');
  ok(INSIDE.origemDoLead('REFERRALS') === 'indicação' && INSIDE.origemDoLead('ORGANIC_SEARCH') === 'site' && INSIDE.origemDoLead(null) === null && INSIDE.origemDoLead('XYZ') === null, 'origem do lead: indicação, site, e nada quando não sabe');
  const T0 = AGORA - 3 * 3600000;
  const est = INSIDE.estadosDaSquad([
    { owner_id: 'c', tipo: 'liguei', em: new Date(AGORA - 30 * 3600000).toISOString() },   // ontem: não conta
    { owner_id: 'c', tipo: 'turno_on', em: new Date(T0).toISOString() },
    { owner_id: 'c', tipo: 'turno_on', em: new Date(T0 + 60000).toISOString() },             // repetido: mantém o 1º
    { owner_id: 'c', tipo: 'em_demo', em: new Date(T0 + 3600000).toISOString() },
    { owner_id: 'c', tipo: 'liguei', em: new Date(T0 + 1800000).toISOString() },
    { owner_id: 'c', tipo: 'assumi', em: new Date(T0 + 1900000).toISOString() }
  ], AGORA);
  ok(est.c.turno && est.c.turnoDesde === T0, 'estado: no turno desde o PRIMEIRO turno_on');
  ok(est.c.emDemo && est.c.emDemoDesde === T0 + 3600000, 'estado: em demo desde o toque em_demo (fora de ordem no banco)');
  ok(est.c.feitos === 2, 'estado: feitos hoje conta liguei e assumi de hoje, não de ontem (' + est.c.feitos + ')');
  const fim = INSIDE.estadosDaSquad([{ owner_id: 'c', tipo: 'turno_on', em: new Date(T0).toISOString() }, { owner_id: 'c', tipo: 'em_demo', em: new Date(T0 + 1).toISOString() }, { owner_id: 'c', tipo: 'turno_off', em: new Date(T0 + 2).toISOString() }], AGORA);
  ok(!fim.c.turno && !fim.c.emDemo && fim.c.turnoDesde === null, 'estado: encerrar o turno tira de demo também');
  const porDono = await INSIDE.hojeDaSquad(async () => pagina(comDono), AGORA);
  ok(porDono[CAIO] && porDono[CAIO].leads === d.hoje.leads, 'hojeDaSquad bate com o dia do Caio nos leads (' + (porDono[CAIO] || {}).leads + ')');
  ok(porDono[CAIO].conversas === d.hoje.conversas && porDono[CAIO].demos === d.hoje.demos, 'hojeDaSquad bate nas conversas e demos');
  console.log(falhas ? '\n' + falhas + ' falha(s).' : '\nÁrea Inside: tudo certo.');
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
