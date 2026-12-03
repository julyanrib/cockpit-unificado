// api/mudar-etapa-negocio.js
// Função serverless da Vercel — mesma arquitetura de api/criar-tarefa-rota.js: o
// navegador nunca conhece o HUBSPOT_TOKEN; manda dealId + a etapa nova + o token de
// sessão do Supabase, e esta rota valida tudo antes de escrever no HubSpot.
//
// Objetivo (Julyan, 14/08/26): "o executivo tem que poder limpar o lead... pelo
// cockpit... e registrar automaticamente no HubSpot". Este arquivo cobre a parte de
// AVANÇAR/VOLTAR ETAPA. Destinos: as 6 etapas abertas do funil (Prospecção → Ag.
// Pagamento), mais Enviado Onboarding (15/08), Reciclagem (17/08) e PERDIDO (02/09).
// Ganho (1396006162) continua fora de propósito: quem move para lá é o ASAAS quando o
// pagamento confirma, não uma pessoa.
// A frase antiga deste bloco dizia que Perdido tinha ficado fora "nesta rodada" e que
// mudar isso pediria uma rota nova. Não pediu: o que Perdido precisava era de uma
// exigência (o motivo) e de duas isenções na regra de pulo — 12 linhas, não uma rota.
//
// Variáveis de ambiente na Vercel: HUBSPOT_TOKEN, SUPABASE_URL, SUPABASE_ANON_KEY.

let USUARIOS = [];
try {
  const raw = require('../../data/usuarios.json');
  USUARIOS = Array.isArray(raw) ? raw : (raw.usuarios || []);
} catch (e) { USUARIOS = []; }

const { buscarDealAutorizado } = require('../hubspot-deal-guard');

// Mesma ordem canônica usada em todo o resto do cockpit (ORDEM_ETAPAS_FUNIL /
// ORDEM_FUNIL_FICHA no template) — repetida aqui só pra VALIDAR que a etapa pedida é
// uma das permitidas; nunca decide nada sozinha, é apenas a lista de permitidas.
// ATUALIZAÇÃO (15/08/26, Julyan): "ele pode enviar pra onboarding... ele pode
// movimentar pelo cockpit, faça isso" — 1396006163 (Enviado Onboarding) adicionada
// como 7ª etapa alcançável, na sequência natural logo depois de Ag. Pagamento. Isso
// NÃO altera a automação dessa etapa (troca de pipeline + grupo de WhatsApp) — é o
// MESMO PATCH genérico de dealstage que qualquer outra transição já usa; do lado do
// HubSpot, não existe diferença entre "moveu pelo Cockpit" e "moveu na tela do
// HubSpot". "Ganho" (1396006162) FICA DE FORA de propósito: Julyan confirmou que essa
// etapa só é alcançada automaticamente pelo próprio ASAAS quando o pagamento
// confirma — nenhum humano move negócio pra lá manualmente, então não faz sentido
// como destino aqui.
// PEDIDO (17/08/26, Julyan): "adicionar a etapa reciclagem em nosso funil, como já
// fez com enviado onboarding" — 1398311191 (Reciclagem) adicionada como etapa
// alcançável. Sem automação de RPA/ASAAS/WhatsApp amarrada a ela (diferente de
// Ag.Pagamento/Enviado Onboarding) — resgatar um lead esfriado de volta pro funil
// é uma ação comercial comum, não precisa de nenhuma trava especial.
// PEDIDO (02/09/26, Julyan): "criar a etapa perdido, mas sem puxar retroativo para nao
// sujar o cockpit". A etapa já existia no pipeline (1396006164, "Perdido") — o que não
// existia era o Cockpit poder escrever nela: o comentário no topo deste arquivo registra
// que Perdido ficou fora de propósito em 14/08. Entra agora, com uma diferença que
// importa: é a ÚNICA etapa cujo campo obrigatório não é um dado de venda, é o MOTIVO.
// Perda sem motivo não ensina nada, e o Cockpit já tem uma leitura inteira em cima de
// motivo_do_perdido (a assinatura de perda do executivo). Sem o motivo, mover para
// Perdido pelo Cockpit iria alimentar 'Sem motivo preenchido' — quer dizer, pioraria
// justamente o relatório que essa etapa existe para alimentar.
// GANHO ENTRA NA ESCADA, NO FIM (10/09/26). A escada tem de ser idêntica à da tela
// (ORDEM_ETAPAS_FUNIL) — há uma guarda no build sobre isso, porque divergir faz a tela
// oferecer movimento que a rota recusa. No fim, nenhum índice existente desloca:
// 'Ag. Pagamento → Onboarding' segue valendo e 'Ag. Pagamento → Ganho' segue barrado.
const ETAPAS_ABERTAS = ['1395880469', '1396005401', '1395880470', '1395880471', '1395880472', '1395880473', '1396006163', '1398311191', '1396006162'];
const ETAPA_GANHO = '1396006162';
const ETAPA_RECICLAGEM = '1398311191';
const ETAPA_PERDIDO = '1396006164';
// Todo destino que esta rota aceita. Separado de ETAPAS_ABERTAS de propósito: aquela é a
// ESCADA (usada pela regra de não pular fase), esta é a PORTEIRA (o que é destino válido).
// Misturar as duas faria Perdido virar um degrau do funil e bloquear 'Prospecção → Perdido'
// como se fosse pulo de fase — o oposto do que se quer: desistir é permitido de onde for.
// GANHO É DEGRAU, NÃO DESTINO (10/09/26). Ele entra em ETAPAS_ABERTAS para a régua de
// pulo calcular certo a origem de quem SAI dele, e sai daqui porque mover um negócio
// para Ganho é afirmar que pagou: quem afirma isso é o ASAAS na confirmação, não uma
// pessoa. É a mesma decisão de 15/08, e o pedido de 10/09 foi VER a etapa e poder ir
// dela para o Onboarding — os dois convivem.
const ETAPAS_DESTINO = ETAPAS_ABERTAS.filter(e => e !== ETAPA_GANHO).concat([ETAPA_PERDIDO]);

