/* Da Reciclagem o negócio só volta para Prospecção ou Visita (03/12/26).
   Antes a saída era livre nos três lugares (servidor, arrasto e seta), e
   Prospecção → Reciclagem → Ag. Pagamento em dois gestos contornava o "não pula fase".
   Aqui a regra é exercitada de verdade: as funções são extraídas pelo nome e chamadas. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const raiz = path.join(__dirname, '..');
const T = fs.readFileSync(path.join(raiz, 'template', 'cockpit.template.html'), 'utf8').replace(/\r\n/g, '\n');
const S = fs.readFileSync(path.join(raiz, 'lib', 'acoes-negocio', 'mudar-etapa-negocio.js'), 'utf8').replace(/\r\n/g, '\n');

function funcao(fonte, nome) {
  const m = new RegExp('\\n(async )?function ' + nome + '\\(').exec(fonte);
  if (!m) throw new Error('não achei a função ' + nome);
  const ini = m.index + 1;
  let i = fonte.indexOf('{', fonte.indexOf(')', ini)), n = 0;
  for (; i < fonte.length; i++) {
    if (fonte[i] === '{') n++;
    else if (fonte[i] === '}') { n--; if (!n) break; }
  }
  return fonte.slice(ini, i + 1);
}
function constante(fonte, nome) {
  const m = new RegExp('\\nconst ' + nome + ' = [^\\n]+;').exec(fonte);
  if (!m) throw new Error('não achei a constante ' + nome);
  return m[0].slice(1);
}
let ok = 0; const falhas = [];
function checar(nome, cond, extra) { if (cond) ok++; else falhas.push(nome + (extra ? ' · ' + extra : '')); }

const PROSP = '1395880469', VISITA = '1396005401', DECISOR = '1395880470', DEMO = '1395880471', NEGOC = '1395880472',
  PAGTO = '1395880473', GANHO = '1396006162', ONB = '1396006163', PERDIDO = '1396006164', RECIC = '1398311191';
const NOME = { [PROSP]: 'Prospecção', [VISITA]: 'Visita', [DECISOR]: 'Decisor', [DEMO]: 'Demo', [NEGOC]: 'Negociação', [PAGTO]: 'Ag. Pagamento', [ONB]: 'Onboarding', [PERDIDO]: 'Perdido', [RECIC]: 'Reciclagem' };
const PERMITIDAS = [PROSP, VISITA];
const PROIBIDAS = [DECISOR, DEMO, NEGOC, PAGTO];

/* ── o servidor ── */
const servidor = vm.runInNewContext([
  constante(S, 'ETAPAS_ABERTAS'), constante(S, 'ETAPA_GANHO'), constante(S, 'ETAPA_RECICLAGEM'), constante(S, 'ETAPA_PERDIDO'),
  constante(S, 'SAIDAS_DA_RECICLAGEM'), funcao(S, 'validarMovimentoEtapa'), 'validarMovimentoEtapa'
].join('\n'));
const srv = (de, para) => servidor({ properties: { dealstage: de } }, para);
PERMITIDAS.forEach(p => checar('servidor: Reciclagem → ' + NOME[p] + ' passa', srv(RECIC, p) === null, String(srv(RECIC, p))));
PROIBIDAS.forEach(p => checar('servidor: Reciclagem → ' + NOME[p] + ' é recusado', typeof srv(RECIC, p) === 'string' && srv(RECIC, p).indexOf('Prospecção ou Visita') >= 0, String(srv(RECIC, p))));
checar('servidor: Reciclagem → Onboarding é recusado', typeof srv(RECIC, ONB) === 'string');
checar('servidor: Reciclagem → Perdido continua livre', srv(RECIC, PERDIDO) === null);
[PROSP, VISITA, DECISOR, DEMO, NEGOC, PAGTO].forEach(d => checar('servidor: ' + NOME[d] + ' → Reciclagem continua livre', srv(d, RECIC) === null));
checar('servidor: o "não pula fase" segue valendo fora da Reciclagem', typeof srv(PROSP, DEMO) === 'string' && srv(PROSP, VISITA) === null && srv(NEGOC, VISITA) === null);

