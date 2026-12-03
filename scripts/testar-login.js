// scripts/testar-login.js
//
// A TELA DE LOGIN (07/09/26)
// -----------------------------------------------------------------------------
// Ela é a única tela cuja regressão tranca o time inteiro fora do produto — e até
// hoje não tinha suíte. Nasceu junto com a troca pela artboard 1b, e cada
// checagem aqui existe por um defeito real, a maioria deles cometido por mim
// nesta mesma troca.
//
// O QUE ELA NÃO MEDE: se o login funciona. Isso é Supabase de verdade e só se
// prova entrando. Ela mede o CONTRATO em volta: os ids que a auth toca, os três
// formulários, os três estados, o que vaza no HTML público e o piso de toque.
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const template = fs.readFileSync(path.join(raiz, 'template', 'cockpit.template.html'), 'utf8');

let falhas = 0;
let ok = 0;
function checar(nome, condicao, porque) {
  if (condicao) { ok++; return; }
  falhas++;
  console.error('  ✗ ' + nome);
  if (porque) console.error('      ' + porque);
}

/* ── 1. O CONTRATO COM A AUTENTICAÇÃO ──────────────────────────────────────────
   Os ids abaixo são tocados por iniciarAuth() e mostrarFormulario(). Perder um
   não quebra build nem suíte nenhuma: quebra o login, em produção, para todos.
   Foram 14 quando a 1b entrou, e cada um tem de existir UMA vez. */
const IDS = ['loginGate', 'loginForm', 'loginEmail', 'loginPassword', 'loginBtn',
  'esqueciSenhaLink', 'resetForm', 'resetEmail', 'resetBtn', 'voltarLoginLink',
  'novaSenhaForm', 'novaSenhaInput', 'novaSenhaBtn', 'loginStatus'];
IDS.forEach(function (id) {
  const n = template.split('id="' + id + '"').length - 1;
  checar('o id ' + id + ' existe uma vez', n === 1,
    'a auth chama getElementById(\'' + id + '\') — achei ' + n);
});

/* ── 2. OS TRÊS FORMULÁRIOS ────────────────────────────────────────────────────
   mostrarFormulario() alterna entre os três por id. Se o de reset desaparecer no
   redesenho, ninguém descobre até alguém esquecer a senha — e aí a pessoa fica
   sem caminho nenhum. */
checar('os formulários de reset e de nova senha nascem ocultos',
  template.indexOf('<div id="resetForm" style="display:none;">') > 0 &&
  template.indexOf('<div id="novaSenhaForm" style="display:none;">') > 0,
  'mostrarFormulario() os mostra na hora certa; nascer visível empilharia os três');

/* ── 3. NADA SENSÍVEL ANTES DO LOGIN ──────────────────────────────────────────
   Regra do prompt e teste de aceite 3: ver o código-fonte antes de entrar não
   pode revelar funil, MRR nem nome de cliente. O DATA público é uma casca desde
   07/08/26, e a tela 1b acrescentou DOIS INTEIROS (o tamanho do time). */
const build = path.join(raiz, 'scripts', 'build.js');
const buildSrc = fs.readFileSync(build, 'utf8');
checar('o DATA público continua sem usuários',
  buildSrc.indexOf('usuarios: []') > 0,
  'usuarios carrega e-mails: lista cheia no HTML público é vazamento');
checar('o tamanho do time entra como dois inteiros, e não como lista',
  buildSrc.indexOf('timeNoField: contarTimeNoField()') > 0 &&
  buildSrc.indexOf('return { ativos: reps.length - emPreparacao, emPreparacao: emPreparacao };') > 0,
  'a tela precisa do NÚMERO, e número não carrega nome nem e-mail');

/* A MESMA REGRA NAS DUAS TELAS. O cabeçalho do app publica esse número depois do
   login (preencherCabecalhoRodape: reps cadastrados menos os aComecar). Se o
   login dissesse 11 e o cabeçalho 6, o executivo veria dois tamanhos de time em
   dez segundos — e o primeiro número que ele lê é o da tela de login.
   A regra existe em dois lugares por necessidade (Node no build, navegador na
   tela), então esta checagem compara os dois resultados de verdade. */
