// lib/inside.mjs
//
// A ÁREA INSIDE — o "Meu dia" do closer do Inside Sales, lido ao vivo do HubSpot (11/12/26).
//
// POR QUE EXISTE: o Inside não tinha painel. O Julyan aprovou o protótipo
// (inside-2027/automacao/area-inside-prototipo.html) e pediu a aba "só no meu login pra ir
// testando", com o Caio Caiado de referência. Por isso:
//   - SÓ LÊ. Nenhuma escrita no HubSpot sai daqui ("só mexemos no Cockpit").
//   - Quem pode ver é decidido no SERVIDOR: a Edge cockpit-inside do APP Outbound
//     (PWA-app-outbound/supabase/functions/cockpit-inside) importa ESTE arquivo do GitHub,
//     num commit fixo, e recusa quem não está na lista de teste. Módulo ES por isso.
//
// O QUE O TOKEN DO SERVIDOR ALCANÇA (e o que não): negócios, reuniões e tarefas, sim.
// Ligações (calls) NÃO — o token não tem o escopo, e pedir escopo novo é mudar o HubSpot.
// Por isso "conversa" aqui é o negócio que ENTROU em Oportunidade (qualificou), e não a
// ligação atendida. Quando o discador entrar (Api4Com), a ligação passa a vir dele.

const PIPELINE_INSIDE = 'default';
const ETAPA = {
  mql: 'appointmentscheduled',
  oportunidade: 'qualifiedtobuy',
  demonstracao: 'decisionmakerboughtin',
  negociacao: '115340338',
  pagamento: '88518916',
  ganho: '94669416',
  onboarding: 'closedwon',
  perdido: 'closedlost',
  prospectaIA: '1505283494'
};
const NOME_ETAPA = {
  appointmentscheduled: 'MQL', qualifiedtobuy: 'Oportunidade', decisionmakerboughtin: 'Demonstração',
  '115340338': 'Negociação', '88518916': 'Pagamento', '94669416': 'Ganho', closedwon: 'Onboarding',
  closedlost: 'Perdido', '1293028951': 'Desqualificado', '1505283494': 'Prospecta IA',
  '1389463458': 'IA em contato', '1399862784': 'IA em contato', '1399861798': 'IA em contato'
};
const ent = id => 'hs_v2_date_entered_' + id;
const ABERTAS = ['appointmentscheduled', 'qualifiedtobuy', 'decisionmakerboughtin', '115340338', '88518916'];

/* Fuso de São Paulo: UTC-3 o ano todo (sem horário de verão desde 2019). */
const SP_MS = 3 * 3600 * 1000;
function janelas(agora) {
  const sp = new Date(agora - SP_MS);
  const y = sp.getUTCFullYear(), m = sp.getUTCMonth(), d = sp.getUTCDate();
  const hoje = Date.UTC(y, m, d) + SP_MS;
  const mes = Date.UTC(y, m, 1) + SP_MS;
  const fimMes = Date.UTC(y, m + 1, 1) + SP_MS;
  let uteis = 0, uteisAteHoje = 0;
  for (let dia = 1; dia <= new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); dia++) {
    const w = new Date(Date.UTC(y, m, dia)).getUTCDay();
    if (w === 0 || w === 6) continue;
    uteis++;
    if (dia <= d) uteisAteHoje++;
  }
  return { hoje, amanha: hoje + 86400000, mes, fimMes, uteis, uteisAteHoje };
}
const ms = v => { if (v == null || v === '') return null; const n = /^\d+$/.test(String(v)) ? Number(v) : Date.parse(v); return isNaN(n) ? null : n; };
const ehProspecta = d => / · Prospecta$/.test(String(d.dealname || '')) || d.dealstage === ETAPA.prospectaIA;
const ehTeste = d => /teste/i.test(String(d.dealname || ''));
/* upsell entra no Ganho do Inside, mas não é cliente novo (memória: upsell só conta MRR) */
const ehUpsell = d => /upsell|upssel/i.test(String(d.dealname || ''));

async function paginar(hsSearch, tipo, corpo, maxPaginas) {
  const out = [];
  let after;
  for (let i = 0; i < maxPaginas; i++) {
    const r = await hsSearch(tipo, Object.assign({}, corpo, { limit: 100 }, after ? { after } : {}));
    (r.results || []).forEach(x => out.push(Object.assign({ id: x.id }, x.properties)));
    after = r.paging && r.paging.next && r.paging.next.after;
    if (!after) break;
  }
  return out;
}

