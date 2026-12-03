/* Meu funil · auditoria de 03/12/26.
   Cada conferência aqui nasceu de um defeito achado na revisão do quadro do executivo:
   a fila de gravação por negócio, a fila sem sinal, os avisos que faltavam e o aviso em texto.
   As funções são as do template, extraídas pelo nome. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const T = fs.readFileSync(path.join(__dirname, '..', 'template', 'cockpit.template.html'), 'utf8').replace(/\r\n/g, '\n');

function funcao(nome) {
  const m = new RegExp('\\n(async )?function ' + nome + '\\(').exec(T);
  if (!m) throw new Error('não achei a função ' + nome);
  const ini = m.index + 1;
  let i = T.indexOf('{', T.indexOf(')', ini)), n = 0;
  for (; i < T.length; i++) {
    if (T[i] === '{') n++;
    else if (T[i] === '}') { n--; if (!n) break; }
  }
  return T.slice(ini, i + 1);
}
let ok = 0; const falhas = [];
function checar(nome, cond, extra) { if (cond) ok++; else falhas.push(nome + (extra ? ' · ' + extra : '')); }
const espera = ms => new Promise(z => setTimeout(z, ms));
const A = '1395880469', B = '1396005401', C = '1395880470';

(async function () {
  /* ── 1 · a fila de gravação por negócio ── */
  {
    const pre = `
      const STAGE_LABELS = { '${A}': 'Prospecção', '${B}': 'Visita', '${C}': 'Decisor' };
      const ORDEM_ETAPAS_FUNIL = ['${A}', '${B}', '${C}'];
      const FN_GRAVANDO = new Set(), FN3_RECEM = new Set(), FN3_SESSAO = [], FN_FILA = new Map();
      var DATA; const toasts = []; function mostrarToast(m, t) { toasts.push([m, t]); }
      function repintarOndeONegocioAparece() {}
      var respostas = []; const chamadas = [];
      async function gravarPassagemDeEtapa(opts) {
        const r = respostas.shift(); await new Promise(z => setTimeout(z, r.ms || 5));
        chamadas.push({ para: opts.para, esperada: opts.etapaEsperada });
        if (!r.ok) return r;
        opts.lead.stageId = opts.para; opts.lead.dias = 0; aplicarEtapaNoDataLocal(opts.lead.id, opts.para, opts.propriedades || {});
        return r;
      }`;
    const ctx = { setTimeout, console, Promise };
    vm.createContext(ctx);
    vm.runInContext(pre + '\n' + ['etapaLocalDoNegocio', 'passagemNaVez', 'gravarPassagemOtimista', 'aplicarEtapaNoDataLocal'].map(funcao).join('\n')
      + '\nthis.api = { FN_FILA, FN_GRAVANDO, toasts, chamadas, gravarPassagemOtimista, etapaLocalDoNegocio, set(d, r) { DATA = d; respostas = r; } };', ctx);
    const P = ctx.api;
    const cenario = async function (resps, movimentos) {
      P.set({ funilLeads: { [A]: [{ id: '1', name: 'X', stageId: A, dias: 8, ownerId: '9' }] }, reps: [] }, resps.slice());
      P.chamadas.length = 0; P.toasts.length = 0; P.FN_FILA.clear(); P.FN_GRAVANDO.clear();
      const ps = [];
      for (const para of movimentos) {
        const lead = { id: '1', name: 'X', stageId: P.etapaLocalDoNegocio('1'), dias: 8, ownerId: '9' };
        ps.push(P.gravarPassagemOtimista({ lead, para, propriedades: {}, etapaEsperada: lead.stageId, redesenhar() {} }));
        await espera(1);
      }
      const rs = await Promise.all(ps);
      return { local: P.etapaLocalDoNegocio('1'), rs, toasts: P.toasts.slice(), chamadas: P.chamadas.slice() };
    };
    let x = await cenario([{ ok: true }, { ok: true }], [B, C]);
    checar('dois gestos seguidos gravam em ordem e o cartão termina no segundo', x.local === C && x.chamadas.length === 2 && x.chamadas[1].esperada === B, JSON.stringify(x.chamadas));
    x = await cenario([{ ok: false, erro: 'A etapa de destino exige: x', ms: 25 }], [B, A]);
    checar('ida RECUSADA com a volta na fila: o cartão fica em Prospecção, onde o HubSpot está', x.local === A, 'ficou em ' + x.local);
    x = await cenario([{ ok: false, erro: 'não consegui confirmar a gravação', ms: 25 }], [B, C]);
    checar('ida "não consegui confirmar" com outro gesto na fila: o cartão fica onde a ida deixou (Visita)', x.local === B && x.chamadas.length === 1, 'ficou em ' + x.local);
    x = await cenario([{ ok: false, erro: 'recusou', ms: 25 }], [B, C]);
    checar('ida recusada e avanço na fila: volta a Prospecção e o segundo não é tentado', x.local === A && x.chamadas.length === 1 && x.rs[1].naFila === true, 'ficou em ' + x.local);
    x = await cenario([{ ok: false, erro: 'c', conflito: { etapa: B, por: 'Fulano de Tal' } }], [B]);
    checar('o HubSpot já estava na etapa pedida: avisa que já está lá, sem dizer que alguém moveu', x.local === B && x.toasts.length === 1 && /já está em Visita/.test(x.toasts[0][0]) && x.toasts[0][1] === 'sucesso', JSON.stringify(x.toasts));
    x = await cenario([{ ok: false, erro: 'c', conflito: { etapa: C, por: 'Fulano de Tal' } }], [B]);
    checar('conflito de verdade: o cartão vai para onde o negócio está e o aviso diz quem moveu', x.local === C && /Fulano já moveu/.test(x.toasts[0][0]), JSON.stringify(x.toasts));
  }

  /* ── 2 · a fila sem sinal tenta de novo quando a rede volta pela metade ── */
  {
    const pre = `
      const KB7 = { itens: {} }; const STAGE_LABELS = {};
      const mem = {}; const localStorage = { getItem(k) { return mem[k] || null; }, setItem(k, v) { mem[k] = v; } };
      const sessaoAtual = { ownerId: '9' };
      function kb7SemSinal() { return false; }
      function kb7Redesenhar() {} function mostrarToast() {}
      const lead = { id: '1', name: 'X', stageId: '${B}' };
      function buscarLeadFunilPorId() { return lead; }
      function aplicarEtapaNoDataLocal(id, et) { movidos.push(et); }
      const movidos = [], gravados = []; var respostas = [];
      async function kb7Gravar(l, de, para) { gravados.push({ estava: l.stageId, de, para }); const r = respostas.shift(); if (r.ok) l.stageId = para; return r; }
      const agendados = []; function setTimeout(f, ms) { agendados.push(ms); }`;
    const ctx = { console, Promise };
    vm.createContext(ctx);
    vm.runInContext(pre + '\n' + ['kb7ChaveFila', 'kb7LerFila', 'kb7SalvarFila', 'kb7Enfileirar', 'kb7SubirFila'].map(funcao).join('\n')
      + '\nthis.api = { lead, gravados, movidos, agendados, kb7LerFila, kb7Enfileirar, kb7SubirFila, resp(r) { respostas = r; } };', ctx);
    const Q = ctx.api;
    /* o cartão está na etapa nova (a tela já o pôs lá) e o item na fila ainda não é incerto: não regrava */
    Q.kb7Enfileirar({ id: '1', nome: 'X', de: A, para: B, props: {}, extra: {} });
    Q.resp([]);
    await Q.kb7SubirFila();
    checar('item comum com o cartão já na etapa pedida não é regravado', Q.gravados.length === 0 && Q.kb7LerFila().length === 0);
    /* a subida que "não soube dizer" volta para a fila */
    Q.lead.stageId = A;
    Q.kb7Enfileirar({ id: '1', nome: 'X', de: A, para: B, props: {}, extra: {} });
    Q.resp([{ ok: false, naoSei: true, erro: 'não consegui confirmar' }]);
    await Q.kb7SubirFila();
    const f1 = Q.kb7LerFila();
    checar('"não consegui confirmar" na subida da fila: o item volta para a fila, marcado como incerto', f1.length === 1 && f1[0].incerto === true && f1[0].tentativas === 1 && Q.agendados.length === 1, JSON.stringify(f1));
    /* nova tentativa: o motor deixou o cartão na etapa nova; ele volta à de saída antes de regravar */
    Q.lead.stageId = B;
    Q.resp([{ ok: true }]);
    await Q.kb7SubirFila();
    checar('a nova tentativa regrava mesmo com o cartão na etapa nova, partindo da etapa de saída', Q.gravados.length === 2 && Q.gravados[1].estava === A && Q.movidos.indexOf(A) >= 0 && Q.kb7LerFila().length === 0, JSON.stringify(Q.gravados));
    /* e desiste na terceira */
    Q.lead.stageId = A;
    Q.kb7Enfileirar({ id: '1', nome: 'X', de: A, para: B, props: {}, extra: {}, incerto: true, tentativas: 3 });
    Q.resp([{ ok: false, naoSei: true }]);
    await Q.kb7SubirFila();
    checar('depois de três tentativas incertas a fila não insiste', Q.kb7LerFila().length === 0);
  }

  /* ── 3 · o que a etapa gravou mas o resto não ── */
  {
    const ctx = {}; vm.createContext(ctx);
    vm.runInContext(funcao('kb7AvisoDoQueFaltou') + '\nthis.f = kb7AvisoDoQueFaltou;', ctx);
    const f = ctx.f, lead = { name: 'Bar X' };
    const a = f({ ok: true, passoOk: false, erroPasso: 'prazo' }, lead, { passoAcao: 'Retomar', passoData: '2026-12-17' });
    checar('etapa gravou e o retorno não: avisa como erro, com o motivo', a && a[1] === 'erro' && /retorno NÃO foi marcado \(prazo\)/.test(a[0]), JSON.stringify(a));
    const b = f({ ok: true, passoOk: true, notaOk: false }, lead, { nota: 'Voltou de X' });
    checar('etapa gravou e a nota não: avisa', b && b[1] === 'atencao', JSON.stringify(b));
    checar('tudo gravado, ou a etapa recusada: sem aviso a mais', f({ ok: true, passoOk: true, notaOk: true }, lead, { passoAcao: 'x', passoData: 'y', nota: 'z' }) === null && f({ ok: false }, lead, { passoAcao: 'x', passoData: 'y' }) === null);
  }

  /* ── 4 · dias sem toque contam dia de calendário de Brasília ── */
  {
    const ctx = { Intl, Date, Math, Number }; vm.createContext(ctx);
    vm.runInContext(funcao('dataBRT') + '\n' + funcao('v5DiasSemToque') + '\nthis.f = v5DiasSemToque; this.d = dataBRT;', ctx);
    const h20 = new Date(Date.now() - 20 * 3600000);
    const esperado = ctx.d(new Date()) === ctx.d(h20) ? 0 : 1;
    checar('toque de 20 horas atrás conta 1 dia se foi ontem em Brasília (e 0 se foi hoje)', ctx.f({ ultimaInteracao: h20.toISOString() }) === esperado, 'deu ' + ctx.f({ ultimaInteracao: h20.toISOString() }) + ', esperado ' + esperado);
    checar('toque de 8 dias atrás conta 8', ctx.f({ ultimaInteracao: new Date(Date.now() - 8 * 86400000).toISOString() }) === 8);
    checar('sem data de toque: não medido', ctx.f({}) === null);
  }

  /* ── 5 · gravação em curso segura o fechamento da aba ── */
  {
    const ctx = {}; vm.createContext(ctx);
    vm.runInContext('const FN_FILA = new Map(), FN_GRAVANDO = new Set();\n' + funcao('kb7TemGravacaoEmCurso') + '\nthis.api = { FN_FILA, FN_GRAVANDO, f: kb7TemGravacaoEmCurso };', ctx);
    const a0 = ctx.api.f(); ctx.api.FN_GRAVANDO.add('1'); const a1 = ctx.api.f(); ctx.api.FN_GRAVANDO.clear(); ctx.api.FN_FILA.set('1', 1); const a2 = ctx.api.f();
    checar('há gravação em curso quando um negócio está gravando ou na fila', a0 === false && a1 === true && a2 === true);
    checar('e o beforeunload pergunta antes de sair', /addEventListener\('beforeunload', function \(ev\) \{ if \(kb7TemGravacaoEmCurso\(\)\)/.test(T));
  }

  /* ── 6 · o que só dá para conferir no texto do código ── */
  {
    const toast = funcao('mostrarToast');
    checar('o aviso recebe a mensagem como texto, não como marcação', /textContent = String\(mensagem/.test(toast) && !/\+ mensagem \+/.test(toast));
    const max = /const KB7_ANEXO_MAX = (\d+) \* 1024 \* 1024/.exec(T);
    checar('o anexo do cardápio cabe no corpo que a função aceita (base64 de 3 MB < 4,5 MB)', max && Number(max[1]) * 4 / 3 < 4.5, max && max[1]);
    checar('e o 413 tem mensagem própria', /resp\.status === 413 \? 'O arquivo anexado é grande demais/.test(T));
    const col = funcao('kb7Coluna');
    checar('com a pílula ligada, os cartões acesos sobem antes do corte de 10', /acesos \? \(acesos\.has\(String\(b\.lead\.id\)\)/.test(col) && col.indexOf('acesos.has(String(b.lead.id))') < col.indexOf('slice(0, KB7_POR_COLUNA)'));
    checar('clique duplo na seta não avança o cartão vizinho', /if \(Date\.now\(\) - \(KB7\.ultimoAvanco \|\| 0\) < 700\) return;/.test(T));
    checar('chip marcado usa o par invertido do tema (legível no escuro)', /\.kb7-chip\[aria-pressed="true"\]\{background:var\(--inv\);border-color:var\(--inv\);color:var\(--inv-fg\);\}/.test(T));
    checar('data de volta no passado não libera o botão', /c\.tipo !== 'volta' \|\| !kb7Preenchido\(valores\[i\]\) \|\| String\(valores\[i\]\) >= kb7DataDaqui\(1\)/.test(T));
    checar('a janela só fecha pelo véu quando o clique começou nele', (T.match(/\(e\.target === veu && noVeu\)/g) || []).length === 2);
    checar('sem sinal, o cartão que vai para Perdido continua no quadro', /String\(q\.para\) === FN2_ETAPA_PERDIDO \? x\.stageId : q\.para/.test(T));
    const onb = funcao('kb7JanelaOnboarding');
    checar('o formulário do onboarding guarda o que foi preenchido ao fechar e reabre com isso', /KB7\.rascunhoOnb\[String\(lead\.id\)\] = g/.test(onb) && /Object\.assign\(\{\}, lead, rasc\)/.test(onb));
  }

  if (falhas.length) {
    console.error('FALHAS (' + falhas.length + ' de ' + (ok + falhas.length) + '):');
    falhas.forEach(f => console.error('  ✗ ' + f));
    process.exit(1);
  }
  console.log('Meu funil · auditoria: ' + ok + ' conferências passaram');
})().catch(e => { console.error('a suíte quebrou:', e); process.exit(1); });
