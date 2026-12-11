// api/dados.js — Etapa 1b (dados atrás do login)
// Função serverless da Vercel. É por AQUI que o cockpit recebe os dados do CRM agora:
// o public/index.html publicado não carrega mais nenhum dado real — só o shell + login.
//
// Fluxo: o navegador loga no Supabase → manda o token de sessão pra cá → esta rota
// valida a sessão, descobre QUEM é (usuarios.json) e devolve o DATA já filtrado:
//   - gestor: tudo (idêntico ao que o build embutia antes).
//   - executivo: o próprio funil completo + resumo agregado dos colegas (sem clientes,
//     notas, gargalos ou coaching dos outros). Corte aprovado em 07/08/26.
//
// FAIL-CLOSED: sem as env vars, sem sessão válida ou sem cadastro no time → nada sai.
// Variáveis de ambiente na Vercel (as mesmas das outras rotas): SUPABASE_URL, SUPABASE_ANON_KEY.

const { montarDadosCompletos, filtrarParaPapel, USUARIOS, usarSnapshot, temSnapshot, faltandoNoSnapshot } = require('../scripts/montar-dados.js');

/* O SNAPSHOT JÁ BAIXADO POR ESTA INSTÂNCIA. Vive fora do handler de propósito: é o que a
   Vercel preserva entre chamadas da mesma instância quente. Some quando ela reciclar, e
   isso não é problema — cache frio é a chamada de antes, não um erro.
   NÃO guarda o DATA montado, só as FONTES cruas: montar custa 3,6 ms (medido) e guardar
   o resultado montado criaria um segundo lugar onde o recorte por papel poderia divergir
   do primeiro — e recorte por papel é o que impede um executivo de ver a carteira do
   colega. Economia de 3,6 ms não paga esse risco. */
const CACHE = { assinatura: null, fontes: null, atualizadoEm: null };
const PLAYBOOK = require('../data/field-sales-playbook.compiled.json');
/* O único capítulo que não desce para executivo — ver o corte na rota do playbook. O nome
   é o da categoria no JSON compilado: se ela for renomeada lá, esta linha vai junto, e a
   suíte do playbook reprova se as duas divergirem. */
const CAPITULO_DE_GESTOR = 'Liderança';
const PRECIFICACAO = require('../data/precificacao.json');
const REALIZADO = require('../lib/realizado.js');
const INSIDE = require('../lib/inside.js');
/* Quem vê a área Inside enquanto ela é teste, e de quem é o dia mostrado por padrão
   (Caio Caiado, closer do Inside, owner 92669210 no HubSpot). */