/* nomes dos donos: a API de owners pode não estar no escopo do token. Se não estiver,
   a tela mostra só o primeiro nome que conhecemos, e "Closer" para o resto. */
async function nomesDosDonos(hsGet, ids) {
  const nomes = {};
  await Promise.all(ids.map(async id => {
    try {
      const o = await hsGet('/crm/v3/owners/' + id);
      if (o && (o.firstName || o.lastName)) nomes[id] = [o.firstName, o.lastName].filter(Boolean).join(' ');
    } catch (e) { /* sem escopo ou sem dono: fica sem nome */ }
  }));
  return nomes;
}

/* 429 (11/12/26, Julyan: "erro 429 direto do HubSpot"): a busca do HubSpot aceita poucas
   chamadas por segundo para a CONTA inteira, dividida com os robôs. As buscas saem uma por
   vez e, se vier 429, esperam e tentam de novo (até 4 vezes, 1,5 s · 3 s · 4,5 s · 6 s). */
const dorme = ms => new Promise(r => setTimeout(r, ms));
function comFolego(hsSearch) {
  return async (tipo, corpo) => {
    for (let tentativa = 0; ; tentativa++) {
      try { return await hsSearch(tipo, corpo); }
      catch (e) {
        if (tentativa >= 4 || !/429/.test(String(e && e.message))) throw e;
        await dorme(1500 * (tentativa + 1));
      }
    }
  };
}

