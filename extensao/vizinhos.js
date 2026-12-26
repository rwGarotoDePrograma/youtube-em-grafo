/* Fora da bolha: assuntos vizinhos dos seus.
   JEITOS são as coisas que um vídeo mostra que você curte. VIZINHOS são assuntos que costumam agradar quem curte aqueles jeitos.
   Um vizinho só é sugerido se você curte o que ele pede e ainda não assiste a nada dele. Quanto mais jeitos seus ele junta, melhor.
   Para acrescentar um: [nome, palavras que mostram que você já vê isso, jeitos que ele pede, busca em inglês, busca em português]. */
var Vizinhos = (() => {
  const JEITOS = { // chave: [como se diz, palavras do título, assuntos do mapa]
    maos: ['fazer coisas com as mãos', 'wood\\w*|workbench\\w*|workshop|handmade|hand tools?|diy|joinery|restor\\w+|maker|leather\\w*|knife|forg(e|ing)|carpent\\w+|marcen\\w+|bancada|artesan\\w+|oficina|faca|solda\\w*|weld\\w*|sewing|costura|croche|crochet|lego|keycaps?|keyboard build', ['Casa e construção']],
    maquina: ['ver como as coisas funcionam por dentro', 'cpu|processador\\w*|chips?|semiconduct\\w+|electronics?|eletronica|arduino|raspberry|engineer\\w*|engenharia|mechanical|mecanic\\w+|keyboards?|teclados?|switches|robot\\w*|robos?|how it works|como funciona|3d print\\w*|impressora 3d|hardware|teardown', ['Tecnologia']],
    design: ['design', 'design\\w*|figma|framer|typograph\\w*|tipografia|logos?|branding|ui|ux|webflow|layout|portfolio', ['Design']],
    codigo: ['programar', 'python|javascript|typescript|coding|code|codigo|program\\w+|react|linux|github|api|developer|desenvolvedor|rust|java|sql|hyprland|arch|neovim|vim|terminal', ['Programação', 'Linux']],
    tresd: ['3D e animação', 'blender|unreal|cinema 4d|c4d|3d|motion|after effects|vfx|cgi|houdini|animation|animacao|render\\w*|geometry nodes', ['3D e arte?']],
    jogos: ['jogos', 'games?|gam(ing|eplay|er)|jogos?|minecraft|speedrun\\w*|nintendo|playstation|xbox|steam|rpg|zelda|roblox|gta', ['Jogos']],
    musica: ['música', 'music\\w*|musica\\w*|guitar\\w*|guitarra|violao|piano|synth\\w*|producer|song|beat|album|bass|drums?|ableton|fl studio|vocal|cover', ['Música']],
    logica: ['quebrar a cabeça', 'chess|xadrez|math\\w*|matematica|puzzle\\w*|paradox\\w*|proof|geometry|algebra|calculus|rubik\\w*|logic\\w*|sudoku', ['Matemática', 'Xadrez']],
    ciencia: ['ciência', 'physics|fisica|space|espaco|universe|universo|science|ciencia|biolog\\w+|chemi\\w+|quimica|quantum|quantic\\w+|nasa|black holes?|buraco negro|experiment\\w*|astronom\\w+', ['Ciência']],
    natureza: ['natureza e bichos', 'animals?|animais|wildlife|ocean|oceano|forest|floresta|dinosaur\\w*|dinossauro\\w*|sharks?|tubarao|birds?|passaros?|insects?|insetos?|ants?|formigas?|fishing|pesca|aquarium|aquario|nature|natureza', ['Animais', 'Vida marinha']],
    historia: ['história', 'history|historia|ancient|antig[oa]|war|guerra|roman|roma|medieval|empire|imperio|egypt\\w*|egito|viking\\w*|archaeolog\\w+|arqueolog\\w+', ['História']],
    comida: ['cozinha', 'recipes?|receitas?|cook\\w*|cozinh\\w+|cake|bolos?|bread|pao|baking|chef|food|comida|coffee|cafe|bbq|churrasco', ['Comida']],
    viagem: ['conhecer lugares', 'travel\\w*|viag\\w+|viaj\\w+|city|cidade|train|trem|village|vilarejo|island|ilha|country|pais|abandoned|abandonad\\w+|road trip|tour', ['Viagem']],
    cinema: ['cinema e boas histórias', 'films?|filmes?|movies?|cinema\\w*|director|diretor|screenplay|roteiro|scenes?|cena|series|anime|video essay|trailer', ['Filmes e séries', 'Anime']],
    mente: ['entender as pessoas', 'psycholog\\w+|psicolog\\w+|philosoph\\w+|filosof\\w+|habits?|habitos?|stoic\\w*|estoic\\w+|brain|cerebro|mind|mente|productiv\\w+|produtiv\\w+|focus|foco', ['Mente e filosofia', 'Estudo e foco']],
    negocio: ['negócios', 'business|negocios?|startups?|money|dinheiro|invest\\w+|company|empresa|freelanc\\w*|clients?|clientes|marketing|entrepreneur\\w*|empreend\\w+|agency|agencia', ['Dinheiro e negócios', 'Trabalho e carreira']],
    motores: ['motores', 'cars?|carros?|engines?|motor(es)?|trucks?|caminh\\w+|motorcycles?|motos?|tractor|trator\\w*|excavator|escavadeira|turbo|garage|garagem|drift|f1|formula 1', ['Carros']],
    corpo: ['movimento e esporte', 'workout|treino|gym|academia|runn(er|ing)|corrida|climb\\w*|escalada|football|futebol|soccer|surf\\w*|skate\\w*|bike|cycling|ciclismo|gols?|goals?|jogador\\w*|brasileirao|libertadores|champions league|premier league|nba|nfl|basket\\w*|basquete|tennis|tenis|volei|gremio|flamengo|corinthians|palmeiras|marathon|maratona|mma|boxing', ['Esportes', 'Futebol', 'Saúde e treino', 'Lutas']],
    calma: ['vídeos calmos', 'asmr|cozy|relax\\w*|ambience|lofi|lo-fi|calm|slow|silent|silencios\\w+|rain sounds?|no talking|sem falar', []],
    arte: ['arte', 'draw\\w*|desenh\\w+|paint\\w*|pint(ura|ar|ando)|illustrat\\w+|ilustrac\\w+|sketch\\w*|watercolor|aquarela|sculpt\\w*|escultura|artists?|artista|museum|museu', []],
    linguas: ['idiomas', 'english|ingles|language|idiomas?|spanish|espanhol|japanese|japones|vocabulary|vocabulario|accent|sotaque|polyglot|poliglota|pronunciation|pronuncia', ['Idiomas']],
    casa: ['casas e espaços', 'house|casas?|home tour|apartment|apartamento|garden\\w*|jardim|horta|interior|architect\\w*|arquitet\\w+|cabin|cabana|tiny house|renovation|reforma|desk setup|setup', []]
  };
  const VIZINHOS = [
    ['Relojoaria', 'watchmak\\w+|relojoar\\w+|watch restoration|relogios?', 'maos maquina', 'mechanical watch restoration full process', 'restauração de relógio mecânico'],
    ['Restauração de ferramentas antigas', 'rusty|enferrujad\\w+|antique tool', 'maos maquina calma', 'antique tool restoration no talking', 'restauração de ferramenta antiga enferrujada'],
    ['Cutelaria', 'knife mak\\w+|bladesmith\\w*|cutelaria|blacksmith\\w*|ferreiro', 'maos calma historia', 'bladesmith forging a knife from scratch', 'cutelaria forjando faca artesanal'],
    ['Encadernação e livros feitos à mão', 'bookbind\\w+|encadernac\\w+', 'maos design arte calma', 'bookbinding handmade book process', 'encadernação artesanal de livro'],
    ['Letreiros e pintura de placas', 'sign paint\\w+|letreir\\w+|lettering', 'design maos arte', 'traditional sign painting process', 'letreiramento pintor de letras'],
    ['Tipografia com tipos de metal', 'letterpress|tipos moveis', 'design maos maquina historia', 'letterpress printing process', 'impressão tipográfica tipos móveis'],
    ['Cerâmica', 'pottery|ceramic\\w*|ceramica|olaria', 'maos calma arte', 'pottery studio process throwing', 'cerâmica torno processo ateliê'],
    ['Couro', 'leather\\w*|couro', 'maos design calma', 'leathercraft making a bag by hand', 'como fazer bolsa de couro artesanal'],
    ['Barcos de madeira', 'boat build\\w*|shipwright|barcos?|yacht', 'maos viagem historia', 'wooden boat building restoration', 'construção de barco de madeira artesanal'],
    ['Violões e guitarras feitos à mão', 'luthier\\w*|lutheria|guitar build\\w*', 'maos musica', 'luthier building an acoustic guitar', 'luthier construindo violão'],
    ['Miniaturas e maquetes', 'miniature\\w*|miniatura\\w*|diorama\\w*|maquete\\w*', 'maos tresd jogos cinema', 'realistic diorama build', 'diorama realista passo a passo'],
    ['Efeitos práticos de cinema', 'practical effects?|efeitos praticos|animatronic\\w*', 'cinema maos tresd', 'practical effects behind the scenes movie miniatures', 'efeitos práticos cinema bastidores'],
    ['Criação de jogos', 'godot|unity|game dev\\w*|gamedev|devlog|criar jogos?', 'codigo tresd jogos design', 'indie game devlog', 'criando meu próprio jogo devlog'],
    ['Arte que nasce de código', 'generative art|creative coding|shaders?|processing|p5js', 'codigo design arte tresd logica', 'creative coding generative art shaders', 'arte generativa programação criativa'],
    ['Demoscene e computadores antigos', 'demoscene|commodore|retro comput\\w+|msx|amiga', 'codigo maquina historia jogos', 'retro computer restoration programming', 'computador antigo restauração retrocomputação'],
    ['Eletrônica do zero', 'breadboard|circuit\\w*|circuitos?|soldering|arduino|pcb', 'maquina codigo maos', 'building an 8-bit computer electronics explained', 'eletrônica projeto do zero circuito'],
    ['Robôs feitos em casa', 'robot\\w*|robos?', 'maquina codigo maos ciencia', 'i built a robot from scratch', 'construí um robô do zero'],
    ['Sintetizadores e som eletrônico', 'synth\\w*|sintetizador\\w*|modular', 'musica maquina design', 'modular synthesizer explained build', 'sintetizador como funciona som'],
    ['Como uma música é construída', 'music theory|teoria musical|song breakdown', 'musica mente logica', 'why this song works music theory breakdown', 'análise musical por que essa música funciona'],
    ['Som para cinema e jogos', 'foley|sound design', 'cinema musica jogos tresd', 'foley artist sound design behind the scenes', 'sonoplastia foley como é feito'],
    ['Fotografia em filme', 'film photography|fotografia analogica|darkroom', 'design arte viagem cinema maos', 'film photography street darkroom', 'fotografia analógica revelação'],
    ['Direção de fotografia', 'cinematograph\\w+|direcao de fotografia|color grad\\w+', 'cinema tresd design', 'cinematography breakdown lighting', 'direção de fotografia análise luz cinema'],
    ['Arquitetura', 'architect\\w*|arquitet\\w+', 'design casa historia arte', 'architecture explained house design architect', 'arquitetura explicada casa projeto arquiteto'],
    ['Design de objetos', 'industrial design|product design|desenho industrial|dieter rams', 'design maquina maos', 'industrial design process product history', 'design de produto industrial história'],
    ['Psicologia do design', 'dark patterns|usability|usabilidade', 'design mente negocio', 'design psychology everyday things explained', 'psicologia do design explicada'],
    ['Mapas e cartografia', 'maps?|mapas?|cartograph\\w+|geograph\\w+|geografia', 'design historia viagem', 'maps geography explained', 'mapas geografia curiosa explicada'],
    ['Pintura e restauro de quadros', 'painting restoration|restauro|baumgartner', 'arte maos historia calma', 'painting conservation restoration', 'restauração de pintura antiga'],
    ['Stop motion', 'stop motion|claymation', 'tresd maos cinema arte', 'stop motion animation behind the scenes', 'stop motion como é feito bastidores'],
    ['História da animação', 'animation history|disney|ghibli', 'tresd cinema arte', 'history of animation techniques video essay', 'história da animação técnicas'],
    ['Física do dia a dia', 'physics|fisica', 'maquina logica ciencia tresd', 'surprising everyday physics demonstration why does this happen', 'por que isso acontece física curiosa experimento'],
    ['Matemática visual', 'math\\w*|matematica|3blue1brown', 'codigo logica design tresd', 'visual math explained beautiful', 'matemática visual explicada'],
    ['Criptografia e códigos secretos', 'cryptograph\\w+|criptografia|enigma', 'codigo logica historia', 'cryptography history explained codes', 'criptografia história explicada enigma'],
    ['Segurança e golpes digitais', 'hack\\w*|malware|cybersecurity|seguranca digital', 'codigo maquina mente', 'hacking story documentary explained', 'história de hacker documentário'],
    ['Quebra-cabeças mecânicos', 'puzzle box|mechanical puzzle|rubik\\w*|lockpick\\w*', 'logica maos maquina', 'mechanical puzzle box solving', 'quebra-cabeça mecânico caixa secreta'],
    ['Jogos de tabuleiro', 'board games?|jogos? de tabuleiro', 'jogos logica design', 'board game design how it is made', 'jogos de tabuleiro modernos design'],
    ['Speedrun e recordes de jogos', 'speedrun\\w*|world record history', 'jogos logica codigo', 'world record progression speedrun history', 'história de speedrun recorde'],
    ['Como os jogos são desenhados', 'game design|level design', 'jogos design mente', 'game design analysis level design', 'game design análise level design'],
    ['Go, shogi e outros jogos de tabuleiro', 'shogi|baduk|go game|gamao', 'logica historia linguas', 'shogi go baduk documentary explained', 'jogo go shogi explicado'],
    ['Exploração espacial', 'nasa|spacex|rockets?|foguetes?|starship|telescope', 'ciencia maquina', 'space engineering rocket explained', 'engenharia espacial foguete explicado'],
    ['Como são feitos os chips', 'semiconduct\\w+|asml|fabrica de chips', 'maquina codigo ciencia', 'how microchips are made', 'como são feitos os chips'],
    ['Pontes, túneis e obras gigantes', 'bridges?|pontes?|tunnel\\w*|tunel|megaproject\\w*', 'maquina motores casa viagem', 'civil engineering bridge tunnel explained', 'engenharia civil ponte túnel explicada'],
    ['Trens', 'trains?|trens?|railway\\w*|ferrovia\\w*|locomotiv\\w+', 'viagem maquina motores calma historia', 'train journey railway engineering', 'viagem de trem ferrovia'],
    ['Aviação', 'aviation|aviacao|pilots?|cockpit|aircraft|aviao', 'maquina motores viagem ciencia', 'aviation explained cockpit pilot', 'aviação explicada piloto cabine'],
    ['Motores vistos por dentro', 'engine rebuild|retifica|engine works', 'motores maos maquina', 'engine rebuild start to finish', 'retífica de motor do início ao fim'],
    ['Vida em van e casas pequenas', 'van life|vanlife|tiny house|motorhome', 'maos viagem casa motores calma', 'van conversion build tiny house', 'construção de motorhome casa pequena'],
    ['Cabanas e vida na floresta', 'cabin|cabana|bushcraft|off.?grid', 'maos natureza calma casa', 'building a log cabin alone in the forest', 'construindo cabana na floresta sozinho'],
    ['Bonsai', 'bonsai', 'natureza calma maos arte casa', 'bonsai styling transformation', 'bonsai transformação poda'],
    ['Jardins e plantas', 'garden\\w*|jardin\\w*|horta|plantas', 'casa natureza calma comida', 'garden transformation permaculture', 'jardim transformação permacultura'],
    ['Aquários e ecossistemas em vidro', 'aquascap\\w+|terrari\\w+|aquari\\w+', 'natureza calma design casa', 'aquascaping terrarium build', 'aquapaisagismo terrário montagem'],
    ['O mundo dos insetos', 'ants?|formigas?|insects?|insetos?|abelhas?|bees?', 'natureza ciencia', 'ant colony insects documentary', 'colônia de formigas documentário'],
    ['Fundo do mar', 'deep sea|fundo do mar|marine|marinha', 'natureza ciencia viagem', 'deep sea exploration documentary', 'exploração do fundo do mar documentário'],
    ['Arqueologia', 'archaeolog\\w+|arqueolog\\w+', 'historia viagem ciencia natureza', 'archaeology discovery explained', 'arqueologia descoberta explicada'],
    ['História das coisas comuns', 'history of everyday', 'historia design mente comida', 'surprising history of everyday objects', 'história dos objetos do cotidiano'],
    ['Comida de outras épocas', 'historical recipe|tasting history', 'historia comida', 'historical recipes cooking history', 'receitas históricas comida antiga'],
    ['Pão e fermentação', 'sourdough|fermenta\\w+', 'comida ciencia maos', 'sourdough bread fermentation science', 'pão fermentação natural processo'],
    ['Café como ciência', 'espresso|barista|coffee', 'comida maquina design ciencia', 'coffee espresso explained science', 'café especial espresso explicado'],
    ['Cozinhas japonesas de rua', 'ramen|street food|comida de rua', 'comida viagem calma', 'japanese craftsman street food master', 'comida de rua japonesa mestre'],
    ['Línguas e suas origens', 'linguistic\\w*|etymolog\\w+|etimolog\\w+', 'linguas historia mente', 'linguistics etymology explained', 'linguística origem das palavras explicada'],
    ['Lugares isolados do mundo', 'remote|isolad\\w+', 'viagem natureza mente calma', 'life in the most remote place documentary', 'vida no lugar mais isolado do mundo'],
    ['Escalada', 'climb\\w*|escalada|boulder\\w*', 'corpo natureza logica', 'rock climbing first ascent film', 'escalada em rocha documentário'],
    ['Táticas e números do esporte', 'tactical|tatica|analytics', 'corpo logica', 'sports tactics analysis explained', 'análise tática explicada esporte'],
    ['Atletas improváveis', 'underdog', 'corpo mente historia', 'untold sports story documentary underdog', 'história incrível de atleta documentário'],
    ['Estádios e obras do esporte', 'stadium\\w*|estadios?', 'corpo maquina casa viagem', 'stadium engineering architecture explained', 'como é construído um estádio engenharia'],
    ['Ultramaratonas e travessias', 'ultra ?marathon|ultramaratona|thru.?hike', 'corpo viagem mente', 'ultramarathon film documentary', 'ultramaratona documentário travessia'],
    ['Ciência do sono e do cérebro', 'neuroscien\\w+|neurocienc\\w+|sleep|sono', 'mente ciencia corpo', 'neuroscience brain explained', 'neurociência cérebro explicado'],
    ['Ideias de filósofos em vídeo', 'philosoph\\w+|filosof\\w+', 'mente historia cinema', 'philosophy video essay modern life', 'filosofia ensaio em vídeo vida moderna'],
    ['Ascensão e queda de empresas', 'rise and fall|faliu|bankrupt\\w*', 'negocio historia design', 'rise and fall company documentary', 'como essa empresa faliu história'],
    ['Pequenos negócios por dentro', 'small business|pequeno negocio|behind the business', 'negocio maos comida design', 'family workshop craftsman business short documentary', 'oficina de família artesão tradição minidocumentário'],
    ['Roupas feitas como antigamente', 'sewing|costura|tailor\\w*|alfaiat\\w+', 'maos design historia calma', 'bespoke tailoring sewing historical clothing', 'alfaiataria costura roupa histórica'],
    ['Impressão 3D útil', '3d print\\w*|impress(ao|ora) 3d', 'maquina maos tresd', 'functional 3d printing design project', 'impressão 3d projeto útil']
  ];
  const limpo = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), re = s => new RegExp(`(?:^|[^a-z0-9])(?:${s})(?![a-z0-9])`);
  const J = Object.entries(JEITOS).map(([k, [diz, p, temas]]) => ({k, diz, re: re(p), temas: new Set(temas)})), N = VIZINHOS.map(([nome, tem, de, en, pt]) => ({nome, tem: re(tem), de: de.split(' '), en, pt}));
  const textoDe = v => v.txViz ||= limpo(v.t + ' ' + (v.orig || ''));
  // gosto = [{v, w}] → Map(jeito → {f: força, vs: vídeos que mostram isso}). Um vídeo solto não faz um jeito, a não ser que você o tenha marcado
  function jeitos(gosto, assunto) {
    const m = new Map(); for (const {v, w} of gosto) { const t = textoDe(v), a = assunto(v); for (const j of J) { const p = j.re.test(t), q = j.temas.has(a); if (!p && !q) continue; const x = m.get(j.k) || {f: 0, vs: [], diz: j.diz}; x.f += w * (p && q ? 1.2 : 1); x.vs.push(v); m.set(j.k, x); } }
    const maior = Math.max(...[...m.values()].map(x => x.f)); for (const [k, x] of m) if (x.f < maior * .25 || x.vs.length < 2 && x.f < 1.5) m.delete(k); else x.p = Math.sqrt(x.f / maior);
    return m;
  }
  // os vizinhos que mais juntam os seus jeitos, sem os que você já assiste e sem três do mesmo tipo
  function escolher(js, jaVe, usados = new Set(), quantos = 3, sorte = Math.random) {
    const vistos = jaVe.map(textoDe), nota = n => { const tenho = n.de.filter(k => js.has(k)); if (tenho.length === 1 && n.de.indexOf(tenho[0]) > 1) return 0; /* um jeito só, e secundário, é pouco motivo */ const s = n.de.map((k, i) => js.get(k) ? js.get(k).p * (i ? .8 : 1) : 0).filter(Boolean).sort((a, b) => b - a); return s.length ? s[0] + .7 * (s[1] || 0) + .3 * (s[2] || 0) + .35 * sorte() : 0; };
    let l = N.filter(n => vistos.filter(t => n.tem.test(t)).length < 2).map(n => ({n, x: nota(n), por: n.de.filter(k => js.has(k)).sort((a, b) => js.get(b).p - js.get(a).p).slice(0, 2)})).filter(o => o.x > .45).sort((a, b) => b.x - a.x);
    if (l.filter(o => !usados.has(o.n.nome)).length < quantos) usados.clear(); l = l.filter(o => !usados.has(o.n.nome)); const r = [], conta = new Map();
    for (const o of l) { const k = o.por.join(); if (r.length >= quantos) break; if ((conta.get(k) || 0) >= 1 && l.some(p => !r.includes(p) && p !== o && !conta.has(p.por.join()) && p.x > o.x * .75)) continue; conta.set(k, (conta.get(k) || 0) + 1); r.push(o); }
    return r.map(({n, por}) => ({nome: n.nome, en: n.en, pt: n.pt, tem: v => n.tem.test(textoDe(v)), por: por.map(k => js.get(k).diz), de: por.reduce((r, k) => { const v = js.get(k).vs.find(u => !r.includes(u)); return v ? [...r, v] : r; }, [])}));
  }
  return {jeitos, escolher, VIZINHOS, JEITOS};
})();
if (typeof module !== 'undefined') module.exports = Vizinhos;
