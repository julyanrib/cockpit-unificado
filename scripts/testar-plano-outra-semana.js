#!/usr/bin/env node
// GRAVAR EM OUTRA SEMANA NÃO COPIA A SEMANA DA TELA (20/10/26).
//
// pl6Gravar usava pl6GradeDoPlano() (a semana ABERTA na tela) como grade padrão. Gravar na semana
// seguinte, com a atual aberta, levava a semana inteira junto, com as visitas já feitas: em 16/10
// o Bruno ganhou 24 visitas "feitas" em dias que ainda não tinham chegado. Regiões e "fechado"
// também iam junto.
//
// O teste roda o pl6Gravar DE VERDADE num vm, com o banco falso e a semana 12/10 aberta na tela.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const tpl = fs.readFileSync(path.join(__dirname, '..', 'template', 'cockpit.template.html'), 'utf8');
let ok = 0; const falhas = [];
const checar = (nome, cond, det) => { if (cond) ok++; else falhas.push(nome + (det ? ' — ' + det : '')); };
function fonte(nome) {
  const marca = tpl.indexOf('function ' + nome + '(');
  if (marca < 0) throw new Error('não achei a função ' + nome);
  const ini = tpl.lastIndexOf('\n', marca) + 1;
  let i = tpl.indexOf('{', marca), prof = 0;
  for (; i < tpl.length; i++) { if (tpl[i] === '{') prof++; else if (tpl[i] === '}' && --prof === 0) break; }
  return tpl.slice(ini, i + 1);
}

const semanaDaTela = [[{ p: 'funil', id: 'c-1', fora: true, feito: true, origem: 'app' }], [], [], [], []];
const gravados = [];
let noBanco = null; // a semana seguinte ainda não existe
const supa = {
  from: () => ({
    select: () => ({ eq: () => ({ eq: () => ({ limit: async () => ({ data: noBanco ? [{ grade: noBanco }] : [], error: null }) }) }) }),
    upsert: (linha) => { gravados.push(linha); return { select: async () => ({ data: [Object.assign({ id: 'x' }, linha)], error: null }) }; },
  }),
};
const ctx = {
  supa, DATA: { supabase: true }, sessaoAtual: { email: 'gestor@x' }, console, JSON, Date, Array, Object, String, Set,
  pl6Plano: null, PL6_DIAS_UTEIS: 5, PL6_SLOTS: 6, Promise,
  pl6SegundaEmFoco: () => '2026-10-12',
  pl6GradeDoPlano: () => JSON.parse(JSON.stringify(ctx.pl6Plano.grade)),
  pl6GradeVazia: () => [[], [], [], [], []],
  pl6RegioesDoPlano: () => ctx.pl6Plano.regioes.slice(),
  pl6SlotId: (v) => (v && v.id) || null,
};
vm.createContext(ctx);
/* pl6CarimbarQuem entra na caixa porque pl6Gravar passou a chamá-la (28/10/26, "quem pôs a
   porta"). A função DE VERDADE, recortada do template como as outras: um dublê aqui faria esta
   suíte continuar verde com o carimbo quebrado, e o carimbo mexe na grade que ela confere. */
vm.runInContext(fonte('pl6MesclarCasa') + String.fromCharCode(10) + fonte('pl6MesclarGrade') + '\n' + fonte('pl6CarimbarQuem') + '\n' + fonte('pl6Gravar') + '\nthis.gravar = pl6Gravar;', ctx);

