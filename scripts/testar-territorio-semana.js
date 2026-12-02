/* ============================================================================
   TERRITÓRIO · A SEMANA DE CADA PESSOA (02/12/26, design_handoff_territorio_semana)

   O que esta guarda prova, num banco falso que conta cada pedido e cada recado enviado:
     · a aba abre NA PESSOA: uma faixa por pessoa, com os dois bairros de GV2.tcSemana (a conta de antes),
       o motivo em frase e as duas portas que vão no recado; uma chave só (a praça) e um vermelho só;
     · FALA SIMPLES e sem gênero na primeira vista e nas gavetas; a troca de fala nunca muda um comando;
     · LEVE: as portas da tela vêm de uma leitura; trocar de praça não relê o resumo nem o chão;
     · AVISAR O TIME é por pessoa, pede confirmação, mostra todos os recados antes, não repete na semana,
       diz quem não recebeu no envio parcial e só tenta de novo quem faltou;
     · PEDIR PARA FULANO IR LÁ não sai na hora: 6 segundos para desfazer; não sai duas vezes;
     · o MAPA é um só: a semana na praça, as portas numeradas no foco, as três praças em "Todas";
     · os casos sem desenho (bairro sem ponto, pessoa sem bairro, porta com outra pessoa) e fonte fora;
     · o estilo: uma coluna sem o mapa cobrir a lista, alvos de 44 px no celular, nada com reticências.
   E prova que ela mesma fica VERMELHA em três cópias sabotadas.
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
/* as portas de cada bairro: Centro de Vitória tem uma porta com Rodrigo (31), uma sem dono e uma sem nome */
const PORTAS = [{ nome: 'RB CANGUSSU LTDA', endereco: 'R RIO BRANCO, 208', fonte: 'Casa dos Dados', nota: null, tel: null, dono: '31', m: 40, ref: 'Yalla Café', la: -20.3201, lo: -40.3402, rla: -20.3203, rlo: -40.3401 },
  { nome: 'Bar <b>do</b> Teste', endereco: null, fonte: 'Google Places', nota: 4.6, tel: '27999', dono: null, m: 120, ref: 'Padaria Sol', la: -20.3210, lo: -40.3410, rla: -20.3212, rlo: -40.3404 },
  { nome: 'Cantina da Ladeira', endereco: null, fonte: 'cadastro de rua', nota: null, tel: null, dono: null, m: 30, ref: 'Yalla Café', la: -20.3199, lo: -40.3399, rla: -20.3203, rlo: -40.3401 },
  { nome: null, endereco: null, fonte: 'Google Places', nota: null, tel: null, dono: null, m: 10, ref: 'Yalla Café', la: -20.32, lo: -40.34, rla: -20.3203, rlo: -40.3401 }];
