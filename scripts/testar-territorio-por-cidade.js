/* ============================================================================
   TERRITÓRIO · O DONO DO BAIRRO OLHA A CIDADE (09/12/26)

   O ES tem três cidades inteiras com donos diferentes (Vitória do Rodrigo, Vila Velha do Marco e Serra do Jean).
   GV2.donoDoBairro olhava só a praça: o bairro que não estava nomeado caía no primeiro dono de cidade inteira
   da lista, e a Serra inteira virava do Marco. Na aba Território isso acusava o Jean de "andar fora dos bairros
   que tem" andando na Serra.
   O que esta guarda prova:
     · com o município, o dono é o daquela cidade (Serra → Jean, Vitória → Rodrigo, Vila Velha → Marco);
     · sem o município e com mais de um dono de cidade inteira na praça, não se adivinha (null);
     · o bairro nomeado continua ganhando da cidade inteira, e o sufixo " · Cidade" do nome não atrapalha;
     · quem está com ativo=false não vira dono;
     · GV2.tsDesde lê a data da mudança de território ("desde"), e só aceita AAAA-MM-DD;
     · a gaveta "Quem cuida de quê" lista só quem está no time, com a área e a data da mudança;
     · e fica VERMELHA numa cópia sabotada com a regra antiga (o primeiro da lista leva a cidade).
   ============================================================================ */
const fs = require('fs');
const path = require('path');
const tpl = fs.readFileSync(path.join(__dirname, '..', 'template', 'cockpit.template.html'), 'utf8');

const ini = tpl.indexOf('<script id="gv2-js">');
const fim = tpl.indexOf('</script><!-- /gv2-js -->');
const codigo = tpl.slice(ini + '<script id="gv2-js">'.length, fim).replace('GV2.instalar();', '');

global.esc = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
global.document = undefined;
global.localStorage = { getItem: () => null, setItem: () => {} };
global.location = { search: '', hash: '', pathname: '/gestao' };
global.sessaoAtual = { role: 'manager', ownerId: '99' };

const territorios = () => [
  { rep: 'Marco Filho', areas: [{ municipio: 'Vila Velha', uf: 'ES', todoOMunicipio: true }] },
  { rep: 'Amanda Pardim', ativo: false, areas: [{ municipio: 'Vitória', uf: 'ES', todoOMunicipio: true }] },
  { rep: 'Rodrigo Caetano Brandão', areas: [{ municipio: 'Vitória', uf: 'ES', todoOMunicipio: true }] },
  { rep: 'Jean Alves Guerra', areas: [{ municipio: 'Serra', uf: 'ES', todoOMunicipio: true }, { municipio: 'Vitória', uf: 'ES', bairros: ['Jardim Camburi'] }] },
  { rep: 'Sérgio Caetano', desde: '2026-12-09', areas: [{ municipio: 'São Paulo', uf: 'SP', bairros: ['Pinheiros', 'Lapa'] }] },
  { rep: 'Allef Costa da Silva', desde: '09/12/2026', areas: [{ municipio: 'São Paulo', uf: 'SP', bairros: ['Moema'] }] }
];
const pessoas = {
  vv: [{ id: '86100505', nome: 'Marco Filho' }, { id: '101032707', nome: 'Rodrigo Caetano Brandão' }, { id: '102657925', nome: 'Jean Alves Guerra' }, { id: '87069181', nome: 'Amanda Pardim' }],
  sp: [{ id: '97978276', nome: 'Sérgio Caetano' }, { id: '101459764', nome: 'Allef Costa da Silva' }]
};

