// scripts/testar-espelho-semana-certa.js
//
// O PASSO DA SEMANA QUE VEM NÃO LEVA A SEMANA DE HOJE JUNTO (03/12/26).
//
// Medido na produção: o Júlio marcou em 27/11 um próximo passo para 02/12. A semana de 30/11
// ainda não existia no banco e nasceu com a semana de 23/11 inteira dentro, incluindo as
// três visitas "fora do plano, feitas" da quinta 26/11, que reapareceram como feitas na
// quinta 03/12 sem ninguém ter ido lá.
//
// A causa: o espelho lia a grade pelo pl6Plano do módulo, que é o MESMO que a tela usa.
// O espelho grava primeiro a outra semana (tirar o negócio de lá), o "ao vivo" repinta a
// tela, a repintura relê a semana da tela e troca o pl6Plano no meio. O espelho pegava
// essa grade e a gravava na semana do passo.
//
// ESTA SUÍTE RODA O CÓDIGO DO TEMPLATE (vm), com o banco dublado e a repintura simulada
// no pior momento, e olha O QUE FOI GRAVADO em cada semana.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const tpl = fs.readFileSync(path.join(__dirname, '..', 'template', 'cockpit.template.html'), 'utf8').replace(/\r\n/g, '\n');

function trecho(inicio) {
  const i = tpl.indexOf(inicio);
  if (i < 0) throw new Error('não achei ' + inicio);
  const f = tpl.indexOf('\n}\n', i);
  return tpl.slice(i, f + 2);
}
function funcaoOpcional(nome) {
  const i = tpl.indexOf('async function ' + nome + '(');
  return i < 0 ? '' : trecho('async function ' + nome + '(');
}

let ok = 0;
const falhas = [];
function checar(nome, cond, dica) {
  if (cond) { ok++; console.log('  ok  ' + nome); return; }
  falhas.push(nome); console.log('  FALHA  ' + nome + (dica ? '  — ' + dica : ''));
}

const SEG_A = '2026-11-23';   // a semana da tela
const SEG_B = '2026-11-30';   // a semana do passo, que ainda não existe no banco
const DONO = '101459768';
const FEITA_FORA = { id: 'c-68736727685', p: 'funil', fora: true, feito: true, origem: 'app' };

function vazia() { return Array.from({ length: 5 }, () => Array(15).fill(null)); }