const tela = (segunda) => { ctx.pl6Plano = { data_segunda: segunda, grade: semanaDaTela, regioes: ['Tijuca'], fechado_em: '2026-10-12T12:00:00Z', fechado_por: 'gestor@x' }; };
(async () => {
  tela('2026-10-12');
  // 1. grava na semana seguinte sem mandar grade (o caso do Bruno, 16/10)
  await ctx.gravar({ ownerId: '86100506' }, {}, '2026-10-19');
  let l = gravados[gravados.length - 1];
  const itens = (l.grade || []).flat().filter(Boolean);
  checar('a semana seguinte não recebe os itens da semana da tela', itens.length === 0, JSON.stringify(l.grade));
  checar('nem as regiões da tela', !('regioes' in l), JSON.stringify(l.regioes));
  checar('nem o "fechado" da tela', !('fechado_em' in l) && !('fechado_por' in l));

  // 2. com grade mandada, ela vai (o uso normal de pôr um item na semana seguinte)
  tela('2026-10-12');
  await ctx.gravar({ ownerId: '86100506' }, { grade: [[{ p: 'funil', id: 'c-9' }], [], [], [], []] }, '2026-10-19');
  l = gravados[gravados.length - 1];
  checar('a grade mandada para a outra semana é a que grava', (l.grade[0] || []).some((x) => x && x.id === 'c-9'));

  // 3. na mesma semana nada muda: grade, regiões e fechado da tela vão juntos
  tela('2026-10-19');
  noBanco = null;
  await ctx.gravar({ ownerId: '86100506' }, {}, '2026-10-19');
  l = gravados[gravados.length - 1];
  checar('na mesma semana a grade da tela grava', (l.grade[0] || []).some((x) => x && x.id === 'c-1'));
  /* 03/12/26 (auditoria do Planejamento): o "fechado" não é regravado da memória (ninguém o escreve; regravar
     desfazia o de outra aba) e o bairro vai dia a dia, mesclado com o banco */
  checar('e as regiões também; o "fechado" fica como está no banco', Array.isArray(l.regioes) && l.regioes[0] === 'Tijuca' && !('fechado_em' in l));

  // 4. a grade montada da semana da tela NÃO vai para outra semana em foco (virada de sexta 17h, 03/12/26)
  ctx.pl6SegundaEmFoco = () => '2026-10-19';
  tela('2026-10-12');
  const n0 = gravados.length;
  const r4 = await ctx.gravar({ ownerId: '86100506' }, { grade: JSON.parse(JSON.stringify(semanaDaTela)) });
  checar('grade da semana velha não grava na semana em foco nova', !!r4.error && gravados.length === n0, r4.error && r4.error.message);
  ctx.pl6SegundaEmFoco = () => '2026-10-12';

  // 5. duas gravações ao mesmo tempo: a segunda espera a primeira e as duas casas ficam (03/12/26)
  tela('2026-10-12');
  ctx.pl6Plano.grade = [[], [], [], [], []];
  noBanco = [[], [], [], [], []];
  const lento = supa.from;
  let espera = 0;
  supa.from = () => {
    const t = lento();
    const sel = t.select;
    t.select = (...a) => { const q = sel(...a); return { eq: () => ({ eq: () => ({ limit: async () => { const foto = JSON.parse(JSON.stringify(noBanco)); await new Promise((r) => setTimeout(r, 20 + (espera++) * 5)); return { data: [{ grade: foto }], error: null }; } }) }) }; };
    const up = t.upsert;
    t.upsert = (linha) => { noBanco = linha.grade; return up(linha); };
    return t;
  };
  ctx.supa = supa;
  const gX = [[{ p: 'funil', id: 'c-111' }], [], [], [], []];
  const gY = [[{ p: 'funil', id: 'c-222' }], [], [], [], []];
  await Promise.all([ctx.gravar({ ownerId: '86100506' }, { grade: gX }), ctx.gravar({ ownerId: '86100506' }, { grade: gY })]);
  const dia0 = (noBanco[0] || []).map((x) => x && x.id).filter(Boolean);
  checar('duas gravações juntas no mesmo dia: as duas casas ficam', dia0.includes('c-111') && dia0.includes('c-222'), JSON.stringify(noBanco[0]));
  supa.from = lento;

  if (falhas.length) {
    console.error('\nFALHAS (' + falhas.length + '):');
    falhas.forEach((f) => console.error('  ✗ ' + f));
    process.exit(1);
  }
  console.log('plano em outra semana: ' + ok + ' checagens ok — gravar a semana seguinte não copia a semana aberta na tela.');
})().catch((e) => { console.error('ERRO', e); process.exit(1); });