// BLOCO 54 (14/08/26) — espelho das propriedades condicionais obrigatórias vistas
// diretamente no pipeline Field Sales do HubSpot. Esta allowlist é a fronteira de
// escrita; um navegador comprometido não pode escolher outras propriedades do CRM.
const PROPS_PERMITIDAS = ['dealname', 'email', 'cnpj_cpf', 'celular', 'cep', 'bairro', 'cidade', 'logradouro', 'numero',
  'origem_do_lead', 'gargalo_operacional', 'nome_do_sistema', 'plano_apresentado',
  'valor_de_mrr', 'pacote_contratado', 'adicional', 'tipo_de_pagamento',
  'periodo_contratado', 'amount', 'mrr', 'deseja_criar_perfil_no_asaas_',
  'qual_maior_desafio_', 'informacoes_sobre_o_maior_desafio', 'data_da_reuniao',
  'reuniao_agendada', 'description', 'motivo_do_perdido',
  /* 04/09/26 — a Kelly preencheu o motivo e a frase do cliente, clicou em "Mover para
     Perdido" e levou "Propriedade nao permitida por esta rota". O campo e coletado por
     CAMPOS_POR_ETAPA['1396006164'] desde 03/09 e esta lista nunca o recebeu: duas listas
     que precisam concordar, e nada as comparava (agora a guarda 19 compara).
     A propriedade existe no HubSpot com este nome exato, label "Observacao Perdido" —
     nao houve mudanca la. */
  'observacao__desqualificado',
  /* 01/10/26 — a janela "Enviar para onboarding" do kanban (docs/09). A propriedade
     existe no HubSpot com este nome exato, label "Cliente vai montar ou clonar
     cardápio?", e é a que o pipeline de onboarding já lê. Nada criado lá. */
  'cliente_vai_montar_ou_clonar_cardapio_',
  /* 02/10/26 — a janela completa de "Enviar para onboarding": os MESMOS campos que o app
     manda nessa etapa (src/constants/stages.ts), conferidos no HubSpot. cardapio_da_loja
     não está aqui de propósito: quem escreve nele é o servidor, com o id do arquivo que
     ele mesmo subiu (subirCardapios). */
  'estrutura_do_cliente', 'quando_vai_comecar_a_usar', 'perfil_do_cliente', 'instagram',
  'criar_grupo_automaticamente_', 'multilojas_', 'regime_fiscal',
  'quantidade_de_mesas_e_sequencia', 'quantidade_e_sequencia_das_comandas',
  'senha_do_certificado_digital', 'numero_csc', 'stonecode', 'observacoes',
  'links_dos_cardapios', 'formato_do_cardapio',
  /* 18/11/26 — bônus de parceiro na passagem para o onboarding (pedido do Guilherme).
     Os dois existem no HubSpot com estes nomes exatos, conferidos via get_properties:
     indicou_bonus_cliente é booleano ("Indicou bônus para o cliente?") e bonus_escolhido
     é enumeração de caixas de seleção ("Qual bônus?"). A janela do kanban e a folha do
     PWA mandam os dois; o segundo só quando o primeiro é Sim. */
  'indicou_bonus_cliente', 'bonus_escolhido'];

// Exigências para ENTRAR em cada etapa. Este mapa é a barreira de integridade do
// servidor; o mapa equivalente no template existe só para orientar a interface.
const PROPS_OBRIGATORIAS_POR_ETAPA = {
  '1395880469': ['origem_do_lead'],
  '1396005401': [],
  /* CELULAR ENTRA NO DECISOR (10/09/26). Ele era exigido na CRIACAO em Prospeccao e
     saiu de la: medido no funil, 40 dos 85 negocios em Prospeccao estao sem celular
     (47%) — a exigencia cobrava um dado que a metade nao tem. No Decisor a medicao diz
     que ela e de graca: 13 negocios, ZERO sem celular.
     O ESPELHO DO CLIENTE E CAMPOS_POR_ETAPA['1395880470'], e quem compara as duas
     listas e checarObrigatoriasEspelhadas() no build — guarda que nasceu junto com
     esta linha, porque eu escrevi neste comentario que a guarda 19 ja comparava e fui
     conferir depois: ela confere PERMISSAO, nao EXIGENCIA. Divergir aqui reprova. */
  '1395880470': ['celular', 'gargalo_operacional', 'nome_do_sistema'],
  /* DEMO/PROPOSTA PASSA A EXIGIR O VALOR (02/09/26, revisão das propriedades com o
     Julyan). Esta etapa não exigia NADA, e o MRR só era pedido na Negociação — uma
     etapa depois de a proposta existir. Medido no pipeline: dos 22 negócios em
     Demo/Proposta, UM tinha valor_de_mrr. Proposta sem valor não é proposta que se possa
     medir, e medir na etapa seguinte é medir tarde.
     data_da_reuniao entra junto porque é o que separa 'apresentei' de 'marquei': sem ela
     a etapa aceita um negócio que nunca teve reunião. */
  '1395880471': ['valor_de_mrr', 'plano_apresentado', 'data_da_reuniao'],
  '1395880472': ['plano_apresentado', 'valor_de_mrr'],
  /* AG. PAGAMENTO PARA DE PEDIR amount E mrr (02/09/26). Ela pedia os TRÊS campos de
     dinheiro à mão, e foi isso que produziu a divergência que eu medi no pipeline:
       valor_de_mrr 403 x mrr 244,33 (NGW) · 349 x 299 (O Minas) · 450 x 449 (Adega 12)
       e um caso com mrr 900 num contrato TRIMESTRAL de 900 — o total no campo mensal.
     A consolidação em UM campo digitado (valor_de_mrr, com os outros dois derivados) foi
     tentada em 02/09 e DESFEITA em 03/09: os dois campos que ela apagava são os que a
     automação de fora (RPA/ASAAS) lê para gerar o link de pagamento. Três lugares para
     digitar o mesmo número são três lugares para errar — mas um lugar a menos do que a
     automação precisa é o negócio parado. A reconciliação, se vier, é com o RPA na
     frente e com o Julyan decidindo. */
  /* AMOUNT E MRR, COMO ERA — REVERTIDO EM 03/09/26. Em 02/09 eu troquei os dois por
     valor_de_mrr aqui e no formulario. Estes dois campos sao o que o RPA/ASAAS le para
     gerar o link de pagamento, e a etapa tinha aviso escrito desde 15/08 para nao ser
     tocada. Exigir aqui o que o formulario pede e o que impede o executivo de digitar
     tudo e ainda tomar recusa. */
  '1395880473': ['dealname', 'email', 'cnpj_cpf', 'celular', 'cep', 'numero',
    'pacote_contratado', 'adicional', 'tipo_de_pagamento', 'periodo_contratado',
    'amount', 'mrr', 'deseja_criar_perfil_no_asaas_', 'qual_maior_desafio_',
    'informacoes_sobre_o_maior_desafio'],
  // Enviado Onboarding não pede NADA de novo — o contrato inteiro (plano, adicional,
  // MRR, telefone, etc.) já foi coletado quando o negócio entrou em Ag. Pagamento.
  // Esta etapa é confirmação de pagamento, não coleta de dado.
  '1396006163': [],
  // Perdido exige O MOTIVO, e só ele. É a única exigência desta rota que não é dado de
  // venda: é o que transforma uma derrota em informação. Um clique a mais no pior
  // momento do negócio é o único preço, e ele se paga na Daily seguinte.
  '1396006164': ['motivo_do_perdido'],
  // Reciclagem também não pede nada — resgatar um lead de volta é uma ação de 1
  // clique, sem fricção. Se no futuro fizer sentido registrar "por que esfriou",
  // isso entra aqui como campo opcional, nunca obrigatório (senão o resgate vira
  // trabalho extra e ninguém usa).
  '1398311191': []
};

