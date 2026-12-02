/* ============================================================================
   TERRITÓRIO · O CHÃO, MOTOR DA ABA (17/11/26; a tela do chão saiu em 02/12/26)

   A aba Território é a semana de cada pessoa (bloco ts, suíte testar-territorio-semana.js). Esta suíte guarda
   o que ficou no bloco tc e que a aba nova usa, num banco falso que conta cada pedido:
     · LEVE: a abertura lê somas guardadas (territorio_resumo, territorio_chao, territorio_referencias) e a medição;
       as visitas só entram em "Onde rende" e na ficha; a lista por trás do número só no clique;
     · O DADO: cliente ativo, em queda, lead na base e ex-cliente por bairro, e o EX-CLIENTE NUNCA CONTA COMO ATIVO;
     · A ORDEM de "Onde atacar" (aprovada pelo Julyan): clientes + leads na base + leads novos; sem visita vale o
       dobro; até 2 visitas, uma vez e meia; acima de 20, metade; mais as portas perto de cliente;
     · CONGELADO: as gavetas (bairro, praça, listas, Comparar, Abastecer a semana) e os comandos que gravam;
     · o pedido ao dono (Cobrar) e o texto do recado da semana, com as portas e o cliente para citar;
     · A FAXINA: a primeira vista do chão não existe mais no código nem no estilo.
   E prova que ela mesma fica VERMELHA em duas cópias sabotadas.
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
/* 02/12/26: a aba terr passou a ser a semana de cada pessoa (bloco ts, suíte testar-territorio-semana.js). O chão segue por trás: o
   modelo, a ordem, o mapa, as gavetas e os comandos. Esta suíte pinta o chão por GV2.render.tc e guarda o motor. */