async function diaDoCloser(hsSearchCru, hsGet, ownerId, agora) {
  const hsSearch = comFolego(hsSearchCru);
  const J = janelas(agora || Date.now());
  const o = String(ownerId);
  const base = [
    { propertyName: 'pipeline', operator: 'EQ', value: PIPELINE_INSIDE },
    { propertyName: 'hubspot_owner_id', operator: 'EQ', value: o }
  ];
  const desde = String(J.mes);
  const props = ['dealname', 'dealstage', 'createdate', 'amount', 'notes_next_activity_date',
    ent(ETAPA.oportunidade), ent(ETAPA.demonstracao), ent(ETAPA.ganho), ent(ETAPA.onboarding)];

  /* UMA busca para o mês todo do closer: criado no mês OU entrou em Oportunidade,
     Demonstração ou Ganho no mês. Cinco grupos = o máximo que o HubSpot aceita. */
  const fila = [
    () => paginar(hsSearch, 'deals', {
      filterGroups: [
        { filters: base.concat([{ propertyName: 'createdate', operator: 'GTE', value: desde }]) },
        { filters: base.concat([{ propertyName: ent(ETAPA.oportunidade), operator: 'GTE', value: desde }]) },
        { filters: base.concat([{ propertyName: ent(ETAPA.demonstracao), operator: 'GTE', value: desde }]) },
        { filters: base.concat([{ propertyName: ent(ETAPA.ganho), operator: 'GTE', value: desde }]) },
        { filters: base.concat([{ propertyName: ent(ETAPA.onboarding), operator: 'GTE', value: desde }]) }
      ],
      properties: props,
      sorts: [{ propertyName: 'createdate', direction: 'DESCENDING' }]
    }, 8),
    () => paginar(hsSearch, 'meetings', {
      filterGroups: [{ filters: [
        { propertyName: 'hubspot_owner_id', operator: 'EQ', value: o },
        { propertyName: 'hs_meeting_start_time', operator: 'GTE', value: String(J.hoje) },
        { propertyName: 'hs_meeting_start_time', operator: 'LT', value: String(J.amanha) }
      ] }],
      properties: ['hs_meeting_title', 'hs_meeting_start_time', 'hs_meeting_outcome'],
      sorts: [{ propertyName: 'hs_meeting_start_time', direction: 'ASCENDING' }]
    }, 1),
    () => paginar(hsSearch, 'tasks', {
      filterGroups: [{ filters: [
        { propertyName: 'hubspot_owner_id', operator: 'EQ', value: o },
        { propertyName: 'hs_timestamp', operator: 'GTE', value: String(J.hoje) },
        { propertyName: 'hs_timestamp', operator: 'LT', value: String(J.amanha) }
      ] }],
      properties: ['hs_task_subject', 'hs_timestamp', 'hs_task_status'],
      sorts: [{ propertyName: 'hs_timestamp', direction: 'ASCENDING' }]
    }, 1),
    () => paginar(hsSearch, 'deals', {
      filterGroups: [
        { filters: [{ propertyName: 'pipeline', operator: 'EQ', value: PIPELINE_INSIDE }, { propertyName: ent(ETAPA.ganho), operator: 'GTE', value: desde }] },
        { filters: [{ propertyName: 'pipeline', operator: 'EQ', value: PIPELINE_INSIDE }, { propertyName: ent(ETAPA.onboarding), operator: 'GTE', value: desde }] }
      ],
      properties: ['dealname', 'amount', 'hubspot_owner_id', 'createdate', ent(ETAPA.ganho), ent(ETAPA.onboarding)]
    }, 4),
    /* v2 (11/12): a CARTEIRA aberta do closer — o que está para fechar e o que está sem
       próximo passo (combinado 3) */
    () => paginar(hsSearch, 'deals', {
      filterGroups: [{ filters: base.concat([{ propertyName: 'dealstage', operator: 'IN', values: ABERTAS }]) }],
      properties: ['dealname', 'dealstage', 'amount', 'notes_next_activity_date', 'notes_last_contacted', 'createdate'].concat(ABERTAS.map(ent)),
      sorts: [{ propertyName: 'createdate', direction: 'DESCENDING' }]
    }, 4),
    /* v2: demos da SQUAD no mês, para a conversão de cada closer (demo → cliente) */
    () => paginar(hsSearch, 'deals', {
      filterGroups: [{ filters: [{ propertyName: 'pipeline', operator: 'EQ', value: PIPELINE_INSIDE }, { propertyName: ent(ETAPA.demonstracao), operator: 'GTE', value: desde }] }],
      properties: ['dealname', 'hubspot_owner_id']
    }, 4)
  ];
  const resultados = [];
  for (const passo of fila) resultados.push(await passo());
  const [negocios, reunioesHoje, tarefasHoje, ganhosSquad, abertos, demosSquad] = resultados;

  const quando = d => {
    const g = ms(d[ent(ETAPA.ganho)]), on = ms(d[ent(ETAPA.onboarding)]);
    return g != null && on != null ? Math.min(g, on) : (g != null ? g : on);
  };
  const entre = (t, a, b) => t != null && t >= a && t < b;
  const reais = negocios.filter(d => !ehProspecta(d) && !ehTeste(d) && !ehUpsell(d));

  const conta = (a, b) => ({
    leads: reais.filter(d => entre(ms(d.createdate), a, b)).length,
    conversas: reais.filter(d => entre(ms(d[ent(ETAPA.oportunidade)]), a, b)).length,
    /* o Inside não marca a demo como reunião no HubSpot (11/12: zero reuniões, 62 tarefas
       no dia do Caio). Demo = o negócio ENTROU em Demonstração. */
    demos: reais.filter(d => entre(ms(d[ent(ETAPA.demonstracao)]), a, b)).length,
    clientes: reais.filter(d => entre(quando(d), a, b)).length
  });
  const hoje = conta(J.hoje, J.amanha);
  const mes = conta(J.mes, J.fimMes);

  /* demo → cliente no mês, para a frase "das suas demos fecham" */
  const taxaFecha = mes.demos ? Math.round(100 * mes.clientes / mes.demos) : null;

  /* o lead novo: criado na última hora, ainda em MQL, o mais recente. O relógio dos 5 min
     conta da criação — sem ligação no token, não dá para saber se já foi ligado. */
  const agoraMs = agora || Date.now();
  const novo = reais
    .filter(d => d.dealstage === ETAPA.mql && entre(ms(d.createdate), agoraMs - 3600000, agoraMs + 60000))
    .sort((a, b) => ms(b.createdate) - ms(a.createdate))[0] || null;

  const agenda = reunioesHoje.map(m => ({
    hora: ms(m.hs_meeting_start_time), titulo: m.hs_meeting_title || 'Reunião', resultado: m.hs_meeting_outcome || null, id: m.id
  }));
  const tarefas = tarefasHoje.map(t => ({
    hora: ms(t.hs_timestamp), titulo: t.hs_task_subject || 'Tarefa', feita: t.hs_task_status === 'COMPLETED', id: t.id
  }));

  /* a squad no mês: quem ganhou, em quantos — só TOTAIS, nunca o cliente do colega */
  const vendasMes = ganhosSquad.filter(d => !ehTeste(d) && !ehUpsell(d) && !ehProspecta(d) && entre(quando(d), J.mes, J.fimMes));
  const porDono = {};
  vendasMes.forEach(d => {
    const k = String(d.hubspot_owner_id || '');
    if (!k) return;
    porDono[k] = (porDono[k] || 0) + 1;
  });
  const ultima = vendasMes
    .map(d => ({ d, t: quando(d) })).filter(x => x.t != null).sort((a, b) => b.t - a.t)[0];
  /* demos por closer no mês (mesmo filtro: sem Prospecta, TESTE e upsell) */
  const demosPorDono = {};
  demosSquad.filter(d => !ehTeste(d) && !ehUpsell(d) && !ehProspecta(d)).forEach(d => {
    const k = String(d.hubspot_owner_id || '');
    if (k) demosPorDono[k] = (demosPorDono[k] || 0) + 1;
  });
  const donos = Object.keys(porDono).concat(Object.keys(demosPorDono)).filter((v, i, a) => a.indexOf(v) === i);
  const nomes = await nomesDosDonos(hsGet, donos.concat([o], ultima ? [String(ultima.d.hubspot_owner_id)] : []).filter((v, i, a) => a.indexOf(v) === i).slice(0, 20));
  const ranking = donos.filter(k => porDono[k]).map(k => ({ ownerId: k, nome: nomes[k] || null, clientes: porDono[k], eu: k === o }))
    .sort((a, b) => b.clientes - a.clientes);
  /* a squad inteira, para o LÍDER: demos, clientes e conversão de cada um no mês */
  const closers = donos.map(k => {
    const dm = demosPorDono[k] || 0, cl = porDono[k] || 0;
    return { ownerId: k, nome: nomes[k] || null, demos: dm, clientes: cl, conversao: dm ? Math.round(100 * cl / dm) : null, eu: k === o };
  }).sort((a, b) => b.clientes - a.clientes || b.demos - a.demos);

  /* a carteira: idade na etapa atual, próximo passo, e o que vai fechar */
  const carteira = abertos.filter(d => !ehProspecta(d) && !ehTeste(d) && !ehUpsell(d)).map(d => {
    const entrou = ms(d[ent(d.dealstage)]) || ms(d.createdate);
    const prox = ms(d.notes_next_activity_date);
    return {
      id: d.id, nome: d.dealname, etapa: d.dealstage, etapaNome: NOME_ETAPA[d.dealstage] || d.dealstage,
      valor: d.amount ? Number(d.amount) : null,
      diasNaEtapa: entrou ? Math.max(0, Math.floor((agoraMs - entrou) / 86400000)) : null,
      proximoPasso: prox, semPasso: !prox || prox < J.hoje
    };
  });
  const ordemEtapa = { '88518916': 0, '115340338': 1, decisionmakerboughtin: 2, qualifiedtobuy: 3, appointmentscheduled: 4 };
  carteira.sort((a, b) => (ordemEtapa[a.etapa] - ordemEtapa[b.etapa]) || ((b.diasNaEtapa || 0) - (a.diasNaEtapa || 0)));

  return {
    ownerId: o,
    nome: nomes[o] || null,
    janelas: { uteis: J.uteis, uteisAteHoje: J.uteisAteHoje },
    hoje, mes, taxaFecha,
    leadNovo: novo ? { id: novo.id, nome: novo.dealname, criadoEm: ms(novo.createdate), valor: novo.amount ? Number(novo.amount) : null } : null,
    agenda, tarefas, carteira,
    squad: {
      clientesMes: vendasMes.length,
      ranking, closers,
      ultimaVenda: ultima ? {
        nome: ultima.d.dealname, valor: ultima.d.amount ? Number(ultima.d.amount) : null,
        quando: ultima.t, ownerId: String(ultima.d.hubspot_owner_id), dono: nomes[String(ultima.d.hubspot_owner_id)] || null
      } : null
    },
    etapas: NOME_ETAPA
  };
}