async function rodar(repintarNoMeio) {
  const banco = {};
  const gA = vazia(); gA[3][0] = FEITA_FORA; gA[1][0] = { id: 'c-777', p: 'follow' };
  banco[SEG_A] = { owner_id: DONO, data_segunda: SEG_A, grade: gA };
  const gravado = {};

  const supa = {
    from() {
      const q = { filtros: {} };
      q.select = () => q;
      q.eq = (k, v) => { q.filtros[k] = v; return q; };
      q.limit = () => {
        const linha = banco[q.filtros.data_segunda];
        return Promise.resolve({ data: linha ? [JSON.parse(JSON.stringify(linha))] : [], error: null });
      };
      return q;
    }
  };

  const ctx = {
    console, Date, Set, Map, JSON, Array, Object, String, Number, Math, Promise, RegExp,
    DATA: { supabase: true, reps: [{ ownerId: DONO, nome: 'Júlio' }] },
    supa,
    PL6_HORAS: ['09:00', '10:30', '13:30', '15:00', '16:30', '18:00', '19:00'],
    PL6_SLOTS: 15, PL6_DIAS_UTEIS: 5,
    pl6Plano: null,
    pl6SegundaDaSemana: () => SEG_A,
    addDays: (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); },
    pl6Dias: (seg) => [0, 1, 2, 3, 4].map((k) => { const d = new Date(seg + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + k); const iso = d.toISOString().slice(0, 10); return { iso, rot: 'd' + k, data: iso }; }),
    pl6TodasAsContas: () => [{ id: 'c-777' }],
    pl6Regioes: () => [],
    pl6SlotBloqueado: () => false, pl6SlotRua: () => false, pl6SlotRel: () => false,
    pl6SlotId: (v) => (!v ? null : (typeof v === 'object' ? v.id || null : v)),
    pl6CarregarRadar: async () => {},
  };
  /* A TELA: pl6Carregar troca o pl6Plano do módulo. Com repintarNoMeio, logo depois de o espelho
     carregar a semana do passo, a repintura relê a semana da tela (o que o "ao vivo" faz). */
  ctx.pl6Carregar = async (rep, seg) => {
    const linha = banco[seg || SEG_A];
    ctx.pl6Plano = linha ? JSON.parse(JSON.stringify(linha)) : null;
    if (repintarNoMeio && seg === SEG_B) {
      await Promise.resolve();
      const daTela = banco[SEG_A];
      ctx.pl6Plano = JSON.parse(JSON.stringify(daTela));
    }
    return { ok: true };
  };
  ctx.pl6Gravar = async (rep, campos, seg) => {
    gravado[seg] = JSON.parse(JSON.stringify(campos.grade));
    banco[seg] = { owner_id: DONO, data_segunda: seg, grade: campos.grade };
    return { error: null, plano: banco[seg] };
  };

  vm.createContext(ctx);
  const codigo = [
    trecho('function pl6GradeVazia('),
    trecho('function pl6GradeDoPlano('),
    funcaoOpcional('pl6GradeDaSemana'),
    trecho('async function pl6TirarDaSemana('),
    trecho('async function espelharPassoNoPlanoSemanal('),
  ].join('\n').replace(/\blet pl6Plano\b/g, 'pl6Plano');
  /* as funções leem pl6Plano como global do contexto */
  vm.runInContext(codigo + '\nthis.__espelhar = espelharPassoNoPlanoSemanal;', ctx);
  const r = await ctx.__espelhar({ id: '777' }, '2026-12-02', '09:00', DONO);
  return { r, gravado };
}

(async function main() {
  /* 1 · sem corrida: o caminho de sempre */
  let t = await rodar(false);
  checar('sem repintura, o passo entra na quarta 02/12', t.r && t.r.ok === true && t.gravado[SEG_B] && t.gravado[SEG_B][2].some((s) => s && s.id === 'c-777'),
    JSON.stringify(t.r));
  checar('e a semana 30/11 não ganha a visita feita da semana 23/11',
    t.gravado[SEG_B] && !t.gravado[SEG_B].some((col) => col.some((s) => s && s.fora === true)));

  /* 2 · com a repintura no pior momento: é o caso do Júlio */
  t = await rodar(true);
  checar('com a tela repintando no meio, o passo continua entrando na quarta 02/12',
    t.gravado[SEG_B] && t.gravado[SEG_B][2].some((s) => s && s.id === 'c-777'));
  checar('e a semana 30/11 NÃO recebe a semana da tela (nenhuma visita "fora, feita" copiada)',
    t.gravado[SEG_B] && !t.gravado[SEG_B].some((col) => col.some((s) => s && s.fora === true)),
    'a quinta 03/12 nasceria com as visitas feitas da quinta 26/11');
  checar('e a semana da tela perde só o negócio que mudou de semana (a visita feita fica onde estava)',
    t.gravado[SEG_A] && t.gravado[SEG_A][3][0] && t.gravado[SEG_A][3][0].fora === true
      && !t.gravado[SEG_A].some((col) => col.some((s) => s && s.id === 'c-777')));

  console.log('');
  if (falhas.length) {
    console.error(falhas.length + ' falha(s): o passo da semana que vem leva a semana de hoje junto.');
    process.exit(1);
  }
  console.log('espelho do passo: ' + ok + ' checagens — cada semana recebe só a própria grade.');
})().catch((e) => { console.error('quebrou: ' + (e && e.stack || e)); process.exit(1); });