const INSIDE_TESTE = ['julyan.takeat@gmail.com'];
const INSIDE_REFERENCIA = '92669210';
const INSIDE_CACHE = {};

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  // Dado sensível por sessão — nunca deixar cair em cache compartilhado/CDN.
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ erro: 'Método não permitido' });

  const supaUrl = process.env.SUPABASE_URL;
  const supaAnon = process.env.SUPABASE_ANON_KEY;
  if (!supaUrl || !supaAnon) {
    return res.status(500).json({ erro: 'Servidor sem configuração completa (SUPABASE_URL e SUPABASE_ANON_KEY são obrigatórios). Operação bloqueada por segurança.' });
  }

  // ---- 1. sessão válida + quem está chamando ----
  const auth = req.headers.authorization || '';
  const sessionToken = auth.replace(/^Bearer\s+/i, '');
  if (!sessionToken) return res.status(401).json({ erro: 'Sem sessão. Faça login no cockpit de novo.' });

  let emailLogado = null;
  try {
    const check = await fetch(`${supaUrl}/auth/v1/user`, {
      headers: { Authorization: `Bearer ${sessionToken}`, apikey: supaAnon }
    });
    if (!check.ok) return res.status(401).json({ erro: 'Sessão inválida ou expirada. Faça login de novo.' });
    const user = await check.json();
    emailLogado = (user && user.email) ? String(user.email).toLowerCase() : null;
  } catch (e) {
    return res.status(401).json({ erro: 'Não foi possível validar a sessão.' });
  }
  if (!emailLogado) return res.status(401).json({ erro: 'Sessão sem e-mail associado. Faça login de novo.' });

  // ---- 2. cadastro no time (usuarios.json é a fonte, igual às outras rotas) ----
  const usuario = USUARIOS.find(u => String(u.email).toLowerCase() === emailLogado);
  if (!usuario) {
    return res.status(403).json({ erro: 'E-mail logado não está cadastrado no time. Fale com seu gestor.' });
  }

  // Biblioteca interna sob demanda. Reutiliza esta rota autenticada para não criar uma
  // 13ª Function (limite do plano Vercel Hobby) nem adicionar 400 KB ao login normal.
  if (req.query && req.query.recurso === 'playbook') {
    /* ══ LIDERANÇA É CAPÍTULO DE GESTOR (04/09/26, Julyan) ══════════════════════════
       "essa aba de liderança deveria só aparecer para os managers, apenas esse capitulo
       que vai ser diferente do playbook do executivo".
       O CORTE É AQUI e não na tela: esconder no navegador deixaria o conteúdo viajando
       na resposta, e papel se corta no servidor em todo o resto do app.
       E o corte é de UM capítulo — o executivo continua com as outras 29 páginas e com
       a busca sobre tudo o que ele recebe. */
    const ehGestor = usuario.role === 'manager';
    if (ehGestor) return res.status(200).json({ ok: true, playbook: PLAYBOOK, papel: 'manager' });
    const semLideranca = Object.assign({}, PLAYBOOK, {
      paginas: (PLAYBOOK.paginas || []).filter(p => p.categoria !== CAPITULO_DE_GESTOR),
      categorias: (PLAYBOOK.categorias || []).filter(c => c !== CAPITULO_DE_GESTOR)
    });
    return res.status(200).json({ ok: true, playbook: semLideranca, papel: 'rep' });
  }
  /* ══ ÁREA INSIDE EM TESTE (11/12/26, Julyan: "quero a aba de inside só no meu login pra
     ir testando, e já puxe o Caio Caiado como referência") ═══════════════════════════
     O corte é AQUI: a tela também esconde o botão, mas esconder no navegador não protege
     nada. Só lê o HubSpot (lib/inside.js). Cache de 60 s por dono para não martelar a API
     a cada repintura. */
  if (req.query && req.query.recurso === 'inside') {
    if (!INSIDE_TESTE.includes(emailLogado)) return res.status(403).json({ erro: 'A área Inside ainda está em teste.' });
    const hsToken = process.env.HUBSPOT_TOKEN;
    if (!hsToken) return res.status(503).json({ erro: 'Servidor sem HUBSPOT_TOKEN.' });
    const ownerId = /^\d+$/.test(String(req.query.owner || '')) ? String(req.query.owner) : INSIDE_REFERENCIA;
    const guardado = INSIDE_CACHE[ownerId];
    if (guardado && Date.now() - guardado.em < 60000 && req.query.fresco !== '1') {
      return res.status(200).json(Object.assign({ ok: true, cache: true }, guardado.dados));
    }
    const hsSearch = async (tipo, body) => {
      const r = await fetch('https://api.hubapi.com/crm/v3/objects/' + tipo + '/search', {
        method: 'POST', headers: { Authorization: 'Bearer ' + hsToken, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      });
      if (!r.ok) throw new Error('HubSpot ' + tipo + ' respondeu ' + r.status);
      return r.json();
    };
    const hsGet = async caminho => {
      const r = await fetch('https://api.hubapi.com' + caminho, { headers: { Authorization: 'Bearer ' + hsToken } });
      if (!r.ok) throw new Error('HubSpot ' + r.status);
      return r.json();
    };
    try {
      const dados = await INSIDE.diaDoCloser(hsSearch, hsGet, ownerId, Date.now());
      dados.medidoEm = new Date().toISOString();
      INSIDE_CACHE[ownerId] = { em: Date.now(), dados };
      return res.status(200).json(Object.assign({ ok: true }, dados));
    } catch (e) {
      return res.status(502).json({ erro: 'Não foi possível ler o HubSpot agora: ' + e.message });
    }
  }
  if (req.query && req.query.recurso === 'precificacao') {
    return res.status(200).json({ ok: true, precificacao: PRECIFICACAO });
  }

  /* ════════════════════════════════════════════════════════════════════════════════════
     O CUMPRIDO DE AGORA — o que faz a Minha Daily v2 ser um placar (01/09/26)

     POR QUE PRECISA EXISTIR: o resto desta rota devolve o SNAPSHOT do CRM, que o robô
     atualiza às 11:56, 16:00 e 22:00. Entre 11:56 e 16:00 o número do dia fica parado
     quatro horas. A tese da v2 é "prometido × cumprido AO VIVO": o executivo registra a
     visita e vê a barra andar. Com o snapshot, ele registraria às 14h e a tela só reagiria
     às 16h — que é o contrato estático que a v2 existe para substituir.

     POR QUE MORA AQUI E NÃO NUMA ROTA NOVA: o mesmo motivo já escrito acima para o
     playbook — o plano Hobby da Vercel limita as Functions, e esta rota já valida a sessão
     e sabe quem está chamando. Rota nova seria uma 11ª Function e uma segunda cópia da
     autenticação.

     A CONTA NÃO ESTÁ AQUI: está em lib/realizado.js, a mesma que o robô chama. Se
     estivesse aqui, a tela e a tabela `dailies` responderiam a mesma pergunta de dois
     jeitos, e ninguém saberia qual dos dois números é o dia do executivo.

     QUEM PODE PERGUNTAR PELO DIA DE QUEM: o executivo, só o dele. O gestor pode passar
     ?owner=<id> — é o mesmo corte de papel que o resto da rota já aplica.
     ════════════════════════════════════════════════════════════════════════════════════ */
  if (req.query && req.query.recurso === 'realizado-hoje') {
    const hsToken = process.env.HUBSPOT_TOKEN;
    if (!hsToken) {
      /* fail-closed com motivo legível: a tela precisa distinguir "não deu para medir" de
         "medi e é zero". Zero silencioso viraria "você não fez nada hoje". */
      return res.status(503).json({ erro: 'Servidor sem HUBSPOT_TOKEN — não é possível medir o cumprido agora.' });
    }
    /* 'manager' é o papel no cadastro (data/usuarios.json), e é assim que o resto do
       projeto testa — filtrarParaPapel em scripts/montar-dados.js compara com 'manager'.
       Eu havia escrito 'gestor' aqui, o que deixaria o gestor sem poder consultar o dia
       de ninguém: papel que nunca casa vira permissão que nunca existe. */
    const ehGestor = String(usuario.role) === 'manager';
    const ownerPedido = req.query.owner ? String(req.query.owner) : null;
    if (ownerPedido && !ehGestor && ownerPedido !== String(usuario.ownerId)) {
      return res.status(403).json({ erro: 'Você só pode consultar o seu próprio dia.' });
    }
    const ownerId = ownerPedido || (usuario.ownerId != null ? String(usuario.ownerId) : null);
    if (!ownerId) {
      /* executivo em onboarding, sem owner no HubSpot: não há o que medir, e dizer isso é
         melhor que devolver quatro zeros como se fosse resultado. */
      return res.status(200).json({ ok: true, semOwner: true, motivo: 'Sem owner no HubSpot ainda — o placar começa quando o funil começar.' });
    }

    const hsSearch = async (tipo, body) => {
      const r = await fetch('https://api.hubapi.com/crm/v3/objects/' + tipo + '/search', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + hsToken, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!r.ok) throw new Error('HubSpot ' + tipo + ' respondeu ' + r.status);
      return r.json();
    };

    try {
      /* Os negócios do executivo com a DATA DE ENTRADA em cada etapa que conta. É esta
         lista que responde "avançou/propôs hoje" — e ela vem do HubSpot, não do snapshot,
         porque a pergunta é sobre agora. Uma busca, não uma por etapa. */
      const propsEtapa = REALIZADO.ETAPAS_DE_AVANCO
        .concat([REALIZADO.STAGES_REALIZADO.demoProposta])
        .map(id => 'hs_v2_date_entered_' + id);
      const deals = await hsSearch('deals', {
        filterGroups: [{ filters: [
          { propertyName: 'pipeline', operator: 'EQ', value: REALIZADO.PIPELINE_REALIZADO },
          { propertyName: 'hubspot_owner_id', operator: 'EQ', value: ownerId },
          /* só o que foi tocado nas últimas 48h pode ter entrado numa etapa hoje —
             filtrar aqui evita trazer o funil inteiro do executivo a cada minuto. */
          { propertyName: 'hs_lastmodifieddate', operator: 'GTE', value: String(Date.now() - 48 * 3600 * 1000) }
        ] }],
        properties: ['dealname'].concat(propsEtapa),
        limit: 100
      });
      const r = await REALIZADO.realizadoDeHoje(hsSearch, ownerId, { negocios: deals.results || [] });
      return res.status(200).json(Object.assign({ ok: true, ownerId, medidoEm: new Date().toISOString() }, r));
    } catch (e) {
      /* erro do HubSpot NÃO pode virar zero na tela: a barra desceria e o executivo veria
         pontos desaparecerem. A tela mantém o último número e mostra "sem medir agora". */
      return res.status(502).json({ erro: 'Não foi possível medir agora: ' + e.message });
    }
  }

// OTIMIZAÇÃO (19/08/26, Julyan: "o site tá cada vez mais pesado, tem algo que
// conseguimos otimizar sem perder nada do conteúdo") — achado real: em objetos de
// negócio (críticos, quentes, funil), ~50% dos campos vêm `null` do HubSpot (ex.:
// `email`, `cnpj_cpf`, `mrr`, `data_da_reuniao` — a maioria dos negócios não passou
// daquela etapa ainda). Cada `"campo":null` ocupa espaço no JSON sem carregar
// NENHUMA informação (o front-end já trata campo ausente exatamente igual a `null`
// — nenhum lugar do código faz `'campo' in objeto`, checado antes desta mudança).
// Remove essas chaves recursivamente, cortando ~metade do peso das listas grandes
// sem tirar um único dado que o usuário realmente vê.
function removerNulosRecursivo(valor) {
  if (Array.isArray(valor)) return valor.map(removerNulosRecursivo);
  if (valor && typeof valor === 'object') {
    const limpo = {};
    for (const chave in valor) {
      const v = valor[chave];
      if (v === null) continue;
      limpo[chave] = removerNulosRecursivo(v);
    }
    return limpo;
  }
  return valor;
}

  /* ══ O SNAPSHOT VEM DA TABELA, NAO DO REPOSITORIO (02/09/26) ══════════════════════
     Julyan: "bora tirar o dado do repositório e jogar pro supabase". O motivo esta no
     comentario do robo e no da migracao: cada rodada commitava data/*.json, todo commit
     gera um deploy na Vercel, e o teto de 100 deploys/dia limitava a atualizacao a ~15
     rodadas — obrigando um cooldown de 20 minutos no webhook do HubSpot.

     LE COM A SERVICE KEY, E TEM QUE SER ELA. A tabela esta com RLS ligada e SEM policy:
     anon e authenticated nao leem nada. Isso e deliberado — o conteudo e o CRM inteiro do
     time, e a unica coisa que pode sair daqui e o recorte que filtrarParaPapel faz para o
     papel de quem pediu. Abrir a tabela para authenticated entregaria a carteira dos
     colegas a qualquer executivo logado.

     SEM A SERVICE KEY NO AMBIENTE, cai no arquivo e diz isso na resposta. Nao e erro: e o
     estado de um ambiente que ainda nao tem a variavel.

     UMA FALHA AQUI NAO DERRUBA A TELA. Tabela fora do ar, resposta fora de formato ou
     tempo esgotado caem no arquivo commitado, que continua sendo gravado pelo robo nesta
     etapa. A tela informa a origem, e e por isso que ela informa: durante a virada, a
     unica pergunta que importa e se producao esta sendo servida pelo Supabase ou pelo
     arquivo — e adivinhar isso olhando numeros iguais e impossivel. */
  async function lerSnapshotDoSupabase() {
    const servico = process.env.SUPABASE_SERVICE_KEY;
    if (!servico) return { fonte: 'arquivo', motivo: 'sem SUPABASE_SERVICE_KEY no ambiente' };
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);
    try {
      /* ══ PERGUNTA BARATA ANTES DA CARA (11/09/26) ═══════════════════════════════════
         Medido: montar o DATA custa 3,6 ms e serializar a resposta 2,6 ms — a CPU não é o
         custo desta rota. O custo é esta leitura: `conteudo` das seis chaves são ~1,2 MB
         (hubspot.json sozinho tem 880 KB), baixados a cada login e a cada vez que o farol
         pede dado novo, mesmo quando nada mudou.

         Então primeiro se pergunta só a ASSINATURA — chave + atualizado_em, algumas
         centenas de bytes. Igual à da última chamada NESTA instância? O conteúdo que já
         está na memória do módulo serve, e ele é o mesmo dado, não um dado mais velho:
         a validade foi conferida agora, contra a tabela. Diferente? Baixa tudo, pelo
         caminho de sempre.

         NÃO É TTL de propósito. Cache com prazo serve dado velho por definição, e esta
         rota é o que a tela mostra depois de 'carregando seus dados' — servir o funil de
         um minuto atrás porque o prazo não venceu seria mentir sobre frescor num produto
         cuja primeira lei é que todo número diz de onde vem. */
      const assinatura = await (async function () {
        try {
          const a = await fetch(`${supaUrl}/rest/v1/cockpit_snapshot?select=chave,atualizado_em`, {
            signal: ctrl.signal,
            headers: { apikey: servico, Authorization: `Bearer ${servico}` }
          });
          if (!a.ok) return null;
          const ls = await a.json();
          if (!Array.isArray(ls) || !ls.length) return null;
          return ls.map(l => String(l.chave) + '@' + String(l.atualizado_em)).sort().join('|');
        } catch (e) { return null; }   /* qualquer tropeço aqui cai no caminho completo */
      }());

      if (assinatura && CACHE.assinatura === assinatura && CACHE.fontes) {
        /* `usarSnapshot` é o que efetivamente instala as fontes no módulo de montagem, e
           ele precisa rodar de novo: a instância é a mesma, mas o estado do módulo pode
           ter sido trocado por outra chamada no meio. É barato — são referências. */
        const trocadasC = usarSnapshot(CACHE.fontes);
        const temHubspotC = trocadasC.indexOf('hubspot') >= 0;
        return {
          fonte: !trocadasC.length ? 'arquivo' : (temHubspotC ? (trocadasC.length === 6 ? 'supabase' : 'supabase-parcial') : 'misto'),
          motivo: null, chaves: trocadasC, atualizadoEm: CACHE.atualizadoEm, reaproveitado: true
        };
      }

      const r = await fetch(`${supaUrl}/rest/v1/cockpit_snapshot?select=chave,conteudo,atualizado_em`, {
        signal: ctrl.signal,
        headers: { apikey: servico, Authorization: `Bearer ${servico}` }
      });
      if (!r.ok) return { fonte: 'arquivo', motivo: 'tabela respondeu ' + r.status };
      const linhas = await r.json();
      if (!Array.isArray(linhas) || !linhas.length) {
        return { fonte: 'arquivo', motivo: 'tabela ainda vazia' };
      }
      const fontes = {};
      let maisRecente = null;
      linhas.forEach(l => {
        if (!l || !l.chave || l.conteudo == null) return;
        fontes[l.chave] = l.conteudo;
        if (!maisRecente || String(l.atualizado_em) > maisRecente) maisRecente = String(l.atualizado_em);
      });
      const trocadas = usarSnapshot(fontes);
      /* guardado SÓ depois de a leitura completa ter dado certo, e com a assinatura que
         a produziu — assinatura sem conteúdo, ou conteúdo sem assinatura, é cache que
         responde por um dado que não tem. */
      if (assinatura) { CACHE.assinatura = assinatura; CACHE.fontes = fontes; CACHE.atualizadoEm = maisRecente; }
      /* A FONTE E DECIDIDA PELO 'hubspot', nao por 'alguma chave'. Ele e o snapshot do
         CRM: os outros cinco sao complementos (texto da IA, comparativo semanal, status
         da rodada). Dizer 'supabase' porque o sync-status de 90 bytes veio da tabela,
         enquanto os 884 KB do funil vieram do arquivo, seria um relatorio que mente na
         unica pergunta que ele existe para responder. 'misto' e um estado real e tem
         nome proprio - e o estado normal enquanto os outros scripts nao publicarem. */
      const temHubspot = trocadas.indexOf('hubspot') >= 0;
      const fonte = !trocadas.length ? 'arquivo' : (temHubspot ? (trocadas.length === 6 ? 'supabase' : 'supabase-parcial') : 'misto');
      return { fonte: fonte,
        motivo: trocadas.length ? (temHubspot ? null : 'a tabela tem complementos, mas o funil veio do arquivo') : 'tabela sem nenhuma chave conhecida',
        chaves: trocadas, atualizadoEm: maisRecente };
    } catch (e) {
      return { fonte: 'arquivo', motivo: (e && e.name === 'AbortError') ? 'tabela demorou mais de 6s' : ('erro ao ler a tabela: ' + (e && e.message)) };
    } finally { clearTimeout(t); }
  }

  // ---- 3. monta e filtra ----
  try {
    const procedencia = await lerSnapshotDoSupabase();
    /* AUSENCIA DE SNAPSHOT E ERRO, NAO TELA COM ZEROS. Sem o dado do CRM — nem na tabela
       nem no arquivo — "0 negocios em aberto" seria uma afirmacao sobre o funil, e nao ha
       funil nenhum para afirmar. Melhor uma mensagem que diz o que aconteceu. */
    if (!temSnapshot()) {
      /* QUAL PECA FALTOU (03/09/26). temSnapshot() passou a exigir DUAS coisas: o funil
         (hubspot) e o quadro de executivos (narrativas — montarDadosCompletos abre com
         Object.keys(narrativas.reps)). Desde que narrativas.json saiu do git ele nao esta
         mais no pacote do deploy e a UNICA fonte dele e a tabela; uma leitura que falhe
         deixa a tela sem uma pessoa. Dizer so "o snapshot do CRM" mandaria procurar no
         lugar errado: as duas chegam pelo mesmo caminho e quebram por motivos diferentes. */
      const faltando = faltandoNoSnapshot();
      return res.status(503).json({
        erro: 'Falta ' + (faltando.join(' e ') || 'o snapshot do CRM') + ' agora (' +
          (procedencia.motivo || 'origem desconhecida') +
          '). A próxima carga do robô resolve; nada foi perdido.'
      });
    }
    const completo = montarDadosCompletos();
    /* visão de executivo para o gestor (28/09/26) — a mesma regra da cockpit-dados do APP:
       só quem já é gestor e tem dono no HubSpot; o recorte sai como o de executivo. */
    const visaoExecutivo = usuario.role === 'manager' && !!usuario.ownerId && req.query && req.query.visao === 'executivo';
    const quem = visaoExecutivo ? Object.assign({}, usuario, { role: 'rep' }) : usuario;
    const dados = removerNulosRecursivo(filtrarParaPapel(completo, quem));
    /* AÇÃO DE CAMPO VAI PARA O APP (31/08/26). Decidido na reunião com o RPA: o Cockpit vira
       a aba de gestão dentro do app de campo, e o mapa é a aba operacional que fica aberta na
       rua. Ligar, mandar WhatsApp e navegar têm que entrar no app — é ele que sabe registrar
       o que aconteceu depois. A tela já sabe fazer isso; só falta o endereço do app.
       Enquanto PWA_DEEP_LINK não existir no ambiente, nada muda: tel: liga, wa.me abre,
       Maps navega. Ligar a transição é uma variável de ambiente, não um deploy de código. */
    const pwaDeepLink = String(process.env.PWA_DEEP_LINK || '').trim();
    if (/^https?:\/\//i.test(pwaDeepLink)) {
      dados.pwa = { deepLink: pwaDeepLink };
    }
    return res.status(200).json({
      sessao: Object.assign({ email: usuario.email, role: quem.role, ownerId: usuario.ownerId, nome: usuario.nome, aComecar: !!usuario.aComecar }, visaoExecutivo ? { visaoDeGestor: true } : {}),
      /* A ORIGEM VIAJA NA RESPOSTA. Nao e telemetria: e como se confere, em producao, se a
         virada funcionou — e como se descobre depois que a tela voltou a ser servida pelo
         arquivo sem ninguem perceber. */
      procedencia: { fonte: procedencia.fonte, motivo: procedencia.motivo || null,
        chaves: procedencia.chaves || [], atualizadoEm: procedencia.atualizadoEm || null },
      dados
    });
  } catch (e) {
    return res.status(500).json({ erro: 'Falha ao montar os dados: ' + String(e.message || e) });
  }
};