const VALORES_PERMITIDOS = {
  origem_do_lead: ['Rua', 'Indicação', 'Casa dos Dados', 'Instagram', 'Ads', 'GoogleMaps', 'Familia', 'Eventos'],
  gargalo_operacional: ['Fila', 'Falta de Garçom', 'Falta de Gestão', 'Sem fidelização', 'Demora na divisão de contas', 'Estoque'],
  plano_apresentado: ['Básico (PDV + delivery)', 'Básico (PDV + mesa + delivery)', 'Inovação', 'Pro', 'Enterprise'],
  pacote_contratado: ['Básico', 'Básico (delivery e balcão)', 'Inovação', 'Inovação (delivery e balcão)', 'Profissional', 'Profissional (delivery e balcão)', 'Enterprise', 'Enterprise (delivery e balcão)', 'Upsell', 'Produtos Personalizados', 'Básico (Delivery)', 'Básico (PDV Balcão)', 'Básico (Delivery + PDV Balcão)', 'Intermediário (Delivery + PDV Balcão + PDV Mesa)', 'Apenas Cardapio'],
  adicional: ['Sem adicionais', 'Fiscal SN', 'Maquininha POS', 'Cashback', 'Tablet', 'IA Conversacional (TEKA)', 'Totem de Autoatendimento', 'Multilojas', 'Campanhas Personalizadas', 'Fiscal LP / LR', 'IA de Fechamento', 'TEF', 'Precificação Dinâmica', 'Display ou Comandas', 'Dark Kitchen', 'Conciliação Bancária', 'Rota Inteligente', 'Gerente Financeiro - IA', 'Reserva de Mesa', 'Automação Wpp', 'Ficha Técnica'],
  tipo_de_pagamento: ['À Vista', 'Crédito'],
  periodo_contratado: ['Mensal', 'Trimestral', 'Semestral', 'Anual'],
  deseja_criar_perfil_no_asaas_: ['true', 'false'],
  reuniao_agendada: ['true', 'false'],
  indicou_bonus_cliente: ['true', 'false'],
  /* bonus_escolhido NÃO entra nesta lista, de propósito: são 46 parceiros hoje e o time
     cadastra parceiro novo no HubSpot sem passar por aqui. Uma cópia da lista recusaria o
     parceiro recém-criado e travaria a passagem para o onboarding inteira — por um bônus.
     Quem valida o valor é o próprio HubSpot, que devolve o erro com o nome da opção. */
  qual_maior_desafio_: ['Problemas com Atendimento', 'Gestão Financeira', 'Problemas de Gestão', 'Problemas em Fidelizar o Cliente', 'Gerenciar várias lojas', 'Controle Fiscal', 'Operação', 'Suporte do sistema', 'Todas as opções'],
  // As seis opções REAIS da propriedade motivo_do_perdido no HubSpot, conferidas via
  // get_properties em 02/09/26 (o rótulo de 'Reembolso' aparece como 'Estorno' na tela do
  // CRM, mas o valor gravado é 'Reembolso' — é o valor que vale aqui). Digitar um sétimo
  // motivo criaria uma fatia nova no gráfico de perda que ninguém pediu.
  //
  // 'SEM RETORNO' CONTINUA AQUI DE PROPOSITO (03/09/26), embora a TELA nao ofereca mais.
  // O Julyan aposentou a opcao: medido nos 981 perdidos de 90 dias, 'Outros' (42%) e 'Sem
  // retorno' (30%) somam 72% de motivos que nao sao decisao do cliente — e 'Sem retorno' e
  // a AUSENCIA de decisao, que pertence a `motivo_saida_cadencia`.
  //
  // Esta lista e WHITELIST DE VALIDACAO: remover um valor daqui faz esta rota RECUSAR
  // qualquer escrita que o traga. O Cockpit nao e o unico escritor — o PWA move etapa pela
  // mesma porta —, e aposentar a opcao quebrando o outro escritor seria trocar um problema
  // de relatorio por um problema de campo. Servidor TOLERA o que existe; tela nao OFERECE
  // o que aposentamos. testar-kanban-etapas guarda essa assimetria, tela dentro do
  // servidor, e continua reprovando o caso perigoso: a tela oferecer valor que o servidor
  // recusa, que trava a passagem de etapa na cara do executivo.
  motivo_do_perdido: ['Preço', 'Funcionalidade', 'Sem retorno', 'Reembolso', 'Não quer mudar de sistema', 'Outros']
};

// PISO REMOVIDO EM 03/09/26 (Julyan: "NAO TEMOS VALOR MINIMO E MAXIMO NESSAS ETAPAS, O
// TICKET DE 349 E O IDEAL Q DEVEMOS VENDER, MAS NAO E OBRIGATORIO"). A lista fica VAZIA
// em vez de o bloco sair: o mecanismo de piso continua aqui, desarmado e com a razao
// escrita, para o dia em que existir um piso de verdade. Piso apagado do codigo volta
// como numero magico solto.
// Historico do que ele causava: negocio fechado a 299 era RECUSADO na gravacao, e o
// executivo nao conseguia mover a etapa de um contrato que ja estava assinado. O mesmo
// piso foi tirado da rota do MRR em 15/08 (ver atualizar-mrr.js) e sobreviveu nesta.
// O comentario antigo dizia: piso comercial do time (R$349/mês, regra do Julyan) — a
// checagem do navegador é conveniência, esta é a que vale.
const PISO_VALOR = 349;
const PROPS_COM_PISO = [];
const PROPS_NUMERICAS = ['amount', 'valor_de_mrr', 'mrr'];

/* ══ UM CAMPO DIGITADO, DOIS DERIVADOS (02/09/26) ═══════════════════════════════════
   O pipeline tem três campos de dinheiro e eles não são a mesma coisa:
     valor_de_mrr — o mensal. É o único que uma pessoa digita.
     mrr          — também mensal, e DIVERGIA do primeiro onde os dois existiam.
     amount       — o total do PERÍODO. Provado no dado: Naha sushi 838 trimestral com
                    amount 2.514; Beto restaurante 465 semestral com amount 2.790.
   Somar amount como MRR infla por 3 ou por 6. E dois campos mensais preenchíveis à mão
   não têm como concordar — medido: 4 divergências em 40 negócios, e um caso com o total
   do trimestre no campo mensal.
   Daqui em diante o servidor DERIVA os dois: mrr é espelho de valor_de_mrr (fica porque
   automações do HubSpot podem ler) e amount é valor_de_mrr x meses do período. Se o
   cliente mandar amount ou mrr, o valor derivado sobrescreve — não é validação, é fonte
   única. Sem período conhecido, amount não é inventado: fica como está. */
