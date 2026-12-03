/* ============================================================================
   TERRITÓRIO · INTELIGÊNCIA DE CAMPO (02/12/26)

   Julyan: "que que eu vou aprender nisso aqui? preciso de inteligência de campo". A aba lê o campo: um mapa com
   três camadas (o cliente nosso, a porta para bater, onde o time andou) e, ao lado, os achados em frase.
   O que esta guarda prova, num banco falso que conta cada pedido e cada recado enviado:
     · OS ACHADOS: oportunidade parada só em bairro SEM visita; sola gasta só com 10 visitados e nenhuma demo;
       onde rende só com amostra; fora do bairro, quase não foi à rua e carteira estourada, com as contas certas;
       a ordem é a da gravidade; o filtro de pessoa deixa só o que é dela; nada é inventado com a fonte fora;
     · O MAPA: clientes no ponto exato, portas de todos os bairros, mancha de visita por bairro; em foco, o
       cliente com o nome, a porta numerada e ligada ao cliente, e a lista das portas dentro do mapa;
     · LEVE: clientes e portas vêm de UMA leitura; trocar de praça e filtrar por pessoa não leem nada;
     · FALA SIMPLES e sem gênero; a troca de fala nunca muda um comando;
     · A SEMANA DE CADA UM mora numa gaveta: o recado é por pessoa, pede confirmação, mostra todos os recados
       antes, não repete na semana e, no envio parcial, só tenta de novo quem faltou;
     · PEDIR PARA FULANO IR LÁ não sai na hora: 6 segundos para desfazer; não sai duas vezes;
     · o estilo: o mapa manda; em uma coluna nada se sobrepõe; alvos de 44 px no celular; nada com reticências.
   E prova que ela mesma fica VERMELHA em quatro cópias sabotadas.
   O cenário (time, bairros, visitas e chão) é o mesmo de testar-territorio-chao.js.
   ============================================================================ */
const fs = require('fs');
const path = require('path');
const tpl = fs.readFileSync(path.join(__dirname, '..', 'template', 'cockpit.template.html'), 'utf8');

let ok = 0;
const falhas = [];
const checar = (nome, cond, porque) => { if (cond) { ok++; return; } falhas.push(nome + (porque ? ' — ' + String(porque).slice(0, 300) : '')); };

const ini = tpl.indexOf('<script id="gv2-js">');
const fim = tpl.indexOf('</script><!-- /gv2-js -->');
const codigo = tpl.slice(ini + '<script id="gv2-js">'.length, fim).replace('GV2.instalar();', '');

const R0 = Date;
global.Date = class extends R0 { constructor(...a) { super(...(a.length ? a : ['2026-11-17T15:00:00Z'])); } static now() { return new R0('2026-11-17T15:00:00Z').getTime(); } };
global.esc = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
global.document = undefined;
global.localStorage = { getItem: () => null, setItem: () => {} };
global.location = { search: '', hash: '', pathname: '/gestao' };
global.sessaoAtual = { role: 'manager', ownerId: '99' };
global.DATA = { territorios: [{ rep: 'Sandro Souza', ativo: true, areas: [{ municipio: 'Rio de Janeiro', bairros: ['Méier'] }] },
  { rep: 'Rodrigo Brandão', ativo: true, areas: [{ municipio: 'Vitória', bairros: ['Jardim Camburi', 'Jardim da Penha'] }] }] };

/* um time pequeno com os casos do dossiê: dono longe (Júlio/Recreio, André perto), concentrado, quase não foi à rua, sem dono */
const P = (id, nome, praca, ramp, fila) => ({ owner_id: id, nome, praca, ramp, chegou: 30, sugerido: 2, na_rota: 2, visitado: 0, negocio: 0, negocio_sem_visita: 0, primeira_visita_mediana_d: 9, primeira_visita_n: 3, vence_semana: 4, fila, sug_pendentes: 0, sug_confirmados: 0 });
const ex = [P('11', 'Sandro Souza', 'rj', 'pleno', 6), P('12', 'André Gomes', 'rj', 'pleno', 59), P('13', 'Júlio Pinto da Silva', 'rj', 'preparacao', 42),
  P('21', 'Sérgio Lima', 'sp', 'pleno', 116), P('22', 'Allef Costa', 'sp', 'preparacao', 150), P('31', 'Rodrigo Brandão', 'vv', 'preparacao', 38), P('32', 'Jean Guerra', 'vv', 'preparacao', 19)];
const B = (k, nome, mun, uf, pk, lat, lng, ativos, vencem, cob, donoId, dono, chegaram, venceram) => [k, nome, mun, uf, pk, lat, lng, ativos, ativos, vencem, cob, donoId, dono, 0, chegaram, venceram];
const bairros = [
  B('rj|rio de janeiro|barra da tijuca', 'Barra da Tijuca', 'Rio de Janeiro', 'RJ', 'rj', -23.0012, -43.3662, 34, 3, 'ok', '12', 'André Gomes', 38, 49),
  B('rj|rio de janeiro|recreio dos bandeirantes', 'Recreio dos Bandeirantes', 'Rio de Janeiro', 'RJ', 'rj', -23.0144, -43.4587, 14, 2, 'parcial', '13', 'Júlio Pinto da Silva', 16, 21),
  B('rj|rio de janeiro|anil', 'Anil', 'Rio de Janeiro', 'RJ', 'rj', -22.9530, -43.3390, 6, 0, 'ok', '13', 'Júlio Pinto da Silva', 9, 2),
  B('rj|rio de janeiro|vila valqueire', 'Vila Valqueire', 'Rio de Janeiro', 'RJ', 'rj', -22.8829, -43.3664, 5, 0, 'ok', '11', 'Sandro Souza', 5, 1),
  B('sp|sao paulo|bras', 'Brás', 'São Paulo', 'SP', 'sp', -23.5450, -46.6160, 14, 5, 'sem_dono', null, null, 14, 30),
  B('sp|sao paulo|liberdade', 'Liberdade', 'São Paulo', 'SP', 'sp', -23.5580, -46.6330, 13, 4, 'sem_dono', null, null, 13, 20),
  B('sp|sao paulo|jardim japao', 'Jardim Japão', 'São Paulo', 'SP', 'sp', -23.5020, -46.5760, 8, 1, 'ok', '21', 'Sérgio Lima', 8, 3),
  B('vv|vitoria|jardim da penha', 'Jardim da Penha', 'Vitória', 'ES', 'vv', -20.2818, -40.2992, 9, 1, 'ok', '31', 'Rodrigo Brandão', 9, 4),
  B('vv|serra|lagoa de carapebus', 'Lagoa de Carapebus', 'Serra', 'ES', 'vv', -20.2300, -40.2100, 7, 2, 'ok', '32', 'Jean Guerra', 12, 6)
];
const V = (pk, id, k, nome, lat, lng, n) => [pk, id, k, nome, lat, lng, n];
const visitas = [
  V('rj', '11', 'rj|rio de janeiro|vila valqueire', 'Vila Valqueire', -22.8829, -43.3664, 38), V('rj', '11', 'rj|rio de janeiro|meier', 'Méier', -22.9026, -43.2854, 24),
  V('rj', '12', 'rj|rio de janeiro|anil', 'Anil', -22.9530, -43.3390, 18), V('rj', '12', 'rj|rio de janeiro|gardenia azul', 'Gardênia Azul', -22.9600, -43.3500, 12),
  V('rj', '12', 'rj|rio de janeiro|vargem pequena', 'Vargem Pequena', -22.9950, -43.4420, 9), V('rj', '12', 'rj|rio de janeiro|barra da tijuca', 'Barra da Tijuca', -23.0012, -43.3662, 30),
  V('rj', '13', 'rj|rio de janeiro|anil', 'Anil', -22.9530, -43.3390, 22), V('rj', '13', 'rj|rio de janeiro|jacarepagua', 'Jacarepaguá', -22.9400, -43.3600, 10),
  V('sp', '21', 'sp|sao paulo|jardim japao', 'Jardim Japão', -23.5020, -46.5760, 22), V('sp', '22', 'sp|guarulhos|macedo', 'Macedo', -23.4620, -46.5300, 12),
  V('vv', '31', 'vv|vitoria|jardim da penha', 'Jardim da Penha', -20.2818, -40.2992, 25), V('vv', '31', 'vv|vitoria|praia do canto', 'Praia do Canto', -20.2950, -40.2930, 7),
  V('vv', '32', 'vv|serra|lagoa de carapebus', 'Lagoa de Carapebus', -20.2300, -40.2100, 6)
];
const R = { lido_em: '2026-11-17T14:51:00Z', hoje: '2026-11-17', semana_plano: '2026-11-16', praca: 'todas', carga_gestor: 5,
  carga_de: { dia: '2026-11-16', n: 30, ultima: '2026-11-16T07:49:00Z', bairros: 23 },
  funil_30d: { chegou: 308, com_dono: 280, sugerido: 21, na_rota: 21, visitado: 3, negocio: 1, negocio_sem_visita: 0 },
  semanas_4: [], por_executivo: ex, primeira_visita_geral: { mediana_d: 12, n: 17 },
  resgate_14d: { vencem: 18, redistribuiveis: 9, sem_dono: 9, saem_ate: '2026-12-02' },
  sugestoes: { semana: '2026-11-16', vale_ate: '2026-11-20', sugeridos: 0, confirmados: 0, pendentes: 0 }, visitou_semana_passada: 1, saiu_sem_visita_semana: 20,
  bairros, contra_quem: [['colibri', 7, 2]], carteira_quem_saiu: [{ nome: 'Kelly Travieso', owner: '91', lp: 0, pinos: 234 }], ids: null,
  v5_ex: ex.map((e, i) => ({ owner_id: e.owner_id, ordem: i + 1, visitas: visitas.filter(v => v[1] === e.owner_id).reduce((a, v) => a + v[6], 0) })),
  v5_visitas: visitas,
  v5_pracas: [{ praca: 'rj', chegaram: 136, anda: 94, ativos: 132, venceram: 716 }, { praca: 'sp', chegaram: 110, anda: 23, ativos: 263, venceram: 1391 }, { praca: 'vv', chegaram: 62, anda: 10, ativos: 87, venceram: 135 }],
  v5_fichas: [['rj', 'colibri', 206, 115, 78], ['sp', 'saipos', 89, 53, 26], ['vv', '', 2, 1, 1]] };

const C = (k, nome, cid, pk, lat, lng, cli, queda, base, exc, ab) => [k, nome, cid, pk, lat, lng, cli, queda, base, exc].concat(ab || [0, 0, 0, 0, 0, 0]);
const CHAO = { lido_em: '2026-11-17T14:52:00Z', hoje: '2026-11-17', fora: { rj: { sem: 57, total: 1627 }, sp: { sem: 48, total: 1825 }, vv: { sem: 29, total: 1169, cli: 4, queda: 1, base: 8, ex: 17 } }, bairros: [
  C('vv|vitoria|jardim camburi', 'JARDIM CAMBURI', 'Vitória', 'vv', -20.2576, -40.2694, 22, 3, 35, 26),
  C('vv|vitoria|jardim da penha', 'Jardim da Penha', 'Vitória', 'vv', -20.2818, -40.2992, 15, 2, 53, 12, [1, 13, 4, 0, 1, 0]),
  C('vv|vila velha|centro', 'Centro', 'Vila Velha', 'vv', -20.3300, -40.2900, 4, 0, 24, 3),
  C('vv|vitoria|centro', 'Centro', 'Vitória', 'vv', -20.3200, -40.3400, 2, 0, 10, 1),
  C('vv|vila velha|jardim camburi', 'Jardim Camburi', 'Vila Velha', 'vv', null, null, 0, 0, 1, 0),
  C('rj|rio de janeiro|recreio dos bandeirantes', 'Recreio dos Bandeirantes', 'Rio de Janeiro', 'rj', -23.0144, -43.4587, 15, 1, 37, 10, [0, 2, 0, 0, 0, 0]),
  C('rj|rio de janeiro|barra da tijuca', 'Barra da Tijuca', 'Rio de Janeiro', 'rj', -23.0012, -43.3662, 24, 0, 138, 17),
  C('rj|rio de janeiro|campo grande', 'Campo Grande', 'Rio de Janeiro', 'rj', null, null, 12, 2, 53, 9),
  C('sp|sao paulo|bras', 'Brás', 'São Paulo', 'sp', -23.5450, -46.6160, 0, 0, 40, 2),
  C('sp|sao paulo|pinheiros', 'Pinheiros', 'São Paulo', 'sp', -23.5670, -46.7020, 12, 2, 33, 6)
] };
/* as portas de cada bairro: uma com Rodrigo (31), duas sem dono e uma sem nome */
const PORTAS = [{ id: 'lp-1', nome: 'RB CANGUSSU LTDA', endereco: 'R RIO BRANCO, 208', fonte: 'Casa dos Dados', nota: null, tel: null, dono: '31', m: 40, ref: 'Yalla Café', la: -20.3201, lo: -40.3402, rla: -20.3203, rlo: -40.3401 },
  { id: 'lp-2', nome: 'Bar <b>do</b> Teste', endereco: null, fonte: 'Google Places', nota: 4.6, tel: '27999', dono: null, m: 120, ref: 'Padaria Sol', la: -20.3210, lo: -40.3410, rla: -20.3212, rlo: -40.3404 },
  { id: 'lp-3', nome: 'Cantina da Ladeira', endereco: null, fonte: 'cadastro de rua', nota: null, tel: null, dono: null, m: 30, ref: 'Yalla Café', la: -20.3199, lo: -40.3399, rla: -20.3203, rlo: -40.3401 },
  { id: 'lp-4', nome: null, endereco: null, fonte: 'Google Places', nota: null, tel: null, dono: null, m: 10, ref: 'Yalla Café', la: -20.32, lo: -40.34, rla: -20.3203, rlo: -40.3401 }];