/* ── Squad ao vivo (12/12/26): o relógio dos 5 min e a tela do gestor ──
   Duas buscas para a SQUAD inteira (não por pessoa), para caber na cota do HubSpot. */

/* de onde o lead veio, na língua da squad (hs_analytics_source do negócio) */
const ORIGENS = { ORGANIC_SEARCH: 'site', PAID_SEARCH: 'site', DIRECT_TRAFFIC: 'site', EMAIL_MARKETING: 'e-mail',
  REFERRALS: 'indicação', SOCIAL_MEDIA: 'redes sociais', PAID_SOCIAL: 'redes sociais', OFFLINE: 'cadastro manual', OTHER_CAMPAIGNS: 'campanha', AI_REFERRALS: 'IA' };
function origemDoLead(v) { return v ? (ORIGENS[v] || null) : null; }

/* os leads da última hora no pipeline do Inside, de todos os donos */
async function leadsNovos(hsSearchCru, agora) {
  const hsSearch = comFolego(hsSearchCru);
  const t = agora || Date.now();
  const lista = await paginar(hsSearch, 'deals', {
    filterGroups: [{ filters: [
      { propertyName: 'pipeline', operator: 'EQ', value: PIPELINE_INSIDE },
      { propertyName: 'createdate', operator: 'GTE', value: String(t - 3600000) }
    ] }],
    properties: ['dealname', 'dealstage', 'createdate', 'hubspot_owner_id', 'amount', 'hs_analytics_source'],
    sorts: [{ propertyName: 'createdate', direction: 'DESCENDING' }]
  }, 1);
  return lista.filter(d => !ehProspecta(d) && !ehTeste(d) && !ehUpsell(d)).map(d => ({
    id: d.id, nome: d.dealname, etapa: d.dealstage, etapaNome: NOME_ETAPA[d.dealstage] || d.dealstage,
    ownerId: d.hubspot_owner_id ? String(d.hubspot_owner_id) : null, criadoEm: ms(d.createdate),
    origem: origemDoLead(d.hs_analytics_source)
  }));
}