const MESES_DO_PERIODO = { 'Mensal': 1, 'Trimestral': 3, 'Semestral': 6, 'Anual': 12 };
/* DERIVAR NUNCA SOBRESCREVE O QUE A PESSOA DIGITOU (corrigido em 03/09/26).
   A versao anterior derivava mrr e amount de valor_de_mrr e mandava por cima do que
   veio no pedido. Em Ag. Pagamento isso apagava, em silencio, exatamente os dois campos
   que o executivo preenche para o RPA gerar o link — o negocio chega naquela etapa com
   valor_de_mrr das etapas anteriores, entao a derivacao SEMPRE vencia.

   Agora a derivacao serve so de preenchimento de lacuna: se o pedido trouxe o campo, o
   valor do pedido manda. Isso mantem o que a derivacao resolvia (Demo/Proposta e
   Negociacao pedem so o mensal, e mrr/amount ficavam vazios no HubSpot) sem tirar a
   caneta da mao de quem esta na frente do cliente. */
function derivarDinheiro(finais, propriedades) {
  const mensal = Number(finais.valor_de_mrr);
  if (!isFinite(mensal) || mensal <= 0) return propriedades;
  const veio = chave => Object.prototype.hasOwnProperty.call(propriedades, chave);
  const saida = { ...propriedades };
  if (!veio('mrr')) saida.mrr = String(mensal);
  const meses = MESES_DO_PERIODO[String(finais.periodo_contratado || '').trim()];
  if (meses && !veio('amount')) saida.amount = String(Number((mensal * meses).toFixed(2)));
  return saida;
}

// ══ CEP E CNPJ SO DIGITOS (04/09/26) ══════════════════════════════════════════════
// O HubSpot RECUSA a escrita inteira quando eles chegam pontuados — medido em auditoria:
// "cep: Enter only numbers and letters, not special characters like -". O executivo
// digita 29050-000 porque e assim que se escreve um CEP. Conferido no CRM: os 543
// negocios com o campo preenchido guardam so digitos, entao limpar aqui e escrever no
// formato que a base ja usa. A tela tambem limpa; esta e a ultima linha, para os
// caminhos que nao passam por ela.
const PROPS_SO_DIGITOS = { cep: 8, cnpj_cpf: 14 };
// == DIGITO VERIFICADOR DE CPF E CNPJ (04/09/26) ===================================
// O RPA do Asaas recusa documento invalido e avisa por WhatsApp horas depois, com o
// contrato ja assinado — medido em auditoria. O caso do dia foi um CNPJ com 13 digitos
// em vez de 14: um zero a menos. A tela ja confere; esta e a ultima linha.
// Aceita CPF (11) e CNPJ (14) porque a base tem os dois no mesmo campo.
function cpfEhValido(d) {
  if (d.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(d)) return false;
  for (let corte = 9; corte <= 10; corte++) {
    let soma = 0;
    for (let i = 0; i < corte; i++) soma += Number(d[i]) * (corte + 1 - i);
    let dv = (soma * 10) % 11;
    if (dv === 10) dv = 0;
    if (dv !== Number(d[corte])) return false;
  }
  return true;
}
function cnpjEhValido(d) {
  if (d.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(d)) return false;
  const pesos = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  for (const corte of [12, 13]) {
    const p = pesos.slice(13 - corte);
    let soma = 0;
    for (let i = 0; i < corte; i++) soma += Number(d[i]) * p[i];
    const resto = soma % 11;
    const dv = resto < 2 ? 0 : 11 - resto;
    if (dv !== Number(d[corte])) return false;
  }
  return true;
}
function conferirCpfCnpj(digitos) {
  if (digitos.length === 11) return cpfEhValido(digitos) ? null : 'CPF invalido — confira o numero.';
  if (digitos.length === 14) return cnpjEhValido(digitos) ? null : 'CNPJ invalido — confira o numero.';
  return 'CPF tem 11 digitos e CNPJ tem 14 — vieram ' + digitos.length + '.';
}

// == TAMANHO MINIMO QUE O HUBSPOT EXIGE (04/09/26) =================================
// Medido em producao: o CRM recusou a mudanca de etapa inteira com "Insira pelo menos 50
// caracteres — informacoes_sobre_o_maior_desafio". A tela ja avisa e trava; esta e a
// ultima linha, para quem nao passa por ela. O conector nao expoe essa regra: ela so
// aparece quando o HubSpot recusa, entao cada uma descoberta vira uma linha aqui.
const PROPS_TAMANHO_MINIMO = { informacoes_sobre_o_maior_desafio: 50 };

function soDigitos(chave, texto) {
  if (!(chave in PROPS_SO_DIGITOS)) return { valor: texto, erro: null };
  const d = String(texto).replace(/[^0-9]/g, '');
  if (d.length > PROPS_SO_DIGITOS[chave]) {
    return { valor: null, erro: `"${chave}" tem ${d.length} dígitos e o HubSpot aceita ${PROPS_SO_DIGITOS[chave]}.` };
  }
  /* o documento tambem passa pelo digito verificador — ver conferirCpfCnpj */
  if (chave === 'cnpj_cpf') {
    const problema = conferirCpfCnpj(d);
    if (problema) return { valor: null, erro: problema };
  }
  return { valor: d, erro: null };
}