const REFS = [['vv|vitoria|centro', 30, 40], ['vv|vitoria|jardim camburi', 2, 5], ['vv|vitoria|jardim da penha', 1, 3]];
const CLIENTES = [['vv', -20.3203, -40.3401, 'Yalla Café'], ['vv', -20.3212, -40.3404, 'Padaria Sol'], ['vv', -20.2576, -40.2694, 'Sabor <i>da</i> Ilha'], ['rj', -22.9, -43.3, 'Cliente do Rio'], ['sp', -23.55, -46.63, 'Cliente de SP']];
const abrir = async (cod, op) => {
  op = op || {};
  const pedidos = [], enviados = [], toasts = [], guardado = {}, listas = [], updates = [];
  /* o banco falso faz o que o real faz: a chave é pessoa + a semana DO SERVIDOR (a segunda-feira do relógio), não a da tela */
  const SEM = '2026-11-16', chaveR = id => String(id) + '|' + SEM;
  const recebidos = new Set((op.avisados || []).map(chaveR));
  const resp = (data, erro) => ({ then: (a, b) => Promise.resolve({ data, error: erro || null }).then(a, b) });
  global.localStorage = { getItem: k => (k in guardado ? guardado[k] : null), setItem: (k, v) => { guardado[k] = String(v); } };
  const avisados = op.avisados || [];
  global.supa = {
    rpc: (nome, args) => {
      pedidos.push(nome);
      if (nome === 'recados_da_semana') {
        if (op.bancoFora) return resp(null, { message: 'fora' });
        /* outra aba: logo depois da primeira pergunta, ela avisa estas pessoas */
        if (op.outraAba && !op.outraAbaFeita) { op.outraAbaFeita = true; setTimeout(() => op.outraAba.forEach(id => recebidos.add(chaveR(id))), 0); }
        if (op.leituraVazia) return resp([]);
        return resp([...recebidos].filter(k => k.endsWith('|' + SEM)).map(k => ({ owner_id: k.split('|')[0], enviado_em: '2026-11-16T13:00:00Z' })));
      }
      if (nome === 'enviar_recado_semana') {
        if (op.bancoForaPorPessoa || (op.falha || []).indexOf(String(args.p_owner)) >= 0) return resp(null, { message: 'fora' });
        if (recebidos.has(chaveR(args.p_owner))) return resp('ja_recebeu|' + SEM);
        recebidos.add(chaveR(args.p_owner)); enviados.push({ id: String(args.p_owner), texto: args.p_texto, semana: args.p_semana });
        return resp('enviado|' + SEM);
      }
      if (nome === 'territorio_resumo') return resp(op.fora ? null : R);
      if (nome === 'territorio_chao') return resp(op.semChao ? null : CHAO);
      if (nome === 'territorio_referencias') return resp(op.semRef ? null : { lido_em: '2026-11-17T14:52:00Z', bairros: REFS });
      if (nome === 'territorio_mapa') return op.semMapa ? resp(null, { message: 'função não existe' }) : resp({ lido_em: '2026-11-17T14:52:00Z', clientes: CLIENTES, itens: Object.fromEntries(REFS.map(r => [r[0], PORTAS])) });
      if (nome === 'territorio_referencias_varias') return resp({ itens: Object.fromEntries((args.p_ks || []).map(k => [k, PORTAS])) });
      if (nome === 'territorio_referencias_lista' && op.listaFora) { listas.push(args && args.p_k); return resp(null, { message: 'caiu' }); }
      if (nome === 'territorio_referencias_lista') { listas.push((args && args.p_k) + ' @ ' + new Error().stack.split(String.fromCharCode(10)).slice(3, 7).map(l => (l.match(/at ([^ ]+)/) || [])[1]).join(' < ')); return resp({ itens: PORTAS }); }
      if (nome === 'visitas_com_prova') return resp([]);
      return resp(null);
    },
    from: (t) => {
      pedidos.push('from:' + t);
      let filtro = null, upd = null, ids = null, sts = null;
      const err = t === 'sugestoes_planos' && (op.bancoFora || (op.bancoForaPorPessoa && false)) ? { message: 'fora' } : null;
      const o = { then: (a, b) => {
        /* o pôr no plano: o update devolve as contas que ainda eram porta; a grade traz a casa que o gatilho do banco põe */
        if (t === 'leads_prospeccao' && upd) {
          if (op.planoFora) return Promise.resolve({ data: null, error: { message: 'caiu' } }).then(a, b);
          updates.push({ vals: upd, ids: ids, sts: sts });
          /* o filtro de situação do update: a conta que já está na rota de alguém (op.naRota) só muda se o filtro aceitar na_rota */
          const aceitaRota = (sts || []).indexOf('na_rota') >= 0;
          const vivos = (ids || []).filter(id => (op.viraramNegocio || []).indexOf(id) < 0 && (op.sumiram || []).indexOf(id) < 0 && (aceitaRota || !(op.naRota || {})[id]));
          return Promise.resolve({ data: vivos.map(id => ({ id })), error: null }).then(a, b);
        }
        /* o porquê de quem não entrou: a leitura da situação das contas */
        if (t === 'leads_prospeccao' && !upd && ids) {
          const rows = ids.filter(id => (op.sumiram || []).indexOf(id) < 0).map(id => (op.naRota || {})[id] ? { id, status: 'na_rota', responsavel_owner_id: op.naRota[id], hubspot_deal_id: null }
            : (op.viraramNegocio || []).indexOf(id) >= 0 ? { id, status: 'pendente', hubspot_deal_id: 'd-' + id } : { id, status: 'pendente', hubspot_deal_id: null });
          return Promise.resolve({ data: rows, error: null }).then(a, b);
        }
        if (t === 'clients' && ids) return Promise.resolve({ data: ids.filter(id => (op.cHub || {})[id]).map(id => ({ lead_prospeccao_id: id, id_hubspot: op.cHub[id] })), error: null }).then(a, b);
        if (t === 'planos_semanais') {
          /* a casa entra na coluna do dia (segunda = 0), como o gatilho; op.outroDia: já estava na segunda; op.cHub: c-<hubspot> */
          const grade = [[], [], [], [], []];
          if (!op.semGrade) updates.forEach(u => {
            const w = new Date(u.vals.data_rota + 'T12:00:00Z').getUTCDay() - 1;
            (u.ids || []).filter(id => (op.viraramNegocio || []).indexOf(id) < 0 && !(op.naRota || {})[id] && (op.sumiram || []).indexOf(id) < 0)
              .forEach(id => { grade[op.outroDia ? 0 : w].push({ id: (op.cHub || {})[id] ? 'c-' + op.cHub[id] : 'n-' + id, origem: 'territorio' }); });
          });
          return Promise.resolve({ data: [{ grade }], error: null }).then(a, b);
        }
        const linhas = t === 'sugestoes_planos' ? avisados.map(id => ({ owner_id: id, created_at: '2026-11-16T13:00:00Z' })) : [];
        const data = filtro ? linhas.filter(r => r.owner_id === filtro) : linhas;
        const e2 = t === 'sugestoes_planos' && filtro && op.bancoForaPorPessoa ? { message: 'fora' } : err;
        /* outra aba: logo depois da primeira pergunta (sem filtro), ela avisa estas pessoas */
        if (t === 'sugestoes_planos' && !filtro && op.outraAba && !op.outraAbaFeita) { op.outraAbaFeita = true; setTimeout(() => op.outraAba.forEach(id => avisados.push(String(id))), 0); }
        return Promise.resolve({ data: e2 ? null : data, error: e2 }).then(a, b);
      } };
      ['select', 'is', 'gte', 'order', 'range', 'not', 'lte', 'limit', 'ilike'].forEach(k => { o[k] = () => o; });
      o.in = (c, v) => { if (c === 'id' || c === 'lead_prospeccao_id') ids = v; if (c === 'status') sts = v; return o; };
      o.update = (v) => { upd = v; pedidos.push('update:' + t); return o; };
      o.eq = (c, v) => { if (c === 'owner_id') filtro = String(v); return o; };
      return o;
    }
  };
  const GV2 = new Function(cod + '\nreturn GV2;')();
  let pinturas = 0;
  GV2.pintar = function () { pinturas++; };
  GV2.pintarCalmo = function () { pinturas++; };
  GV2.toast = function (t) { toasts.push(String(t)); };
  GV2.rpcTudo = async (nome, args) => global.supa.rpc(nome, args);
  /* o envio de verdade é o recado do app: aqui só conta quem recebeu o quê; "falha" derruba o envio para um id */
  GV2.recado = async (p, texto) => { if ((op.falha || []).indexOf(String(p.id)) >= 0) return false; enviados.push({ id: String(p.id), texto }); return true; };
  GV2.lerRecadosHoje = function () {};
  const pessoas = ex.map(e => ({ id: e.owner_id, nome: e.nome, praca: { rj: 'Rio de Janeiro', sp: 'São Paulo', vv: 'Vila Velha/ES' }[e.praca], iniciais: 'E', negocios: [], hoje: { status: 'sem', paradas_plano: 9, visitas_com_prova: 6, visitas_todas: 6, posicao: null } }));
  GV2.base = { agora: { iso: '2026-11-17', min: 12 * 60, dow: 2 }, pessoas, porId: Object.fromEntries(pessoas.map(p => [p.id, p])), negocios: [], cru: { fichas: [] }, faltas: [] };
  GV2.estado = Object.assign(GV2.estado || {}, { aba: 'terr', cobrados: {} });
  GV2.TS.DESFAZ = 25; GV2.TS.VIS_ATRASO = op.visAtraso != null ? op.visAtraso : 0;
  const espera = async (ms) => { for (let i = 0; i < 8; i++) await new Promise(r => setTimeout(r, ms || 3)); };
  GV2.render.terr(); await espera();
  await (GV2.t4 && GV2.t4.cache.todas && GV2.t4.cache.todas.lendo);
  GV2.render.terr(); await espera();
  await (GV2.tc && GV2.tc.C.lendo);
  GV2.tcS().pr = 'vv'; GV2.tcS().tcAuto = false;
  GV2.render.terr(); await espera(); await espera();
  GV2.render.terr(); await espera();
  const h = GV2.render.terr();
  return { GV2, pedidos, enviados, toasts, guardado, h, espera, listas, updates, pinturas: () => pinturas };
};
const conta = (h, re) => (h.match(re) || []).length;
const texto = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const clicar = (GV2, a) => { const p = a.split(':'); return GV2.v8Comando(p[0], p); };

