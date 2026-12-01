#!/usr/bin/env node
/* BLACK FRIDAY NA CALCULADORA (Julyan, 03/11/26: "SEMESTRAL 50% DE DESCONTO").
   Roda o motor (PC9-MOTOR) e a promoção (PC9-PROMO) do template, com uma tabela de preços
   INVENTADA (o repositório é público: a tabela de verdade não entra aqui). Confere:
   - a promoção entra até 30/11 (BRT) e some em 1º/12;
   - 50% em TUDO: plano e adicionais (decisão dele), 6 meses, 6x no cartão;
   - o editor de preços nunca grava a promoção (pc9SemPromo) e ela não duplica. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const tpl = fs.readFileSync(path.join(__dirname, '..', 'template', 'cockpit.template.html'), 'utf8');
const trecho = (a, b) => {
  const i = tpl.indexOf('/* ' + a + ' */'), j = tpl.indexOf('/* ' + b + ' */');
  if (i < 0 || j < 0 || j < i) { console.error('marcador não achado: ' + a + ' / ' + b); process.exit(1); }
  return tpl.slice(i, j);
};
const ctx = {};
vm.createContext(ctx);
vm.runInContext(trecho('PC9-MOTOR-INICIO', 'PC9-MOTOR-FIM') + trecho('PC9-PROMO-INICIO', 'PC9-PROMO-FIM')
  + '\nthis.api = { pc9Calcular, pc9ComPromo, pc9SemPromo, pc9PromoValida, pc9DiasAtePromo, PC9_PROMO, PC9_PROMO_TRI, pc9PeriodoServe, pc9AjustarPeriodo };', ctx);
const A = ctx.api;

let falhas = 0, n = 0;
function ok(nome, cond, info) {
  n++;
  if (cond) console.log('  ok  ' + nome);
  else { falhas++; console.log('  FALHA  ' + nome + (info !== undefined ? ' — ' + info : '')); }
}

const cfg = {
  planos: { completo: { label: 'Completo', tiers: [{ id: 'basico', name: 'Básico', price: 100 }, { id: 'intermediario', name: 'Inovação', price: 150 }, { id: 'profissional', name: 'Profissional', price: 200 }] } },
  periodicidades: [
    { id: 'mensal', label: 'Mensal', months: 1, discount: 0, creditCard: false },
    { id: 'sem15', label: 'Semestral (-15%)', months: 6, discount: 0.15, creditCard: true },
  ],
  adicionais: [{ id: 'totem', name: 'Totem', price: 40, perUnit: true, minUnits: 1, availableFor: ['basico', 'intermediario', 'profissional'], includedIn: [] }],
  funcionalidades: [],
};

console.log('\nBlack Friday · a data');
const nov30 = A.pc9ComPromo(cfg, '2026-11-30');
const dez01 = A.pc9ComPromo(cfg, '2026-12-01');
ok('em 30/11 a promoção está na calculadora', nov30.periodicidades.some((p) => p.id === 'blackfriday50'));
ok('em 1º/12 ela some sozinha', !dez01.periodicidades.some((p) => p.id === 'blackfriday50'));
ok('em 03/11 faltam 27 dias', A.pc9DiasAtePromo('2026-11-03') === 27, A.pc9DiasAtePromo('2026-11-03'));
ok('a tabela original não muda (a promoção é cópia)', cfg.periodicidades.length === 2);
ok('aplicar duas vezes não duplica', A.pc9ComPromo(nov30, '2026-11-30').periodicidades.filter((p) => p.promo).length === 2);

console.log('\nBlack Friday · o preço');
const est = { tipoPlano: 'completo', tier: 'profissional', periodicidade: 'blackfriday50', adicionaisAtivos: { totem: true }, quantidades: { totem: 2 } };
const c = A.pc9Calcular(nov30, est);
ok('o plano sai pela metade (200 → 100)', c.planMonthly === 100, c.planMonthly);
ok('o adicional também (40 → 20, ×2)', c.adicionaisTotal === 40, c.adicionaisTotal);
ok('total do mês 140, do semestre 840', c.totalMonthly === 140 && c.totalContract === 840, c.totalMonthly + ' / ' + c.totalContract);
ok('economia de 840 no semestre (cheio 280/mês)', c.economia === 840, c.economia);
ok('6x no cartão', c.periodo.months === 6 && c.periodo.creditCard === true);