function limparPropriedades(bruto) {
  if (!bruto || typeof bruto !== 'object') return { propriedades: {}, erro: null };
  const propriedades = {};
  for (const [chave, valor] of Object.entries(bruto)) {
    if (!PROPS_PERMITIDAS.includes(chave)) {
      return { propriedades: null, erro: `Propriedade não permitida por esta rota: "${chave}".` };
    }
    // String vazia é uma escrita válida no HubSpot: significa limpar a propriedade.
    // Antes ela era descartada, mas a API respondia sucesso e o valor antigo reaparecia.
    if (valor == null || String(valor).trim() === '') {
      propriedades[chave] = '';
      continue;
    }
    const texto = String(valor).trim();
    /* O NÚMERO DO ENDEREÇO TEM 5 CARACTERES NO HUBSPOT (01/10/26): recusar aqui, com a
       frase do que fazer, em vez de deixar o HubSpot devolver "MAX_LENGTH" em inglês. */
    if (chave === 'numero' && texto.length > 5) {
      return { propriedades: null, erro: 'O Número do endereço aceita até 5 caracteres no HubSpot ("' + texto + '"). Deixe só o número da porta, como 1520 ou S/N.' };
    }
    if (PROPS_NUMERICAS.includes(chave)) {
      const n = Number(texto);
      if (!isFinite(n) || n <= 0) return { propriedades: null, erro: `Valor inválido em "${chave}".` };
      if (PROPS_COM_PISO.includes(chave) && n < PISO_VALOR) return { propriedades: null, erro: `"${chave}" abaixo do piso de R$${PISO_VALOR}.` };
      propriedades[chave] = String(n);
      continue;
    }
    if (VALORES_PERMITIDOS[chave]) {
      const valores = chave === 'adicional' ? texto.split(';').map(v => v.trim()).filter(Boolean) : [texto];
      const invalidos = valores.filter(v => !VALORES_PERMITIDOS[chave].includes(v));
      if (invalidos.length) return { propriedades: null, erro: `Valor inválido em "${chave}".` };
      if (chave === 'adicional' && valores.includes('Sem adicionais') && valores.length > 1) {
        return { propriedades: null, erro: '"Sem adicionais" não pode ser combinado com outro adicional.' };
      }
    }
    if (chave === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto)) {
      return { propriedades: null, erro: 'E-mail inválido.' };
    }
    if (texto.length > 2000) return { propriedades: null, erro: `"${chave}" é longo demais.` };
    /* e o minimo, que e a recusa mais cara: derruba a passagem depois de os outros 14
       campos ja terem sido preenchidos. Ver PROPS_TAMANHO_MINIMO. */
    const minimo = PROPS_TAMANHO_MINIMO[chave] || 0;
    if (minimo && texto.length < minimo) {
      return { propriedades: null, erro: `"${chave}" precisa de pelo menos ${minimo} caracteres — vieram ${texto.length}.` };
    }
    /* CEP e CNPJ so digitos, e o documento passa pelo digito verificador — depois da
       trava de tamanho, nunca antes: um `continue` aqui em cima ja deixou a trava morta. */
    const limpo = soDigitos(chave, texto);
    if (limpo.erro) return { propriedades: null, erro: limpo.erro };
    propriedades[chave] = limpo.valor;
    continue;
  }
  /* Bônus escolhido com "Não indicou" é contradição: o onboarding leria um bônus que o
     executivo disse não ter oferecido. Recusa aqui, com a frase, em vez de gravar os dois. */
  if (propriedades.indicou_bonus_cliente === 'false' && propriedades.bonus_escolhido) {
    return { propriedades: null, erro: 'Bônus escolhido só vale quando "Indicou bônus para o cliente?" é Sim.' };
  }
  return { propriedades, erro: null };
}

function campoPreenchido(valor) {
  return valor != null && String(valor).trim() !== '';
}

function validarExigenciasEtapa(deal, novaEtapa, propriedades, extras) {
  const atuais = deal.properties || {};
  const finais = { ...atuais, ...propriedades };
  /* GARGALO ESCRITO (14/10/26, Julyan: "o texto vale para avançar"). gargalo_operacional é lista
     fechada no HubSpot; quando a dor real não está nela, o executivo escreve. Esse texto conta
     como o gargalo exigido pela etapa e vira nota no negócio (ver o handler); o campo de lista
     fica como estava. */
  if (extras && extras.gargaloOutro && !campoPreenchido(finais.gargalo_operacional)) finais.gargalo_operacional = extras.gargaloOutro;
  const obrigatorias = PROPS_OBRIGATORIAS_POR_ETAPA[novaEtapa] || [];
  const movendo = String(atuais.dealstage || '') !== String(novaEtapa);

  // Ao mover, a etapa precisa ficar integralmente válida. Numa edição inline da etapa
  // atual, não bloqueamos saneamento de dados legados, mas impedimos apagar um campo
  // que é obrigatório naquela etapa.
  const faltantes = movendo
    ? obrigatorias.filter(prop => !campoPreenchido(finais[prop]))
    : obrigatorias.filter(prop => Object.prototype.hasOwnProperty.call(propriedades, prop) && !campoPreenchido(finais[prop]));
  if (!faltantes.length) return null;
  return `A etapa de destino exige: ${faltantes.join(', ')}.`;
}

const SAIDAS_DA_RECICLAGEM = ['1395880469', '1396005401'];
function validarMovimentoEtapa(deal, novaEtapa) {
  const atual = String((deal.properties || {}).dealstage || '');
  // Reciclagem (resgate) não é um degrau do funil — é um bucket lateral. Um negócio
  // parado em QUALQUER etapa aberta pode ser resgatado de volta pra lá, e um negócio
  // resgatado pode voltar a avançar depois. A regra "não pula fase" existe pra
  // impedir pular Prospecção→Ag.Pagamento direto, não se aplica aqui.
  if (String(novaEtapa) === ETAPA_RECICLAGEM) return null;
  // PERDIDO ISENTO NOS DOIS SENTIDOS. Ida: desistir é legítimo de qualquer etapa — exigir
  // que o negócio 'suba' até Negociação para poder ser perdido produziria etapa falsa no
  // histórico só para poder desistir. Volta: perda marcada por engano tem que ter
  // desfazer, senão o Cockpit oferece um botão sem saída — e o executivo aprende a nunca
  // usá-lo, que é o mesmo que a etapa não existir.
  if (String(novaEtapa) === ETAPA_PERDIDO) return null;
  // DO PERDIDO TAMBÉM SÓ SE VOLTA PARA O COMEÇO (03/12/26, Julyan: "fecha a brecha"). A volta era livre para
  // desfazer perda marcada por engano, e virou atalho: Reciclagem → Perdido → Ag. Pagamento. O desfazer continua
  // existindo: Prospecção, Visita ou Reciclagem (esta já saiu acima), e dali o negócio avança etapa por etapa.
  if (atual === ETAPA_PERDIDO) {
    return SAIDAS_DA_RECICLAGEM.indexOf(String(novaEtapa)) >= 0 ? null
      : 'Do Perdido o negócio volta para Prospecção, Visita ou Reciclagem. De lá ele avança etapa por etapa.';
  }
  // DA RECICLAGEM SÓ SE VOLTA PARA O COMEÇO (03/12/26, Julyan: "restrinja a reciclagem a prospecção e visita").
  // A saída era livre, e Prospecção → Reciclagem → Ag. Pagamento em dois gestos contornava o "não pula fase".
  // O resgate recomeça em Prospecção ou Visita e dali avança etapa por etapa.
  if (atual === ETAPA_RECICLAGEM) {
    return SAIDAS_DA_RECICLAGEM.indexOf(String(novaEtapa)) >= 0 ? null
      : 'Da Reciclagem o negócio volta para Prospecção ou Visita. De lá ele avança etapa por etapa.';
  }
  const iAtual = ETAPAS_ABERTAS.indexOf(atual);
  const iNova = ETAPAS_ABERTAS.indexOf(String(novaEtapa));
  if (iAtual >= 0 && iNova > iAtual + 1) {
    return 'O pipeline Field Sales não permite pular fases. Conclua a próxima etapa antes de avançar.';
  }
  return null;
}

