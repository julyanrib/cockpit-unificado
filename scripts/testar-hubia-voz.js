/* A voz da Hubia (03/12/26): ela lê a resposta em voz alta, com voz de mulher em português do Brasil.
   As funções são as do template (bloco td-js), executadas com um sintetizador de mentira que
   registra o que foi mandado falar. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const T = fs.readFileSync(path.join(__dirname, '..', 'template', 'cockpit.template.html'), 'utf8').replace(/\r\n/g, '\n');
const a = T.indexOf('<script id="td-js">'), b = T.indexOf('</script>', a);
const JS = T.slice(a + '<script id="td-js">'.length, b);
const ini = JS.indexOf('TD.falaTem = function'), fim = JS.indexOf('/* a conversa fica guardada');
if (a < 0 || ini < 0 || fim < ini) { console.error('não achei o módulo da voz no template'); process.exit(1); }

let ok = 0; const falhas = [];
function checar(nome, cond, extra) { if (cond) ok++; else falhas.push(nome + (extra ? ' · ' + extra : '')); }
const espera = ms => new Promise(z => setTimeout(z, ms));

function mundo(vozes) {
  const ditos = [], estado = { cancelou: 0, fila: [], demora: 5 };
  function Trecho(texto) { this.text = texto; this.volume = 1; this.rate = 1; this.pitch = 1; }
  const sint = {
    getVoices: () => vozes,
    speak: u => { ditos.push(u); const t = setTimeout(() => { estado.fila = estado.fila.filter(x => x.u !== u); if (u.onend) u.onend({}); }, estado.demora); estado.fila.push({ u, t }); },
    /* como no navegador: o trecho interrompido ainda avisa que acabou. O Chrome avisa por onerror;
       o Safari e o Firefox, por onend, que é o caso que religaria a fila se a leitura não fosse numerada */
    cancel: () => { estado.cancelou++; const f = estado.fila; estado.fila = []; f.forEach(x => { clearTimeout(x.t); if (x.u.onend) x.u.onend({}); }); }
  };
  const janela = { speechSynthesis: sint, SpeechSynthesisUtterance: Trecho, addEventListener: () => {} };
  const armazem = {};
  const ctx = {
    window: janela, localStorage: { getItem: k => (k in armazem ? armazem[k] : null), setItem: (k, v) => { armazem[k] = String(v); } },
    setInterval, clearInterval, setTimeout, clearTimeout, console
  };
  ctx.TD = { hubia: { turnos: [] }, voz: {}, fala: { i: null, vez: 0 }, chat: { el: null, aberto: true }, ic: { som: 'S', parar: 'P' } };
  vm.runInNewContext(JS.slice(ini, fim), ctx);
  return { TD: ctx.TD, ditos, estado, armazem };
}
const V = (name, lang) => ({ name, lang });

