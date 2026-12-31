// Campanha: a história e as missões. Para mudar um texto ou objetivo, mexa só aqui.
// Etapas: pegar (pts = [x, z]), segurar (ficar no círculo por s segundos), matar (n monstros), chefe (quem = lista), ir (chegar ao ponto)
export const CAPS = [
  { nome: 'O turno', mapa: 'posto', hora: '03:12', inicio: [0, 19.5], horda: { corredor: .1, golem: 0, exp: 0 },
    intro: 'Seu turno no Posto Madrugada. A luz caiu, o rádio só chia e tem gente andando no escuro. Só que não é mais gente.',
    fim: 'O rádio volta por um segundo: "...fujam pela trilha... não confiem no hospital...". Você liga a picape e entra na mata.',
    etapas: [
      { tipo: 'pegar', obj: 'fusivel', txt: 'Ache os 3 fusíveis', fala: 'Sem luz a gente não sai daqui. Procure fusíveis na loja, na oficina e no contêiner.', pts: [[4, -17], [16.4, -18.2], [-20.4, -15]] },
      { tipo: 'segurar', txt: 'Religue a luz e defenda a loja', fala: 'O quadro de luz fica na loja. Fique perto enquanto ele religa!', p: [-1.7, -7.4], r: 3.2, s: 35 },
      { tipo: 'chefe', quem: ['golem'], txt: 'Derrube o golem', fala: 'O chão está tremendo... O que é AQUILO?' },
      { tipo: 'ir', txt: 'Fuja na picape', fala: 'Caiu! Corre para a picape, do outro lado das bombas!', p: [-14, 8.9], r: 2.2 }] },
  { nome: 'A trilha', mapa: 'floresta', hora: '03:47', inicio: [2, -24], horda: { corredor: .3, golem: .06, exp: 0 },
    intro: 'A picape morreu no meio da mata. Alguém acampou aqui antes de você e deixou um diário espalhado pelas cabanas.',
    fim: 'O diário fala de um hospital que "devolvia" os mortos. As luzes dele estão acesas atrás das árvores.',
    etapas: [
      { tipo: 'pegar', obj: 'pagina', txt: 'Ache as 4 páginas do diário', fala: 'Tem páginas nas duas cabanas, no cemitério e perto da torre.', pts: [[-15.5, -11.6], [16.2, 11.2], [-14, 12.7], [16.8, -17]] },
      { tipo: 'segurar', txt: 'Mantenha a fogueira acesa', fala: 'Eles têm medo do fogo. Fique perto da fogueira até o helicóptero ver o sinal!', p: [0, 0], r: 4.6, s: 45 },
      { tipo: 'matar', n: 12, txt: 'Elimine a matilha', fala: 'O helicóptero passou direto... e o barulho acordou a mata inteira.' },
      { tipo: 'chefe', quem: ['rex'], txt: 'Derrube o T-Rex', fala: 'O chão treme e as árvores balançam. Corra para as cabanas, ele não passa na porta!' },
      { tipo: 'ir', txt: 'Siga pela trilha fechada', fala: 'Esqueça a placa. A trilha é a única saída!', p: [0, 23.2], r: 2.2 }] },
  { nome: 'Santa Vigília', mapa: 'hospital', hora: '04:20', inicio: [0, 19], horda: { corredor: .28, golem: 0, exp: .1 },
    intro: 'O hospital fechou há vinte anos. As macas ainda estão quentes, e alguém trabalhou no laboratório esta noite.',
    fim: 'As amostras têm o carimbo de um laboratório que não fica na Terra. Um elevador de serviço desce até o metrô.',
    etapas: [
      { tipo: 'pegar', obj: 'amostra', txt: 'Recolha as 4 amostras', fala: 'O líquido verde é a causa disso tudo. Pegue uma amostra em cada ala.', pts: [[-18.6, -8.6], [18.2, -14], [4.6, 18.6], [18.4, 15.6]] },
      { tipo: 'matar', n: 14, txt: 'Sobreviva ao bloqueio', fala: 'As portas travaram! Elimine tudo que entrar.' },
      { tipo: 'chefe', quem: ['exp', 'exp'], txt: 'Derrube os experimentos', fala: 'Os tanques quebraram. São dois, e estouram quando morrem!' },
      { tipo: 'ir', txt: 'Chegue ao elevador', fala: 'O elevador fica no fim do corredor norte. Vai!', p: [0, -19.2], r: 2.2 }] },
  { nome: 'Último trem', mapa: 'metro', hora: '05:02', inicio: [26, -6], horda: { corredor: .34, golem: .06, exp: .06 },
    intro: 'Estação Madrugada, linha 3. O painel marca o último trem para as 03:12. Ele ainda está parado na plataforma.',
    fim: 'O trem não para na estação seguinte. Nem na outra. Quando a porta abre, a janela mostra estrelas.',
    etapas: [
      { tipo: 'pegar', obj: 'fusivel', txt: 'Ache os 3 fusíveis do trem', fala: 'O trem está sem energia. Vasculhe os vagões e a plataforma.', pts: [[-20, -9], [20, 9], [-6.5, 2.6]] },
      { tipo: 'segurar', txt: 'Ligue o trem e defenda o vagão', fala: 'Fique no vagão enquanto o motor esquenta. Cuidado com as janelas!', p: [-9, -8.6], r: 3.4, s: 45 },
      { tipo: 'chefe', quem: ['chefe'], txt: 'Derrube o golem gigante', fala: 'Alguma coisa enorme está vindo pelo túnel...' },
      { tipo: 'ir', txt: 'Entre no trem', fala: 'As portas vão fechar! Todos para dentro!', p: [1.6, -9], r: 1.8 }] },
  { nome: 'A nave', mapa: 'nave', hora: '??:??', inicio: [0, 22.5], horda: { corredor: .3, golem: .03, exp: .14 },
    intro: 'Isto não é uma estação. É o laboratório de onde tudo saiu, em órbita, com Marte enchendo a janela.',
    fim: 'O casco aguentou a descida. Lá fora, a base em Marte está às escuras, e alguma coisa anda entre os módulos.',
    etapas: [
      { tipo: 'pegar', obj: 'cartao', txt: 'Ache os 3 cartões de acesso', fala: 'O painel de comando pede três cartões da tripulação. Procure nos quartos e no laboratório.', pts: [[-15, -4.4], [17, 2.6], [8, 20.4]] },
      { tipo: 'segurar', txt: 'Estabilize o reator', fala: 'O reator vai explodir! Fique ao lado dele até a pressão baixar!', p: [0, 0], r: 3.9, s: 50 },
      { tipo: 'chefe', quem: ['chefeExp'], txt: 'Destrua o Experimento Zero', fala: 'É o primeiro deles. O Experimento Zero.' },
      { tipo: 'ir', txt: 'Assuma o comando e pouse em Marte', fala: 'Agora! Vá para o painel, em frente à janela, e leve essa coisa para Marte!', p: [0, -21.5], r: 2.1, voo: 1 }] },
  { nome: 'Marte', mapa: 'marte', hora: '03:12', inicio: [26, 15], horda: { corredor: .3, golem: .13, exp: .08 },
    intro: 'O ninho fica aqui. Tem um disco voador inteiro do outro lado da base, mas ele está sem energia.',
    fim: 'O disco sobe, e lá embaixo o ninho explode em luz verde. O relógio do painel marca 03:12. No rádio, uma voz: "Posto Madrugada, seu turno vai começar."',
    etapas: [
      { tipo: 'pegar', obj: 'celula', txt: 'Ache as 4 células de energia', fala: 'O disco precisa de quatro células. Tem nos dois módulos e nas pontas da base.', pts: [[-15, -12], [15, 12], [-22, 13.4], [22, -13.4]] },
      { tipo: 'segurar', txt: 'Carregue as células', fala: 'Carregue as células na antena. Isso vai atrair todos eles!', p: [0, 9.5], r: 4.2, s: 55 },
      { tipo: 'chefe', quem: ['chefe', 'chefeExp'], txt: 'Derrube os dois chefões', fala: 'Os dois juntos?! Usem as pedras para se proteger!' },
      { tipo: 'ir', txt: 'Entre no disco voador', fala: 'Acabou! Corre para o disco!', p: [-11.6, 21.6], r: 2.3 }] },
];
export const OBJ = { fusivel: 'Fusível', pagina: 'Página do diário', amostra: 'Amostra', cartao: 'Cartão', celula: 'Célula' };
export const liberados = () => { try { return Math.max(1, Math.min(CAPS.length, +localStorage.getItem('mm_camp') || 1)); } catch (e) { return 1; } };
export const terminou = () => { try { return +localStorage.getItem('mm_camp') > CAPS.length; } catch (e) { return false; } };
export const libera = n => { try { if (n > (+localStorage.getItem('mm_camp') || 1)) localStorage.setItem('mm_camp', n); } catch (e) {} };