/* ══ AS ETAPAS EM QUE O NEGOCIO SAI DA MAO DO EXECUTIVO ═══════════════════════════════
   Onboarding e Ganho: vendeu, a entrega e de outro time. Perdido: acabou.
   Reciclagem NAO entra — reciclar e justamente combinar um toque novo, e a tarefa dele
   e o proximo passo desse toque. */
/* PERDIDO NÃO CONCLUI NADA (02/12/26, Julyan: "deixa as tarefas, não conclui nada no Perdido"). As tarefas do
   HubSpot nunca são concluídas por automação: concluir somava toque que ninguém deu. Só Ganho e Onboarding,
   em que a venda já saiu da mão do executivo. */
const ETAPAS_QUE_ENCERRAM_TAREFAS = [ETAPA_GANHO, '1396006163'];

/* ══ AG. PAGAMENTO É INTOCÁVEL DEPOIS QUE A COBRANÇA SAI (26/09/26) ═════════════════
   Decisão do Julyan (handoff App de Campo v4.1, decisão 7): entrar em Ag. Pagamento É
   emitir a cobrança — os 15 campos que o RPA/ASAAS lê para gerar o link (amount e mrr
   entre eles; ver o bloco de 03/09 acima). Daí até o Pago nenhuma propriedade do negócio
   muda: um MRR corrigido depois do link sair gera cobrança diferente do contrato, e
   ninguém percebe até o cliente reclamar. Agora o executivo emite pelo celular, então a
   trava não pode depender de esconder botão: é aqui.
   Daqui o negócio só SAI para Reciclagem ou Perdido (Perdido leva só o motivo). O
   Onboarding vem depois do Ganho, que é o ASAAS quem marca. */
const ETAPA_AG_PAGAMENTO = '1395880473';
const SAIDAS_DE_AG_PAGAMENTO = [ETAPA_RECICLAGEM, ETAPA_PERDIDO];
const PROPS_NA_SAIDA_PARA_PERDIDO = ['motivo_do_perdido', 'observacao__desqualificado'];

function travaAgPagamento(deal, novaEtapa, propriedades) {
  const atual = String((deal.properties || {}).dealstage || '');
  if (atual !== ETAPA_AG_PAGAMENTO) return null;
  if (String(novaEtapa) === ETAPA_AG_PAGAMENTO) return 'Cobrança emitida: nenhum dado muda até o Pago.';
  if (!SAIDAS_DE_AG_PAGAMENTO.includes(String(novaEtapa))) {
    return 'Cobrança emitida: daqui o negócio só vai para Reciclagem ou Perdido. O Onboarding vem depois do Ganho, que o ASAAS marca quando o pagamento cai.';
  }
  const podem = String(novaEtapa) === ETAPA_PERDIDO ? PROPS_NA_SAIDA_PARA_PERDIDO : [];
  const extras = Object.keys(propriedades || {}).filter(k => !podem.includes(k));
  if (extras.length) return 'Cobrança emitida: nenhum dado muda até o Pago (veio: ' + extras.join(', ') + ').';
  return null;
}

/* Fecha as tarefas ABERTAS do negocio. Devolve {fechadas, erro} — best-effort, e nunca
   silenciosa: a etapa ja mudou quando isto roda, entao falhar aqui nao pode desfazer a
   venda, mas tarefa que sobra aberta e o defeito que isto existe para resolver. */
/* ══ DOIS LADOS AO MESMO TEMPO (01/10/26, docs/09 §5 linha 37) ═════════════════════
   O kanban manda `etapaEsperada`: a etapa em que o cartão estava na tela dele. Se o
   HubSpot já está em OUTRA etapa, alguém mudou antes (o mapa, outra aba, o próprio
   HubSpot) — vale o primeiro, e o segundo recebe 409 com a etapa de verdade, para a
   tela levar o cartão para lá em vez de sobrescrever.
   Opcional de propósito: quem não manda o campo (o app, as rotas antigas) segue igual.
   E se a etapa atual JÁ É o destino, não há conflito — os dois quiseram a mesma coisa,
   e a escrita segue para gravar as propriedades que vieram junto.
   Quem moveu sai do histórico do app (client_stage_changes); é complemento: sem ele a
   tela diz "alguém" e o conflito vale do mesmo jeito. */
/* ══ O PINO MUDA DE ETAPA NA HORA (auditoria 02/11/26) ═══════════════════════════════════
   O PATCH gravava só no HubSpot; o pino (clients.etapa) só mudava quando o robô publicava o
   snapshot (até 2 h, nada no fim de semana). Quem mudava pelo Cockpit, pela Ficha ou pela Fila
   via o mapa com a etapa velha. Depois do PATCH aceito, o rótulo vai ao pino — os mesmos
   rótulos do gatilho etapa_do_pino_pelo_snapshot. Complemento: falhou, a etapa já está no
   HubSpot e o robô alcança depois; a resposta não muda. */
const ROTULO_DA_ETAPA = {
  '1395880469': 'Prospecção', '1396005401': 'Visita', '1395880470': 'Conversa com decisor',
  '1395880471': 'Demo/Proposta', '1395880472': 'Negociação', '1395880473': 'Ag. Pagamento',
  '1396006163': 'Enviado Onboarding', '1398311191': 'Reciclagem', '1396006162': 'Ganho',
  '1396006164': 'Perdido', '1396007427': 'Backlog'
};
async function etapaNoPino(dealId, etapa) {
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_KEY;
  const rotulo = ROTULO_DA_ETAPA[String(etapa)];
  if (!url || !chave || !rotulo) return;
  try {
    await fetch(url + '/rest/v1/clients?id_hubspot=eq.' + encodeURIComponent(dealId) + '&status=eq.lead&is_archived=eq.false', {
      method: 'PATCH',
      headers: { apikey: chave, Authorization: 'Bearer ' + chave, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ etapa: rotulo })
    });
  } catch (e) { /* complemento: o robô alcança */ }
}

async function quemMoveuPorUltimo(dealId, etapa) {
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !chave) return null;
  try {
    const h = { apikey: chave, Authorization: 'Bearer ' + chave };
    const rc = await fetch(url + '/rest/v1/clients?select=id&id_hubspot=eq.' + encodeURIComponent(dealId) + '&limit=1', { headers: h });
    const c = rc.ok ? (await rc.json())[0] : null;
    if (!c || !c.id) return null;
    const rs = await fetch(url + '/rest/v1/client_stage_changes?select=created_by_name,created_at,to_stage_id,origem&client_id=eq.'
      + encodeURIComponent(c.id) + '&order=created_at.desc&limit=1', { headers: h });
    const m = rs.ok ? (await rs.json())[0] : null;
    if (!m || String(m.to_stage_id) !== String(etapa)) return null;
    return { por: m.created_by_name || null, em: m.created_at || null, onde: m.origem === 'cockpit-kanban' ? 'no Cockpit' : 'no mapa' };
  } catch (e) { return null; }
}

