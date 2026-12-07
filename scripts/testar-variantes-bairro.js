// AS VARIAÇÕES DE NOME DE BAIRRO DA CASA DOS DADOS (15/10/26).
//
// A carga de 15/10 trouxe 540 recém-abertos e 47 ficaram sem dono: "Penha de França", "Vila
// Carrão", "Vila Maria Baixa", "Jardim Sao Paulo(Zona Norte)"… O roteador casa o bairro exato e o
// filtro do robô casava por pedaço do nome — e o pedaço também trazia "Chácara Santana" (Zona Sul)
// por causa de "Santana" (Zona Norte). Este teste guarda os dois lados: a variação conferida cai
// no dono certo, e o bairro de fora continua sem dono (e o robô nem o importa).
//
// Rode com: node scripts/testar-variantes-bairro.js
const { regraDoTerritorio } = require('../lib/territorios.js');

let falhas = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) falhas++; };
const dono = (b) => { const r = regraDoTerritorio('São Paulo', b); return r && r.owner ? r.nome : null; };

for (const [b, quem] of [
  /* 28/10/26: a zona leste passou do Fabio para o Allef (o Fabio saiu do time). O que este
     teste protege é a NORMALIZAÇÃO do nome do bairro — acento, caixa, parêntese colado —, não
     quem é o dono; o nome aqui é só o rótulo do caso. */
  /* 06/11/26: o Allef ficou só com Moema, Tatuapé e Guarulhos; a zona leste (Penha, Carrão, Mooca…) ficou sem
     dono e foi para a lista de baixo. A normalização segue provada nos bairros que têm dono. */
  /* 07/12/26: o Julyan deu ao Allef Itaim Bibi, Vila Olímpia, Vila Nova Conceição, Moema e Indianópolis; Tatuapé e Guarulhos ficaram sem dono. */
  ['ITAIM BIBI', 'Allef'], ['Vila Olimpia', 'Allef'], ['VILA NOVA CONCEICAO', 'Allef'], ['MOEMA', 'Allef'], ['Indianopolis', 'Allef'],
  /* 07/12/26: o Julyan deu ao Sérgio a rota Lapa/Barra Funda/Pompeia/Perdizes/Freguesia do Ó/Casa Verde; a zona norte de cima (Santana, Vila Maria, Brasilândia...) ficou sem dono. O par vivo do mesmo defeito agora é Lapa (Sérgio) × Alto da Lapa (sem dono). */
  ['CASA VERDE ALTA', 'Sérgio'], ['Casa Verde Média', 'Sérgio'], ['Freguesia do O', 'Sérgio'], ['LIMAO', 'Sérgio'],
  ['Agua Branca', 'Sérgio'], ['Várzea da Barra Funda', 'Sérgio'],
]) ok((dono(b) || '').startsWith(quem), `${b} → ${quem} (veio ${dono(b)})`);

/* 'Alto do Pari' mudou de lado em 28/10/26: era da Renata, que saiu do time, e o CENTRO de São
   Paulo ficou SEM EXECUTIVO. Ele desce para a lista de baixo de propósito — enquanto estiver
   aqui, este teste é o lembrete de que o centro não tem dono. */
for (const b of ['Tatuape', 'TATUAPÉ', 'Vila Maria Baixa', 'Parque Mandaqui', 'Alto da Lapa', 'Chacara Santana', 'CHACARA SANTANA', 'Jardim Sao Paulo(Zona Leste)', 'Vila Santana', 'Jardim Belem', 'Alto do Pari', 'Penha de Franca', 'Vila Carrao']) {
  ok(dono(b) === null, `${b} continua sem dono (fora dos bairros declarados)`);
}

// o robô usa a mesma regra para decidir o que importa (scripts/backfill-casa-dos-dados.js)
const fonte = require('fs').readFileSync(require('path').join(__dirname, 'backfill-casa-dos-dados.js'), 'utf8');
ok(/cfg\.bairroTemDono = b => \{ const r = regraDoTerritorio\(/.test(fonte), 'o filtro do robô é a regra do roteador (não o pedaço do nome)');

console.log(falhas ? `\n${falhas} falha(s)` : '\nvariantes de bairro: tudo certo');
process.exit(falhas ? 1 : 0);