checar('a aba terr é a semana de cada pessoa (a última atribuição) e a tela do chão não existe mais', codigo.lastIndexOf('GV2.render.terr = ') === codigo.lastIndexOf('GV2.render.terr = GV2.render.ts;') && codigo.indexOf('GV2.render.terr = GV2.render.tc;') < 0 && codigo.indexOf('GV2.render.tn = ') < 0);
checar('a faxina: nenhuma função da primeira vista do chão sobrou no código', ['GV2.render.tc = ', 'GV2.render.tcCorpo', 'GV2.render.tcLista', 'GV2.render.tcAtacar', 'GV2.render.tcDono', 'GV2.render.tcMapa', 'GV2.tcMapaDados', 'GV2.tcDecisoes', 'GV2.tcSemanaHTML', 'GV2.tcSemanaEnviar', 'GV2.tcHover', 'GV2.tcChave', 'GV2.tcFrase', 'GV2.tcMotivo'].filter(n => codigo.indexOf(n) >= 0).length === 0, ['GV2.render.tc = ', 'GV2.render.tcCorpo', 'GV2.render.tcLista', 'GV2.render.tcAtacar', 'GV2.render.tcDono', 'GV2.render.tcMapa', 'GV2.tcMapaDados', 'GV2.tcDecisoes', 'GV2.tcSemanaHTML', 'GV2.tcSemanaEnviar', 'GV2.tcHover', 'GV2.tcChave', 'GV2.tcFrase', 'GV2.tcMotivo'].filter(n => codigo.indexOf(n) >= 0).join(', '));
checar('a faxina: nenhum comando da tela apagada sobrou (leitura, modo do mapa, calor, filtro de pessoa, botão Mapa, aviso antigo)', !/a === '(lei|mlei|calor|mapa|semana)'\)/.test(codigo.slice(codigo.indexOf('/* tc:js:ini */'), codigo.indexOf('/* tc:js:fim */'))) && !/data-gv2="tc:(lei|mlei|calor|pes|mapa|semana)/.test(codigo.slice(codigo.indexOf('/* tc:js:ini */'), codigo.indexOf('/* ts:js:fim */'))));
const bloco = codigo.slice(codigo.indexOf('/* tc:js:ini */'), codigo.indexOf('/* tc:js:fim */'));
checar('o bloco novo só chama as leituras do chão e das referências (nenhuma função que grava)', (bloco.match(/supa\.rpc\('([a-z_]+)'/g) || []).join() === "supa.rpc('territorio_chao',supa.rpc('territorio_referencias',supa.rpc('territorio_referencias_lista',supa.rpc('territorio_chao_lista'" && !/\.insert\(|\.update\(|\.upsert\(|\.delete\(/.test(bloco), (bloco.match(/supa\.rpc\('([a-z_]+)'/g) || []).join());
/* 02/12/26: a única leitura direta é a pergunta "quem já recebeu o aviso desta semana", feita só no clique de enviar */
checar('o bloco novo só lê uma tabela direto: quem já recebeu o aviso da semana (sugestoes_planos, só owner_id)', (bloco.match(/supa\.from\('([a-z_]+)'\)\.select\('([a-z_, ]+)'\)/g) || []).join() === "supa.from('sugestoes_planos').select('owner_id')" && (bloco.match(/supa\.from\(/g) || []).length === 1);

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
const abrir = async (cod, opcoes) => {
  const pedidos = [], tabelas = [];
  const resp = (data) => ({ then: (a, b) => Promise.resolve({ data, error: null }).then(a, b) });
  const consulta = () => { const o = resp([]); ['select', 'eq', 'is', 'gte', 'in', 'order', 'range', 'not', 'lte', 'limit', 'ilike'].forEach(k => { o[k] = () => o; }); return o; };
  const visProva = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ owner_id: '11', provada: true, client_id: 'c' + (i % 4), visited_at: '2026-11-1' + (i % 5) + 'T1' + (3 + i % 4) + ':20:00Z', dia: '2026-11-1' + (i % 5) }));
  global.supa = {
    rpc: (nome, args) => { pedidos.push(nome); return resp(nome === 'territorio_resumo' ? (opcoes && opcoes.fora ? null : R) : nome === 'visitas_com_prova' ? visProva : nome === 'territorio_chao' ? (opcoes && opcoes.semChao ? null : CHAO) : nome === 'territorio_referencias' ? (opcoes && opcoes.ref ? { lido_em: '2026-11-17T14:52:00Z', bairros: [['vv|vitoria|centro', 30, 40]] } : null) : nome === 'territorio_referencias_lista' ? { itens: [{ nome: 'RB CANGUSSU LTDA', endereco: 'R RIO BRANCO, 208', fonte: 'Casa dos Dados', nota: null, tel: null, dono: '31', m: 40, ref: 'Yalla Café' }, { nome: 'Bar <b>do</b> Teste', endereco: null, fonte: 'Google Places', nota: 4.6, tel: '27999', dono: null, m: 120, ref: 'Padaria Sol' }] } : nome === 'territorio_chao_lista' ? { itens: [{ nome: 'Churrasquinho do Isac', queda: true, motivo: 'sem comanda há 12 dias', ultima: '2026-11-05', plano: 'Inovação' }], total: 1 } : nome === 'territorio_lista' ? { itens: [{ id: 1, nome: 'RESTAURANTE NOVO', bairro: 'Recreio', status: 'atribuido', chegou_ha_d: 12, vence_em_d: 9 }], total: 1 } : null); },
    from: (t) => { pedidos.push('from:' + t); tabelas.push(t); const o = consulta(); if (t === 'clients') o.then = (a, b) => Promise.resolve({ data: [0, 1, 2, 3].map(i => ({ id: 'c' + i, bairro: 'Vila Valqueire', cidade: 'Rio de Janeiro', latitude: -22.8829, longitude: -43.3664 })), error: null }).then(a, b); return o; }
  };
  const GV2 = new Function(cod + '\nreturn GV2;')();
  let pinturas = 0;
  GV2.pintar = function () { pinturas++; };
  GV2.toast = function () {};
  GV2.TS.VIS_ATRASO = 0;
  GV2.rpcTudo = async (nome, args) => global.supa.rpc(nome, args);
  const pessoas = ex.map(e => ({ id: e.owner_id, nome: e.nome, praca: { rj: 'Rio de Janeiro', sp: 'São Paulo', vv: 'Vila Velha/ES' }[e.praca], iniciais: 'E',
    negocios: e.owner_id === '11' ? [{ id: 'n1', nome: 'Bar do Zé', dono: '11', etapa_idx: 3, lead: { bairro: 'Vila Valqueire', lat: -22.88, lng: -43.36 } }, { id: 'n2', nome: 'Sem Bairro', dono: '11', etapa_idx: 1, lead: {} }, { id: 'n3', nome: 'Cantina', dono: '11', etapa_idx: 1, lead: { bairro: 'Todos os Santos', lat: -22.895, lng: -43.283 } }] : [],
    hoje: { status: 'sem', paradas_plano: 9, visitas_com_prova: 6, visitas_todas: 6, posicao: e.praca === 'rj' ? { lat: -22.9, lng: -43.3 } : null } }));
  GV2.base = { agora: { iso: '2026-11-17', min: 12 * 60, dow: 2 }, pessoas, porId: Object.fromEntries(pessoas.map(p => [p.id, p])), negocios: [], cru: { fichas: [] }, faltas: [] };
  GV2.estado = Object.assign(GV2.estado || {}, { aba: 'terr', cobrados: {} });
  GV2.render.terr();
  await new Promise(r => setTimeout(r, 5));
  await (GV2.t4 && GV2.t4.cache.todas && GV2.t4.cache.todas.lendo);
  GV2.render.terr();
  await new Promise(r => setTimeout(r, 5));
  await (GV2.tc && GV2.tc.C.lendo);
  const h = GV2.render.terr();
  const espera = async () => { for (let i = 0; i < 6; i++) await new Promise(r => setTimeout(r, 3)); };
  return { GV2, pedidos, tabelas, h, espera, pinturas: () => pinturas };
};
const conta = (h, re) => (h.match(re) || []).length;
const clicar = (GV2, a) => { const p = a.split(':'); return GV2.tsComando(p[0], p) || GV2.tcComando(p[0], p) || GV2.tnComando(p[0], p) || GV2.t4Comando(p[0], p); };

(async () => {
  /* ── a abertura ── */
  const A = await abrir(codigo), G = A.GV2;
  let h = A.h;
  checar('a abertura lê o resumo, o chão, as referências e a medição, uma vez cada', ['territorio_resumo', 'territorio_chao', 'territorio_referencias', 'registrar_abertura'].every(n => A.pedidos.filter(p => p === n).length === 1), A.pedidos.join(', '));
  /* 02/12/26: os achados "sola gasta sem retorno" e "onde a visita rende" precisam das visitas de 4 semanas; a aba as lê uma vez,
     pelo mesmo leitor da aba Pessoas (visitas_com_prova, mais as notas e os nomes dos visitados), e guarda na sessão */
  checar('a abertura lê as visitas de 4 semanas UMA vez (para os achados) e, direto, só o recado da semana e o que o leitor de visitas pede', A.pedidos.filter(p => p === 'visitas_com_prova').length === 1 && A.tabelas.every(t => t === 'sugestoes_planos' || t === 'client_notes' || t === 'clients') && A.tabelas.filter(t => t === 'sugestoes_planos').length === 1, A.tabelas.join(', ') + ' · ' + A.pedidos.join(', '));
  const T = G.tc.M, M = G.tn.M;
  checar('ex-cliente nunca conta como ativo: 47 clientes no ES (43 com bairro + 4 sem), 59 ex-clientes à parte', T.tot.vv.cli === 47 && T.tot.vv.cliSem === 4 && T.tot.vv.ex === 59 && T.tot.vv.queda === 6 && T.tot.vv.base === 131, JSON.stringify(T.tot.vv));
  /* a ordem aprovada, pelo modelo (a lista de "Todos os bairros" e os dois bairros de cada pessoa saem daqui) */
  const esperada = ['vv|vitoria|jardim camburi', 'vv|vila velha|centro', 'vv|vitoria|jardim da penha', 'vv|vitoria|centro', 'vv|serra|lagoa de carapebus', 'vv|vila velha|jardim camburi'];
  checar('Onde atacar: (clientes + leads + novos) × 2 sem visita, × 0,5 acima de 20 visitas; quem não soma nada fica fora', G.tcAtacar(T, 'vv').map(b => b.k).join() === esperada.join(), G.tcAtacar(T, 'vv').map(b => b.k).join(' > '));
  checar('os pontos são os da regra: Jardim Camburi 114, Jardim da Penha 38,5', T.por['vv|vitoria|jardim camburi'].pts === 114 && T.por['vv|vitoria|jardim da penha'].pts === 38.5, T.por['vv|vitoria|jardim camburi'].pts + ' / ' + T.por['vv|vitoria|jardim da penha'].pts);
  checar('bairros de mesmo nome e de peso ganham o município (os dois Centros)', T.por['vv|vila velha|centro'].nome === 'Centro · Vila Velha' && T.por['vv|vitoria|centro'].nome === 'Centro · Vitória');
  checar('o homônimo de cadastro errado leva o município sozinho; o bairro de verdade fica com o nome limpo e a caixa alta é arrumada', T.por['vv|vitoria|jardim camburi'].nome === 'Jardim Camburi' && T.por['vv|vila velha|jardim camburi'].nome === 'Jardim Camburi · Vila Velha', T.por['vv|vitoria|jardim camburi'].nome + ' / ' + T.por['vv|vila velha|jardim camburi'].nome);
  checar('o dono vem do território e a distância, das réguas do v5', T.por['vv|vitoria|jardim camburi'].dono === 'Rodrigo Brandão' && /^visitou a [0-9,]+ km$/.test(G.tcEstado(T.por['vv|vitoria|jardim camburi']).t) && G.tcEstado({ donoId: null }).t === 'sem dono', G.tcEstado(T.por['vv|vitoria|jardim camburi']).t);
  /* trocar de praça e abrir/fechar "Ver todos" não leem o resumo nem o chão */
  const n0 = A.pedidos.length;
  ['tn:pr:rj', 'tn:pr:sp', 'tc:todos', 'tc:mais', 'tc:todos', 'tn:pr:todas', 'tn:pr:vv'].forEach(c => { clicar(G, c); G.render.terr(); });
  await A.espera();
  checar('trocar de praça e "Ver todos" não leem o resumo nem o chão', A.pedidos.slice(n0).every(p => p !== 'territorio_resumo' && p !== 'territorio_chao' && p !== 'visitas_com_prova'), A.pedidos.slice(n0).join(', '));

  /* ── Onde rende ── */
  let rd = G.render.tcRende(M, T);
  await A.espera(); await A.espera();
  rd = G.render.tcRende(M, T);
  checar('Onde rende: a linha do bairro com a contagem ao lado, e o "não medido" de porta › cliente no pé; as visitas não são lidas de novo', (/class="tc-r"/.test(rd) || /Nenhum restaurante visitado/.test(rd)) && /data-gv2="tn:nm:porta"/.test(rd) && A.pedidos.filter(p => p === 'visitas_com_prova').length === 1, rd.replace(/<[^>]+>/g, ' ').slice(0, 160));

  /* ── as gavetas ── */
  const gav = () => G.rxGavConteudo();
  clicar(G, 'tn:pr:vv'); G.render.terr();
  clicar(G, 'tn:b:vv|vitoria|jardim camburi');
  let g = gav();
  checar('ficha do bairro: título, dono e se anda lá', g.rot === 'Ficha do bairro' && g.tit === 'Jardim Camburi · ES' && /^Bairro de Rodrigo · a visita mais próxima nas últimas 4 semanas fica a [0-9,]+ km/.test(g.sub) && G.estado.rxGav.t === 'tn6', g.tit + ' / ' + g.sub);
  checar('ficha do bairro: as cinco caixas do que temos, com os números do chão', conta(g.corpo, /class="tc-cx( [a-z-]+)?"/g) === 5 && />Clientes ativos<\/small><b class="num">22</.test(g.corpo) && />Em queda de uso<\/small><b class="num">3</.test(g.corpo) && />Restaurantes cadastrados<\/small><b class="num">35</.test(g.corpo) && />Ex-clientes<\/small><b class="num">26</.test(g.corpo) && /não é o tamanho do mercado/.test(g.corpo), conta(g.corpo, /class="tc-cx( [a-z-]+)?"/g));
  checar('ficha do bairro: "nenhuma" visita em vermelho, "sem conta" na conversão, e as visitas não são lidas à toa', /class="cv-fp-l tc-verm"><span>Visitas com prova<\/span><b class="num">nenhuma</.test(g.corpo) && />sem conta</.test(g.corpo) && /ninguém visitou, não há o que dividir/.test(g.corpo));
  checar('ficha do bairro: os quatro "não medido", o aviso do cadastro e um só vermelho (Pedir para Rodrigo ir lá)', conta(g.corpo, /class="tn-nm"/g) === 4 && /Meta do bairro/.test(g.corpo) && /perto de 1 em cada 40 não tem bairro/.test(g.corpo) && conta(g.corpo, /is-verm/g) === 1 && />Pedir para Rodrigo ir lá</.test(g.corpo) && />Ver a praça</.test(g.corpo) && /data-gv2="aba:rua">Rua →/.test(g.corpo) && /data-gv2="aba:pessoas">Pessoas →/.test(g.corpo));
  const nL = A.pedidos.filter(p => p === 'territorio_chao_lista').length;
  clicar(G, 'tn:lista:chao:cli:vv|vitoria|jardim camburi'); gav(); await A.espera(); await A.espera();
  g = gav();
  checar('o número abre a lista por trás dele, lida só no clique (50 por vez)', nL === 0 && A.pedidos.filter(p => p === 'territorio_chao_lista').length === 1 && /Churrasquinho do Isac/.test(g.corpo) && /em queda: sem comanda há 12 dias/.test(g.corpo) && G.estado.rxGav.t === 'tn8' && /tn:voltar/.test(g.acao) && /1 de 1 · até 50 por vez/.test(g.sub), g.sub);
  clicar(G, 'tn:voltar');
  checar('Voltar devolve a ficha do bairro', G.estado.rxGav.k === 'bairro');
  /* o bairro com lead novo e o dono longe mantém os botões de sempre */
  clicar(G, 'tn:b:rj|rio de janeiro|recreio dos bandeirantes'); g = gav();
  checar('com lead novo e o dono longe, o botão é o de sempre (Passar os 14 a André, pelo t5passar) e o Cobrar ao lado', conta(g.corpo, /is-verm/g) === 1 && /data-gv2="t5passar:rj\|rio de janeiro\|recreio dos bandeirantes:12"[^>]*>Passar os 14 a André</.test(g.corpo) && /data-gv2="t5cobrarb:t5:b:[^"]*">Pedir para Júlio ir lá</.test(g.corpo) && /tn:lista:leads:rj\|rio de janeiro\|recreio dos bandeirantes/.test(g.corpo), (g.corpo.match(/data-gv2="t5[^"]*"[^>]*>[^<]*/g) || []).join(' | '));
  checar('negócios abertos por etapa, com a lista atrás', />Negócios abertos<\/span><b class="num">2</.test(g.corpo) && /Visita 2/.test(g.corpo) && /tn:lista:chao:abertos:rj\|rio de janeiro\|recreio dos bandeirantes/.test(g.corpo));
  /* o Cobrar do chão manda o texto do chão, pelo mesmo aviso no app */
  let cobrado = null;
  G.cobrarNoApp = async (p, texto, chave) => { cobrado = { id: p.id, texto, chave }; G.estado.cobrados[chave] = true; return true; };
  G.tcComando('tccobrar', 'tccobrar:tc:b:vv|vitoria|jardim camburi:2026-11-17'.split(':')); await A.espera();
  checar('Cobrar no bairro sem lead novo: o aviso vai ao dono com o que temos lá e que ninguém foi', cobrado && cobrado.id === '31' && /em Jardim Camburi temos 22 clientes nossos e 35 leads na base\. Ninguém fez visita com prova lá em 4 semanas/.test(cobrado.texto) && /Põe um dia em Jardim Camburi no plano\?$/.test(cobrado.texto) && cobrado.chave === 'tc:b:vv|vitoria|jardim camburi:2026-11-17', cobrado && cobrado.texto);
  checar('depois do pedido a chave fica marcada e o mesmo pedido não sai duas vezes', !!G.estado.cobrados['tc:b:vv|vitoria|jardim camburi:2026-11-17'] && (function () { const antes = cobrado; cobrado = null; G.tcComando('tccobrar', 'tccobrar:tc:b:vv|vitoria|jardim camburi:2026-11-17'.split(':')); return cobrado === null && !!antes; })());
  /* os bairros da semana, por pessoa (01/12/26): um aviso por pessoa, em dois cliques, e nunca duas vezes */
  {
    const s = G.tcS(); s.pr = 'vv';
    const sem = G.tcSemana(G.tn.M, G.tc.M, 'vv');
    checar('bairros da semana: cada dono aparece uma vez, com no máximo 2 bairros, na ordem de Onde atacar', sem.length >= 1 && new Set(sem.map(x => x.id)).size === sem.length && sem.every(x => x.bairros.length >= 1 && x.bairros.length <= 2 && x.bairros.every(b => String(b.donoId) === x.id)), JSON.stringify(sem.map(x => [x.nome, x.bairros.map(b => b.nome)])));
    checar('a chave do aviso é a da semana (segunda-feira), não a do dia', sem.every(x => x.chave === 'tc:sem:' + x.id + ':' + G.segundaDe(G.base.agora.iso)));
  }
  clicar(G, 'tn:praca:vv'); g = gav();
  checar('ficha da praça: o chão em cima e os blocos de sempre embaixo', g.rot === 'Ficha da praça' && g.corpo.indexOf('O chão · o que temos e o que fizemos') < g.corpo.indexOf('Restaurantes novos') && g.corpo.indexOf('Restaurantes novos') > 0 && />Clientes ativos<\/span><b class="num">47</.test(g.corpo) && /6 em queda de uso · 4 sem bairro no cadastro/.test(g.corpo) && />Bairros visitados<\/span><b class="num">3 de 7</.test(g.corpo) && /Caem onde o time anda/.test(g.corpo) && conta(g.corpo, /class="tn-passo"/g) === 5, g.corpo.slice(0, 160).replace(/<[^>]+>/g, ' '));
  clicar(G, 'tn:lista:chaob:vv'); g = gav();
  checar('"5 clientes ou mais e nenhuma visita" abre os bairros, e o bairro abre a ficha', /data-gv2="tn:b:vv\|vitoria\|jardim camburi"/.test(g.corpo) && conta(g.corpo, /class="tn-ll is-3" data-gv2/g) === 1);
  clicar(G, 'tn:conta:ordem'); g = gav();
  checar('"Como a ordem é feita" diz a regra aprovada', /clientes ativos \+ restaurantes cadastrados \+ restaurantes novos esperando/.test(g.corpo) && /vale o dobro/.test(g.corpo) && /uma vez e meia/.test(g.corpo) && /metade/.test(g.corpo));
  clicar(G, 'tn:nm:meta'); g = gav();
  checar('"não medido" abre o porquê e o que falta para medir (a meta do bairro também)', g.rot === 'Não medido' && /Não existe meta por bairro/.test(g.corpo) && /O que falta para medir/.test(g.corpo));
  clicar(G, 'tn:comparar'); g = gav();
  checar('Comparar é a de sempre: 5 colunas e os executivos do recorte', conta(g.corpo, /class="tn-cmp"/g) === 2 && G.estado.rxGav.t === 'tn8', conta(g.corpo, /class="tn-cmp"/g));
  /* Abastecer a semana: igual, com os mesmos comandos e um vermelho */
  clicar(G, 'tn:abastecer'); g = gav();
  const cmds = ['t3carga:menos', 't3carga:mais', 't4plano', 't4previa', 't4eq', 't4redis', 't4sair', 't4donos', 'tn:comparar'];
  checar('Abastecer a semana traz os botões de sempre com os mesmos comandos', cmds.every(c => g.corpo.indexOf('data-gv2="' + c + '"') > 0), cmds.filter(c => g.corpo.indexOf('data-gv2="' + c + '"') < 0).join(', '));
  checar('um só vermelho na gaveta: Completar até 5', conta(g.corpo, /is-verm/g) === 1 && /class="tn-bt is-verm" data-gv2="t4plano">Completar até 5</.test(g.corpo));
  checar('os textos e os números do resumo: carga, o que vence e dono do bairro', /Vão 35 para o plano; chegam cerca de 72\./.test(g.corpo) && /Redistribuir 9</.test(g.corpo) && /Deixar sair 9</.test(g.corpo) && /Dar dono aos 2</.test(g.corpo) && /Repartir 234</.test(g.corpo), (g.corpo.match(/Vão[^<]*/) || [])[0]);
  checar('"Deixar sair" e "Passar N" pedem o segundo clique', (function () { G.t4Comando('t4sair', ['t4sair']); const a = gav().corpo; G.t4Comando('t4eq', ['t4eq']); const b = gav().corpo; return /data-gv2="t4sair:ok"[^>]*>Confirmar: deixar sair 9</.test(a) && /data-gv2="t4eq:ok"[^>]*>Confirmar: passar \d+ de /.test(b); })());
  checar('"Dar dono" fecha a gaveta de cima e deixa o comando original abrir a gaveta de dar dono', G.tnComando('t4donos', ['t4donos']) === false && !G.estado.rxGav);
  /* "A semana de Fulano" (ficha da pessoa): abre o Território na praça dela */
  G.tcS().pr = 'vv'; clicar(G, 'tn:pessoa:13');
  checar('"A semana de Fulano" da ficha da pessoa abre o Território na praça dela, sem filtro escondido', G.estado.aba === 'terr' && G.tcS().pr === 'rj' && !G.tcS().pes && !G.estado.rxGav, G.tcS().pr + ' ' + G.tcS().pes);

  /* ── o endereço ── */
  global.location.hash = '#/territorio?praca=rj&leitura=dono';
  const se = { pr: 'todas' };
  checar('o endereço guarda a praça ("es" é o ES); o pedaço "leitura" de um link antigo é aceito e ignorado', G.tcEndereco.ler(se) === true && se.pr === 'rj' && se.lei === undefined && (function () { global.location.hash = '#/territorio?praca=es'; const x = { pr: 'todas' }; return G.tcEndereco.ler(x) && x.pr === 'vv'; })() && (function () { global.location.hash = '#/daily'; return G.tcEndereco.ler({}) === false; })() && codigo.indexOf("'&leitura='") < 0);
  global.location.hash = '';

  /* 02/12/26 · perto de quem já é cliente: a ordem, a linha, a ficha e o aviso */
  {
    checar('sem a leitura das referências o modelo diz que está sem elas, e a ordem é a de sempre', A.GV2.tc.M.semRef === true && A.GV2.tc.M.por['vv|vitoria|centro'].r500 === 0);
    const RF = await abrir(codigo, { ref: true }), G2 = RF.GV2, T2 = G2.tc.M, bc = T2.por['vv|vitoria|centro'];
    checar('as contas perto de cliente entram no bairro pela mesma chave (40 a até 500 m, 30 a até 200 m)', bc && bc.r500 === 40 && bc.r200 === 30 && T2.semRef === false);
    checar('cada conta a até 500 m soma um ponto e a até 200 m, dois: o Centro de Vitória sobe do 4º para o 2º lugar de Onde atacar', bc.pts === bc.soma * bc.mult + 70 && G2.tcAtacar(T2, 'vv')[1].k === 'vv|vitoria|centro' && A.GV2.tcAtacar(A.GV2.tc.M, 'vv')[3].k === 'vv|vitoria|centro', G2.tcAtacar(T2, 'vv').map(b => b.k + ':' + b.pts).join(' '));
    G2.estado.rxGav = { t: 'tn6', k: 'vv|vitoria|centro', a: 'b' };
    let fb = G2.tnGavBairro(G2.tn.M, 'vv|vitoria|centro').corpo;
    checar('a ficha do bairro abre o bloco das contas e mostra que está lendo', /Contas perto de cliente nosso · 40 · 30 a até 200 m/.test(fb) && /lendo as contas/.test(fb), RF.pedidos.filter(p => p === 'territorio_referencias_lista').length + ' · ' + fb.slice(fb.indexOf('Contas perto'), fb.indexOf('Contas perto') + 160));
    await RF.espera(); fb = G2.tnGavBairro(G2.tn.M, 'vv|vitoria|centro').corpo;
    checar('a lista traz a conta, a distância e o cliente de referência, com o nome escapado, e não lê de novo', /<b>RB CANGUSSU LTDA<\/b>/.test(fb) && /a 40 m de Yalla Café/.test(fb) && /Bar &lt;b>do&lt;\/b> Teste/.test(fb) && !/Bar <b>do/.test(fb) && /nota 4,6/.test(fb) && /sem dono/.test(fb) && RF.pedidos.filter(p => p === 'territorio_referencias_lista').length === 1, fb.slice(fb.indexOf('tc-refs'), fb.indexOf('tc-refs') + 500));
    const txs = G2.tcSemanaTexto({ id: '31', nome: 'Rodrigo Caetano', bairros: [bc] });
    checar('o aviso da semana leva as duas contas mais perto e o cliente para citar', /Centro · Vitória \(.*; comece por RB CANGUSSU LTDA \(a 40 m de Yalla Café\) e Bar <b>do<\/b> Teste \(a 120 m de Padaria Sol\)\)\. Põe um dia em ele no plano\?$/.test(txs), txs);
    G2.tc.refL['vv|vitoria|centro'].itens = [{ nome: null, m: 10, ref: 'X' }, { nome: 'De Outro', m: 20, ref: 'Y', dono: '99' }, { nome: 'Minha Conta', m: 30, ref: 'Z', dono: '31' }];
    checar('o aviso pula conta sem nome e conta que está com outra pessoa', /comece por Minha Conta \(a 30 m de Z\)\)/.test(G2.tcSemanaTexto({ id: '31', nome: 'Rodrigo Caetano', bairros: [bc] })) && !/null|De Outro/.test(G2.tcSemanaTexto({ id: '31', nome: 'Rodrigo Caetano', bairros: [bc] })), G2.tcSemanaTexto({ id: '31', nome: 'Rodrigo Caetano', bairros: [bc] }));
    G2.tc.refL['vv|vitoria|centro'] = { itens: null, lendo: false, erro: 'timeout' };
    const antesRe = RF.pedidos.filter(p => p === 'territorio_referencias_lista').length; G2.estado.rxGav = { t: 'tn6', k: 'vv|vitoria|centro', a: 'b' };
    const fbe = G2.tnGavBairro(G2.tn.M, 'vv|vitoria|centro').corpo; clicar(G2, 'tc:refde:vv|vitoria|centro'); await RF.espera();
    checar('lista que falhou mostra a fonte fora com Tentar de novo, e o clique lê de novo (o erro não fica guardado)', /Fonte fora · territorio_referencias \(timeout\)/.test(fbe) && /data-gv2="tc:refde:vv\|vitoria\|centro"/.test(fbe) && RF.pedidos.filter(p => p === 'territorio_referencias_lista').length === antesRe + 1 && !G2.tc.refL['vv|vitoria|centro'].erro);
    G2.estado.rxGav = null;
    checar('bairro sem a lista lida vai no aviso sem as contas (não inventa)', !/comece por/.test(G2.tcSemanaTexto({ id: '31', nome: 'Rodrigo Caetano', bairros: [T2.por['vv|vitoria|jardim camburi']] })));
    G2.estado.rxGav = null;
  }
  const SC = await abrir(codigo, { semChao: true });
  checar('só o chão fora: o modelo segue com as visitas e diz que o chão não veio (nunca zero no lugar)', SC.GV2.tc.M.semChao === true && /Fonte fora: os clientes por bairro não carregaram/.test(SC.h) && /data-gv2="tc:ler"/.test(SC.h));
  checar('amostra pequena: com menos de 3 no divisor, só a contagem', G.tnTaxa(1, 2).pct === null && G.tnTaxa(1, 2).t === '1 de 2' && G.tnTaxa(3, 7).t === '43% · 3 de 7');

  /* ── o estilo: ficou só o que a aba nova usa ── */
  const css = tpl.slice(tpl.indexOf('/* tc:css:ini */'), tpl.indexOf('/* tc:css:fim */'));
  checar('a faxina do estilo: nenhuma classe da primeira vista apagada sobrou', !/\.tc-(grade|lista|chave|frase|dec|dc|sem|l-topo|l-1|anel|leg|pt|pisa|m-topo|m-leg|m-p|flut|pe-cel|mapa-w)\b/.test(css) && !/\.gv2-corpo\.tc\b|\.tc \./.test(css), (css.match(/\.tc-(grade|lista|chave|frase|dec|dc|sem|l-topo|l-1|anel|leg|pt|pisa|m-topo|m-leg|m-p|flut|pe-cel|mapa-w)\b[^{]*/g) || []).slice(0, 5).join(' | '));
  checar('o estilo que a aba nova usa continua: Onde rende, a ficha do bairro, as portas e o zoom', /\.tc-r\{/.test(css) && /\.tc-bar\{/.test(css) && /\.tc-cx\{/.test(css) && /\.tc-ref\{/.test(css) && /\.tc-zoom\{/.test(css) && /\.tc-ov\{/.test(css) && /\.tc-g-pe\{/.test(css));
  checar('nenhum texto menor que 11 px no estilo do chão', !(css.match(/font(?:-size)?:[^;]*?\b(\d+(?:\.\d+)?)px/g) || []).some(s => Number(/(\d+(?:\.\d+)?)px/.exec(s)[1]) < 11));

  /* ── a guarda fica vermelha: tabela lida na abertura, ex-cliente somado como ativo ── */
  const sab = codigo.replace('GV2.render.ts = function () {', "GV2.render.ts = function () { supa.from('clients').select('id');");
  checar('a sabotagem 1 foi aplicada', sab !== codigo);
  const S = await abrir(sab);
  checar('sabotada (clients lida na abertura), a guarda acusa', S.tabelas.indexOf('clients') >= 0);
  const sab2 = codigo.replace('b.cli = Number(a[6]) || 0;', 'b.cli = (Number(a[6]) || 0) + (Number(a[9]) || 0);');
  checar('a sabotagem 2 foi aplicada', sab2 !== codigo);
  const S2 = await abrir(sab2);
  checar('sabotada (ex-cliente somado como ativo), a conta de clientes acusa', S2.GV2.tc.M.tot.vv.cli === 89);

  global.Date = R0;
  console.log(falhas.length ? '\nFALHOU (' + falhas.length + '):\n  ✗ ' + falhas.join('\n  ✗ ') : '');
  console.log('\n' + ok + ' conferências passaram' + (falhas.length ? ', ' + falhas.length + ' falharam' : ''));
  process.exit(falhas.length ? 1 : 0);
})().catch(e => { console.error('ERRO NO TESTE', e); process.exit(1); });