/* ══ O CARDÁPIO ANEXADO (02/10/26) ══════════════════════════════════════════════════
   A janela de onboarding manda o arquivo em base64; ele sobe para o Files do HubSpot e o
   id vai em cardapio_da_loja, junto da mudança de etapa. Falhou: NADA muda — a etapa fica
   onde está e a mensagem diz para mandar o link no lugar. */
const ETAPA_ONBOARDING = '1396006163';
const LIMITE_ANEXOS = 6 * 1024 * 1024;
async function subirCardapios(token, dealId, anexos) {
  const ids = [];
  let total = 0;
  for (const a of anexos) {
    const nome = String((a && a.nome) || 'cardapio').replace(/[^A-Za-z0-9._ -]+/g, '_').slice(0, 120) || 'cardapio';
    let bytes;
    try {
      const bin = atob(String((a && a.base64) || ''));
      bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    } catch (e) {
      return { erro: 'O arquivo "' + nome + '" não chegou inteiro. Anexe de novo, ou mande o link do cardápio.' };
    }
    total += bytes.length;
    if (!bytes.length) return { erro: 'O arquivo "' + nome + '" chegou vazio. Anexe de novo, ou mande o link do cardápio.' };
    if (total > LIMITE_ANEXOS) return { erro: 'Os anexos passam de 6 MB. Compacte o cardápio ou mande o link.' };
    const form = new FormData();
    form.append('file', new Blob([bytes], { type: String((a && a.tipo) || 'application/octet-stream') }), nome);
    form.append('folderPath', '/cockpit/cardapios/' + String(dealId));
    form.append('options', JSON.stringify({ access: 'PRIVATE', overwrite: false }));
    let r, d;
    try {
      r = await fetch('https://api.hubapi.com/files/v3/files', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: form });
      d = await r.json().catch(() => ({}));
    } catch (e) {
      return { erro: 'Não consegui falar com o HubSpot para subir "' + nome + '". Tente de novo, ou mande o link do cardápio.' };
    }
    if (!r.ok || !d || !d.id) {
      return { erro: 'O HubSpot não aceitou o cardápio "' + nome + '" (' + ((d && d.message) || ('HTTP ' + r.status)) + '). Mande o link do cardápio no lugar do anexo.' };
    }
    ids.push(String(d.id));
  }
  return { ids: ids };
}

async function fecharTarefasDoNegocio(token, dealId) {
  try {
    const r = await fetch(
      `https://api.hubapi.com/crm/v4/objects/deals/${encodeURIComponent(dealId)}/associations/tasks?limit=100`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!r.ok) return { fechadas: 0, erro: 'HTTP ' + r.status + ' ao listar as tarefas do negocio' };
    const lista = await r.json().catch(() => ({}));
    const ids = ((lista && lista.results) || []).map(x => String(x.toObjectId || x.id || '')).filter(Boolean);
    if (!ids.length) return { fechadas: 0, erro: null };

    /* SO AS ABERTAS. Ler antes de escrever custa uma chamada e evita marcar como
       concluida uma tarefa que alguem ja tinha fechado — o historico do CRM ficaria
       com a data errada, e data errada em historico e pior do que tarefa aberta. */
    const rl = await fetch('https://api.hubapi.com/crm/v3/objects/tasks/batch/read', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ properties: ['hs_task_status'], inputs: ids.map(id => ({ id: id })) })
    });
    if (!rl.ok) return { fechadas: 0, erro: 'HTTP ' + rl.status + ' ao ler o status das tarefas' };
    const det = await rl.json().catch(() => ({}));
    const abertas = ((det && det.results) || [])
      .filter(x => String((x.properties || {}).hs_task_status || '') !== 'COMPLETED')
      .map(x => String(x.id));
    if (!abertas.length) return { fechadas: 0, erro: null };

    const ru = await fetch('https://api.hubapi.com/crm/v3/objects/tasks/batch/update', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        inputs: abertas.map(id => ({ id: id, properties: { hs_task_status: 'COMPLETED' } }))
      })
    });
    if (!ru.ok) return { fechadas: 0, erro: 'HTTP ' + ru.status + ' ao fechar as tarefas' };
    return { fechadas: abertas.length, erro: null };
  } catch (e) {
    return { fechadas: 0, erro: 'excecao ao fechar tarefas: ' + String(e.message || e) };
  }
}