(async () => {
  const A = await abrir(codigo), G = A.GV2, M = G.tn.M, T = G.tc.M;
  let h = A.h;
  const ps = G.tsPessoas(M, T, 'vv'), sem = G.tcSemana(M, T, 'vv');
  const alvo = ps.filter(p => p.bairros.length);
  const ach = G.tsAchados(M, T, 'vv', null);

  /* ── a primeira vista: o mapa e os achados ── */
  checar('a aba Território lê o campo: o título da praça e as três perguntas (clientes, onde o time andou, a porta)', /<h1>Território · Espírito Santo<\/h1>/.test(h) && /onde estão os nossos clientes, onde o time andou e onde está a porta para bater · últimas 4 semanas/.test(h), texto(h).slice(0, 200));
  checar('os achados do campo ficam ao lado do mapa, um cartão por achado, em frase', /class="ts-ach"/.test(h) && />O que o campo está dizendo</.test(h) && ach.length >= 3 && conta(h, /<article class="ts-a/g) === ach.length && ach.every(a => /\.$|…$/.test(a.frase)), ach.map(a => a.tipo + ': ' + a.frase).join(' | '));
  const paradas = ach.filter(a => a.tipo === 'parada');
  checar('oportunidade parada: bairro com porta perto de cliente e NENHUMA visita, do que tem mais porta ao que tem menos, no topo', paradas.length >= 2 && ach[0].tipo === 'parada' && paradas.every(a => a.b.r500 > 0 && a.b.vis === 0) && paradas.every((a, i) => !i || paradas[i - 1].b.r500 >= a.b.r500) && paradas[0].frase === 'Centro · Vitória tem 40 portas perto de cliente nosso e ninguém foi lá.', paradas.map(a => a.frase).join(' | '));
  checar('o bairro que o time visitou não entra como oportunidade parada, mesmo com porta', !paradas.some(a => a.k === 'vv|vitoria|jardim da penha') && T.por['vv|vitoria|jardim da penha'].r500 === 3 && T.por['vv|vitoria|jardim da penha'].vis > 0);
  checar('o achado diz de quem é o bairro e leva ao mapa, à ficha e ao pedido', (function () { const c = h.slice(h.indexOf('data-tc-b="' + paradas[1].k + '"')); const fim = c.indexOf('</article>'); const x = c.slice(0, fim); return /Bairro de [A-ZÀ-Ú]|Bairro sem dono/.test(x) && x.indexOf('data-gv2="ts:foco:' + paradas[1].k + '">ver no mapa<') > 0 && x.indexOf('data-gv2="tn:b:' + paradas[1].k + '">ficha do bairro<') > 0; })());
  checar('a ordem é a da gravidade: parada, sola sem retorno, quem não foi à rua, fora do bairro, cliente sem visita, carteira, onde rende', ach.every((a, i) => !i || ach[i - 1].o <= a.o) && (function () { const o = ['parada', 'sola', 'pouco', 'fora-bairro', 'cli', 'carteira', 'vence', 'rende']; const v = ach.map(a => o.indexOf(a.tipo)).filter(i => i >= 0); return v.every((x, i) => !i || v[i - 1] <= x || (v[i - 1] === 6 && x === 5)); })(), ach.map(a => a.tipo).join(','));
  checar('quem quase não foi à rua e a carteira estourada viram achado com o nome da pessoa', (function () { const g = G.tnPessoas(M, 'vv'); const poucos = g.filter(p => (Number(p.x.vis) || 0) < G.TN.POUCO).length, cheias = g.filter(p => (Number(p.x.e.sem) || 0) > G.TC.LIMITE).length; return ach.filter(a => a.tipo === 'pouco').length === poucos && ach.filter(a => a.tipo === 'carteira').length === cheias && ach.filter(a => a.pid).every(a => !!G.base.porId[a.pid]); })(), ach.filter(a => a.pid).map(a => a.frase).join(' | '));
  checar('nenhum botão vermelho na primeira vista: a tela primeiro explica, a ação vem depois', conta(h, /is-verm/g) === 0);
  checar('uma chave só: a praça. Nenhum modo de lista, de mapa, nem "Onde o time pisa"', conta(h, /role="tablist"/g) === 1 && !/tc:lei:|tc:mlei:|tc:calor|Onde o time pisa|class="tc-leg"/.test(h));
  checar('fala simples na primeira vista: nenhum "lead", "fila", "conta perto", "cobrar" ou "cobertura"', !/\blead|\bfila\b|contas? perto|cobrar|cobertura/i.test(texto(h)), (texto(h).match(/.{30}(\blead|\bfila\b|contas? perto|cobrar|cobertura).{30}/i) || [''])[0]);
  checar('frases sem gênero: nada de "dele", "para ele" ou "ao Fulano"', !/\bdele\b|para ele\b|Pedir ao |enviado ao /.test(texto(h)) && ach.every(a => !/\bdele\b|\bdela\b/.test(a.frase)));
  checar('o que não está na primeira vista está a um clique: a semana de cada um, Abastecer, Todos os bairros, Onde rende, Pessoas e Rua', ['ts:gav:semana', 'tn:abastecer', 'ts:gav:bairros', 'ts:gav:rende', 'aba:pessoas', 'aba:rua'].every(c => h.indexOf('data-gv2="' + c + '"') > 0));
  checar('o nome que vem do cadastro é escapado (nada de HTML na tela)', h.indexOf('Bar <b>do</b> Teste') < 0 && h.indexOf('Sabor <i>') < 0);

  /* ── leve: uma leitura para o mapa ── */
  checar('os clientes e as portas vêm de UMA leitura (territorio_mapa); nenhuma leitura por bairro', A.pedidos.filter(p => p === 'territorio_mapa').length === 1 && A.pedidos.filter(p => p === 'territorio_referencias_varias' || p === 'territorio_referencias_lista').length === 0, A.pedidos.join(', '));
  checar('o resumo, o chão e as referências são lidos uma vez cada', ['territorio_resumo', 'territorio_chao', 'territorio_referencias'].every(n => A.pedidos.filter(p => p === n).length === 1), A.pedidos.join(', '));
  checar('quem já recebeu o recado é perguntado ao banco uma vez, pelo registro do recado (recados_da_semana), sem ler sugestoes_planos', A.pedidos.filter(p => p === 'recados_da_semana').length === 1 && A.pedidos.indexOf('from:sugestoes_planos') < 0, A.pedidos.join(', '));
  const n0 = A.pedidos.length;
  clicar(G, 'tn:pr:rj'); G.render.terr(); clicar(G, 'tn:pr:todas'); G.render.terr(); clicar(G, 'tn:pr:vv'); G.render.terr(); clicar(G, 'ts:pes:' + ps[0].id); G.render.terr(); clicar(G, 'ts:pes:'); G.render.terr(); await A.espera();
  checar('trocar de praça e filtrar por pessoa não leem nada de novo', A.pedidos.slice(n0).filter(p => /^territorio_|sugestoes|recados_/.test(p)).length === 0, A.pedidos.slice(n0).join(', '));

  /* ── o mapa: três camadas ── */
  h = G.render.terr(); let Mp = G.tn.mapa;
  const nuv = t => Mp.nuvem.filter(p => p.t === t);
  checar('o mapa da praça mostra os clientes nossos no ponto exato (só os da praça)', nuv('cli').length === CLIENTES.filter(c => c[0] === 'vv').length && nuv('cli').every(p => p.lat < -20 && p.lat > -21), nuv('cli').length);
  checar('mostra as portas para bater de todos os bairros da praça, cada uma no ponto dela', nuv('porta').length === REFS.length * PORTAS.filter(x => x.la != null).length && nuv('porta').every(p => isFinite(p.lat) && isFinite(p.lng)), nuv('porta').length);
  checar('mostra onde o time andou: uma mancha por bairro visitado, maior onde houve mais visita', nuv('vis').length === T.B.vv.filter(b => G.tsTemPonto(b) && b.vis > 0).length && nuv('vis').length >= 1 && nuv('vis').every(p => p.r >= 12 && p.r <= 34), nuv('vis').length);
  checar('a legenda explica as três cores, sempre à vista', /class="ts-lg is-cli"><\/i>cliente nosso/.test(h) && /class="ts-lg is-porta"><\/i>porta para bater/.test(h) && /class="ts-lg is-vis"><\/i>onde o time andou/.test(h));
  checar('o nome no mapa é o do bairro que um achado cita, e o clique põe o bairro em foco', Mp.modo === 'praca' && Mp.pts.length === new Set(ach.filter(a => a.k && a.b && G.tsTemPonto(a.b)).map(a => a.k)).size && Mp.pts.every(q => q.rot && /^ts:foco:/.test(q.cmd)) && Mp.traco && Mp.rotClic, JSON.stringify(Mp.pts.map(q => q.rot)));
  /* o filtro de pessoa */
  const rod = ps.filter(p => p.cheio === 'Rodrigo Brandão')[0];
  checar('o filtro de pessoa: um botão por pessoa da praça e "Time todo"', conta(h, /class="ts-chip[ "]/g) === ps.length + 1 && /data-gv2="ts:pes:">Time todo</.test(h));
  clicar(G, 'ts:pes:' + rod.id); h = G.render.terr(); Mp = G.tn.mapa;
  const achR = G.tsAchados(M, T, 'vv', rod.id);
  checar('com a pessoa escolhida, os achados são só os dela e o título diz o nome', achR.length >= 1 && achR.every(a => (a.pid ? a.pid === rod.id : !a.b || String(a.b.donoId) === rod.id || (a.b.quem || []).some(q => String(q.id) === rod.id))) && /O que o campo está dizendo · Rodrigo</.test(h), achR.map(a => a.tipo).join(','));
  checar('e o mapa mostra onde ELA andou (a mancha é das visitas dela)', /onde Rodrigo andou/.test(h) && Mp.nuvem.filter(p => p.t === 'vis').length === T.B.vv.filter(b => G.tsTemPonto(b) && (b.quem || []).some(q => String(q.id) === rod.id && q.n > 0)).length);
  clicar(G, 'ts:pes:'); h = G.render.terr();

  /* ── o bairro em foco ── */
  const bf = paradas[0].b, Pf = G.tsPortas(bf, bf.donoId);
  clicar(G, 'ts:foco:' + bf.k); h = G.render.terr(); Mp = G.tn.mapa;
  checar('em foco, o mapa aproxima e cada porta é numerada', Mp.modo === 'foco' && Mp.zoomMax === 17 && Pf.itens.length >= 2 && Mp.pts.filter(q => /ts-pino/.test(q.h)).length === Math.min(G.TS.NOMAPA, Pf.itens.length) && h.indexOf('class="ts-a is-acao is-on" data-tc-b="' + bf.k + '"') > 0, Mp.modo + ' ' + Mp.pts.length);
  const clis = Mp.pts.filter(q => /is-nosso/.test(q.h));
  checar('o cliente nosso aparece em verde, no lugar dele, COM O NOME escrito', clis.length === new Set(Pf.itens.map(i => i.rla + '|' + i.rlo)).size && clis.every(q => q.rot && q.rotCls === 'is-nosso' && q.fixo) && clis.map(q => q.rot).sort().join() === [...new Set(Pf.itens.map(i => i.ref))].sort().join(), clis.map(q => q.rot).join(', '));
  checar('cada porta está ligada ao cliente dela por uma linha', Mp.elos.length === Mp.pts.filter(q => /ts-pino/.test(q.h)).length && Mp.elos.every(e => /^porta:\d+$/.test(e[0]) && /^cli:\d+$/.test(e[1])) && Mp.espalha === true);
  checar('a lista das portas fica dentro do mapa, com o mesmo número: o nome e o cliente ao lado', /class="tc-ov ts-m-lista"/.test(h) && (function () { const l = h.slice(h.indexOf('class="tc-ov ts-m-lista"')); return Pf.itens.slice(0, G.TS.NOMAPA).every((x, i) => l.indexOf('<i class="ts-num">' + (i + 1) + '</i><span><b>' + G.e(x.nome) + '</b><small>' + G.e(G.tsRef(x))) > 0); })() && Mp.pts.filter(q => /ts-pino/.test(q.h)).map(q => q.tip.split('. ')[1].split(' · ')[0]).join('|') === Pf.itens.map(i => i.nome).join('|'));
  checar('a porta sem nome nunca aparece; a que está com outra pessoa não entra na lista de quem tem o bairro', Pf.itens.every(i => i.nome) && Pf.itens.every(i => !i.dono || String(i.dono) === String(bf.donoId)), JSON.stringify(Pf.itens.map(i => i.nome)));
  checar('até 50 m é "ao lado de"; de 50 a 500 m é "perto de"', G.tsRef({ m: 30, ref: 'X' }) === 'ao lado de X' && G.tsRef({ m: 120, ref: 'X' }) === 'perto de X');
  checar('em foco: "Voltar à praça" e "Todas as portas"', />Voltar à praça</.test(h) && h.indexOf('data-gv2="tn:b:' + bf.k + '">Todas as portas<') > 0);
  clicar(G, 'ts:foco:'); h = G.render.terr();
  checar('"Voltar à praça" solta o foco', G.tn.mapa.modo === 'praca' && !/class="ts-a[^"]* is-on"/.test(h));
  clicar(G, 'ts:foco:vv|vila velha|jardim camburi');
  checar('bairro sem ponto no mapa: o clique abre a ficha, não move o mapa', G.estado.rxGav && G.estado.rxGav.k === 'bairro' && G.estado.rxGav.a === 'vv|vila velha|jardim camburi' && !G.tsS().tsFoco);
  G.tnFecharGav();
  clicar(G, 'tn:pr:todas'); h = G.render.terr(); Mp = G.tn.mapa;
  checar('"Todas": as três praças no mapa com o número de pessoas, os clientes das três, e os achados do time inteiro', Mp.pts.length === 3 && Mp.pts.every(q => /^(RJ|SP|ES) · \d+ pessoas?$/.test(q.rot) && /^tn:pr:/.test(q.cmd)) && Mp.nuvem.filter(p => p.t === 'cli').length === CLIENTES.length && conta(h, /class="ts-chip[ "]/g) === 0 && conta(h, /<article class="ts-a/g) === G.tsAchados(M, T, 'todas', null).length, JSON.stringify(Mp.pts.map(q => q.rot)));
  clicar(G, 'tn:pr:vv'); h = G.render.terr();

  /* ── pedir para Fulano ir lá: 6 segundos para desfazer ── */
  const bp0 = ach.filter(a => a.tipo === 'parada' && a.b.donoId)[0];
  checar('o achado da oportunidade parada põe as portas no plano, pelo nome da pessoa (não pede mais)', !!bp0 && h.indexOf('data-gv2="ts:pl:abrir:' + bp0.b.k + '">Pôr no plano de ' + G.t4Nome(bp0.b.dono) + '<') > 0 && h.indexOf('data-gv2="ts:pedir:' + bp0.b.k + '"') < 0);
  const b0 = ach.filter(a => (a.tipo === 'parada' || a.tipo === 'cli') && a.b.donoId)[0].b, dono0 = G.t4Nome(b0.dono);
  const ped = () => G.tsPedirHTML(G.tn.M, b0, null, false);
  checar('o pedido segue disponível na lista de todos os bairros, pelo nome da pessoa', ped().indexOf('data-gv2="ts:pedir:' + b0.k + '">Pedir para ' + dono0 + ' ir lá<') > 0);
  clicar(G, 'ts:pedir:' + b0.k); h = G.render.terr();
  checar('clicar em pedir NÃO envia na hora: aparece o aviso com Desfazer', A.enviados.length === 0 && /class="ts-desfaz"/.test(h) && /data-gv2="ts:desfazer">Desfazer</.test(h) && h.indexOf('Pedido enviado para ' + dono0 + ': ir a ' + b0.nome) > 0);
  clicar(G, 'ts:desfazer'); await A.espera(12); h = G.render.terr();
  checar('Desfazer cancela: nada é enviado e o pedido volta a ficar disponível', A.enviados.length === 0 && !/class="ts-desfaz"/.test(h) && ped().indexOf('data-gv2="ts:pedir:' + b0.k + '"') > 0);
  clicar(G, 'ts:pedir:' + b0.k); await A.espera(12); h = G.render.terr();
  checar('sem desfazer, o pedido sai uma vez, para a pessoa certa, e a tela diz "Pedido enviado para Fulano"', A.enviados.length === 1 && A.enviados[0].id === String(b0.donoId) && A.enviados[0].texto.indexOf(b0.nome) > 0 && ped().indexOf('Pedido enviado para ' + dono0) > 0 && ped().indexOf('data-gv2="ts:pedir:' + b0.k + '"') < 0, JSON.stringify(A.enviados));
  clicar(G, 'ts:pedir:' + b0.k); await A.espera(12);
  checar('o mesmo pedido não sai duas vezes', A.enviados.length === 1);

  /* ── a semana de cada um (gaveta) e o recado ── */
  clicar(G, 'ts:gav:semana'); let g = G.rxGavConteudo();
  checar('a semana de cada um mora numa gaveta: uma faixa por pessoa, com os bairros de GV2.tcSemana (no máximo dois)', g.rot === 'A semana de cada um' && conta(g.corpo, /class="ts-p"/g) === ps.length && alvo.length === sem.length && alvo.every(p => { const x = sem.filter(y => y.id === p.id)[0]; return x && p.bairros.length <= 2 && p.bairros.map(b => b.k).join() === x.bairros.map(b => b.k).join(); }), JSON.stringify(ps.map(p => [p.nome, p.bairros.map(b => b.nome)])));
  checar('na gaveta, no máximo duas portas por bairro (as do recado) e um só vermelho: "Avisar o time"', conta(g.corpo, /is-verm/g) === 1 && /class="tn-bt is-verm ts-av" data-gv2="ts:avisar">Avisar o time</.test(g.corpo) && (function () { const cs = g.corpo.split('class="ts-b').slice(1); return cs.length >= 1 && cs.every(c => conta(c.split('</div></div><div class="ts-')[0], /class="ts-po"/g) <= 2); })());
  const antes = A.enviados.length;
  clicar(G, 'ts:avisar'); h = G.render.terr(); await A.espera();
  checar('o primeiro clique não avisa ninguém: fecha a gaveta e abre a confirmação com o número de pessoas e o recado da primeira', A.enviados.length === antes && !G.estado.rxGav && /class="ts-conf"/.test(h) && h.indexOf('Avisar ' + G.pl(alvo.length, 'pessoa', 'pessoas') + '?') > 0 && /class="ts-conf-p"><b>[^<]+<\/b> Oi /.test(h) && (alvo.length < 2 || /data-gv2="ts:gav:recado:previa">ver os \d+ recados</.test(h)));
  clicar(G, 'ts:gav:recado:previa'); g = G.rxGavConteudo();
  checar('"ver os N recados" mostra o recado de cada pessoa antes do envio, com o botão de enviar', conta(g.corpo, /class="ts-rc"/g) === alvo.length && /data-gv2="ts:avisar:ok"/.test(g.corpo) && conta(g.corpo, /Ainda não enviado\./g) === alvo.length && A.enviados.length === antes);
  clicar(G, 'ts:avisar:ok'); await A.espera(); await A.espera(); h = G.render.terr();
  const idos = A.enviados.slice(antes);
  checar('confirmado, vai UM recado por pessoa, com os bairros dela', idos.length === alvo.length && new Set(idos.map(x => x.id)).size === idos.length && idos.every(x => /^Oi .+, seus? bairros? desta semana: /.test(x.texto)), JSON.stringify(idos.map(x => x.id)));
  checar('as portas que vão no recado são as primeiras da lista de quem tem o bairro', (function () { const p = alvo.filter(x => x.bairros.some(b => b.r500))[0]; if (!p) return false; const b = p.bairros.filter(x => x.r500)[0], it = G.tsPortas(b, p.id).itens; return it.length >= 1 && it.slice(0, 2).every(i => G.tcSemanaTexto(p.w).indexOf(i.nome) > 0); })());
  clicar(G, 'ts:gav:semana'); g = G.rxGavConteudo();
  checar('depois do envio a gaveta diz "Avisado em 17/11 · ver o recado", sem vermelho, e cada pessoa mostra "Recado enviado em 17/11."', /Avisado em 17\/11/.test(g.corpo) && /data-gv2="ts:gav:recado">ver o recado</.test(g.corpo) && conta(g.corpo, /is-verm/g) === 0 && conta(g.corpo, /Recado enviado em 17\/11\./g) === alvo.length && /A semana de cada um \(time avisado\)/.test(h), texto(g.corpo).slice(0, 200));
  checar('depois do aviso, o pedido dos bairros de quem recebeu vira "já foi no recado", sem clique', conta(g.corpo, /class="ts-ped">já foi no recado</g) + conta(g.corpo, /class="ts-ped is-ok">Pedido enviado para /g) === [].concat(...alvo.map(p => p.bairros)).length && conta(g.corpo, /data-gv2="ts:pedir:/g) === 0);
  G.tnFecharGav();
  clicar(G, 'ts:avisar:ok'); await A.espera(); await A.espera();
  checar('avisar de novo na mesma semana não envia nada', A.enviados.length === antes + alvo.length);
  checar('a marca fica guardada no aparelho (semana e dia), para a tela abrir certa depois', /"ids":\[/.test(A.guardado['gv2:tc:semana'] || '') && /2026-11-17/.test(A.guardado['gv2:ts:dias'] || ''));

  /* ── envio parcial ── */
  if (alvo.length >= 2) {
    const F = await abrir(codigo, { falha: [alvo[1].id] }), GF = F.GV2;
    clicar(GF, 'ts:avisar:ok'); await F.espera(); await F.espera();
    let hf = GF.render.terr();
    checar('envio parcial: a faixa no topo da tela diz quantos receberam e quem não recebeu', hf.indexOf('Avisados ' + (alvo.length - 1) + ' de ' + alvo.length + '. ' + alvo[1].nome + ' não recebeu.') > 0 && /Quem já recebeu não recebe de novo\./.test(hf) && hf.indexOf('data-gv2="ts:avisar:denovo">Tentar de novo para ' + alvo[1].nome + '<') > 0 && conta(hf, /is-verm/g) === 1, texto(hf).slice(0, 300));
    const nf = F.enviados.length;
    clicar(GF, 'ts:avisar:denovo'); await F.espera(); await F.espera();
    checar('"Tentar de novo" só tenta quem faltou (quem recebeu não recebe de novo)', F.enviados.length === nf && GF.tsS().tsFalhou.join() === alvo[1].id);
  }
  /* ── parte já avisada (outro aparelho, ou outra praça) ── */
  {
    const J = await abrir(codigo, { avisados: [alvo[0].id] }), GJ = J.GV2;
    clicar(GJ, 'ts:gav:semana'); const gj = GJ.rxGavConteudo();
    checar('quem o banco diz que já recebeu aparece avisado, com o dia, e o botão vira "Avisar as N que faltam"', alvo.length < 2 ? /Avisado em 16\/11/.test(gj.corpo) : gj.corpo.indexOf('>' + GJ.tsFaltam(alvo.length - 1) + '<') > 0 && /Recado enviado em 16\/11\./.test(gj.corpo), texto(gj.corpo).slice(0, 200));
    clicar(GJ, 'ts:avisar:ok'); await J.espera(); await J.espera();
    checar('quem já recebeu não recebe de novo', J.enviados.every(x => x.id !== alvo[0].id) && J.enviados.length === alvo.length - 1, JSON.stringify(J.enviados.map(x => x.id)));
  }
  {
    const BF = await abrir(codigo, { bancoFora: true }), GB = BF.GV2;
    clicar(GB, 'ts:avisar:ok'); await BF.espera(); await BF.espera();
    checar('se a pergunta ao banco falha, nada é enviado (melhor não avisar que avisar duas vezes)', BF.enviados.length === 0 && BF.toasts.some(t => /Nada foi enviado/.test(t)), BF.toasts.join(' | '));
  }

  /* ── as outras gavetas ── */
  clicar(G, 'ts:gav:bairros'); g = G.rxGavConteudo();
  checar('Todos os bairros: a ordem de sempre (GV2.tcAtacar), em frases, com "Como a ordem é feita"', g.rot === 'Todos os bairros' && /Espírito Santo, do que mais vale ao que menos/.test(g.tit) && conta(g.corpo, /class="ts-gl"/g) === Math.min(G.TC.LINHAS, G.tcAtacar(G.tsT(T), 'vv').length) && g.corpo.indexOf(G.tcAtacar(G.tsT(T), 'vv')[0].nome) < g.corpo.indexOf(G.tcAtacar(G.tsT(T), 'vv')[1].nome) && /data-gv2="tn:conta:ordem"/.test(g.corpo) && !/\blead/i.test(texto(g.corpo)));
  clicar(G, 'ts:gav:rende'); g = G.rxGavConteudo();
  checar('Onde rende: a mesma conta de antes, com o "não medido" no pé', g.rot === 'Onde rende' && /chegaram à demonstração/.test(g.tit) && /tn-nm|Nenhum restaurante visitado|lendo as visitas/.test(g.corpo));
  clicar(G, 'ts:gav:pessoa:' + alvo[0].id); g = G.rxGavConteudo();
  checar('a carteira da pessoa (o antigo "De quem é"), com Comparar e Pessoas', g.rot === 'A carteira de' && g.tit === alvo[0].nome && /restaurantes? novos? esperando; no ritmo atual, leva \d+ semanas?\./.test(g.corpo) && /data-gv2="tn:comparar"/.test(g.corpo) && /data-gv2="aba:pessoas"/.test(g.corpo), texto(g.corpo).slice(0, 200));
  clicar(G, 'tn:b:vv|vitoria|jardim camburi'); g = G.rxGavConteudo();
  checar('a ficha do bairro segue a de sempre, em fala simples, e os comandos não mudam', g.rot === 'Ficha do bairro' && /^Bairro de /.test(g.sub) && />Restaurantes cadastrados</.test(g.corpo) && !/\bleads?\b/i.test(texto(g.corpo)) && /data-gv2="tn:lista:chao:base:vv\|vitoria\|jardim camburi"/.test(g.corpo) && /data-gv2="aba:rua">Rua →/.test(g.corpo) && /data-gv2="ts:nomapa:vv\|vitoria\|jardim camburi">Ver no mapa</.test(g.corpo));
  checar('a fala simples troca só o texto, nunca o comando', G.tsFala('<button data-gv2="tn:lista:leads:x">Leads novos</button><b>Cobrar Rodrigo</b><i>Cobrar quem não confirmou</i>') === '<button data-gv2="tn:lista:leads:x">Restaurantes novos</button><b>Pedir para Rodrigo ir lá</b><i>Cobrar quem não confirmou</i>');
  clicar(G, 'tn:abastecer'); g = G.rxGavConteudo();
  checar('Abastecer a semana é a mesma gaveta, com os mesmos comandos', G.estado.rxGav.k === 'abastecer' && /t4/.test(g.corpo) && !/\bleads?\b/i.test(texto(g.corpo)), texto(g.corpo).slice(0, 120));
  G.tnFecharGav();
  G.tcS().pr = 'vv'; clicar(G, 'tn:pessoa:13');
  checar('"O campo de Fulano" (ficha da pessoa) abre o Território na praça dela, já filtrado por ela', G.estado.aba === 'terr' && G.tsS().pr === 'rj' && G.tsS().tsPes === '13' && !G.estado.rxGav);
  clicar(G, 'tn:pr:vv');

  /* ── as contas dos achados, caso a caso ── */
  {
    const X = (z, n) => ({ k: 'vv|x|' + n, nome: n, n: z });
    const Mx = Object.assign({}, M), g0 = G.tnPessoas, r0 = G.tcRende;
    const pessoa = (id, nome, vis, z, sem, fila) => ({ pk: 'vv', x: { e: { owner_id: id, nome: nome, sem: sem || 0, fila: fila || 0 }, vis: vis, z: z } });
    G.tnPessoas = () => [pessoa('31', 'Rodrigo Brandão', 40, [{ k: 'vv|vitoria|jardim camburi', nome: 'Jardim Camburi', n: 6 }, { k: 'vv|serra|lagoa de carapebus', nome: 'Lagoa de Carapebus', n: 34 }], 5, 20), pessoa('32', 'Jean Guerra', 2, [], 20, 90)];
    G.tcRende = () => ({ lista: [{ k: 'vv|vitoria|jardim da penha', nome: 'Jardim da Penha', visitados: 14, demo: 0, atoa: true, T: { pct: 0, pequena: false, t: '0 de 14' } }, { k: 'vv|serra|lagoa de carapebus', nome: 'Lagoa de Carapebus', visitados: 9, demo: 3, atoa: false, T: { pct: 33, pequena: false, t: '33% · 3 de 9' } }, { k: 'vv|x|pequeno', nome: 'Pequeno', visitados: 2, demo: 1, atoa: false, T: { pct: null, pequena: true, t: '1 de 2' } }] });
    const a2 = G.tsAchadosCalc(M, T, 'vv', null), f = t => a2.filter(a => a.tipo === t).map(a => a.frase);
    checar('sola gasta sem retorno: 10 ou mais restaurantes visitados e nenhum na demo', f('sola').join() === 'Em Jardim da Penha o time visitou 14 restaurantes e nenhum chegou à demo.', f('sola').join(' | '));
    checar('onde a visita rende: só com amostra de 3 ou mais; a amostra pequena fica de fora', f('rende').join() === 'Em Lagoa de Carapebus, 3 de 9 restaurantes visitados chegaram à demo.', f('rende').join(' | '));
    checar('anda fora dos bairros que tem: menos de 40% das visitas em bairro da própria pessoa (com 10 visitas ou mais)', f('fora-bairro').join() === 'Das 40 visitas de Rodrigo, só 6 foram em bairro de Rodrigo.' && a2.filter(a => a.tipo === 'fora-bairro')[0].apoio === 'Onde mais foi fora: Lagoa de Carapebus (34 visitas)', f('fora-bairro').join(' | ') + ' / ' + (a2.filter(a => a.tipo === 'fora-bairro')[0] || {}).apoio);
    checar('quase não foi à rua e carteira estourada', f('pouco').join() === 'Jean fez 2 visitas com prova em 4 semanas.' && f('carteira').join() === 'Jean leva 20 semanas para visitar os 90 restaurantes novos que tem.', f('pouco').join() + ' / ' + f('carteira').join());
    G.tcRende = () => ({ lendo: true });
    checar('enquanto as visitas carregam, o achado diz que está lendo (nenhum número de visita inventado)', G.tsAchadosCalc(M, T, 'vv', null).some(a => a.tipo === 'lendo') && !G.tsAchadosCalc(M, T, 'vv', null).some(a => a.tipo === 'sola' || a.tipo === 'rende'));
    G.tnPessoas = g0; G.tcRende = r0;
  }
  checar('o motivo é frase e nunca diz "0 visitas"', G.tsMotivo({ cli: 25, r500: 3, base: 0, novos: 0, vis: 0, dono: 'Rodrigo B' }, T) === '25 clientes nossos e ninguém foi lá.' && G.tsMotivo({ cli: 4, r500: 23, base: 0, novos: 0, vis: 1 }, T) === '23 portas perto de cliente nosso e pouca visita.' && G.tsMotivo({ cli: 33, r500: 2, base: 0, novos: 0, vis: 9, dono: 'Marco A' }, T) === '33 clientes nossos; Marco não foi lá.');
  checar('a frase da carteira: até 9 semanas cabe; de 10 a 13, quase no limite; acima de 13, vai vencer', G.tsCarteira({ sem: 6, rampa: true }) === 'Chegou há pouco. A carteira cabe no ritmo atual.' && /12 semanas: quase no limite\.$/.test(G.tsCarteira({ sem: 12 })) && /24 semanas: vão vencer antes da visita\.$/.test(G.tsCarteira({ sem: 24 })));
  checar('porta com outra pessoa: a tela diz com quem está, em vez de dizer que não há porta', G.tsSemPorta({ outros: 23, deQuem: ['Rodrigo'] }) === 'As 23 portas daqui estão com Rodrigo.' && G.tsSemPorta({ outros: 0, deQuem: [] }) === 'Nenhuma porta ao lado de cliente nosso aqui.');
  {
    const semB = G.render.tsCartoes(M, T, [{ id: '77', nome: 'Jean', pk: 'vv', sem: 5, bairros: [], donoDe: 0, chave: 'x' }, { id: '78', nome: 'Larah', pk: 'vv', sem: 5, bairros: [], donoDe: 3, chave: 'y' }], G.tsAviso(M, []));
    checar('pessoa sem nenhum bairro e pessoa sem bairro para sugerir: duas frases diferentes, cada uma com a saída dela', /Jean ainda não tem bairro\./.test(semB) && /data-gv2="tn:abastecer">Dar bairro a Jean</.test(semB) && /Sem bairro para sugerir nesta semana\./.test(semB) && /data-gv2="ts:gav:bairros">Escolher um bairro para Larah</.test(semB));
  }

  /* ── leve: o que não muda não é refeito ── */
  {
    const a1 = G.tsAchados(M, T, 'vv', null), a2 = G.tsAchados(M, T, 'vv', null), a3 = G.tsAchados(M, T, 'vv', rod.id);
    checar('os achados são guardados: a segunda pintura devolve os mesmos, e trocar de pessoa refaz', a1 === a2 && a3 !== a1);
    const n1 = G.tsNuvem(T, 'vv', null, null), n2 = G.tsNuvem(T, 'vv', null, null), n3 = G.tsNuvem(T, 'vv', rod.id, null);
    checar('os pontos do mapa também: a mesma lista na segunda pintura, outra com outra pessoa', n1 === n2 && n3 !== n1 && n1.length > 0);
    /* numa tela nova (cada abertura troca o banco falso: os pedidos contam só desta) */
    await new Promise(r => setTimeout(r, 150)); /* as telas abertas antes terminam o que estavam lendo */
    const E = await abrir(codigo), GE = E.GV2, lista = () => E.pedidos.filter(p => p === 'territorio_referencias_lista').length;
    const R = GE.tc.refL['vv|vitoria|centro'];
    checar('as portas que vêm na leitura do mapa ficam marcadas como enxutas (a ficha completa a lista quando abre)', R && R.slim === true && Array.isArray(R.itens));
    clicar(GE, 'ts:avisar:ok'); await E.espera(); await E.espera();
    checar('o recado não relê as portas que a leitura do mapa já trouxe', E.enviados.length > 0 && lista() === 0, lista() + ' leituras · ' + E.enviados.length + ' recados · ' + E.listas.join(' | '));
    GE.estado.rxGav = { t: 'tn6', k: 'bairro', a: 'vv|vitoria|centro' }; GE.tnGavBairro(GE.tn.M, 'vv|vitoria|centro'); await E.espera();
    const R2 = GE.tc.refL['vv|vitoria|centro'];
    checar('abrir a ficha do bairro lê a lista completa UMA vez, e as portas não somem enquanto lê', lista() === 1 && R2.slim === false && R2.itens.length === PORTAS.length, lista() + ' leituras · slim ' + R2.slim + ' · itens ' + (R2.itens || []).length);
    GE.tnGavBairro(GE.tn.M, 'vv|vitoria|centro'); await E.espera();
    checar('abrir a ficha de novo não lê de novo', lista() === 1);
    GE.estado.rxGav = null;
    const LV = await abrir(codigo, { visAtraso: 60000 });
    checar('as visitas de 4 semanas NÃO são lidas na abertura: a tela pinta antes, e o achado diz que está lendo', LV.pedidos.indexOf('visitas_com_prova') < 0 && LV.GV2.tsAchados(LV.GV2.tn.M, LV.GV2.tc.M, 'vv', null).some(a => a.tipo === 'lendo'), LV.pedidos.join(', '));
    clearTimeout(LV.GV2.ts.visAgenda); LV.GV2.ts.visLiberado = true; LV.GV2.render.terr(); await LV.espera(); LV.GV2.render.terr();
    checar('passado o atraso, as visitas são lidas uma vez e os achados de visita entram', LV.pedidos.filter(p => p === 'visitas_com_prova').length === 1 && !LV.GV2.tsAchados(LV.GV2.tn.M, LV.GV2.tc.M, 'vv', null).some(a => a.tipo === 'lendo'), LV.pedidos.join(', '));
  }

  /* ── a revisão independente (02/12/26): cada defeito tem a sua conferência ── */
  {
    checar('o plural do botão: "Avisar quem falta" com uma pessoa, "Avisar as N que faltam" com mais', G.tsFaltam(1) === 'Avisar quem falta' && G.tsFaltam(3) === 'Avisar as 3 que faltam');
    /* o alvo é o da confirmação: trocar de praça no meio do envio não muda quem recebe, e a praça espera o envio */
    const X = await abrir(codigo), GX = X.GV2, psx = GX.tsPessoas(GX.tn.M, GX.tc.M, 'vv').filter(p => p.bairros.length).map(p => p.id);
    const env = GX.tsAvisar(); GX.tsS().pr = 'rj'; await env; await X.espera();
    checar('o recado vai só para quem a confirmação mostrou, mesmo trocando de praça no meio do envio', X.enviados.length === psx.length && X.enviados.every(x => psx.indexOf(x.id) >= 0), JSON.stringify(X.enviados.map(x => x.id)) + ' / ' + JSON.stringify(psx));
    const Y = await abrir(codigo), GY = Y.GV2; GY.tsS().tsIndo = true;
    checar('enquanto o recado sai, a troca de praça espera (o clique avisa e não troca)', clicar(GY, 'tn:pr:rj') === true && GY.tsS().pr === 'vv' && Y.toasts.some(x => /terminar de sair/.test(x)));
    /* outra aba avisa no meio: a pergunta por pessoa, logo antes de cada envio, impede o recado em dobro */
    const Z = await abrir(codigo, { outraAba: alvo.length >= 2 ? [alvo[1].id] : [] }), GZ = Z.GV2;
    clicar(GZ, 'ts:avisar:ok'); await Z.espera(); await Z.espera(); await Z.espera();
    checar('se outra aba avisou alguém enquanto esta enviava, essa pessoa não recebe de novo', alvo.length < 2 || (Z.enviados.every(x => x.id !== alvo[1].id) && Z.enviados.length === alvo.length - 1), JSON.stringify(Z.enviados.map(x => x.id)));
    const W = await abrir(codigo, { bancoForaPorPessoa: true }), GW = W.GV2;
    clicar(GW, 'ts:avisar:ok'); await W.espera(); await W.espera();
    checar('se a pergunta por pessoa falha, aquela pessoa não recebe e fica em "não recebeu" (o botão não trava em Avisando…)', W.enviados.length === 0 && GW.tsS().tsFalhou.length === alvo.length && GW.tsS().tsIndo === false);
    /* o pedido com Desfazer: cada um com o seu tempo; a ficha vê a fila */
    const Q = await abrir(codigo), GQ = Q.GV2, bs = [].concat(...GQ.tsPessoas(GQ.tn.M, GQ.tc.M, 'vv').map(p => p.bairros)).filter(b => b.donoId);
    if (bs.length >= 2) {
      clicar(GQ, 'ts:pedir:' + bs[0].k); clicar(GQ, 'ts:pedir:' + bs[1].k);
      checar('um pedido novo não dispara o anterior: os dois ficam na fila, nada sai na hora', Q.enviados.length === 0 && GQ.ts.pends.length === 2);
      checar('a ficha do bairro vê o pedido na fila e não oferece outro', /Pedido na fila \(6 s\)/.test(GQ.tnBtCobrar('tc:b:' + bs[0].k + ':' + GQ.tn.M.hoje, 'Cobrar X', false, 'tccobrar')));
      clicar(GQ, 'ts:desfazer'); await Q.espera(12);
      checar('Desfazer desfaz o último; o primeiro sai no tempo dele, uma vez', Q.enviados.length === 1 && Q.enviados[0].texto.indexOf(bs[0].nome) > 0 && GQ.ts.pends.length === 0, JSON.stringify(Q.enviados.map(x => x.texto.slice(0, 60))));
    }
    /* "Tentar de novo" relê as visitas */
    G.pv2.vis = []; G.pv2.visErro = 'caiu'; clicar(G, 'tc:ler');
    checar('"Tentar de novo" também relê as visitas (o erro não fica guardado)', G.pv2.vis === null && G.pv2.visErro === null);
    await A.espera(); G.render.terr(); await A.espera();
    /* o filtro de pessoa nos achados de visita: só o bairro dela */
    const r0 = G.tcRende; G.tcRende = () => ({ lista: [{ k: 'vv|vitoria|jardim da penha', nome: 'Jardim da Penha', visitados: 14, demo: 0, atoa: true, T: { pct: 0, pequena: false, t: '0 de 14' } }] });
    const donoJP = String(T.por['vv|vitoria|jardim da penha'].donoId), outro = ps.filter(p => p.id !== donoJP)[0];
    checar('com o filtro de pessoa, o achado de visita só entra se o bairro é dela', G.tsAchadosCalc(M, T, 'vv', donoJP).some(a => a.tipo === 'sola') && !G.tsAchadosCalc(M, T, 'vv', outro.id).some(a => a.tipo === 'sola'));
    G.tcRende = r0;
    checar('o bairro sem lng (ou lng zero) não tem ponto no mapa', G.tsTemPonto({ lat: -20.3, lng: null }) === false && G.tsTemPonto({ lat: -20.3, lng: 0 }) === false && G.tsTemPonto({ lat: -20.3, lng: -40.3 }) === true);
  }

  /* ── o recado pela trava do banco (0300) ── */
  {
    const RS = await abrir(codigo), GR = RS.GV2;
    clicar(GR, 'ts:avisar:ok'); await RS.espera(); await RS.espera();
    checar('o recado sai pela trava do banco (enviar_recado_semana), com a segunda-feira no formato do banco, e nada direto em sugestoes_planos', RS.enviados.length === alvo.length && RS.enviados.every(x => x.semana === '2026-11-16') && RS.pedidos.filter(p => p === 'enviar_recado_semana').length === alvo.length && RS.pedidos.indexOf('from:sugestoes_planos') < 0, RS.pedidos.join(', '));
    /* a prova da trava: a leitura prévia não responde (outra aba que ainda não viu nada), e a tela tenta mandar a todos */
    const T2 = await abrir(codigo, { avisados: alvo.map(p => p.id), leituraVazia: true }), G2t = T2.GV2;
    clicar(G2t, 'ts:avisar:ok'); await T2.espera(); await T2.espera();
    checar('a trava do banco segura sozinha: mesmo sem a leitura prévia, quem já recebeu não recebe de novo', T2.pedidos.filter(p => p === 'enviar_recado_semana').length === alvo.length && T2.enviados.length === 0 && T2.toasts.some(x => /já tinha recebido/.test(x)), T2.pedidos.join(', ') + ' / ' + T2.toasts.join(' | '));
    checar('a marca de "já recebeu" não vem mais da busca pelo texto "desta semana:" (que pegava outros recados)', codigo.indexOf("ilike('texto', '%desta semana:%')") < 0);
  }

  {
    const FM = await abrir(codigo, { bancoForaPorPessoa: true }), GF2 = FM.GV2;
    clicar(GF2, 'ts:avisar:ok'); await FM.espera(); await FM.espera();
    checar('quando o recado não sai, a tela diz para quem e o motivo', FM.toasts.some(x => /^O recado não saiu para .+: fora\. Tente de novo\.$/.test(x)), FM.toasts.join(' | '));
    const EN = await abrir(codigo), GE2 = EN.GV2, pe = GE2.tsPessoas(GE2.tn.M, GE2.tc.M, 'vv').filter(p => p.bairros.length)[0];
    GE2.estado.cobrados[pe.chave] = '…';
    checar('enquanto o recado sai, a linha da pessoa diz "Enviando o recado…"', /Enviando o recado…/.test(GE2.tsMarca(pe, GE2.tsAviso(GE2.tn.M, [pe]), false)));
  }

  /* ── a segunda revisão independente (02/12/26) ── */
  {
    /* a lista completa que falha: estado final, lista resumida com Tentar de novo, e nada de reler a cada pintura */
    await new Promise(r => setTimeout(r, 150));
    const LF = await abrir(codigo, { listaFora: true }), GL = LF.GV2, kc = 'vv|vitoria|centro';
    GL.estado.rxGav = { t: 'tn6', k: 'bairro', a: kc };
    GL.tnGavBairro(GL.tn.M, kc); await LF.espera(); const f1 = GL.tnGavBairro(GL.tn.M, kc).corpo; GL.tnGavBairro(GL.tn.M, kc); GL.tnGavBairro(GL.tn.M, kc); await LF.espera();
    checar('se a lista completa falha, a ficha mostra a lista resumida com "Tentar de novo" e não relê sozinha a cada pintura', LF.listas.length === 1 && /Lista resumida: o endereço, a nota e o telefone não carregaram\./.test(f1) && /data-gv2="tc:refde:vv\|vitoria\|centro"/.test(f1) && /RB CANGUSSU LTDA/.test(f1), LF.listas.length + ' leituras');
    clicar(GL, 'tc:refde:' + kc); await LF.espera();
    checar('"Tentar de novo" relê a lista uma vez', LF.listas.length === 2);
    GL.estado.rxGav = null;
    /* o pedido trava também a chave do "Cobrar" da ficha (t5:), nos dois sentidos */
    const P2 = await abrir(codigo), GP = P2.GV2, bp = [].concat(...GP.tsPessoas(GP.tn.M, GP.tc.M, 'vv').map(p => p.bairros)).filter(b => b.donoId)[0];
    GP.estado.cobrados['t5:b:' + bp.k + ':' + GP.tn.M.hoje] = '10:00';
    clicar(GP, 'ts:pedir:' + bp.k);
    checar('se o "Cobrar" da ficha já mandou o pedido deste bairro hoje, o "Pedir" da tela não manda outro', GP.ts.pends.length === 0 && /Pedido enviado para/.test(GP.tsPedirHTML(GP.tn.M, bp, null, false)));
    delete GP.estado.cobrados['t5:b:' + bp.k + ':' + GP.tn.M.hoje];
    clicar(GP, 'ts:pedir:' + bp.k);
    checar('o pedido na fila marca as duas chaves: a ficha não oferece o "Cobrar" dela', GP.estado.cobrados['tc:b:' + bp.k + ':' + GP.tn.M.hoje] === 'fila' && GP.estado.cobrados['t5:b:' + bp.k + ':' + GP.tn.M.hoje] === 'fila');
    await P2.espera(12);
    checar('saído o pedido, as duas chaves ficam marcadas como enviadas', P2.enviados.length === 1 && !!GP.estado.cobrados['t5:b:' + bp.k + ':' + GP.tn.M.hoje] && GP.estado.cobrados['t5:b:' + bp.k + ':' + GP.tn.M.hoje] !== 'fila');
    /* o bairro mudou nos 6 segundos: o pedido não some calado */
    const P3 = await abrir(codigo), G3 = P3.GV2, b3 = [].concat(...G3.tsPessoas(G3.tn.M, G3.tc.M, 'vv').map(p => p.bairros)).filter(b => b.donoId)[0];
    clicar(G3, 'ts:pedir:' + b3.k); G3.tc.M.por[b3.k].donoId = null; await P3.espera(12);
    checar('se o bairro mudou enquanto o pedido esperava, nada sai e a tela diz que não saiu', P3.enviados.length === 0 && P3.toasts.some(x => /não saiu: o bairro mudou/.test(x)) && !G3.estado.cobrados['tc:b:' + b3.k + ':' + G3.tn.M.hoje]);
    /* "Tentar de novo" não joga fora as visitas que carregaram bem */
    G.pv2.vis = [{ ok: 1 }]; G.pv2.visErro = null; clicar(G, 'tc:ler');
    checar('"Tentar de novo" mantém as visitas que carregaram bem (só relê as que falharam)', Array.isArray(G.pv2.vis) && G.pv2.vis.length === 1);
    await A.espera(); G.render.terr(); await A.espera();
    /* a praça fica travada também pelo foco num bairro de outra praça */
    const Y2 = await abrir(codigo), GY2 = Y2.GV2; GY2.tsS().tsIndo = true;
    clicar(GY2, 'ts:foco:rj|rio de janeiro|barra da tijuca');
    checar('enquanto o recado sai, o foco num bairro de outra praça também espera', GY2.tsS().pr === 'vv' && !GY2.tsS().tsFoco && Y2.toasts.some(x => /terminar de sair/.test(x)));
  }

  /* ── as fontes fora ── */
  const SR = await abrir(codigo, { semRef: true });
  clicar(SR.GV2, 'ts:gav:semana'); const gsr = SR.GV2.rxGavConteudo();
  checar('portas fora do ar: o mapa não desenha porta nenhuma', SR.GV2.tsNuvem(SR.GV2.tc.M, 'vv', null, null).filter(p => p.t === 'porta').length === 0);
  checar('portas fora do ar: a faixa diz o que não carregou, nenhuma "oportunidade parada" é inventada, e o recado fica sem clique; nenhum zero', /Fonte fora: as portas perto de cliente nosso não carregaram\./.test(SR.h) && !SR.GV2.tsAchados(SR.GV2.tn.M, SR.GV2.tc.M, 'vv', null).some(a => a.tipo === 'parada') && /Portas: fonte fora\./.test(gsr.corpo) && /Avisar o time: fonte fora/.test(gsr.corpo) && !/data-gv2="ts:avisar"/.test(gsr.corpo) && /data-gv2="tc:ler"/.test(SR.h) && !/\b0 portas?\b/.test(texto(SR.h)));
  const SM = await abrir(codigo, { semMapa: true });
  clicar(SM.GV2, 'ts:gav:semana'); const gsm = SM.GV2.rxGavConteudo();
  { const GS = SM.GV2, fk = 'vv|vitoria|centro'; delete GS.tc.refL[fk]; const n0 = SM.pedidos.filter(p => p === 'territorio_referencias_lista').length; clicar(GS, 'ts:foco:' + fk); GS.render.terr(); await SM.espera(); GS.render.terr();
    checar('sem a leitura do mapa, o bairro em foco lê as portas dele (não fica em "Lendo as portas…" para sempre)', SM.pedidos.filter(p => p === 'territorio_referencias_lista').length === n0 + 1 && GS.tn.mapa.pts.some(q => /ts-pino/.test(q.h)), SM.pedidos.join(', ')); clicar(GS, 'ts:foco:'); }
  checar('sem a leitura do mapa: a tela diz que os pontos não carregaram, os achados continuam e as portas da semana vêm pela leitura por bairro', /Fonte fora: os pontos dos clientes e das portas não carregaram\./.test(SM.h) && conta(SM.h, /<article class="ts-a/g) >= 3 && SM.GV2.tn.mapa.nuvem.filter(p => p.t === 'cli').length === 0 && SM.pedidos.filter(p => p === 'territorio_referencias_varias').length >= 1 && conta(gsm.corpo, /class="ts-po"/g) > 0, SM.pedidos.join(', '));
  const FO = await abrir(codigo, { fora: true });
  checar('resumo fora: "Fonte fora" com Tentar de novo, sem achado inventado', /Fonte fora: o campo não carregou\./.test(FO.h) && /data-gv2="tc:ler"/.test(FO.h) && conta(FO.h, /<article class="ts-a/g) === 0);

  /* ── o estilo ── */
  const css = tpl.slice(tpl.indexOf('/* ts:css:ini */'), tpl.indexOf('/* ts:css:fim */'));
  checar('o mapa manda: fica com o resto da largura e os achados com 420 px; com menos de 1052 px de corpo, 360', /\.ts-grade\{[^}]*grid-template-columns:minmax\(0,1fr\) 420px/.test(css) && /@container ts \(max-width:1051px\)\{[\s\S]*?minmax\(0,1fr\) 360px/.test(css));
  checar('em uma coluna (menos de 952 px): os achados primeiro e o mapa depois, com altura própria (nada se sobrepõe)', /@container ts \(max-width:951px\)\{[\s\S]*?\.ts-grade\{display:flex;flex-direction:column;flex:none;\}[\s\S]*?\.ts-ach\{order:1;flex:none;\}[\s\S]*?\.ts-mapa\{order:2;flex:none;height:380px;\}/.test(css));
  checar('no celular os alvos têm 44 px (o filtro de pessoa, os links e o pedido)', /@media \(max-width:760px\)\{[\s\S]*\.ts-chip\{height:44px[\s\S]*\.ts-lk\{min-height:44px;\}[\s\S]*\.ts-ped\.is-bt\{min-height:44px;\}/.test(css));
  checar('nada é cortado com reticências no estilo novo', !/text-overflow:ellipsis/.test(css));
  checar('nenhum texto menor que 10 px (o número do anel)', !(css.match(/font:[^;]*?\b(\d+(?:\.\d+)?)px/g) || []).some(s => Number(/(\d+(?:\.\d+)?)px/.exec(s)[1]) < 10));
  checar('as três cores do mapa são as mesmas no desenho e na legenda', G.TS.COR.cli === '#16A34A' && G.TS.COR.porta === '#EA580C' && /\.ts-lg\.is-cli\{background:#16A34A;\}/.test(css) && /\.ts-lg\.is-porta\{background:#EA580C;\}/.test(css) && /\.ts-cli\.is-nosso\{[^}]*background:#16A34A/.test(css) && /\.ts-pino\{[^}]*border:2px solid #EA580C/.test(css));

  /* ── só as cidades onde o time roda (03/12/26): cidade sem nenhum bairro com dono sai da tela ── */
  {
    const F = G.tsT(T), cids = {};
    G.TN.PK.forEach(pk => T.B[pk].forEach(b => { if (b.donoId) cids[G.tsMun(b.k)] = true; }));
    const fora = G.TN.PK.reduce((x, pk) => x.concat(T.B[pk].filter(b => !cids[G.tsMun(b.k)])), []);
    checar('o cenário tem bairro de cidade sem ninguém do time (para a guarda valer)', fora.length > 0, Object.keys(cids).join(', '));
    checar('cidade sem dono em nenhum bairro sai da tela; as do time ficam inteiras', G.TN.PK.every(pk => F.B[pk].every(b => cids[G.tsMun(b.k)])) && G.TN.PK.every(pk => F.B[pk].length === T.B[pk].filter(b => cids[G.tsMun(b.k)]).length) && fora.every(b => !F.por[b.k]));
    checar('nenhum achado cita bairro de cidade fora do time', G.tsAchados(M, F, 'vv', null).every(a => !a.k || cids[G.tsMun(a.k)]));
    checar('o motor do chão segue inteiro para as outras telas', fora.every(b => !!T.por[b.k]));
  }

  /* ── pôr no plano (03/12/26): clicar na porta ou no bairro e já pôr no planejamento de alguém ── */
  {
    const P = await abrir(codigo), GP = P.GV2, kc = REFS.map(r => r[0]).filter(k => GP.tc.M.por[k] && GP.tc.M.por[k].donoId && GP.tsTemPonto(GP.tc.M.por[k]))[0], bc = GP.tc.M.por[kc], donoC = String(bc.donoId), nomeC = GP.t4Nome(bc.dono);
    clicar(GP, 'ts:foco:' + kc); let hp = GP.render.terr(); const MpP = GP.tn.mapa;
    checar('em foco, o bairro tem o botão "Pôr no plano de Fulano" e cada porta da lista e do mapa abre o pôr no plano', hp.indexOf('data-gv2="ts:pl:abrir:' + kc + '">Pôr no plano de ' + nomeC + '<') > 0 && /class="ts-po is-bt" data-gv2="ts:pl:um:lp-2:/.test(hp) && MpP.pts.filter(q => /ts-pino/.test(q.h)).every(q => /^ts:pl:um:lp-\d:/.test(q.cmd)));
    clicar(GP, 'ts:pl:abrir:' + kc); hp = GP.render.terr();
    const pl = GP.tsS().tsPl, marcadas = Object.keys(pl.ids).sort().join();
    checar('o cenário tem bairro com dono, ponto e portas', !!kc);
    const esperadas = PORTAS.filter(x => x.nome && (!x.dono || String(x.dono) === donoC)).map(x => x.id).sort().join();
    checar('abre a escolha: quem é o dono do bairro, o dia é o próximo dia útil, e vêm marcadas as portas livres ou já do dono', /class="ts-conf ts-pl"/.test(hp) && pl.quem === donoC && pl.dia === '2026-11-18' && marcadas === esperadas && hp.indexOf('aria-pressed="true" data-gv2="ts:pl:quem:' + donoC + '"') > 0, marcadas + ' / ' + esperadas + ' / ' + pl.dia);
    checar('os dias vão de hoje à sexta da semana que vem, só os úteis, com a separação da semana que vem', conta(hp, /data-gv2="ts:pl:dia:/g) === 9 && /data-gv2="ts:pl:dia:2026-11-17"[^>]*>hoje</.test(hp) && /semana que vem/.test(hp) && hp.indexOf('ts:pl:dia:2026-11-21') < 0 && hp.indexOf('ts:pl:dia:2026-11-22') < 0 && hp.indexOf('ts:pl:dia:2026-11-27') > 0 && hp.indexOf('ts:pl:dia:2026-11-30') < 0);
    checar('a porta sem nome não aparece; o texto diz onde entra e o botão diz quantas e para quem', hp.indexOf('lp-4') < 0 && /Entram no Planejamento de [^<]+ na qua 18\/11 e vão para a rota do app nesse dia\./.test(texto(hp)) && hp.indexOf('Pôr ' + Object.keys(pl.ids).length + ' portas no plano de ' + nomeC) > 0);
    clicar(GP, 'ts:pl:marca:lp-3'); hp = GP.render.terr();
    checar('desmarcar uma porta tira ela da conta', !GP.tsS().tsPl.ids['lp-3'] && hp.indexOf('Pôr ' + Object.keys(GP.tsS().tsPl.ids).length + ' porta') > 0);
    clicar(GP, 'ts:pl:ok'); hp = GP.render.terr();
    checar('confirmar NÃO grava na hora: fecha a escolha e mostra o aviso com Desfazer', P.updates.length === 0 && !GP.tsS().tsPl && /data-gv2="ts:pl:desfazer">Desfazer</.test(hp));
    clicar(GP, 'ts:pl:desfazer'); await P.espera(12); hp = GP.render.terr();
    checar('Desfazer: nada é gravado', P.updates.length === 0 && P.pedidos.indexOf('update:leads_prospeccao') < 0 && !/ts:pl:desfazer/.test(hp));
    clicar(GP, 'ts:pl:abrir:' + kc); const ids0 = Object.keys(GP.tsS().tsPl.ids).sort();
    clicar(GP, 'ts:pl:dia:2026-11-19'); clicar(GP, 'ts:pl:ok'); await P.espera(12); await P.espera(); hp = GP.render.terr();
    const u = P.updates[0] || {};
    checar('sem desfazer, grava uma vez: a conta vai para na_rota, no dia e no nome de quem recebe, só se ainda é porta', P.updates.length === 1 && u.vals.status === 'na_rota' && u.vals.data_rota === '2026-11-19' && u.vals.responsavel_owner_id === donoC && u.ids.slice().sort().join() === ids0.join() && (u.sts || []).join() === 'pendente,atribuido', JSON.stringify(P.updates));
    checar('depois de gravar, confere a grade da semana e diz onde entrou', P.pedidos.indexOf('from:planos_semanais') > P.pedidos.indexOf('update:leads_prospeccao') && P.toasts.some(t => new RegExp(ids0.length + ' portas no plano de ' + nomeC + ' na qui 19/11\\. Já estão no Planejamento de ' + nomeC + ' e vão para a rota do app no dia\\.').test(t)), P.toasts.join(' | '));
    checar('a porta posta fica verde, diz de quem e que dia, e não oferece pôr de novo', hp.indexOf('no plano de ' + nomeC + ' · qui 19/11') > 0 && ids0.every(id => hp.indexOf('ts:pl:um:' + id + ':') < 0) && GP.tn.mapa.pts.some(q => /ts-pino is-ok/.test(q.h)));
    clicar(GP, 'ts:pl:abrir:' + kc);
    checar('reaberto o bairro, a porta que já foi não vem marcada', ids0.every(id => !GP.tsS().tsPl.ids[id]));
  }
  {
    const P = await abrir(codigo, { viraramNegocio: ['lp-2'] }), GP = P.GV2;
    clicar(GP, 'ts:pl:abrir:' + REFS.map(r => r[0]).filter(k => GP.tc.M.por[k] && GP.tc.M.por[k].donoId)[0]); clicar(GP, 'ts:pl:ok'); await P.espera(12); await P.espera();
    checar('a porta que virou negócio no meio do caminho fica de fora, e a tela diz', P.toasts.some(t => /Ficaram de fora: 1 virou negócio\./.test(t)) && !GP.ts.noPlano['lp-2'], P.toasts.join(' | '));
  }
  {
    /* a porta que já está na rota de outra pessoa não muda de dono nem de dia; a tela diz com quem está */
    const P = await abrir(codigo), GP0 = P.GV2, kc = REFS.map(r => r[0]).filter(k => GP0.tc.M.por[k] && GP0.tc.M.por[k].donoId)[0];
    const outro = Object.keys(GP0.tsPorId()).filter(id => id !== String(GP0.tc.M.por[kc].donoId))[0];
    const P2 = await abrir(codigo, { naRota: { 'lp-2': outro } }), GP = P2.GV2;
    clicar(GP, 'ts:pl:abrir:' + kc); clicar(GP, 'ts:pl:ok'); await P2.espera(12); await P2.espera();
    const nm = GP.t4Nome(GP.tsPorId()[outro].nome);
    checar('a porta já na rota de outra pessoa não é tirada dela: o update só aceita porta livre, e a tela diz com quem está', (P2.updates[0].sts || []).indexOf('na_rota') < 0 && !GP.ts.noPlano['lp-2'] && P2.toasts.some(t => t.indexOf('Ficaram de fora: 1 já estava na rota de ' + nm) >= 0), P2.toasts.join(' | '));
  }
  {
    /* a conta que já é cliente com HubSpot entra na grade como c-<hubspot>: a conferência não acusa falta */
    const P = await abrir(codigo, { cHub: { 'lp-1': '777' } }), GP = P.GV2, kc = REFS.map(r => r[0]).filter(k => GP.tc.M.por[k] && GP.tc.M.por[k].donoId)[0];
    clicar(GP, 'ts:pl:abrir:' + kc); clicar(GP, 'ts:pl:ok'); await P.espera(12); await P.espera();
    checar('a casa c-<hubspot> conta como posta: sem aviso falso de "não apareceu"', P.toasts.some(t => /Já estão no Planejamento/.test(t)) && !P.toasts.some(t => /não apareceu/.test(t)), P.toasts.join(' | '));
  }
  {
    /* a conta que já estava na semana em outro dia: o gatilho não duplica; a tela diz e guarda o dia verdadeiro */
    const P = await abrir(codigo, { outroDia: true }), GP = P.GV2, kc = REFS.map(r => r[0]).filter(k => GP.tc.M.por[k] && GP.tc.M.por[k].donoId)[0];
    clicar(GP, 'ts:pl:abrir:' + kc); clicar(GP, 'ts:pl:dia:2026-11-19'); clicar(GP, 'ts:pl:ok'); await P.espera(12); await P.espera();
    const id = Object.keys(GP.ts.noPlano)[0];
    checar('já estava na semana em outro dia: a tela diz, e a porta guarda o dia em que está (segunda 16/11)', P.toasts.some(t => /já estava(m)? na semana em outro dia/.test(t)) && !!id && GP.ts.noPlano[id].iso === '2026-11-16', P.toasts.join(' | ') + ' / ' + JSON.stringify(GP.ts.noPlano));
  }
  {
    /* nenhuma entrou: a tela lê por quê (aqui, as contas sumiram da base) e não supõe */
    const P = await abrir(codigo, { sumiram: ['lp-1', 'lp-2', 'lp-3'] }), GP = P.GV2, kc = REFS.map(r => r[0]).filter(k => GP.tc.M.por[k] && GP.tc.M.por[k].donoId)[0];
    clicar(GP, 'ts:pl:abrir:' + kc); clicar(GP, 'ts:pl:ok'); await P.espera(12); await P.espera();
    checar('nenhuma porta entrou: a tela diz o motivo lido do banco', P.toasts.some(t => /^Nenhuma porta entrou no plano de .+: \d+ saíram da base\. Nada mudou\.$/.test(t)), P.toasts.join(' | '));
  }
  {
    const P = await abrir(codigo), GP = P.GV2, kc = REFS.map(r => r[0]).filter(k => GP.tc.M.por[k] && GP.tc.M.por[k].donoId)[0], b = GP.tc.M.por[kc];
    /* oportunidade parada só com 3 portas ou mais */
    const ach = GP.tsAchados(GP.tn.M, GP.tsT(GP.tc.M), 'todas', null).filter(a => a.tipo === 'parada');
    checar('"oportunidade parada" só aparece com 3 portas ou mais', ach.every(a => a.b.r500 >= 3), ach.map(a => a.b.nome + ':' + a.b.r500).join());
    /* as portas do bairro todas com outra pessoa: o botão e a janela já vêm com quem tem as portas */
    const outro = GP.tsPessoas(GP.tn.M, GP.tsT(GP.tc.M), b.pk).map(p => p.id).filter(id => id !== String(b.donoId))[0];
    const L = GP.tc.refL[kc], guard = L.itens;
    L.itens = guard.map(x => Object.assign({}, x, { dono: outro }));
    const nm = GP.t4Nome(GP.tsPorId()[outro].nome);
    checar('as portas daqui estão com outra pessoa: o botão diz "Pôr no plano" dela e a janela abre com ela e as portas marcadas', GP.tsPlDe(b) === outro && GP.tsPlBotao(b, 'x').indexOf('Pôr no plano de ' + nm) > 0 && (clicar(GP, 'ts:pl:abrir:' + kc), GP.tsS().tsPl.quem === outro && Object.keys(GP.tsS().tsPl.ids).length > 0));
    clicar(GP, 'ts:pl:fechar'); L.itens = guard;
    /* o dia escolhido que já passou (janela aberta antes da meia-noite) não grava */
    clicar(GP, 'ts:pl:abrir:' + kc); GP.tsS().tsPl.dia = '2026-11-16'; clicar(GP, 'ts:pl:ok');
    checar('o dia que já passou não segue: nada fica esperando para gravar e a tela avisa', !GP.ts.plPend && P.toasts.some(t => /já passou/.test(t)));
    /* no fim de semana, a primeira semana é a que vem */
    if (GP.ts.plPend) { clearTimeout(GP.ts.plPend.t); GP.ts.plPend = null; }
    if (!GP.tsS().tsPl) clicar(GP, 'ts:pl:abrir:' + kc);
    const h0 = GP.tsHojeAgora; GP.tsHojeAgora = () => '2026-11-21'; GP.tsS().tsPl.dia = null;
    const hs = GP.tsPlHTML(GP.tn.M, GP.tsT(GP.tc.M)); GP.tsHojeAgora = h0;
    checar('no sábado, a semana que começa na segunda é a "semana que vem", e a seguinte é "daqui a duas semanas"', hs.indexOf('semana que vem</span><button') > 0 && hs.indexOf('semana que vem') < hs.indexOf('ts:pl:dia:2026-11-23') && hs.indexOf('daqui a duas semanas') > hs.indexOf('ts:pl:dia:2026-11-27') && hs.indexOf('daqui a duas semanas') < hs.indexOf('ts:pl:dia:2026-11-30'));
    /* os controles da janela têm chave de foco; o diálogo tem título */
    const hp = GP.tsPlHTML(GP.tn.M, GP.tsT(GP.tc.M));
    checar('cada controle da janela tem chave de foco, e o diálogo aponta para o título', /aria-labelledby="ts-pl-tit"/.test(hp) && /data-gv2-acc="ts:pl:dia:/.test(hp) && /data-gv2-acc="ts:pl:quem:/.test(hp) && /data-gv2-acc="ts:pl:marca:/.test(hp));
    /* o número da porta na janela é o mesmo do pino */
    const P0 = GP.tsPortas(b, GP.tsPlDe(b));
    checar('o número de cada porta na janela é o do pino no mapa', (P0.itens || []).every((x, i) => hp.indexOf('<i class="ts-num">' + (i + 1) + '</i><span><b>' + GP.e(x.nome)) > 0), JSON.stringify((P0.itens || []).map(x => x.nome)));
    /* o Desfazer aparece também fora da aba */
    clicar(GP, 'ts:pl:ok'); const aba0 = GP.estado.aba; GP.estado.aba = 'pessoas';
    checar('confirmado o pôr no plano, o Desfazer aparece também fora do Território', /ts:pl:desfazer/.test(GP.tsDesfazFora()));
    GP.estado.aba = aba0; clicar(GP, 'ts:pl:desfazer');
  }
  {
    const P = await abrir(codigo, { semGrade: true }), GP = P.GV2;
    clicar(GP, 'ts:pl:abrir:' + REFS.map(r => r[0]).filter(k => GP.tc.M.por[k] && GP.tc.M.por[k].donoId)[0]); clicar(GP, 'ts:pl:ok'); await P.espera(12); await P.espera();
    checar('gravou mas a casa não apareceu na grade: a tela não diz "pronto", manda conferir', P.toasts.some(t => /Confira no Planejamento/.test(t)) && !P.toasts.some(t => /Já estão no Planejamento/.test(t)), P.toasts.join(' | '));
  }
  {
    const P = await abrir(codigo, { planoFora: true }), GP = P.GV2;
    clicar(GP, 'ts:pl:abrir:' + REFS.map(r => r[0]).filter(k => GP.tc.M.por[k] && GP.tc.M.por[k].donoId)[0]); clicar(GP, 'ts:pl:ok'); await P.espera(12); await P.espera();
    checar('banco fora: diz que nada mudou e não marca nada como posto', P.toasts.some(t => /Nada mudou/.test(t)) && !Object.keys(GP.ts.noPlano).length, P.toasts.join(' | '));
  }

  /* ── a guarda fica vermelha em quatro cópias sabotadas ── */
  const sab1 = codigo.replace("P.t = setTimeout(function () { GV2.tsPedirSai(P); }, GV2.TS.DESFAZ);", "GV2.tsPedirSai(P);");
  checar('a sabotagem 1 foi aplicada', sab1 !== codigo);
  { const S = await abrir(sab1); clicar(S.GV2, 'ts:pedir:' + b0.k); await S.espera(1);
    checar('sabotada (o pedido sai na hora, sem os 6 segundos), a guarda acusa', S.enviados.length === 1); }
  const sab2 = codigo.replace("else { if (GV2.estado.rxGav) GV2.tnFecharGav(); s.tsConf = true; GV2.pintar(); }\n    return true;", "else GV2.tsAvisar();\n    return true;");
  checar('a sabotagem 2 foi aplicada', sab2 !== codigo);
  { const S = await abrir(sab2); clicar(S.GV2, 'ts:avisar'); await S.espera(); await S.espera();
    checar('sabotada (avisar sem confirmação), a guarda acusa', S.enviados.length > 0); }
  const sab3 = codigo.replace("const minhas = todas.filter(function (i) { return !i.dono || String(i.dono) === String(id); });", "const minhas = todas;");
  checar('a sabotagem 3 foi aplicada', sab3 !== codigo);
  { const S = await abrir(sab3); const c = S.GV2.tc.M.por['vv|vitoria|centro'];
    checar('sabotada (a porta de outra pessoa entra na lista do dono), a guarda acusa', S.GV2.tsPortas(c, '99999').itens.some(i => i.dono && String(i.dono) !== '99999')); }
  const sab4 = codigo.replace("return b.r500 >= GV2.TS.PARADA_MIN && b.vis === 0; }).sort(function (a, b) { return b.r500 - a.r500", "return b.r500 > 0; }).sort(function (a, b) { return b.r500 - a.r500");
  checar('a sabotagem 4 foi aplicada', sab4 !== codigo);
  { const S = await abrir(sab4);
    checar('sabotada (oportunidade "parada" em bairro que o time visitou), a guarda acusa', S.GV2.tsAchados(S.GV2.tn.M, S.GV2.tc.M, 'vv', null).some(a => a.tipo === 'parada' && a.b.vis > 0)); }

  const sab5 = codigo.replace("const falta = GV2.tsPessoas(M, T, pr).filter(function (p) { return alvo.indexOf(p.id) >= 0 && p.bairros.length && !GV2.tsAvisado(p); });", "const falta = GV2.tsPessoas(M, T, s.pr).filter(function (p) { return p.bairros.length && !GV2.tsAvisado(p); });");
  checar('a sabotagem 5 foi aplicada', sab5 !== codigo);
  { const S = await abrir(sab5), GS = S.GV2, alvoS = GS.tsPessoas(GS.tn.M, GS.tc.M, 'vv').filter(p => p.bairros.length).map(p => p.id); const env = GS.tsAvisar(); GS.tsS().pr = 'rj'; await env; await S.espera();
    checar('sabotada (a lista do recado montada com a praça do momento), a guarda acusa', S.enviados.some(x => alvoS.indexOf(x.id) < 0)); }
  const sab6 = codigo.replace("try { res = String(await GV2.tsEnviarRecado(sem, p.id, GV2.tcSemanaTexto(p.w)) || '').split('|')[0]; } catch (er) { res = null; motivo = String((er && (er.message || er.code)) || 'erro'); }", "try { res = (await GV2.cobrarNoApp(GV2.tsPorId()[p.id], GV2.tcSemanaTexto(p.w), p.chave)) ? 'enviado' : null; } catch (er) { res = null; }");
  checar('a sabotagem 6 foi aplicada', sab6 !== codigo);
  if (alvo.length >= 2) { const S = await abrir(sab6, { outraAba: [alvo[1].id] }); clicar(S.GV2, 'ts:avisar:ok'); await S.espera(); await S.espera(); await S.espera();
    checar('sabotada (o recado sem a trava do banco), a guarda acusa', S.enviados.some(x => x.id === alvo[1].id)); }
  const sab7 = codigo.replace("Q.t = setTimeout(function () { GV2.tsPlSai(Q); }, GV2.TS.DESFAZ);", "GV2.tsPlSai(Q);");
  checar('a sabotagem 7 foi aplicada', sab7 !== codigo);
  { const S = await abrir(sab7); clicar(S.GV2, 'ts:pl:abrir:' + REFS.map(r => r[0]).filter(k => S.GV2.tc.M.por[k] && S.GV2.tc.M.por[k].donoId)[0]); clicar(S.GV2, 'ts:pl:ok'); await S.espera(1);
    checar('sabotada (pôr no plano grava na hora, sem os 6 segundos), a guarda acusa', S.updates.length === 1); }
  const sab8 = codigo.replace("const ok = GV2.tsCidOk(T, b.k); if (!ok) fora++; return ok;", "return true;");
  checar('a sabotagem 8 foi aplicada', sab8 !== codigo);
  { const S = await abrir(sab8), GS = S.GV2, cids = {};
    GS.TN.PK.forEach(pk => GS.tc.M.B[pk].forEach(b => { if (b.donoId) cids[GS.tsMun(b.k)] = true; }));
    checar('sabotada (as outras cidades voltam), a guarda acusa', GS.TN.PK.some(pk => GS.tsT(GS.tc.M).B[pk].some(b => !cids[GS.tsMun(b.k)]))); }
  global.Date = R0;
  console.log(falhas.length ? '\nFALHOU (' + falhas.length + '):\n  ✗ ' + falhas.join('\n  ✗ ') : '');
  console.log('\n' + ok + ' conferências passaram' + (falhas.length ? ', ' + falhas.length + ' falharam' : ''));
  if (falhas.length) process.exit(1);
})();