(async function () {
  /* ── 1 · a escolha da voz: mulher, do Brasil ── */
  {
    const { TD } = mundo([]);
    const e = lista => { const v = TD.falaEscolhe(lista); return v ? v.name : null; };
    checar('prefere a Francisca à voz de homem', e([V('Microsoft Antonio Online (Natural) - Portuguese (Brazil)', 'pt-BR'), V('Microsoft Francisca Online (Natural) - Portuguese (Brazil)', 'pt-BR')]) === 'Microsoft Francisca Online (Natural) - Portuguese (Brazil)');
    checar('no Chrome fica com a do Google, não com o Daniel', e([V('Microsoft Daniel - Portuguese (Brazil)', 'pt-BR'), V('Google português do Brasil', 'pt-BR')]) === 'Google português do Brasil');
    checar('Maria ganha do Daniel no Windows', e([V('Microsoft Daniel - Portuguese (Brazil)', 'pt-BR'), V('Microsoft Maria - Portuguese (Brazil)', 'pt-BR')]) === 'Microsoft Maria - Portuguese (Brazil)');
    checar('Luciana no iPhone', e([V('Felipe', 'pt-BR'), V('Luciana', 'pt-BR'), V('Samantha', 'en-US')]) === 'Luciana');
    checar('só voz de homem: não escolhe nenhuma pelo nome', e([V('Microsoft Daniel - Portuguese (Brazil)', 'pt-BR')]) === null);
    checar('voz do Brasil sem nome conhecido serve (Android)', e([V('português Brasil', 'pt_BR')]) === 'português Brasil');
    checar('não pega voz de Portugal nem de outro idioma', e([V('Joana', 'pt-PT'), V('Samantha', 'en-US'), V('Maria', 'es-ES')]) === null);
    checar('lista vazia não quebra', e([]) === null && e(null) === null);
  }

  /* ── 2 · o que ela diz: a resposta sem a marcação ── */
  {
    const { TD } = mundo([]);
    const s = TD.falaTexto('## Plano\n**Takeat PDV** custa R$ 199,90 por mês.\n- Integra com *iFood*\n• [Veja a wiki](https://wiki.takeat.app/pdv)\n> "Dono, o senhor economiza 12%."\nMais em https://takeat.app/planos 🚀\nSaldo: -3 pedidos');
    checar('sem asterisco, cerquilha, marcador nem citação', !/[*#>•]/.test(s) && !/^- /m.test(s), s);
    checar('o link vira só o rótulo; endereço não é lido', s.indexOf('Veja a wiki') >= 0 && s.indexOf('http') < 0 && s.indexOf('wiki.takeat') < 0, s);
    checar('sem emoji', s.indexOf('🚀') < 0);
    checar('o preço fica inteiro', s.indexOf('R$ 199,90') >= 0);
    checar('número negativo mantém o sinal', s.indexOf('-3 pedidos') >= 0, s);
    checar('linha sem ponto ganha a pausa', /Plano\.\n/.test(s) && /Integra com iFood\./.test(s), s);
    checar('texto vazio não quebra', TD.falaTexto(null) === '' && TD.falaTexto('') === '');
  }

  /* ── 3 · em pedaços curtos, sem cortar número ── */
  {
    const { TD } = mundo([]);
    const longo = 'O plano custa R$ 1.200,50 por mês e inclui 3.500 pedidos. ' + 'Ele integra com o iFood e com o 99Food sem custo extra, e a ativação leva dois dias úteis. '.repeat(8) + 'Combinado?';
    const p = TD.falaPartes(longo);
    checar('texto longo vira vários trechos', p.length >= 4, String(p.length));
    checar('nenhum trecho passa de 260 caracteres', p.every(x => x.length <= 260), String(Math.max.apply(null, p.map(x => x.length))));
    checar('nada se perde', p.join(' ').replace(/\s+/g, ' ') === longo.replace(/\s+/g, ' ').trim());
    checar('não corta dentro do número', p.some(x => x.indexOf('R$ 1.200,50') >= 0) && p.some(x => x.indexOf('3.500 pedidos') >= 0));
    const semPonto = TD.falaPartes('palavra '.repeat(120).trim());
    checar('frase enorme sem pontuação também é cortada', semPonto.length >= 3 && semPonto.every(x => x.length <= 260));
    checar('vazio não gera trecho', TD.falaPartes('').length === 0);
  }

  /* ── 4 · a fala: voz, ordem, parar ── */
  {
    const m = mundo([V('Microsoft Daniel - Portuguese (Brazil)', 'pt-BR'), V('Microsoft Francisca Online (Natural) - Portuguese (Brazil)', 'pt-BR')]);
    const TD = m.TD;
    TD.hubia.turnos = [{ role: 'user', text: 'oi' }, { role: 'model', text: '**Primeira frase.** Segunda frase.\n- Terceira\n\n' + 'Quarta frase bem comprida para forçar outro trecho da leitura em voz alta, com mais palavras do que cabe em um só. '.repeat(3) }];
    TD.falar(1);
    checar('falando: a resposta fica marcada', TD.fala.i === 1);
    await espera(120);
    checar('leu todos os trechos, em ordem', m.ditos.length >= 2 && m.ditos[0].text.indexOf('Primeira frase.') === 0 && m.ditos.map(u => u.text).join(' ').indexOf('Terceira.') > 0, String(m.ditos.length));
    checar('voz de mulher em todos os trechos', m.ditos.every(u => u.voice && /Francisca/.test(u.voice.name)));
    checar('em português do Brasil', m.ditos.every(u => u.lang === 'pt-BR'));
    checar('mais aguda e mais ágil que o padrão, sem exagero', m.ditos.every(u => u.pitch > 1 && u.pitch <= 1.3 && u.rate > 1 && u.rate <= 1.2));
    checar('terminou: a marca sai', TD.fala.i === null);

    const antes = m.ditos.length;
    TD.falar(1);
    TD.falar(1);
    checar('tocar de novo no botão para a leitura', TD.fala.i === null && m.estado.cancelou >= 1);
    await espera(60);
    checar('depois de parar não sai mais nenhum trecho', m.ditos.length === antes + 1, (m.ditos.length - antes) + ' trechos');

    TD.falar(0);
    checar('pergunta da pessoa não é lida', TD.fala.i === null && m.ditos.length === antes + 1);
    TD.falar(9);
    checar('resposta que não existe não quebra', TD.fala.i === null);

    /* a conversa some da tela no meio da leitura (trocou de aba no menu) */
    const rects = [1];
    TD.chat.el = { getClientRects: () => rects, querySelectorAll: () => [], querySelector: () => null };
    m.estado.demora = 2000;
    TD.falar(1);
    await espera(700);
    checar('com a conversa na tela ela segue lendo', TD.fala.i === 1);
    rects.pop();
    await espera(700);
    checar('a conversa saiu da tela: ela se cala', TD.fala.i === null && m.estado.fila.length === 0);
  }

  /* ── 5 · sem sintetizador no aparelho nada aparece nem quebra ── */
  {
    const ctx = { window: {}, localStorage: { getItem: () => null, setItem: () => {} }, setInterval, clearInterval, setTimeout, clearTimeout };
    ctx.TD = { hubia: { turnos: [{ role: 'model', text: 'oi' }] }, voz: {}, fala: { i: null, vez: 0 }, chat: { el: null, aberto: true }, ic: {} };
    vm.runInNewContext(JS.slice(ini, fim), ctx);
    let quebrou = false;
    try { ctx.TD.falar(0); ctx.TD.falaCalar(); ctx.TD.falaDestrava(); } catch (e) { quebrou = true; }
    checar('aparelho sem voz: não quebra e não oferece', !quebrou && ctx.TD.falaTem() === false && ctx.TD.fala.i === null);
  }

  /* ── 6 · a chave "voz ligada" ── */
  {
    const m = mundo([]);
    checar('a voz automática nasce desligada', m.TD.falaSempre() === false);
    m.armazem['td.fala.sempre'] = '1';
    checar('ligada, fica ligada', m.TD.falaSempre() === true);
  }

  /* ── 7 · a ligação com a conversa ── */
  const trecho = (de, ate) => { const i = JS.indexOf(de), f = JS.indexOf(ate, i + de.length); return i < 0 || f < 0 ? '' : JS.slice(i, f); };
  const perguntar = trecho('TD.perguntarHubia = function', '\n};');
  checar('a resposta fala quando a pergunta veio pela voz ou a voz está ligada', perguntar.indexOf('falar = H.porVoz || TD.falaSempre();') >= 0 && perguntar.indexOf('if (falar && TD.chat.aberto) TD.falaDizer(d.resposta, H.turnos.length - 1);') >= 0);
  checar('a pergunta guarda se veio pelo microfone', perguntar.indexOf('H.porVoz = !!TD.voz.porVoz;') >= 0 && JS.indexOf('V.porVoz = true; TD.chatEnviar(dito); V.porVoz = false;') >= 0);
  checar('cada resposta tem o botão de ouvir', trecho('TD.msgHTML = function', '\n};').indexOf("botao('falar:' + i,") >= 0);
  checar('ela se cala para ouvir a pessoa', trecho('TD.vozOuvir = function', '\n};').indexOf('TD.falaCalar();') >= 0);
  checar('ela se cala ao fechar a conversa', trecho('TD.chatFechar = function', '\n};').indexOf('TD.falaCalar();') >= 0);
  checar('ela se cala quando vem pergunta nova', trecho('TD.chatEnviar = function', '\n};').indexOf('TD.falaCalar();') >= 0);
  checar('ela se cala na conversa nova', JS.indexOf("if (a === 'hubia-nova') { TD.falaCalar();") >= 0);
  checar('o clique no botão de ouvir e na chave da voz têm destino', JS.indexOf("if (a.indexOf('falar:') === 0) { TD.falar(Number(a.slice(6))); return; }") >= 0 && JS.indexOf("if (a === 'fala-sempre') {") >= 0);
  checar('a folha tem o estado "falando"', T.indexOf('.td-ib.is-falando{') >= 0 && T.indexOf('.td-led.is-falando{') >= 0 && T.indexOf('.td-x.td-som.is-ligada{') >= 0);

  if (falhas.length) {
    console.error('FALHAS (' + falhas.length + ' de ' + (ok + falhas.length) + '):');
    falhas.forEach(f => console.error('  ✗ ' + f));
    process.exit(1);
  }
  console.log('Hubia · voz: ' + ok + ' conferências passaram');
  process.exit(0);
})().catch(e => { console.error('a suíte quebrou:', e); process.exit(1); });