console.log('\nBlack Friday · o editor');
const limpo = A.pc9SemPromo(nov30);
ok('o editor recebe a tabela sem a promoção', !limpo.periodicidades.some((p) => p.promo) && limpo.periodicidades.length === 2);
ok('e o semestral normal continua 15%', limpo.periodicidades.find((p) => p.id === 'sem15').discount === 0.15);

/* FECHAMENTO DE NOVEMBRO (Julyan, 30/11/26: "liberei 50% no trimestral a partir do plano inovação") */
console.log('\nTrimestral 50% · a partir do Inovação, de 30/11 até 31/12 (promoção de dezembro)');
ok('em 30/11 o trimestral 50% está na calculadora', nov30.periodicidades.some((p) => p.id === 'trimestral50'));
ok('em 1º/12 ele continua (promoção de dezembro)', dez01.periodicidades.some((p) => p.id === 'trimestral50'));
ok('em 31/12 ainda vale', A.pc9ComPromo(cfg, '2026-12-31').periodicidades.some((p) => p.id === 'trimestral50'));
ok('em 1º/01 some sozinho, sem sobrar promoção', !A.pc9ComPromo(cfg, '2027-01-01').periodicidades.some((p) => p.promo));
ok('em 01/12 faltam 30 dias', A.pc9DiasAtePromo('2026-12-01', A.PC9_PROMO_TRI) === 30, A.pc9DiasAtePromo('2026-12-01', A.PC9_PROMO_TRI));
const tri = (tier) => A.pc9Calcular(nov30, { tipoPlano: 'completo', tier, periodicidade: 'trimestral50', adicionaisAtivos: { totem: true }, quantidades: { totem: 1 } });
const ti = tri('intermediario'), tp = tri('profissional'), tb = tri('basico');
ok('Inovação: plano 150 → 75, adicional 40 → 20', ti.planMonthly === 75 && ti.adicionaisTotal === 20, ti.planMonthly + ' / ' + ti.adicionaisTotal);
ok('Inovação: 3x no cartão, total do trimestre 285', ti.periodo.months === 3 && ti.periodo.creditCard === true && ti.totalContract === 285, ti.totalContract);
ok('Profissional: 200 → 100', tp.planMonthly === 100, tp.planMonthly);
ok('Básico NÃO leva o desconto, por nenhum caminho (cai no preço cheio)', tb.planMonthly === 100 && tb.economia === 0 && tb.periodo.id === 'mensal', tb.planMonthly + ' / ' + tb.periodo.id);
ok('o período serve ao Inovação e não ao Básico', A.pc9PeriodoServe(A.PC9_PROMO_TRI, 'intermediario') && !A.pc9PeriodoServe(A.PC9_PROMO_TRI, 'basico'));
const est2 = { tipoPlano: 'completo', tier: 'basico', periodicidade: 'trimestral50' };
ok('trocar para o Básico solta o período', A.pc9AjustarPeriodo(nov30, est2) === true && est2.periodicidade === 'mensal', est2.periodicidade);
const est3 = { tipoPlano: 'completo', tier: 'profissional', periodicidade: 'trimestral50' };
ok('no Profissional o período fica', A.pc9AjustarPeriodo(nov30, est3) === false && est3.periodicidade === 'trimestral50');
ok('a Black Friday semestral continua valendo no Básico', A.pc9Calcular(nov30, { tipoPlano: 'completo', tier: 'basico', periodicidade: 'blackfriday50' }).planMonthly === 50);

if (falhas) { console.log('\nblack friday: ' + falhas + ' de ' + n + ' FALHARAM'); process.exit(1); }
console.log('\nblack friday: ' + n + ' conferências ok — até 30/11, 50% no plano e nos adicionais, 6x, e o editor nunca grava a promoção.');