(function contagemBate() {
  let arq;
  try { arq = JSON.parse(fs.readFileSync(path.join(raiz, 'data', 'usuarios.json'), 'utf8')); }
  catch (e) { checar('a contagem do time bate com a do cabeçalho', false, 'não li usuarios.json: ' + e.message); return; }
  const lista = Array.isArray(arq) ? arq : (arq.usuarios || []);
  /* foraDoTime (02/10/26): login de rep que não conta como executivo — a mesma regra do build */
  const reps = lista.filter(function (u) { return u && u.role === 'rep' && !u.foraDoTime && !u.desligado; });
  const emPrep = reps.filter(function (u) { return u.aComecar; }).length;
  const esperado = reps.length - emPrep;
  /* roda a função do build de verdade, em vez de reimplementá-la aqui */
  let doBuild = null;
  try {
    const m = /function contarTimeNoField\(\)[\s\S]*?\n\}/.exec(buildSrc);
    const fn = new Function('fs', 'path', 'root', m[0] + '; return contarTimeNoField();');
    doBuild = fn(fs, path, raiz);
  } catch (e) { /* cai no null e reprova abaixo */ }
  checar('a contagem do time bate com a regra do cabeçalho',
    doBuild && doBuild.ativos === esperado,
    'build diz ' + JSON.stringify(doBuild) + ' e a regra do cabeçalho diz ' + esperado);
}());

/* ── 4. OS TRÊS ESTADOS DA PRANCHA ────────────────────────────────────────────
   Erro de credencial, sessão expirada e carregando têm desenhos diferentes. Quem
   sabe em qual estado a tela está é a auth — ela DIZ, num data-estado. A
   alternativa era a tela farejar o texto da mensagem para escolher a cor, que
   quebra na primeira vez que alguém reescrever uma frase. */