const rodar = (cod) => {
  let ok = 0;
  const falhas = [];
  const checar = (nome, cond, porque) => { if (cond) { ok++; return; } falhas.push(nome + (porque ? ' — ' + String(porque).slice(0, 300) : '')); };
  global.DATA = { territorios: territorios() };
  const GV2 = new Function(cod + '\nreturn GV2;')();
  GV2.pracaInfo = function (k) { return { k: k, nome: k, pessoas: pessoas[k] || [] }; };
  GV2.naCidade = function (k, cidade) {
    const c = GV2.semAcento(cidade);
    return (k === 'vv' && ['vitoria', 'vila velha', 'serra'].indexOf(c) >= 0) || (k === 'sp' && c === 'sao paulo');
  };
  const dono = (k, b, m) => { const d = GV2.donoDoBairro(k, b, m); return d ? d.nome : null; };

  checar('Serra, bairro não nomeado: é do Jean', dono('vv', 'Lagoa de Carapebus', 'Serra') === 'Jean Alves Guerra', dono('vv', 'Lagoa de Carapebus', 'Serra'));
  checar('Serra pela chave normalizada (serra): é do Jean', dono('vv', 'José de Anchieta', 'serra') === 'Jean Alves Guerra', dono('vv', 'José de Anchieta', 'serra'));
  checar('Vitória: é do Rodrigo, não da Amanda (ativo=false)', dono('vv', 'Praia do Canto', 'Vitória') === 'Rodrigo Caetano Brandão', dono('vv', 'Praia do Canto', 'Vitória'));
  checar('Vila Velha: é do Marco', dono('vv', 'Praia da Costa', 'vila velha') === 'Marco Filho', dono('vv', 'Praia da Costa', 'vila velha'));
  checar('bairro nomeado ganha da cidade inteira (Jardim Camburi, Vitória → Jean)', dono('vv', 'Jardim Camburi', 'Vitória') === 'Jean Alves Guerra', dono('vv', 'Jardim Camburi', 'Vitória'));
  checar('o sufixo " · Cidade" sai antes de comparar', dono('vv', 'Jardim Camburi · Vitória', 'vitoria') === 'Jean Alves Guerra', dono('vv', 'Jardim Camburi · Vitória', 'vitoria'));
  checar('sem município e com três donos de cidade inteira: não adivinha', dono('vv', 'Lagoa de Carapebus') === null, dono('vv', 'Lagoa de Carapebus'));
  checar('sem município, bairro nomeado continua achando o dono', dono('sp', 'Pinheiros') === 'Sérgio Caetano', dono('sp', 'Pinheiros'));
  checar('cidade de fora da área (Carapina) não ganha dono', dono('vv', 'Laranjeiras Velha', 'Carapina') === null, dono('vv', 'Laranjeiras Velha', 'Carapina'));

  checar('tsDesde lê a data da mudança', GV2.tsDesde('Sérgio Caetano') === '2026-12-09', GV2.tsDesde('Sérgio Caetano'));
  checar('tsDesde recusa data fora do formato AAAA-MM-DD', GV2.tsDesde('Allef Costa da Silva') === null, GV2.tsDesde('Allef Costa da Silva'));
  checar('tsDesde de quem não tem data: null', GV2.tsDesde('Marco Filho') === null, GV2.tsDesde('Marco Filho'));

  /* a gaveta "Quem cuida de quê" */
  GV2.tsS = () => ({ pr: 'vv' });
  GV2.TS.nomes = Object.assign({}, GV2.TS.nomes, { vv: 'Espírito Santo' });
  GV2.T4 = Object.assign({}, GV2.T4, { ROT: Object.assign({}, (GV2.T4 || {}).ROT, { vv: 'ES' }) });
  GV2.tsPessoas = () => [{ id: '102657925', nome: 'Jean', pk: 'vv', fila: 19 }, { id: '101032707', nome: 'Rodrigo', pk: 'vv', fila: 38 }];
  const M = { ex: [{ owner_id: '102657925', nome: 'Jean Alves Guerra' }, { owner_id: '101032707', nome: 'Rodrigo Caetano Brandão' }] };
  let g = null;
  try { g = GV2.tsGav.quem(M, {}); } catch (e) { g = { corpo: 'ERRO ' + e.message }; }
  const c = String(g && g.corpo);
  checar('a gaveta existe e abre', !!g && /ts-gls/.test(c), c);
  checar('a gaveta diz a área de cada um', /Serra inteira/.test(c) && /Vitória inteira/.test(c), c);
  checar('a gaveta não lista quem saiu (Amanda)', !/Amanda/.test(c), c);
  checar('a gaveta leva à carteira da pessoa', /data-gv2="ts:gav:pessoa:102657925"/.test(c), c);
  checar('o botão da gaveta está no pé dos achados', /data-gv2="ts:gav:quem">Quem cuida de quê</.test(cod), '');
  return { ok, falhas };
};

const r = rodar(codigo);

/* a cópia sabotada: a regra antiga (sem município, o primeiro dono de cidade inteira leva tudo) */
const antiga = 'else if (a.todoOMunicipio) cidades[String(p.id)] = p;';
const sab = codigo.indexOf(antiga) >= 0 ? rodar(codigo.replace('if (m && GV2.semAcento(a.municipio) !== m) return;', '').replace(antiga, 'else if (a.todoOMunicipio && !Object.keys(cidades).length) cidades[String(p.id)] = p;')) : { falhas: ['sabotagem não encaixou'] };
if (!sab.falhas.length) r.falhas.push('a cópia sabotada (regra antiga) passou: a guarda não protege nada');

if (r.falhas.length) {
  console.log('FALHAS (' + r.falhas.length + '):');
  r.falhas.forEach(f => console.log('  · ' + f));
  process.exit(1);
}
console.log('território por cidade: ' + r.ok + ' conferências ok · a cópia sabotada reprova (' + sab.falhas.length + ')');