async function notaDoGargaloEscrito(token, dealId, ownerId, usuario, texto) {
  try {
    const corpo = 'Gargalo (escrito pelo executivo): ' + texto + '\n\n— ' + ((usuario && usuario.nome) || 'executivo') + ' (via app)';
    const criar = await fetch('https://api.hubapi.com/crm/v3/objects/notes', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ properties: { hs_note_body: corpo, hs_timestamp: String(Date.now()), hubspot_owner_id: ownerId || undefined } })
    });
    const data = await criar.json().catch(() => ({}));
    if (!criar.ok || !data.id) return { ok: false, erro: data.message || 'nota recusada' };
    const assoc = await fetch(`https://api.hubapi.com/crm/v4/objects/notes/${data.id}/associations/default/deals/${encodeURIComponent(dealId)}`, {
      method: 'PUT', headers: { Authorization: `Bearer ${token}` }
    });
    return assoc.ok ? { ok: true, id: data.id } : { ok: false, erro: 'nota criada mas não associada' };
  } catch (e) {
    return { ok: false, erro: String(e.message || e) };
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Método não permitido' });

  const token = process.env.HUBSPOT_TOKEN;
  const supaUrl = process.env.SUPABASE_URL;
  const supaAnon = process.env.SUPABASE_ANON_KEY;
  if (!token || !supaUrl || !supaAnon) {
    return res.status(500).json({ erro: 'Servidor sem configuração completa (HUBSPOT_TOKEN, SUPABASE_URL e SUPABASE_ANON_KEY são obrigatórios). Operação bloqueada por segurança.' });
  }

  // ---- 1. sessão Supabase válida (mesmo padrão de criar-tarefa-rota.js) ----
  let emailLogado = null;
  const auth = req.headers.authorization || '';
  const sessionToken = auth.replace(/^Bearer\s+/i, '');
  if (!sessionToken) return res.status(401).json({ erro: 'Sem sessão. Faça login no cockpit de novo.' });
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

  // ---- 2. papel de quem chamou ----
  const usuario = USUARIOS.find(u => String(u.email).toLowerCase() === emailLogado);
  if (!usuario) return res.status(403).json({ erro: 'E-mail logado não está cadastrado no time.' });

  // ---- 3. dados do pedido ----
  const { dealId, novaEtapa, propriedades } = req.body || {};
  if (!dealId || !novaEtapa) return res.status(400).json({ erro: 'Faltam campos obrigatórios: dealId e novaEtapa.' });
  if (!ETAPAS_DESTINO.includes(String(novaEtapa))) {
    return res.status(400).json({ erro: 'Etapa inválida — esta rota move entre as etapas abertas do funil e Perdido.' });
  }

  const limpeza = limparPropriedades(propriedades);
  if (limpeza.erro) return res.status(400).json({ erro: limpeza.erro });
  const gargaloOutro = String((req.body && req.body.gargaloOutro) || '').trim().slice(0, 200);

  try {
    // Nunca confia em owner/pipeline/etapa enviados pelo navegador. O HubSpot é a
    // fonte de verdade e é consultado imediatamente antes de qualquer escrita.
    const guard = await buscarDealAutorizado({
      token, dealId, usuario, propriedades: PROPS_PERMITIDAS
    });
    if (guard.erro) return res.status(guard.erro.status).json({ erro: guard.erro.mensagem });
    /* o conflito vem ANTES da regra de movimento: da etapa nova, o pulo pode ser outro, e
       a pessoa leria "não se pula fase" quando o que houve foi alguém mexer antes dela */
    const esperada = req.body && req.body.etapaEsperada ? String(req.body.etapaEsperada) : null;
    const atualNoCrm = String((guard.deal.properties || {}).dealstage || '');
    if (esperada && atualNoCrm && atualNoCrm !== esperada && atualNoCrm !== String(novaEtapa)) {
      const quem = await quemMoveuPorUltimo(dealId, atualNoCrm);
      return res.status(409).json({
        erro: 'Este negócio já mudou de etapa antes de você.',
        conflito: { etapa: atualNoCrm, por: quem && quem.por, em: quem && quem.em, onde: quem && quem.onde }
      });
    }
    const erroMovimento = validarMovimentoEtapa(guard.deal, String(novaEtapa));
    if (erroMovimento) return res.status(400).json({ erro: erroMovimento });
    const erroTrava = travaAgPagamento(guard.deal, String(novaEtapa), limpeza.propriedades);
    if (erroTrava) return res.status(409).json({ erro: erroTrava });
    const erroExigencias = validarExigenciasEtapa(guard.deal, String(novaEtapa), limpeza.propriedades, { gargaloOutro });
    if (erroExigencias) return res.status(400).json({ erro: erroExigencias });

    /* DINHEIRO DERIVADO, DEPOIS DA VALIDACAO E ANTES DA ESCRITA. Depois porque a
       exigencia da etapa e sobre o que a PESSOA preencheu; antes porque o PATCH e um so
       e tudo tem que ir junto. O derivado PREENCHE LACUNA e nao sobrescreve: campo que
       veio no pedido manda — ver derivarDinheiro(). */
    const finaisParaDerivar = { ...(guard.deal.properties || {}), ...limpeza.propriedades };
    // Saindo de Ag. Pagamento nada é derivado: mrr e amount são do contrato emitido.
    const saindoDeAgPagamento = String((guard.deal.properties || {}).dealstage || '') === ETAPA_AG_PAGAMENTO;
    const propriedadesFinais = saindoDeAgPagamento ? limpeza.propriedades : derivarDinheiro(finaisParaDerivar, limpeza.propriedades);

    /* o cardápio sobe ANTES do PATCH: se não subir, a etapa não muda */
    const anexos = Array.isArray(req.body && req.body.anexos) ? req.body.anexos : [];
    if (anexos.length) {
      if (String(novaEtapa) !== ETAPA_ONBOARDING) return res.status(400).json({ erro: 'Anexo de cardápio só vai junto do envio ao onboarding.' });
      if (anexos.length > 5) return res.status(400).json({ erro: 'Até 5 arquivos de cardápio por envio. Compacte numa pasta só.' });
      const subida = await subirCardapios(token, dealId, anexos);
      if (subida.erro) return res.status(502).json({ erro: subida.erro });
      propriedadesFinais.cardapio_da_loja = subida.ids.join(';');
    }

    // Etapa e propriedades no MESMO PATCH de propósito: se fossem duas chamadas e a
    // segunda falhasse, o negócio ficaria na etapa nova sem os dados que a etapa exige
    // — exatamente o buraco que este bloco existe pra fechar. Uma escrita, tudo ou nada.
    const resp = await fetch(`https://api.hubapi.com/crm/v3/objects/deals/${encodeURIComponent(dealId)}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ properties: { ...propriedadesFinais, dealstage: String(novaEtapa) } })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return res.status(resp.status).json({ erro: 'HubSpot recusou a mudança de etapa: ' + (data.message || 'sem mensagem'), detalhe: data });
    }
    await etapaNoPino(dealId, novaEtapa);
    /* ══ E AS TAREFAS PENDENTES ACABAM COM ELE (11/09/26) ═══════════════════════════
       Julyan: "enviado pra onboarding nao precisa ir pras tarefas da aba hoje".
       Medido no CRM antes de mexer: 12 tarefas abertas em negocios que ja estavam em
       Onboarding, oito delas do Marco, uma vencendo no proprio dia. O cockpit ja nao
       CRIAVA passo ao mover para ca; o que faltava era fechar o que a etapa anterior
       tinha deixado aberto.
       Depois do PATCH de proposito: a etapa e o que importa, e ela ja esta gravada. */
    let tarefas = { fechadas: 0, erro: null };
    /* EM LOTE NÃO CONCLUI (auditoria 05/10/26). O "limpar o funil" do app manda vários para
       Perdido de uma vez; concluir as tarefas deles somaria "toques realizados" que ninguém deu
       (tm10ToqueRealizado conta COMPLETED). Quem chama com fecharTarefas: false fica com as
       tarefas como estão. Um negócio movido sozinho continua fechando as dele. */
    const fecharTarefas = !(req.body && req.body.fecharTarefas === false);
    /* o gargalo escrito vira nota no negócio (depois do PATCH: a etapa já está gravada; se a
       nota falhar, a etapa fica e a resposta diz) */
    let notaGargalo = null;
    if (gargaloOutro) notaGargalo = await notaDoGargaloEscrito(token, dealId, guard.ownerId, usuario, gargaloOutro);
    if (fecharTarefas && ETAPAS_QUE_ENCERRAM_TAREFAS.includes(String(novaEtapa))) {
      tarefas = await fecharTarefasDoNegocio(token, dealId);
    }
    return res.status(200).json({
      ok: true, id: dealId, novaEtapa: String(novaEtapa),
      propriedadesGravadas: Object.keys(limpeza.propriedades),
      tarefasFechadas: tarefas.fechadas,
      tarefasFalhou: tarefas.erro,
      notaGargalo,
      url: `https://app.hubspot.com/contacts/24373118/record/0-3/${dealId}`
    });
  } catch (e) {
    return res.status(500).json({ erro: 'Falha ao falar com o HubSpot: ' + String(e.message || e) });
  }
};

// Para o teste (scripts/testar-trava-ag-pagamento.cjs).
module.exports.travaAgPagamento = travaAgPagamento;