checar('existe uma função só para o estado do login',
  (template.match(/function loginEstado\(/g) || []).length === 1,
  'dois lugares decidindo o estado divergem na primeira mudança');
['erro', 'carregando', 'expirada'].forEach(function (estado) {
  checar('a auth declara o estado ' + estado,
    /* o estado chega por duas portas: loginEstado direto, ou mostrarLogin(msg, estado)
       — a segunda e como a sessao expirada se declara. As duas contam. */
    template.indexOf("loginEstado('" + estado + "'") > 0 || template.indexOf("'" + estado + "');") > 0,
    'estado que ninguém declara nunca é desenhado');
});
checar('sessão expirada não aparece duas vezes',
  template.indexOf("if (st) st.textContent = (estado === 'expirada') ? '' : (mensagem || '');") > 0,
  'a pill diz a frase; a linha de mensagem tem de ficar vazia');

/* ── 5. OS DOIS DEFEITOS DE ESPECIFICIDADE, que eu cometi nesta troca ─────────
   A prancha é toda estilo inline, e inline vence a folha. Duas vezes o desenho
   certo não apareceu:
     · a pill de sessão expirada nasce com `hidden` E com display:flex inline —
       hidden=true e display=flex ao mesmo tempo, e todo visitante de primeira
       viagem lia "sua sessão terminou" sobre sessão que nunca existiu;
     · a borda vermelha de erro não pintava, porque o campo tem
       `border:1.5px solid #DCE1EA` no inline. */
checar('o [hidden] vence o display inline da prancha',
  template.indexOf('#login1bExpirada[hidden],') > 0 &&
  template.indexOf('#login1bTime[hidden]{display:none !important;}') > 0,
  'sem isto a pill fica visível para quem nunca logou');
checar('a borda de erro vence o inline da prancha',
  /\.login-1b\[data-estado="erro"\][\s\S]{0,400}border-color:#E51A31 !important;/.test(template),
  'a mensagem aparecia e o campo continuava cinza');

/* ── 6. O DIA DA SEMANA, sem API ───────────────────────────────────────────────
   Sete dias, e sábado e domingo NÃO mandam ninguém para a rua — "hoje tem rua
   pra fazer" no sábado seria a tela cobrando o que ninguém vai fazer. */
checar('a tabela do dia tem os sete dias',
  (template.match(/\{ curto: '(dom|seg|ter|qua|qui|sex|sáb)'/g) || []).length === 7,
  'dia sem linha na tabela cai no fallback e mostra a frase de outro dia');
checar('o dia é o de Brasília, e não o do relógio do aparelho',
  template.indexOf("timeZone: 'America/Sao_Paulo', weekday: 'short'") > 0,
  'um celular com fuso errado abriria a tela num dia diferente do resto do time');
checar('sábado e domingo não mandam ninguém para a rua',
  template.indexOf('A semana<br>começa amanhã') > 0 &&
  template.indexOf('Sábado.<br>A rua descansa') > 0,
  'entusiasmo em dia que não tem rua é a tela cobrando o que não existe');

/* ── 7. PISO DE TOQUE ─────────────────────────────────────────────────────────
   Quem entra nisto entra da rua, no celular, muitas vezes com uma mão. */
checar('os campos têm 44px e o botão 48px',
  (template.match(/height:44px;border:1\.5px solid var\(--line\)/g) || []).length >= 1 &&
  template.indexOf('min-height:48px;border:0;border-radius:12px;background:#E51A31') > 0,
  'alvo menor que 44px erra o dedo de quem está em pé na calçada');

/* ── 8. O QUE SAIU ────────────────────────────────────────────────────────────
   As quatro abas decorativas do briefing ("01 Território / 02 Prioridade / 03
   Presença / 04 Parceria") eram clicáveis e só trocavam uma frase embaixo delas.
   A prancha as tira. Uma checagem negativa: elas passam por estarem ausentes. */
checar('o briefing de quatro abas decorativas não voltou',
  template.indexOf('data-login-stage') < 0 &&
  template.indexOf('login-brief') < 0,
  'quatro cliques que só trocavam uma frase — a prancha os removeu');

/* ══════════════════════════════════════════════════════════════════════════════════════
   UMA HIDRATAÇÃO POR CARGA (10/09/26)
   ══════════════════════════════════════════════════════════════════════════════════════
   MEDIDO na produção, logado como executivo: cada carga fazia TRÊS GET /api/dados com a
   mesma URL (1,0s + 1,4s + 1,6s). Não havia caminho inútil — são três caminhos legítimos
   de boot, cada um para um caso real: o `getSession()` da partida, o
   `onAuthStateChange` com INITIAL_SESSION, e o mesmo com SIGNED_IN/TOKEN_REFRESHED.

   A trava `hidratadoPara` já existia, com um comentário dizendo exatamente que o
   onAuthStateChange dispara mais de uma vez. Ela era LIDA no topo e só MARCADA depois do
   `await` — e os três chegam antes de qualquer um marcar. Trava depois do await não é
   trava para eventos simultâneos.

   Provado fora do navegador antes de mexer no login: com a lógica antiga, três chamadas
   simultâneas davam 3 buscas; com a porteira, 1. Trocar de pessoa durante o voo rehidrata,
   e falhar não tranca a próxima tentativa.
   ══════════════════════════════════════════════════════════════════════════════════════ */
(function () {
  const semCom = s => String(s).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ');
  const i = template.indexOf('async function aplicarSessao(email) {');
  const corpo = i < 0 ? '' : semCom(template.slice(i, template.indexOf('\n}', i)));

  checar('a hidratação tem porteira, e ela vale DURANTE o voo',
    corpo.indexOf('if (hidratando && hidratando.chave === chaveH) return hidratando.promessa;') > -1
      && corpo.indexOf('hidratando = { chave: chaveH, promessa: promessaH };') > -1,
    'sem a promessa em voo, os três caminhos de boot abrem três /api/dados — medido em'
    + ' produção: 1,0s + 1,4s + 1,6s por carga, por pessoa, no 4G da rua');

  checar('e a porteira solta a vez quando a hidratação termina',
    /finally \{ if \(hidratando && hidratando\.promessa === promessaH\) hidratando = null; \}/.test(corpo),
    'porteira que não solta tranca o login depois de uma falha de rede — e ninguém entra');

  checar('a chave da porteira é o e-mail, não um booleano',
    corpo.indexOf("const chaveH = String(email || '').toLowerCase();") > -1,
    'entrar como outra pessoa durante o voo daria a ela o dado da primeira sessão, que é o'
    + ' pior defeito possível neste arquivo');

  checar('e o trabalho de hidratar mora numa função própria',
    template.indexOf('async function hidratarSessao(email) {') > -1,
    'porteira e trabalho no mesmo corpo é o que fez a trava antiga ser lida antes e'
    + ' marcada depois do await');

  /* ══ ESPERA SEM PRAZO NAO E ERRO: E UMA TELA PARADA (14/09/26) ══════════════════
     Julyan: "meu sistema nao entra mais... ta travando". A foto: a tela parada em
     "Entrando... carregando seus dados", sem mensagem e sem botao.

     A autenticacao estava FUNCIONANDO — o last_sign_in_at dele era de 1min27s antes,
     o mais recente do time. O que parava era a carga: `getSession()` e o
     `fetch(/api/dados)` eram as UNICAS chamadas de rede deste arquivo sem deadline, e
     /api/dados baixa ~1,2 MB de snapshot e monta o DATA inteiro. Tres pessoas tentaram
     entrar de novo em 80 segundos achando que tinham errado a senha.

     O prazo e LOCAL de proposito: `comPrazoGlobal` mora ~42 mil linhas abaixo e a carga
     inicial pode chamar `hidratarSessao` antes daquele bloco de script existir —
     trocar um travamento por um ReferenceError no login seria piorar. */
  /* O CORPO CERTO: `corpo` acima e o de `aplicarSessao` (a porteira). Isto mora em
     `hidratarSessao` (o trabalho), e medir no corpo errado da verde sobre nada. */
  const iHid = template.indexOf('async function hidratarSessao(email) {');
  const corpoHid = iHid < 0 ? '' : semCom(template.slice(iHid, template.indexOf('\n}', iHid)));
  checar('as duas esperas do login têm prazo',
    /const \{ data \} = await prazoDoLogin\(supa\.auth\.getSession\(\), PRAZO_DA_CARGA/.test(corpoHid) &&
    // 28/09/26: o endereço vem de v5EnderecoDosDados() (visão de executivo); o prazo é o mesmo
    // 03/12/26 (abrir cedo): o pedido sai antes, numa constante, e a ESPERA por ele continua com prazo
    corpoHid.includes('const pedidoDaCarga = fetch(v5EnderecoDosDados()') &&
    corpoHid.includes('const resp = await prazoDoLogin(pedidoDaCarga, PRAZO_DA_CARGA'),
    'sem prazo, lentidão do servidor vira tela parada para sempre — sem mensagem, sem '
    + 'botão, e a pessoa passa a duvidar da própria senha');

  /* ABRIR CEDO (03/12/26): a tela nasce com a cópia do aparelho. As travas que impedem mostrar dado errado. */
  {
    const iAc = template.indexOf('function abrirCedoServe(');
    const fimAc = template.indexOf('function abrirCedoBanco(', iAc);
    const serve = iAc < 0 ? null : new Function('abrirCedoQuem', 'abrirCedoDia',
      template.slice(iAc, fimAc) + '; return abrirCedoServe;')(
      (e) => String(e).toLowerCase() + '|/api/dados',
      (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d || new Date()));
    const agora = new Date('2026-12-03T19:00:00Z');
    const copia = (quem, dia) => ({ quem, dia, corpo: { dados: { a: 1 }, sessao: { role: 'rep' } } });
    checar('abrir cedo: a cópia da mesma pessoa, do mesmo dia, serve',
      !!serve && serve(copia('ana@x|/api/dados', '2026-12-03'), 'Ana@x', agora) === true, 'sem isto a tela nunca abre cedo');
    /* A PRIMEIRA ABERTURA DO DIA (03/12/26): a cópia de um dia recente abre a tela, MARCADA pela faixa */
    checar('abrir cedo: cópia de ontem serve (a primeira abertura do dia não espera o servidor)',
      !!serve && serve(copia('ana@x|/api/dados', '2026-12-02'), 'ana@x', agora) === true, 'a primeira abertura do dia volta a esperar 2 a 4 s');
    checar('abrir cedo: cópia de 5 dias atrás não serve',
      !!serve && serve(copia('ana@x|/api/dados', '2026-11-28'), 'ana@x', agora) === false, 'dado de uma semana atrás abriria a tela');
    checar('abrir cedo: cópia do mês passado não serve, mesmo sendo de ontem',
      !!serve && serve(copia('ana@x|/api/dados', '2026-11-30'), 'ana@x', new Date('2026-12-01T19:00:00Z')) === false, 'no dia 1º o placar do mês que acabou apareceria como o deste');
    checar('abrir cedo: cópia com dia do futuro ou sem dia não serve',
      !!serve && serve(copia('ana@x|/api/dados', '2026-12-04'), 'ana@x', agora) === false && serve(copia('ana@x|/api/dados', undefined), 'ana@x', agora) === false, 'cópia quebrada abriria a tela');
    {
      const iLer = template.indexOf('function abrirCedoLer(');
      const ler = iLer < 0 ? '' : template.slice(iLer, template.indexOf('function abrirCedoGuardar(', iLer));
      const iHid = template.indexOf('async function hidratarSessao(');
      const hid = iHid < 0 ? '' : template.slice(iHid, iHid + 6000);
      checar('abrir cedo: cópia de outro dia sobe com a faixa dizendo de que dia é',
        ler.includes('ABRIR_CEDO_VELHA = abrirCedoIdade(r.result, agora) > 0 ? r.result.dia : null')
          && hid.includes("if (ABRIR_CEDO_VELHA) abrirCedoFaixa('Dados de ' + abrirCedoRotulo(ABRIR_CEDO_VELHA)"),
        'o número de ontem apareceria hoje sem ninguém saber que é de ontem');
      const iFar = template.indexOf('function farolAplicar(dados, calado)');
      const far = iFar < 0 ? '' : template.slice(iFar, iFar + 900);
      checar('abrir cedo: a faixa só sai quando o dado novo entra',
        far.includes('ABRIR_CEDO_VELHA = null; abrirCedoFaixa(null);') && template.split('abrirCedoFaixa(null)').length === 2,
        'a faixa sumiria com o dado velho ainda na tela, ou ficaria para sempre');
      const iC = template.indexOf('async function abrirCedoConferir(');
      const c = iC < 0 ? '' : template.slice(iC, template.indexOf('function aplicarCargaDaSessao(', iC));
      checar('abrir cedo: servidor mudo ou com erro, a faixa fica e diz',
        c.split('abrirCedoFaixaParou(').length >= 5, 'a pessoa trabalharia o dia inteiro no dado de ontem achando que é o de hoje');
    }
    checar('abrir cedo: cópia de outra pessoa não serve',
      !!serve && serve(copia('bia@x|/api/dados', '2026-12-03'), 'ana@x', agora) === false, 'uma pessoa veria o dado da outra');
    checar('abrir cedo: cópia sem sessão não serve',
      !!serve && serve({ quem: 'ana@x|/api/dados', dia: '2026-12-03', corpo: { dados: {} } }, 'ana@x', agora) === false, 'a tela abriria sem papel');
    const iConf = template.indexOf('async function abrirCedoConferir(');
    const conf = iConf < 0 ? '' : template.slice(iConf, template.indexOf('function aplicarCargaDaSessao(', iConf));
    const i401 = conf.indexOf('resp.status === 401 || resp.status === 403');
    const iApaga = conf.indexOf('await abrirCedoApagar();', i401);
    const iSai = conf.indexOf("signOut({ scope: 'local' })", iApaga);
    checar('abrir cedo: 401/403 por trás apaga a cópia e sai',
      i401 > -1 && iApaga > i401 && iSai > iApaga && iSai - i401 < 400,
      'quem perdeu o acesso continuaria vendo o dado guardado');
    const iBtn = template.indexOf("document.getElementById('perfilSairBtn')");
    const sair = iBtn < 0 ? '' : template.slice(iBtn, template.indexOf('location.reload();', iBtn));
    /* o painel do gestor usa a mesma loja (GV2.cedo*): as travas dele */
    const iG = template.indexOf('GV2.cedoServe = function');
    const fimG = template.indexOf('GV2.cedoLer = function', iG);
    const G = {};
    if (iG > -1) new Function('GV2', template.slice(iG, fimG))(G);
    const lida = { quem: 'ana@x|1,2', dia: '2026-12-03', L: { a: 1 } };
    checar('gestor cedo: leitura da mesma pessoa, time e dia serve',
      !!G.cedoServe && G.cedoServe(lida, 'ana@x|1,2', '2026-12-03') === true, 'sem isto o painel nunca abre cedo');
    checar('gestor cedo: leitura de ontem não serve',
      !!G.cedoServe && G.cedoServe(lida, 'ana@x|1,2', '2026-12-04') === false, 'o painel abriria com os números de ontem');
    checar('gestor cedo: time diferente não serve',
      !!G.cedoServe && G.cedoServe(lida, 'ana@x|1,2,3', '2026-12-03') === false, 'entrou ou saiu alguém e o painel mostraria o time antigo');
    const iAb = template.indexOf('GV2.cedoAbrir = async function');
    const abrir = iAb < 0 ? '' : template.slice(iAb, template.indexOf('GV2.carregar = async function', iAb));
    checar('gestor cedo: a pré-leitura do login volta ao lugar depois da montagem com a cópia',
      abrir.indexOf('const pre0 = GV2.preLeitura;') > -1 && abrir.indexOf('GV2.preLeitura = pre0;') > abrir.indexOf('await GV2.montar(undefined, Lc);'),
      'a leitura de verdade sairia duas vezes ao banco em toda abertura');
    checar('abrir cedo: sair da conta apaga a cópia',
      sair.includes('abrirCedoApagar()'), 'o dado do CRM ficaria no aparelho de quem saiu');
  }

  checar('e o prazo é local, não a função do fim do arquivo',
    template.indexOf('function prazoDoLogin(promessa, ms, rotulo) {') > -1 &&
    template.indexOf('function prazoDoLogin') < template.indexOf('async function hidratarSessao'),
    'comPrazoGlobal é declarada depois, e a carga inicial pode rodar antes do bloco dela '
    + 'existir: seria um ReferenceError no login, que é pior que o travamento');

  checar('e o estouro de prazo diz que a senha está certa',
    /const estourou = e && e\.name === 'PrazoDoLogin';/.test(corpoHid) &&
    template.indexOf('Sua senha está certa — quem demorou foi o servidor') > -1,
    'uma falha de servidor escrita como "falha ao carregar" faz a pessoa trocar a senha '
    + 'de quem não errou nada');
}());

if (falhas) {
  console.error('\nlogin: ' + falhas + ' checagem(ns) reprovada(s) de ' + (ok + falhas) + '.');
  process.exit(1);
}
console.log('login: ' + ok + ' checagens ok — contrato da auth intacto, três estados declarados, '
  + 'nada sensível antes de entrar e piso de toque de quem usa na rua.');