/* ── a tela: o arrasto (fn2PodeMover) e a regra do quadro (kb7Pode, kb7Proxima) ── */
const tela = vm.runInNewContext([
  constante(T, 'FN2_ETAPA_PERDIDO'), constante(T, 'FN2_SAIDAS_DA_RECICLAGEM'), constante(T, 'FN2_FRASE_DA_RECICLAGEM'),
  constante(T, 'KB7_RECIC'), constante(T, 'KB7_GANHO'), constante(T, 'KB7_ONB'), constante(T, 'KB7_PAGTO'), constante(T, 'KB7_ESCADA'),
  constante(T, 'ORDEM_ETAPAS_FUNIL'),
  funcao(T, 'fn2PodeMover'), funcao(T, 'kb7Pode'), funcao(T, 'kb7Proxima'),
  '({ fn2PodeMover, kb7Pode, kb7Proxima })'
].join('\n'));
PERMITIDAS.forEach(p => {
  checar('arrasto: Reciclagem → ' + NOME[p] + ' passa', tela.fn2PodeMover(RECIC, p) === true);
  checar('quadro: Reciclagem → ' + NOME[p] + ' passa', tela.kb7Pode(RECIC, p) === null, String(tela.kb7Pode(RECIC, p)));
});
PROIBIDAS.forEach(p => {
  checar('arrasto: Reciclagem → ' + NOME[p] + ' é recusado', tela.fn2PodeMover(RECIC, p) === false);
  checar('quadro: Reciclagem → ' + NOME[p] + ' diz para onde pode', String(tela.kb7Pode(RECIC, p)).indexOf('Prospecção ou Visita') >= 0, String(tela.kb7Pode(RECIC, p)));
});
checar('arrasto: Reciclagem → Perdido continua livre', tela.fn2PodeMover(RECIC, PERDIDO) === true);
checar('quadro: Reciclagem → Perdido continua livre', tela.kb7Pode(RECIC, PERDIDO) === null);
[PROSP, VISITA, DECISOR, DEMO, NEGOC, PAGTO].forEach(d => {
  checar('arrasto: ' + NOME[d] + ' → Reciclagem continua livre', tela.fn2PodeMover(d, RECIC) === true);
  checar('quadro: ' + NOME[d] + ' → Reciclagem continua livre', tela.kb7Pode(d, RECIC) === null);
});
checar('a seta do cartão na Reciclagem leva a um destino permitido', PERMITIDAS.indexOf(tela.kb7Proxima(RECIC)) >= 0 && tela.kb7Pode(RECIC, tela.kb7Proxima(RECIC)) === null);

/* ── tela e servidor concordam em toda saída da Reciclagem ── */
[PROSP, VISITA, DECISOR, DEMO, NEGOC, PAGTO, PERDIDO].forEach(p => {
  const s = srv(RECIC, p) === null;
  checar('tela e servidor concordam em Reciclagem → ' + NOME[p], tela.fn2PodeMover(RECIC, p) === s && (tela.kb7Pode(RECIC, p) === null) === s);
});

/* ── os dois outros caminhos da tela: o menu de etapa do cartão e a janela de passagem ── */
checar('menu de etapa: da Reciclagem os outros destinos ficam desligados', /presoNaReciclagem/.test(T) && T.indexOf('da Reciclagem, só Prospecção ou Visita') >= 0);
const abrir = funcao(T, 'abrirPassagemDeEtapa');
checar('janela de passagem: recusa antes de abrir', abrir.indexOf('FN2_SAIDAS_DA_RECICLAGEM.indexOf(para) < 0') >= 0 && abrir.indexOf('FN2_FRASE_DA_RECICLAGEM') >= 0);

if (falhas.length) {
  console.error('FALHAS (' + falhas.length + ' de ' + (ok + falhas.length) + '):');
  falhas.forEach(f => console.error('  ✗ ' + f));
  process.exit(1);
}
console.log('Saída da Reciclagem: ' + ok + ' conferências passaram');