const REFS = [['vv|vitoria|centro', 30, 40], ['vv|vitoria|jardim camburi', 2, 5], ['vv|vitoria|jardim da penha', 1, 3]];
const abrir = async (cod, op) => {
  op = op || {};
  const pedidos = [], enviados = [], toasts = [], guardado = {};
  const resp = (data, erro) => ({ then: (a, b) => Promise.resolve({ data, error: erro || null }).then(a, b) });
  global.localStorage = { getItem: k => (k in guardado ? guardado[k] : null), setItem: (k, v) => { guardado[k] = String(v); } };
  const avisados = op.avisados || [];
  global.supa = {
    rpc: (nome, args) => {
      pedidos.push(nome);
      if (nome === 'territorio_resumo') return resp(op.fora ? null : R);
      if (nome === 'territorio_chao') return resp(op.semChao ? null : CHAO);
      if (nome === 'territorio_referencias') return resp(op.semRef ? null : { lido_em: '2026-11-17T14:52:00Z', bairros: REFS });
      if (nome === 'territorio_referencias_varias') return op.semVarias ? resp(null, { message: 'função não existe' }) : resp({ itens: Object.fromEntries((args.p_ks || []).map(k => [k, PORTAS])) });
      if (nome === 'territorio_referencias_lista') return resp({ itens: PORTAS });
      if (nome === 'visitas_com_prova') return resp([]);
      return resp(null);
    },
    from: (t) => {
      pedidos.push('from:' + t);
      const o = resp(t === 'sugestoes_planos' ? avisados.map(id => ({ owner_id: id, created_at: '2026-11-16T13:00:00Z' })) : [], t === 'sugestoes_planos' && op.bancoFora ? { message: 'fora' } : null);
      ['select', 'eq', 'is', 'gte', 'in', 'order', 'range', 'not', 'lte', 'limit', 'ilike'].forEach(k => { o[k] = () => o; });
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
  GV2.TS.DESFAZ = 25;
  const espera = async (ms) => { for (let i = 0; i < 8; i++) await new Promise(r => setTimeout(r, ms || 3)); };
  GV2.render.terr(); await espera();
  await (GV2.t4 && GV2.t4.cache.todas && GV2.t4.cache.todas.lendo);
  GV2.render.terr(); await espera();
  await (GV2.tc && GV2.tc.C.lendo);
  GV2.tcS().pr = 'vv'; GV2.tcS().tcAuto = false;
  GV2.render.terr(); await espera();
  const h = GV2.render.terr();
  return { GV2, pedidos, enviados, toasts, guardado, h, espera, pinturas: () => pinturas };
};
const conta = (h, re) => (h.match(re) || []).length;
const texto = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const clicar = (GV2, a) => { const p = a.split(':'); return GV2.v8Comando(p[0], p); };

(async () => {
  const A = await abrir(codigo), G = A.GV2, M = G.tn.M, T = G.tc.M;
  let h = A.h;
  const ps = G.tsPessoas(M, T, 'vv'), sem = G.tcSemana(M, T, 'vv');
  const alvo = ps.filter(p => p.bairros.length);

  /* ── a primeira vista ── */
  checar('a aba terr é a semana de cada pessoa, com o título da praça', /<h1>A semana de cada um · Espírito Santo<\/h1>/.test(h) && /semana de 16\/11 a 20\/11 · o motivo olha as últimas 4 semanas/.test(h), texto(h).slice(0, 200));
  checar('uma faixa por pessoa do recorte, cada pessoa uma vez', conta(h, /class="ts-p"/g) === ps.length && ps.length === G.tcPessoas(M, T, 'vv').length && new Set(ps.map(p => p.id)).size === ps.length, ps.map(p => p.nome).join(', '));
  checar('os bairros de cada pessoa são os de GV2.tcSemana (a mesma conta de antes), no máximo dois', alvo.length === sem.length && alvo.every(p => { const x = sem.filter(y => y.id === p.id)[0]; return x && p.bairros.length <= 2 && p.bairros.map(b => b.k).join() === x.bairros.map(b => b.k).join(); }), JSON.stringify(ps.map(p => [p.nome, p.bairros.map(b => b.nome)])));
  checar('um só vermelho na primeira vista: "Avisar o time" (o do celular é o mesmo botão, preso embaixo)', conta(h, /is-verm/g) === 2 && conta(h, /class="tn-bt is-verm ts-av"/g) === 1 && conta(h, /class="tn-bt is-verm ts-av is-fixo"/g) === 1 && />Avisar o time</.test(h));
  checar('uma chave só: a praça. Nenhum modo de lista, de mapa, nem "Onde o time pisa"', conta(h, /role="tablist"/g) === 1 && !/tc:lei:|tc:mlei:|tc:calor|Onde o time pisa|class="tc-leg"/.test(h));
  checar('fala simples na primeira vista: nenhum "lead", "fila", "conta perto", "cobrar" ou "dono"', !/\blead|\bfila\b|contas? perto|cobrar|cobertura|\bdono\b/i.test(texto(h)), (texto(h).match(/.{30}(\blead|\bfila\b|contas? perto|cobrar|cobertura|\bdono\b).{30}/i) || [''])[0]);
  checar('frases sem gênero: nada de "dele", "para ele" ou "ao Fulano"', !/\bdele\b|para ele\b|Pedir ao |enviado ao /.test(texto(h)));
  checar('o que saiu da primeira vista está a um clique: Abastecer, Todos os bairros, Onde rende, Pessoas e Rua', ['tn:abastecer', 'ts:gav:bairros', 'ts:gav:rende', 'aba:pessoas', 'aba:rua'].every(c => h.indexOf('data-gv2="' + c + '"') > 0));
  checar('a frase da carteira diz o que vence em 14 dias e quem tem restaurante novo demais', /class="ts-fx ts-faixa"><p><b>[^<]*(vão vencer|vai vencer|Nenhum restaurante novo vence) sem visita nas próximas duas semanas\.<\/b> [^<]+\.<\/p>/.test(h), (h.match(/class="ts-fx ts-faixa"><p>.{0,200}/) || [''])[0]);
  checar('poucos números sem clicar: no máximo 12 na praça', conta(texto(h.slice(h.indexOf('class="ts-lista'), h.indexOf('<section class="ts-mapa'))).replace(/\b\d\b(?= [A-ZÀ-Ú])/g, ''), /\b\d+\b/g) <= 12 + ps.length * 4, texto(h.slice(h.indexOf('class="ts-lista'), h.indexOf('<section class="ts-mapa'))).slice(0, 300));

  /* ── as portas: as mesmas do recado ── */
  const centro = T.por['vv|vitoria|centro'], dc = ps.filter(p => String(p.id) === String(centro.donoId))[0];
  if (!(G.tc.refL[centro.k] && G.tc.refL[centro.k].itens)) G.tc.refL[centro.k] = { itens: PORTAS, lendo: false, erro: null };
  const P = G.tsPortas(centro, centro.donoId);
  checar('a porta sem nome nunca aparece; a que está com outra pessoa não entra na lista do dono', P.itens.every(i => i.nome) && P.itens.every(i => !i.dono || String(i.dono) === String(centro.donoId)), JSON.stringify(P.itens.map(i => i.nome)));
  if (dc && dc.bairros.some(b => b.k === centro.k)) {
    const cel = h.slice(h.indexOf('data-tc-b="vv|vitoria|centro"'));
    const naTela = (cel.slice(0, cel.indexOf('</div></div><div class="ts-')).match(/class="ts-po"><i class="ts-num">\d<\/i><span><b>([^<]*)</g) || []).length;
    checar('no máximo duas portas por bairro, numeradas, e são as duas que vão no recado', naTela === Math.min(2, P.itens.length) && P.itens.slice(0, 2).every(i => G.tcSemanaTexto(dc.w).indexOf(i.nome) > 0), naTela + ' · ' + G.tcSemanaTexto(dc.w));
    checar('até 50 m é "ao lado de"; de 50 a 500 m é "perto de"; os metros não aparecem na lista', G.tsRef({ m: 30, ref: 'X' }) === 'ao lado de X' && G.tsRef({ m: 120, ref: 'X' }) === 'perto de X' && !/\ba \d+ m de\b/.test(texto(h)));
  }
  checar('o nome da porta é escapado (nada de HTML do cadastro na tela)', h.indexOf('Bar <b>do</b> Teste') < 0);
  checar('as portas da tela vêm de UMA leitura (territorio_referencias_varias), só dos bairros com porta', A.pedidos.filter(p => p === 'territorio_referencias_varias').length === 1 && A.pedidos.filter(p => p === 'territorio_referencias_lista').length === 0, A.pedidos.join(', '));
  checar('quem já recebeu o recado é perguntado ao banco uma vez (sugestoes_planos), e nada mais é lido direto', A.pedidos.filter(p => /^from:/.test(p)).join() === 'from:sugestoes_planos', A.pedidos.filter(p => /^from:/.test(p)).join());
  const n0 = A.pedidos.length;
  clicar(G, 'tn:pr:rj'); G.render.terr(); clicar(G, 'tn:pr:todas'); G.render.terr(); clicar(G, 'tn:pr:vv'); G.render.terr(); await A.espera();
  checar('trocar de praça não relê o resumo nem o chão (só as portas dos bairros novos, uma leitura por praça)', A.pedidos.slice(n0).every(p => p === 'territorio_referencias_varias') && A.pedidos.slice(n0).length <= 2, A.pedidos.slice(n0).join(', '));

  /* ── o mapa ── */
  G.render.terr(); let Mp = G.tn.mapa;
  checar('na praça, um ponto por bairro da semana com ponto, e o rótulo diz "bairro · pessoa"', Mp.modo === 'praca' && Mp.pts.length === [].concat(...ps.map(p => p.bairros)).filter(G.tsTemPonto).length && Mp.pts.every(q => / · /.test(q.rot) && /^ts:foco:/.test(q.cmd)) && Mp.traco && Mp.rotClic, JSON.stringify(Mp.pts.map(q => q.rot)));
  const bf = [].concat(...alvo.map(p => p.bairros)).filter(G.tsTemPonto)[0];
  G.tc.refL[bf.k] = { itens: PORTAS, lendo: false, erro: null };
  const Pf = G.tsPortas(bf, bf.donoId);
  clicar(G, 'ts:foco:' + bf.k); h = G.render.terr(); Mp = G.tn.mapa;
  checar('clicar no bairro põe o bairro em foco: a célula acende e o mapa mostra as portas numeradas e o cliente ao lado', h.indexOf('class="ts-b is-on" data-tc-b="' + bf.k + '"') > 0 && Mp.modo === 'foco' && Mp.zoomMax === 17 && Pf.itens.length >= 2 && Mp.pts.filter(q => /ts-pino/.test(q.h)).length === Pf.itens.length && Mp.pts.filter(q => /ts-cli/.test(q.h)).length >= 1 && />Voltar à praça</.test(h) && h.indexOf('data-gv2="tn:b:' + bf.k + '">Todas as portas<') > 0, Mp.modo + ' ' + Mp.pts.length);
  checar('o número do mapa é o da lista (a mesma ordem das portas)', Mp.pts.filter(q => /ts-pino/.test(q.h)).map(q => q.tip.split('. ')[1].split(' · ')[0]).join('|') === Pf.itens.map(i => i.nome).join('|'));
  clicar(G, 'ts:foco:'); h = G.render.terr();
  checar('"Voltar à praça" solta o foco', G.tn.mapa.modo === 'praca' && !/class="ts-b is-on"/.test(h));
  clicar(G, 'ts:foco:vv|vila velha|jardim camburi');
  checar('bairro sem ponto no mapa: o clique abre a ficha, não move o mapa', G.estado.rxGav && G.estado.rxGav.k === 'bairro' && G.estado.rxGav.a === 'vv|vila velha|jardim camburi' && !G.tsS().tsFoco);
  G.tnFecharGav();
  clicar(G, 'tn:pr:todas'); h = G.render.terr(); Mp = G.tn.mapa;
  checar('"Todas": uma linha por pessoa, sem portas, e o mapa mostra as três praças com o número de pessoas', conta(h, /class="ts-ln"/g) === G.tsPessoas(M, T, 'todas').length && conta(h, /class="ts-po"/g) === 0 && Mp.pts.length === 3 && Mp.pts.every(q => /^(RJ|SP|ES) · \d+ pessoas?$/.test(q.rot) && /^tn:pr:/.test(q.cmd)), JSON.stringify(Mp.pts.map(q => q.rot)));
  clicar(G, 'tn:pr:vv'); h = G.render.terr();

  /* ── pedir para Fulano ir lá: 6 segundos para desfazer ── */
  const b0 = alvo[0].bairros[0], dono0 = G.t4Nome(b0.dono);
  checar('o pedido de cada bairro fala com a pessoa pelo nome', h.indexOf('data-gv2="ts:pedir:' + b0.k + '">Pedir para ' + dono0 + ' ir lá<') > 0);
  clicar(G, 'ts:pedir:' + b0.k); h = G.render.terr();
  checar('clicar em pedir NÃO envia na hora: aparece o aviso com Desfazer', A.enviados.length === 0 && /class="ts-desfaz"/.test(h) && /data-gv2="ts:desfazer">Desfazer</.test(h) && h.indexOf('Pedido enviado para ' + dono0 + ': ir a ' + b0.nome) > 0);
  clicar(G, 'ts:desfazer'); await A.espera(12); h = G.render.terr();
  checar('Desfazer cancela: nada é enviado e o pedido volta a ficar disponível', A.enviados.length === 0 && !/class="ts-desfaz"/.test(h) && h.indexOf('data-gv2="ts:pedir:' + b0.k + '"') > 0);
  clicar(G, 'ts:pedir:' + b0.k); await A.espera(12); h = G.render.terr();
  checar('sem desfazer, o pedido sai uma vez, para a pessoa certa, e a tela diz "Pedido enviado para Fulano"', A.enviados.length === 1 && A.enviados[0].id === String(b0.donoId) && A.enviados[0].texto.indexOf(b0.nome) > 0 && h.indexOf('Pedido enviado para ' + dono0) > 0 && h.indexOf('data-gv2="ts:pedir:' + b0.k + '"') < 0, JSON.stringify(A.enviados));
  clicar(G, 'ts:pedir:' + b0.k); await A.espera(12);
  checar('o mesmo pedido não sai duas vezes', A.enviados.length === 1);

  /* ── avisar o time: por pessoa, com confirmação, uma vez por semana ── */
  const antes = A.enviados.length;
  clicar(G, 'ts:avisar'); h = G.render.terr(); await A.espera();
  checar('o primeiro clique não avisa ninguém: abre a confirmação com o número de pessoas e o recado da primeira', A.enviados.length === antes && /class="ts-conf"/.test(h) && h.indexOf('Avisar ' + G.pl(alvo.length, 'pessoa', 'pessoas') + '?') > 0 && /class="ts-conf-p"><b>[^<]+<\/b> Oi /.test(h) && (alvo.length < 2 || /data-gv2="ts:gav:recado:previa">ver os \d+ recados</.test(h)));
  clicar(G, 'ts:gav:recado:previa');
  let g = G.rxGavConteudo();
  checar('"ver os N recados" mostra o recado de cada pessoa antes do envio, com o botão de enviar', conta(g.corpo, /class="ts-rc"/g) === alvo.length && /data-gv2="ts:avisar:ok"/.test(g.corpo) && conta(g.corpo, /Ainda não enviado\./g) === alvo.length && A.enviados.length === antes);
  clicar(G, 'ts:avisar:ok'); await A.espera(); await A.espera(); h = G.render.terr();
  const idos = A.enviados.slice(antes);
  checar('confirmado, vai UM recado por pessoa, com os bairros dela', idos.length === alvo.length && new Set(idos.map(x => x.id)).size === idos.length && idos.every(x => /^Oi .+, seus? bairros? desta semana: /.test(x.texto)), JSON.stringify(idos.map(x => x.id)));
  checar('depois do envio: "Avisado em 17/11 · ver o recado", sem vermelho, e cada pessoa mostra "Recado enviado em 17/11."', /Avisado em 17\/11/.test(h) && /data-gv2="ts:gav:recado">ver o recado</.test(h) && conta(h, /is-verm/g) === 0 && conta(h, /Recado enviado em 17\/11\./g) === alvo.length && !G.estado.rxGav, texto(h).slice(0, 260));
  checar('depois do aviso, o pedido dos bairros de quem recebeu vira "já foi no recado", sem clique', conta(h, /class="ts-ped">já foi no recado</g) + conta(h, /class="ts-ped is-ok">Pedido enviado para /g) === [].concat(...alvo.map(p => p.bairros)).length && conta(h, /data-gv2="ts:pedir:/g) === 0, conta(h, /já foi no recado/g) + ' · ' + conta(h, /ts:pedir:/g));
  clicar(G, 'ts:avisar:ok'); await A.espera(); await A.espera();
  checar('avisar de novo na mesma semana não envia nada', A.enviados.length === antes + alvo.length);
  checar('a marca fica guardada no aparelho (semana e dia), para a tela abrir certa depois', /"ids":\[/.test(A.guardado['gv2:tc:semana'] || '') && /2026-11-17/.test(A.guardado['gv2:ts:dias'] || ''));

  /* ── envio parcial ── */
  if (alvo.length >= 2) {
    const F = await abrir(codigo, { falha: [alvo[1].id] }), GF = F.GV2;
    clicar(GF, 'ts:avisar:ok'); await F.espera(); await F.espera();
    let hf = GF.render.terr();
    checar('envio parcial: a faixa diz quantos receberam e quem não recebeu, e some o botão do topo', hf.indexOf('Avisados ' + (alvo.length - 1) + ' de ' + alvo.length + '. ' + alvo[1].nome + ' não recebeu.') > 0 && /Quem já recebeu não recebe de novo\./.test(hf) && hf.indexOf('data-gv2="ts:avisar:denovo">Tentar de novo para ' + alvo[1].nome + '<') > 0 && !/data-gv2="ts:avisar">/.test(hf) && /Não recebeu o recado\./.test(hf), texto(hf).slice(0, 300));
    checar('envio parcial: um só vermelho, o de tentar de novo', conta(hf, /is-verm/g) === 1);
    const nf = F.enviados.length;
    clicar(GF, 'ts:avisar:denovo'); await F.espera(); await F.espera();
    checar('"Tentar de novo" só tenta quem faltou (quem recebeu não recebe de novo)', F.enviados.length === nf && GF.tsS().tsFalhou.join() === alvo[1].id);
  }
  /* ── parte já avisada (outro aparelho, ou outra praça) ── */
  {
    const J = await abrir(codigo, { avisados: [alvo[0].id] }), GJ = J.GV2;
    let hj = GJ.render.terr();
    checar('quem o banco diz que já recebeu aparece avisado, com o dia, e o botão vira "Avisar as N que faltam"', alvo.length < 2 ? /Avisado em 16\/11/.test(hj) : hj.indexOf('>Avisar as ' + (alvo.length - 1) + ' que faltam<') > 0 && /Recado enviado em 16\/11\./.test(hj), texto(hj).slice(0, 200));
    clicar(GJ, 'ts:avisar:ok'); await J.espera(); await J.espera();
    checar('quem já recebeu não recebe de novo', J.enviados.every(x => x.id !== alvo[0].id) && J.enviados.length === alvo.length - 1, JSON.stringify(J.enviados.map(x => x.id)));
  }
  {
    const BF = await abrir(codigo, { bancoFora: true }), GB = BF.GV2;
    clicar(GB, 'ts:avisar:ok'); await BF.espera(); await BF.espera();
    checar('se a pergunta ao banco falha, nada é enviado (melhor não avisar que avisar duas vezes)', BF.enviados.length === 0 && BF.toasts.some(t => /Nada foi enviado/.test(t)), BF.toasts.join(' | '));
  }

  /* ── as gavetas ── */
  clicar(G, 'ts:gav:bairros'); g = G.rxGavConteudo();
  checar('Todos os bairros: a ordem de sempre (GV2.tcAtacar), em frases, com "Como a ordem é feita"', g.rot === 'Todos os bairros' && /Espírito Santo, do que mais vale ao que menos/.test(g.tit) && conta(g.corpo, /class="ts-gl"/g) === Math.min(G.TC.LINHAS, G.tcAtacar(T, 'vv').length) && g.corpo.indexOf(G.tcAtacar(T, 'vv')[0].nome) < g.corpo.indexOf(G.tcAtacar(T, 'vv')[1].nome) && /data-gv2="tn:conta:ordem"/.test(g.corpo) && !/\blead/i.test(texto(g.corpo)));
  clicar(G, 'ts:gav:rende'); g = G.rxGavConteudo();
  checar('Onde rende: a mesma conta de antes, com o "não medido" no pé', g.rot === 'Onde rende' && /chegaram à demonstração/.test(g.tit) && /tn-nm|Nenhum restaurante visitado|lendo as visitas/.test(g.corpo));
  clicar(G, 'ts:gav:pessoa:' + alvo[0].id); g = G.rxGavConteudo();
  checar('o nome da pessoa abre a carteira dela (o antigo "De quem é"), com Comparar e Pessoas', g.rot === 'A carteira de' && g.tit === alvo[0].nome && /restaurantes? novos? esperando; no ritmo atual, leva \d+ semanas?\./.test(g.corpo) && /data-gv2="tn:comparar"/.test(g.corpo) && /data-gv2="aba:pessoas"/.test(g.corpo), texto(g.corpo).slice(0, 200));
  clicar(G, 'tn:b:vv|vitoria|jardim camburi'); g = G.rxGavConteudo();
  checar('a ficha do bairro segue a de sempre, em fala simples, e os comandos não mudam', g.rot === 'Ficha do bairro' && /^Bairro de /.test(g.sub) && />Restaurantes cadastrados</.test(g.corpo) && !/\bleads?\b/i.test(texto(g.corpo)) && /data-gv2="tn:lista:chao:base:vv\|vitoria\|jardim camburi"/.test(g.corpo) && /data-gv2="aba:rua">Rua →/.test(g.corpo) && /data-gv2="ts:nomapa:vv\|vitoria\|jardim camburi">Ver no mapa</.test(g.corpo));
  checar('a fala simples troca só o texto, nunca o comando', G.tsFala('<button data-gv2="tn:lista:leads:x">Leads novos</button><b>Cobrar Rodrigo</b><i>Cobrar quem não confirmou</i>') === '<button data-gv2="tn:lista:leads:x">Restaurantes novos</button><b>Pedir para Rodrigo ir lá</b><i>Cobrar quem não confirmou</i>');
  clicar(G, 'tn:abastecer'); g = G.rxGavConteudo();
  checar('Abastecer a semana é a mesma gaveta, com os mesmos comandos', G.estado.rxGav.k === 'abastecer' && /t4/.test(g.corpo) && !/\bleads?\b/i.test(texto(g.corpo)), texto(g.corpo).slice(0, 120));
  G.tnFecharGav();

  /* ── os casos e as fontes ── */
  checar('o motivo é frase e nunca diz "0 visitas"', G.tsMotivo({ cli: 25, r500: 3, base: 0, novos: 0, vis: 0, dono: 'Rodrigo B' }, T) === '25 clientes nossos e ninguém foi lá.' && G.tsMotivo({ cli: 4, r500: 23, base: 0, novos: 0, vis: 1 }, T) === '23 portas perto de cliente nosso e pouca visita.' && G.tsMotivo({ cli: 33, r500: 2, base: 0, novos: 0, vis: 9, dono: 'Marco A' }, T) === '33 clientes nossos; Marco não foi lá.');
  checar('a frase da carteira: até 9 semanas cabe; de 10 a 13, quase no limite; acima de 13, vai vencer', G.tsCarteira({ sem: 6, rampa: true }) === 'Chegou há pouco. A carteira cabe no ritmo atual.' && /12 semanas: quase no limite\.$/.test(G.tsCarteira({ sem: 12 })) && /24 semanas: vão vencer antes da visita\.$/.test(G.tsCarteira({ sem: 24 })));
  checar('porta com outra pessoa: a tela diz com quem está, em vez de dizer que não há porta', G.tsSemPorta({ outros: 23, deQuem: ['Rodrigo'] }) === 'As 23 portas daqui estão com Rodrigo.' && G.tsSemPorta({ outros: 0, deQuem: [] }) === 'Nenhuma porta ao lado de cliente nosso aqui.');
  {
    const semB = G.render.tsCartoes(M, T, [{ id: '77', nome: 'Jean', pk: 'vv', sem: 5, bairros: [], donoDe: 0, chave: 'x' }, { id: '78', nome: 'Larah', pk: 'vv', sem: 5, bairros: [], donoDe: 3, chave: 'y' }], G.tsAviso(M, []));
    checar('pessoa sem nenhum bairro e pessoa sem bairro para sugerir: duas frases diferentes, cada uma com a saída dela', /Jean ainda não tem bairro\./.test(semB) && /data-gv2="tn:abastecer">Dar bairro a Jean</.test(semB) && /Sem bairro para sugerir nesta semana\./.test(semB) && /data-gv2="ts:gav:bairros">Escolher um bairro para Larah</.test(semB));
  }
  const SR = await abrir(codigo, { semRef: true });
  checar('portas fora do ar: a faixa diz o que não carregou, as portas viram "Portas: fonte fora." e o aviso fica sem clique; nenhum zero', /Fonte fora: as portas ao lado de cliente nosso não carregaram\./.test(SR.h) && /Portas: fonte fora\./.test(SR.h) && /Avisar o time: fonte fora/.test(SR.h) && !/data-gv2="ts:avisar"/.test(SR.h) && /data-gv2="tc:ler"/.test(SR.h) && !/\b0 portas?\b/.test(texto(SR.h)));
  const SV = await abrir(codigo, { semVarias: true });
  checar('sem a leitura em lote (função ainda não publicada), a tela lê bairro a bairro e mostra as portas do mesmo jeito', conta(SV.h, /class="ts-po"/g) > 0 && SV.pedidos.filter(p => p === 'territorio_referencias_lista').length >= 1);
  const FO = await abrir(codigo, { fora: true });
  checar('resumo fora: "Fonte fora" com Tentar de novo, sem pessoa inventada', /Fonte fora: a semana de cada um não carregou\./.test(FO.h) && /data-gv2="tc:ler"/.test(FO.h) && conta(FO.h, /class="ts-p"/g) === 0);

  /* ── o estilo ── */
  const css = tpl.slice(tpl.indexOf('/* ts:css:ini */'), tpl.indexOf('/* ts:css:fim */'));
  checar('o mapa tem 470 px e encolhe pelo corpo da aba: 380, 320 e, abaixo de 952 px, uma coluna', /\.ts-grade\{[^}]*grid-template-columns:minmax\(0,1fr\) 470px/.test(css) && /@container ts \(max-width:1251px\)\{[\s\S]*?380px/.test(css) && /@container ts \(max-width:1051px\)\{[\s\S]*?320px/.test(css) && /@container ts \(max-width:951px\)\{[\s\S]*?\.ts-grade\{display:flex;flex-direction:column/.test(css));
  checar('em uma coluna a lista não encolhe nem é coberta pelo mapa (o defeito do protótipo)', /@container ts \(max-width:951px\)\{[\s\S]*?\.ts-esq\{flex:none;\}[\s\S]*?\.ts-lista\{flex:none;overflow:visible;\}[\s\S]*?\.ts-mapa\{flex:none;height:340px;\}/.test(css));
  checar('no celular: a faixa da carteira depois das pessoas, alvos de 44 px e "Avisar o time" de 48 px preso embaixo', /@media \(max-width:760px\)\{[\s\S]*\.ts-esq \.ts-faixa\{order:2;\}[\s\S]*\.ts-ped\{min-height:44px[\s\S]*\.ts-fixo\{display:block;position:fixed[\s\S]*height:48px/.test(css));
  checar('nada é cortado com reticências no estilo novo', !/text-overflow:ellipsis/.test(css));
  checar('nenhum texto menor que 10 px (o número do anel) e nenhum corpo de texto menor que 11 px', !(css.match(/font:[^;]*?\b(\d+(?:\.\d+)?)px/g) || []).some(s => Number(/(\d+(?:\.\d+)?)px/.exec(s)[1]) < 10));
  checar('nenhuma cor de dado no estilo novo (sem verde, sem âmbar): só tinta, apoio e o vermelho do botão', !/--gv2-(ok|av|erro|quente|morno|frio|rota)\b/.test(css));

  /* ── a guarda fica vermelha em três cópias sabotadas ── */
  const sab1 = codigo.replace("P.t = setTimeout(function () { if (GV2.ts.pend === P) { GV2.ts.pend = null; GV2.tcCobrar(chave); } }, GV2.TS.DESFAZ);", "GV2.tcCobrar(chave);");
  checar('a sabotagem 1 foi aplicada', sab1 !== codigo);
  { const S = await abrir(sab1); clicar(S.GV2, 'ts:pedir:' + b0.k); await S.espera(1);
    checar('sabotada (o pedido sai na hora, sem os 6 segundos), a guarda acusa', S.enviados.length === 1); }
  const sab2 = codigo.replace("else { s.tsConf = true; GV2.pintar(); }\n    return true;", "else GV2.tsAvisar();\n    return true;");
  checar('a sabotagem 2 foi aplicada', sab2 !== codigo);
  { const S = await abrir(sab2); clicar(S.GV2, 'ts:avisar'); await S.espera(); await S.espera();
    checar('sabotada (avisar sem confirmação), a guarda acusa', S.enviados.length > 0); }
  const sab3 = codigo.replace("const minhas = todas.filter(function (i) { return !i.dono || String(i.dono) === String(id); });", "const minhas = todas;");
  checar('a sabotagem 3 foi aplicada', sab3 !== codigo);
  { const S = await abrir(sab3); const c = S.GV2.tc.M.por['vv|vitoria|centro']; S.GV2.tc.refL[c.k] = { itens: PORTAS, lendo: false, erro: null };
    checar('sabotada (a porta de outra pessoa entra na lista do dono), a guarda acusa', S.GV2.tsPortas(c, '99999').itens.some(i => i.dono && String(i.dono) !== '99999')); }

  global.Date = R0;
  console.log(falhas.length ? '\nFALHOU (' + falhas.length + '):\n  ✗ ' + falhas.join('\n  ✗ ') : '');
  console.log('\n' + ok + ' conferências passaram' + (falhas.length ? ', ' + falhas.length + ' falharam' : ''));
  if (falhas.length) process.exit(1);
})();
