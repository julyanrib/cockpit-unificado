/* O relógio de 5 min e a fila do SDR da Área Inside (template/cockpit.template.html, bloco SQUAD AO VIVO).
   Tira as funções puras do template e confere os limites: 5:00, 2:00, 0:00 e depois (contagem para cima),
   e quem entra na fila do SDR. Rodar: node scripts/testar-inside-relogio.js */
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'template', 'cockpit.template.html'), 'utf8');
const ini = src.indexOf('<!-- ══ SQUAD AO VIVO (12/12/26');
const bloco = src.slice(ini, src.indexOf('<!-- SQUAD-FIM -->', ini));
function tirar(nome) {
  const a = bloco.indexOf('INS.' + nome + ' = ');
  if (a < 0) throw new Error('não achei INS.' + nome);
  let fim = bloco.indexOf('\n};', a);
  const linha = bloco.indexOf('\n', a);
  if (bloco.slice(a, linha).trim().endsWith(';')) fim = linha - 2;
  return bloco.slice(a, fim + 3);
}
const INS = { PRAZO: 300000, ALERTA: 120000, ETAPA_MQL: 'appointmentscheduled' };
['relogio', 'duracao', 'estadoRelogio', 'primeiraLigacao', 'esperando', 'quemCobreSdr'].forEach(function (n) { eval(tirar(n)); });
let falhas = 0;
function ok(c, msg) { if (!c) { falhas++; console.log('FALHOU: ' + msg); } else console.log('OK ' + msg); }
const resta = function (idade) { return INS.PRAZO - idade; };
ok(INS.estadoRelogio(resta(0)) === 'b', 'lead que acabou de chegar: no prazo (B)');
ok(INS.estadoRelogio(resta(179999)) === 'b', '2:00:001 restando ainda é B');
ok(INS.estadoRelogio(resta(180000)) === 'c', 'exatamente 2:00 restando vira C (ligue agora)');
ok(INS.estadoRelogio(resta(299999)) === 'c', '0:00:001 restando ainda é C');
ok(INS.estadoRelogio(resta(300000)) === 'd', 'exatamente 5:00 de lead: estourou (D)');
ok(INS.relogio(resta(0)) === '5:00' && INS.relogio(resta(108000)) === '3:12', 'relógio conta para trás: 5:00, 3:12');
ok(INS.relogio(resta(300000)) === '0:00', 'no 5:00 o relógio mostra 0:00');
ok(INS.relogio(resta(337000)) === '+0:37', 'depois dos 5 min conta para cima: +0:37');
ok(INS.relogio(resta(300000 + 61 * 60000)) === '+61:00', 'conta para cima sem limite de minutos');
ok(INS.duracao(134000) === '2:14' && INS.duracao(-37000) === '0:37', 'ligado em m:ss sem sinal');
const agora = 1e12;
const L = [
  { id: 'a', ownerId: 'caio', etapa: 'appointmentscheduled', criadoEm: agora - 337000 },             // estourou
  { id: 'b', ownerId: 'vitor', etapa: 'appointmentscheduled', criadoEm: agora - 131000 },            // Vitor em demo
  { id: 'c', ownerId: 'caio', etapa: 'appointmentscheduled', criadoEm: agora - 60000 },              // no prazo, não é do SDR
  { id: 'd', ownerId: 'caio', etapa: 'appointmentscheduled', criadoEm: agora - 400000, ligadoEm: agora - 100000 }, // já ligado
  { id: 'e', ownerId: 'caio', etapa: 'qualifiedtobuy', criadoEm: agora - 400000 },                   // saiu de MQL
  { id: 'f', ownerId: 'sdr', etapa: 'appointmentscheduled', criadoEm: agora - 10000 },               // lead do próprio SDR
  { id: 'g', ownerId: 'caio', etapa: 'appointmentscheduled', criadoEm: agora - 2 * 3600000 }         // mais de 1 h: fora
];
const fila = INS.quemCobreSdr(L, { vitor: { emDemo: true } }, agora, 'sdr').map(function (l) { return l.id; });
ok(fila.join(',') === 'a,b,f', 'fila do SDR: estourado, closer em demo e lead dele, o mais antigo em cima (' + fila + ')');
ok(INS.quemCobreSdr(L, {}, agora, 'sdr').indexOf(L[1]) < 0, 'sem demo e no prazo, o lead fica com o closer');
ok(INS.quemCobreSdr([], {}, agora, 'sdr').length === 0 && INS.quemCobreSdr(null, null, agora, 'sdr').length === 0, 'sem leads, fila vazia (e não quebra)');
if (falhas) { console.log(falhas + ' falha(s).'); process.exit(1); }
console.log('Relógio e fila: tudo certo.');