/* o dia de cada dono: leads, conversas, demos e clientes de HOJE, da squad inteira */
async function hojeDaSquad(hsSearchCru, agora) {
  const hsSearch = comFolego(hsSearchCru);
  const J = janelas(agora || Date.now());
  const desde = String(J.hoje);
  const pip = { propertyName: 'pipeline', operator: 'EQ', value: PIPELINE_INSIDE };
  const lista = await paginar(hsSearch, 'deals', {
    filterGroups: ['createdate', ent(ETAPA.oportunidade), ent(ETAPA.demonstracao), ent(ETAPA.ganho), ent(ETAPA.onboarding)]
      .map(p => ({ filters: [pip, { propertyName: p, operator: 'GTE', value: desde }] })),
    properties: ['dealname', 'dealstage', 'createdate', 'hubspot_owner_id', ent(ETAPA.oportunidade), ent(ETAPA.demonstracao), ent(ETAPA.ganho), ent(ETAPA.onboarding)]
  }, 4);
  const dentro = v => { const n = ms(v); return n != null && n >= J.hoje && n < J.amanha; };
  const por = {};
  lista.filter(d => !ehProspecta(d) && !ehTeste(d) && !ehUpsell(d)).forEach(d => {
    const k = String(d.hubspot_owner_id || '');
    if (!k) return;
    const p = por[k] || (por[k] = { leads: 0, conversas: 0, demos: 0, clientes: 0 });
    if (dentro(d.createdate)) p.leads++;
    if (dentro(d[ent(ETAPA.oportunidade)])) p.conversas++;
    if (dentro(d[ent(ETAPA.demonstracao)])) p.demos++;
    if (dentro(d[ent(ETAPA.ganho)]) || dentro(d[ent(ETAPA.onboarding)])) p.clientes++;
  });
  return por;
}

/* o estado de cada pessoa a partir dos toques (em ordem de tempo): no turno desde quando, em demo
   desde quando, o último toque e quantos leads ligou/assumiu HOJE (dia de São Paulo) */
function estadosDaSquad(toques, agora) {
  const J = janelas(agora || Date.now());
  const est = {};
  (toques || []).slice().sort((a, b) => ms(a.em) - ms(b.em)).forEach(t => {
    const k = String(t.owner_id || '');
    if (!k) return;
    const quando = ms(t.em);
    const e = est[k] || (est[k] = { turno: false, turnoDesde: null, emDemo: false, emDemoDesde: null, ultimoToque: null, feitos: 0 });
    e.ultimoToque = quando;
    if (t.tipo === 'turno_on') { if (!e.turno) e.turnoDesde = quando; e.turno = true; }
    if (t.tipo === 'turno_off') { e.turno = false; e.turnoDesde = null; e.emDemo = false; e.emDemoDesde = null; }
    if (t.tipo === 'em_demo') { if (!e.emDemo) e.emDemoDesde = quando; e.emDemo = true; }
    if (t.tipo === 'fim_demo') { e.emDemo = false; e.emDemoDesde = null; }
    if ((t.tipo === 'liguei' || t.tipo === 'assumi') && quando >= J.hoje) e.feitos++;
  });
  return est;
}
export { estadosDaSquad, origemDoLead, diaDoCloser, leadsNovos, hojeDaSquad, janelas, PIPELINE_INSIDE, ETAPA };
