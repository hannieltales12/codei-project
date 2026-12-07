import { track, iniciarTelemetria } from './telemetry.js';
import { iniciarConsentimento } from './consentimento.js';

(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const NARROW = matchMedia('(max-width: 640px)');
const store = {
  get(k, d) { try { const v = localStorage.getItem('codei:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('codei:' + k, JSON.stringify(v)); } catch (e) {} }
};

/* Ícones (traço) */
const ICONS = {
  login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h6"/>',
  pot: '<path d="M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><path d="M3 10h18"/><path d="M8 6c0-1 1-1 1-2"/><path d="M12 6c0-1 1-1 1-2"/><path d="M16 6c0-1 1-1 1-2"/>',
  funnel: '<path d="M3 4h18l-7 9v6l-4 2v-8z"/>',
  drop: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
  cup: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 11h2a2 2 0 0 1 0 4h-2"/><path d="M8 3v2"/><path d="M12 3v2"/>',
  list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
  printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/>',
  layers: '<path d="M12 2l10 5-10 5L2 7z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>',
  send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
  down: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5"/><path d="M12 18h.01"/>',
  bulb: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z"/>',
  up: '<path d="M18 15l-6-6-6 6"/>', dn: '<path d="M6 9l6 6 6-6"/>',
  arrow: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>', arrowDown: '<path d="M12 5v14"/><path d="M6 13l6 6 6-6"/>',
  tick: '<path d="M5 12l5 5 9-10"/>', play: '<path d="M5 4l14 8-14 8z"/>',
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  branch: '<line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
  cloud: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
  pc: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'
};
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[n] || ICONS.check}</svg>`;

/* Mascote Codi */
const codi = (pose = 'base', sizeClass = 'codi') => `
<svg class="${sizeClass}" viewBox="0 0 120 108" role="img" aria-label="Codi, o mascote do Codei">
  <line class="c-line" x1="60" y1="16" x2="60" y2="8"/><circle class="c-xp" cx="60" cy="6" r="5"/>
  <rect class="c-body" x="12" y="46" width="14" height="28" rx="7"/>
  ${pose === 'thumb'
    ? '<rect class="c-body" x="96" y="38" width="14" height="30" rx="7"/><rect class="c-body" x="99" y="22" width="9" height="22" rx="4.5"/>'
    : '<rect class="c-body" x="94" y="46" width="14" height="28" rx="7"/>'}
  <rect class="c-body" x="38" y="84" width="16" height="14" rx="7"/><rect class="c-body" x="66" y="84" width="16" height="14" rx="7"/>
  <rect class="c-body" x="24" y="16" width="72" height="72" rx="22"/>
  <rect class="c-face" x="33" y="25" width="54" height="38" rx="14"/>
  <circle class="c-eye" cx="49" cy="42" r="4.6"/><circle class="c-eye" cx="71" cy="42" r="4.6"/>
  <path class="c-mouth" d="M51 51q9 8 18 0"/>
  <path class="c-chev" d="M47 70l-7 5 7 5M73 70l7 5-7 5"/>
</svg>`;

/* Banco completo de desafios da U1 (1.1 a 1.6) */
const U1_CHALLENGES = [
  {
    code: '1.1', unit: 'U1', type: 'order', title: 'Ordene a matrícula', short: 'Ordene a matrícula',
    hasExample: true, hasReflect: true,
    reflectQ: 'Em uma frase: por que a ordem dos passos importa?',
    reflectBridge: 'Em programação, isso se chama <strong>sequência</strong>. Um programa executa as instruções na ordem em que você as escreve.',
    variants: [
      {
        id: 'matricula', name: 'matrícula em uma disciplina',
        steps: [
          ['Entrar no sistema acadêmico', 'login'], ['Abrir a área de matrícula', 'grid'], ['Escolher a disciplina', 'book'],
          ['Escolher a turma e o horário', 'clock'], ['Confirmar a matrícula', 'check'], ['Conferir o comprovante', 'file']
        ],
        nudge: 'Quase lá. Algum passo veio antes da hora. Pense no que precisa existir antes de cada ação e tente de novo.',
        hint1: 'Você só consegue confirmar uma matrícula depois de escolher a turma.',
        example: { title: 'Enviar um trabalho', steps: ['Abrir a página da turma', 'Anexar o arquivo', 'Clicar em enviar', 'Conferir a confirmação'] },
        ok: 'Cada passo depende do anterior: sem escolher a turma, não dá para confirmar.'
      },
      {
        id: 'impressao', name: 'impressão de um trabalho',
        steps: [
          ['Abrir o arquivo', 'file'], ['Escolher a opção Imprimir', 'list'], ['Selecionar a impressora', 'printer'],
          ['Definir o número de cópias', 'layers'], ['Enviar para impressão', 'send'], ['Pegar as folhas na impressora', 'down']
        ],
        nudge: 'Quase lá. Algum passo veio antes da hora. Pense no que precisa existir antes de cada ação e tente de novo.',
        hint1: 'Você só consegue pegar as folhas depois de enviar o arquivo para impressão.',
        example: { title: 'Mandar um e-mail', steps: ['Abrir uma mensagem nova', 'Escrever o texto', 'Clicar em enviar', 'Ver a mensagem em enviados'] },
        ok: 'Cada passo depende do anterior: sem enviar para impressão, não há folhas para pegar.'
      }
    ]
  },
  {
    code: '1.2', unit: 'U1', type: 'factory', title: 'Linha de montagem (Estado)', short: 'Linha de montagem',
    variants: [
      {
        id: 'factory_esfera', name: 'produzir a esfera azul com faixa branca e visor',
        prompt: 'Monte a fila de bancadas para transformar a esfera branca inicial no Modelo Alvo (azul com faixa branca central e visor escuro). A ordem altera fisicamente o estado!',
        target: { base: 'blue', stripe: true, visor: true, cap: false },
        tools: [
          { id: 'tape', label: 'Aplicar fita central', icon: 'layers' },
          { id: 'paint_blue', label: 'Mergulhar na tinta azul', icon: 'drop' },
          { id: 'untape', label: 'Remover fita', icon: 'tick' },
          { id: 'visor', label: 'Acoplar visor', icon: 'pc' }
        ],
        nudge: 'O objeto final não ficou igual ao Modelo Alvo. Simule o efeito físico de cada ferramenta antes de mergulhar na tinta.',
        hint1: 'Se mergulhar na tinta azul sem aplicar a fita central antes, a esfera fica inteira azul. E o visor deve ser acoplado por último para não ser pintado.',
        example: { title: 'Pintar parede com faixa branca', steps: ['Aplicar fita crepe no centro', 'Pintar a parede de azul', 'Remover a fita crepe', 'Fixar o visor'] },
        ok: 'Perfeito! Aplicar fita → mergulhar na tinta azul → remover fita → acoplar visor respeita a mutação irreversível de estado.'
      },
      {
        id: 'factory_verde_touca', name: 'produzir a esfera verde com topo amarelo',
        prompt: 'Monte a fila de bancadas para transformar a esfera branca inicial no Modelo Alvo (esfera verde com topo amarelo). Observe a ordem das camadas!',
        target: { base: 'green', stripe: false, visor: false, cap: true },
        tools: [
          { id: 'paint_green', label: 'Mergulhar na tinta verde', icon: 'drop' },
          { id: 'cap_yellow', label: 'Aplicar touca amarela', icon: 'layers' },
          { id: 'tape', label: 'Aplicar fita central', icon: 'layers' },
          { id: 'untape', label: 'Remover fita', icon: 'tick' }
        ],
        nudge: 'Se aplicar a touca amarela antes de mergulhar na tinta verde, a tinta cobre a touca!',
        hint1: 'Primeiro pinte toda a esfera de verde; depois aplique a touca amarela no topo.',
        example: { title: 'Envernizar e colar adesivo', steps: ['Aplicar verniz verde na peça', 'Colar o adesivo amarelo por cima'] },
        ok: 'Excelente! Em programação, cada instrução transforma o estado da variável a partir do estado anterior.'
      }
    ]
  },
  {
    code: '1.3', unit: 'U1', type: 'registers', title: 'O Desafio dos Pedestais (temp)', short: 'Troca com temp',
    variants: [
      {
        id: 'swap_cristais', name: 'inverter os cristais entre A e B usando o auxiliar C',
        prompt: 'O Pedestal A tem o Cristal Vermelho, o B tem o Cristal Azul e o C (Auxiliar / temp) está vazio. Inverta A e B respeitando o limite de 1 cristal por pedestal.',
        init: { A: 'red', B: 'blue', C: null },
        goal: { A: 'blue', B: 'red', C: null },
        labels: { red: 'Cristal Vermelho', blue: 'Cristal Azul' },
        nudge: 'O braço robótico só carrega 1 cristal por vez e um pedestal não suporta 2 cristais simultaneamente.',
        hint1: 'Use o pedestal C (vazio) como memória temporária: mova A → C primeiro para liberar o espaço de A.',
        example: { title: 'Trocar o conteúdo de dois copos cheios', steps: ['Mover A → C (guarda no auxiliar)', 'Mover B → A (ocupa o lugar livre)', 'Mover C → B (recupera do auxiliar)'] },
        ok: 'Você descobriu o algoritmo clássico de troca com variável auxiliar (temp): A → C, B → A e C → B!'
      },
      {
        id: 'swap_nucleos', name: 'trocar os núcleos entre os registradores A e B',
        prompt: 'Inverta o Cristal Azul (Pedestal A) com o Cristal Vermelho (Pedestal B) usando o Pedestal C como memória temporária.',
        init: { A: 'blue', B: 'red', C: null },
        goal: { A: 'red', B: 'blue', C: null },
        labels: { red: 'Cristal Vermelho', blue: 'Cristal Azul' },
        nudge: 'Houve colisão de memória (2 itens no mesmo pedestal) ou tentativa de ler um pedestal vazio.',
        hint1: 'Comece movendo A → C (ou B → C) para liberar um espaço antes de transferir o outro cristal.',
        example: { title: 'Trocar dois livros de lugar na estante', steps: ['Mover livro A para mesa C', 'Mover livro B para vaga A', 'Mover livro da mesa C para vaga B'] },
        ok: 'Troca concluída sem sobrescrever dados! Esse é o padrão swap usado em toda linguagem de programação.'
      }
    ]
  },
  {
    code: '1.4', unit: 'U1', type: 'blindmaze', title: 'Labirinto Dinâmico (Teste de mesa)', short: 'Labirinto às cegas',
    variants: [
      {
        id: 'maze_comporta', name: 'guiar Codi até a bandeira usando botão e esteira',
        prompt: 'Faça o teste de mesa mental e monte a rota completa antes de executar. Pisar no Botão [B] abre a Comporta [C]. A Esteira [→] empurra Codi 1 casa para a direita ao final do turno.',
        start: [0, 0],
        goal: [4, 4],
        walls: [[1, 0], [1, 1], [1, 2], [3, 2], [3, 3], [3, 4]],
        button: [0, 2],
        gate: [2, 3],
        belts: { '2,1': [1, 0] },
        nudge: 'Codi colidiu ou não chegou à bandeira. Simule mentalmente cada passo, lembrando que a esteira [→] desloca 1 casa extra para a direita!',
        hint1: 'Desça até (0,2) para pisar em [B], suba até (0,0), vá para a direita até (2,0), desça na esteira (2,1) que empurra para (3,1), volte para (2,2), passe pela comporta aberta (2,3) e siga até (4,4).',
        example: { title: 'Fazer teste de mesa no papel', steps: ['Anotar coordenada inicial (x, y)', 'Atualizar posição a cada movimento', 'Aplicar efeito do botão/esteira no turno', 'Conferir chegada à bandeira'] },
        ok: 'Excelente teste de mesa! Prever o estado dinâmico do tabuleiro sem tentativa e erro evita bugs silenciosos.'
      },
      {
        id: 'maze_esteira_sul', name: 'atravessar o corredor com botão de segurança e esteira',
        prompt: 'Planeje todos os movimentos de Codi até a bandeira. Pise em [B] para abrir a comporta [C]. A esteira [↓] empurra Codi 1 casa para baixo ao final do turno.',
        start: [0, 0],
        goal: [4, 4],
        walls: [[2, 0], [2, 1], [0, 3], [1, 3], [3, 3]],
        button: [1, 0],
        gate: [2, 3],
        belts: { '3,1': [0, 1] },
        nudge: 'Verifique se o botão [B] foi pressionado antes de cruzar a comporta [C] e considere o deslocamento extra da esteira [↓].',
        hint1: 'Vá à direita até (1,0) para apertar [B], desça até (1,2), vá à direita até (3,2) ou use a esteira em (3,1) que leva a (3,2), passe pela comporta aberta em (2,3) e chegue em (4,4).',
        example: { title: 'Rastrear estado em grade', steps: ['Ativar sinalizador (Botão B)', 'Calcular salto da esteira', 'Cruzar comporta liberada', 'Alcançar destino'] },
        ok: 'Você rastreou todas as mudanças de estado do mapa com precisão!'
      }
    ]
  },
  {
    code: '1.5', unit: 'U1', type: 'hanoi', title: 'Torre de Hanói em Lote (Pilhas)', short: 'Torre de Hanói',
    variants: [
      {
        id: 'hanoi_3_ac', name: 'transferir os 3 discos do pino A para o pino C (mínimo: 7 passos)',
        prompt: 'Monte a lista completa de transferências antes de executar. Regras: mova apenas o disco do topo (LIFO) e nunca coloque um disco maior sobre um menor. Mínimo matemático: 7 passos.',
        disks: 3,
        fromPeg: 'A',
        toPeg: 'C',
        optimal: 7,
        nudge: 'Runtime Error! A fila tentou mover de um pino vazio, colocar disco maior sobre menor, ou não concluiu a torre no pino C.',
        hint1: 'Para mover 3 discos de A para C em 7 passos: A→C, A→B, C→B (move 2 discos para B), depois A→C (disco base), e por fim B→A, B→C, A→C.',
        example: { title: 'Torre de 2 discos (A → C em 3 passos)', steps: ['1. A → B (topo menor vai para auxiliar)', '2. A → C (disco maior vai para destino)', '3. B → C (disco menor vai sobre o maior)'] },
        ok: 'Torre transferida com sucesso! Você aplicou o conceito de Pilhas (LIFO) e decomposição de subproblemas.'
      },
      {
        id: 'hanoi_3_ab', name: 'transferir os 3 discos do pino A para o pino B (mínimo: 7 passos)',
        prompt: 'Monte a fila de comandos para levar todos os 3 discos do pino A até o pino B (usando C como auxiliar). Mínimo matemático: 7 passos.',
        disks: 3,
        fromPeg: 'A',
        toPeg: 'B',
        optimal: 7,
        nudge: 'Verifique a regra da pilha: um disco maior nunca pode ser empilhado acima de um menor.',
        hint1: 'Comece com A→B, A→C, B→C para liberar o disco maior em A, mova A→B e depois traga os dois discos de C para B.',
        example: { title: 'Torre de 2 discos (A → B em 3 passos)', steps: ['1. A → C', '2. A → B', '3. C → B'] },
        ok: 'Perfeito! Dominar operações de topo (push/pop) é a base das estruturas de pilha.'
      }
    ]
  },
  {
    code: '1.6', unit: 'U1', type: 'parallel', title: 'Desafio-chefe: Pistas Paralelas', short: 'Desafio-chefe',
    isBoss: true, hasReflect: true,
    reflectQ: 'Desafio-chefe concluído! Em uma frase: por que sincronizar tarefas paralelas exige respeitar dependências e recursos compartilhados?',
    reflectBridge: 'Excelente! Você acaba de aplicar <strong>dependência de dados, caminho crítico e exclusão mútua</strong> — pilares da computação concorrente e do Portugol/algoritmos.',
    variants: [
      {
        id: 'parallel_bancada', name: 'sincronizar Braço 1 e Braço 2 em 5 turnos sem colisão',
        prompt: 'Programe os 5 turnos dos dois braços robóticos. Regras: (1) Posicionar base deve ocorrer antes de Encaixar núcleo, que deve ocorrer antes de Soldar circuito e Selar cápsula; (2) Buscar núcleo e Calibrar laser podem ocorrer em paralelo fora da bancada; (3) Apenas UM braço pode usar a Bancada Central no mesmo turno.',
        turns: 5,
        arm1Opts: [
          { id: 'none', label: 'Aguardar', bench: false },
          { id: 'place_base', label: 'Posicionar base (Bancada)', bench: true },
          { id: 'solder', label: 'Soldar circuito (Bancada)', bench: true },
          { id: 'calib_laser', label: 'Calibrar laser (Lateral)', bench: false }
        ],
        arm2Opts: [
          { id: 'none', label: 'Aguardar', bench: false },
          { id: 'fetch_core', label: 'Buscar núcleo na esteira (Lateral)', bench: false },
          { id: 'fit_core', label: 'Encaixar núcleo (Bancada)', bench: true },
          { id: 'seal', label: 'Selar cápsula (Bancada)', bench: true }
        ],
        nudge: 'Houve colisão na Bancada Central, violação de dependência entre etapas ou alguma tarefa obrigatória não foi concluída nos 5 turnos.',
        hint1: 'No Turno 1, faça Posicionar base (Braço 1 na Bancada) + Buscar núcleo na esteira (Braço 2 na Lateral) em paralelo! Depois alterne a Bancada: Encaixar núcleo → Soldar circuito → Selar cápsula (com Calibrar laser antes de soldar).',
        example: { title: 'Sincronizar preparo de café da manhã', steps: ['Turno 1: Colocar pão na torradeira + Moer café em paralelo', 'Turno 2: Passar café na cafeteira (enquanto pão esfria)', 'Turno 3: Servir ambos na mesa compartilhada'] },
        ok: 'Sensacional! Você otimizou o caminho crítico com paralelismo e evitou colisão na Bancada Central.'
      },
      {
        id: 'parallel_modulo', name: 'coordenar montagem e gravação de firmware em 5 turnos',
        prompt: 'Sincronize os 5 turnos para montar e gravar o módulo. Regras: (1) Posicionar base na Bancada antes de Encaixar núcleo; (2) Buscar núcleo e Calibrar laser antes de Soldar circuito e Selar cápsula; (3) Nunca use a Bancada Central com os dois braços no mesmo turno.',
        turns: 5,
        arm1Opts: [
          { id: 'none', label: 'Aguardar', bench: false },
          { id: 'place_base', label: 'Posicionar base (Bancada)', bench: true },
          { id: 'solder', label: 'Soldar circuito (Bancada)', bench: true },
          { id: 'calib_laser', label: 'Calibrar laser (Lateral)', bench: false }
        ],
        arm2Opts: [
          { id: 'none', label: 'Aguardar', bench: false },
          { id: 'fetch_core', label: 'Buscar núcleo na esteira (Lateral)', bench: false },
          { id: 'fit_core', label: 'Encaixar núcleo (Bancada)', bench: true },
          { id: 'seal', label: 'Selar cápsula (Bancada)', bench: true }
        ],
        nudge: 'Verifique se as dependências foram respeitadas e se não houve dois braços na Bancada Central no mesmo turno.',
        hint1: 'Combine ações laterais (Buscar núcleo / Calibrar laser) nos turnos em que o outro braço ocupa a Bancada Central.',
        example: { title: 'Compilar e empacotar aplicativo', steps: ['Turno 1: Preparar pasta + Baixar dependências em paralelo', 'Turno 2: Compilar código na pasta', 'Turno 3: Empacotar instalador na pasta'] },
        ok: 'Você dominou a sincronização concorrente e derrotou o Desafio-chefe da Unidade 1!'
      }
    ]
  }
];

/* Banco completo de desafios da Unidade 2 (Algoritmos, fluxogramas e pseudocódigo) */
const U2_CHALLENGES = [
  {
    code: '2.1', unit: 'U2', type: 'u2_match', title: 'Símbolos do fluxograma', short: 'Símbolos do fluxograma',
    variants: [
      {
        id: 'u2_simbolos_funcao', name: 'associar cada símbolo do fluxograma à sua função',
        prompt: 'Ligue cada símbolo do fluxograma à sua função.',
        options: ['Início ou fim do algoritmo', 'Uma ação ou processo', 'Uma decisão (sim ou não)', 'Entrada ou saída de dados'],
        rows: [
          { label: 'Oval', shape: 'oval', answer: 'Início ou fim do algoritmo' },
          { label: 'Retângulo', shape: 'rect', answer: 'Uma ação ou processo' },
          { label: 'Losango', shape: 'diamond', answer: 'Uma decisão (sim ou não)' },
          { label: 'Paralelogramo', shape: 'para', answer: 'Entrada ou saída de dados' }
        ],
        nudge: 'Alguma associação não corresponde ao papel padrão do símbolo. Observe se o bloco recebe/mostra dados, executa uma ação ou faz uma pergunta.',
        hint1: 'A decisão sempre faz uma pergunta e tem duas saídas: sim e não. Entrada e saída trocam dados com quem usa o programa.',
        example: { title: 'Exemplo do café', steps: ['"Servir" é processo (retângulo)', '"O café está pronto?" é decisão (losango)', '"Início" é terminal (oval)', '"Ler pedido" é entrada (paralelogramo)'] },
        ok: 'Cada símbolo tem um papel fixo: oval (início/fim), retângulo (processo), losango (decisão) e paralelogramo (entrada/saída).'
      },
      {
        id: 'u2_simbolos_inverso', name: 'escolher o símbolo que combina com cada bloco',
        prompt: 'Agora faça o caminho inverso: escolha o símbolo que combina com cada bloco.',
        options: ['Oval', 'Retângulo', 'Losango', 'Paralelogramo'],
        rows: [
          { label: '"Ler a nota"', answer: 'Paralelogramo' },
          { label: '"Nota ≥ 7?"', answer: 'Losango' },
          { label: '"Início"', answer: 'Oval' },
          { label: '"Somar a + b"', answer: 'Retângulo' }
        ],
        nudge: 'Observe o verbo ou pontuação de cada bloco: perguntas com "?" pedem decisão; cálculos pedem processo.',
        hint1: '"Ler" troca dados com o usuário (paralelogramo), "?" indica pergunta (losango) e "Somar" é um cálculo/processo (retângulo).',
        example: { title: 'Exemplo do café', steps: ['"Servir" → retângulo (processo)', '"O café está pronto?" → losango (decisão)'] },
        ok: 'Muito bem! Você identificou o símbolo exato a partir da descrição de cada passo.'
      }
    ]
  },
  {
    code: '2.2', unit: 'U2', type: 'u2_flowfill', title: 'Complete o fluxograma', short: 'Complete o fluxograma',
    variants: [
      {
        id: 'u2_flow_nota', name: 'completar o fluxograma que diz se o aluno passou',
        prompt: 'Complete o fluxograma que diz se o aluno passou.',
        flow: { read: 'Ler [ 0 ]', cond: 'nota [ 1 ] 7?', yes: 'Escrever [ 2 ]', no: 'Escrever [ 3 ]' },
        blanks: [
          { label: 'Lacuna [ 0 ] (dado lido)', opts: ['nota', 'idade', '7'], answer: 'nota' },
          { label: 'Lacuna [ 1 ] (comparação)', opts: ['>=', '<', '='], answer: '>=' },
          { label: 'Lacuna [ 2 ] (caminho SIM)', opts: ['"Aprovado"', '"Reprovado"', '"7"'], answer: '"Aprovado"' },
          { label: 'Lacuna [ 3 ] (caminho NÃO)', opts: ['"Em recuperação"', '"Aprovado"', '"nota"'], answer: '"Em recuperação"' }
        ],
        nudge: 'Confira a condição do losango e qual mensagem deve aparecer quando a resposta for SIM ou NÃO.',
        hint1: 'O caminho "Sim" confirma a pergunta; "Não" representa o contrário.',
        example: { title: 'Verificar aprovação (média 7)', steps: ['[0] Ler nota', '[1] nota >= 7?', '[2] Sim → "Aprovado"', '[3] Não → "Em recuperação"'] },
        ok: 'Uma decisão divide o caminho em dois, e cada ramo termina com a sua própria resposta.'
      },
      {
        id: 'u2_flow_maioridade', name: 'completar o fluxograma que diz se a pessoa é maior de idade',
        prompt: 'Complete o fluxograma que diz se a pessoa é maior de idade.',
        flow: { read: 'Ler [ 0 ]', cond: 'idade [ 1 ] 18?', yes: 'Escrever [ 2 ]', no: 'Escrever [ 3 ]' },
        blanks: [
          { label: 'Lacuna [ 0 ] (dado lido)', opts: ['idade', 'nome', '18'], answer: 'idade' },
          { label: 'Lacuna [ 1 ] (comparação)', opts: ['>=', '<', '!='], answer: '>=' },
          { label: 'Lacuna [ 2 ] (caminho SIM)', opts: ['"Maior de idade"', '"Menor de idade"', '"18"'], answer: '"Maior de idade"' },
          { label: 'Lacuna [ 3 ] (caminho NÃO)', opts: ['"Menor de idade"', '"Maior de idade"', '"idade"'], answer: '"Menor de idade"' }
        ],
        nudge: 'A estrutura é igual à do desafio anterior; observe qual dado é lido e qual comparação testa maioridade.',
        hint1: 'Para ser maior de idade, a idade precisa ser maior ou igual (>=) a 18.',
        example: { title: 'Testar maioridade', steps: ['[0] Ler idade', '[1] idade >= 18?', '[2] Sim → "Maior de idade"', '[3] Não → "Menor de idade"'] },
        ok: 'Perfeito! Você preencheu todas as entradas, a condição e as saídas do fluxograma.'
      }
    ]
  },
  {
    code: '2.3', unit: 'U2', type: 'u2_blockmap', title: 'Fluxograma e pseudocódigo', short: 'Fluxograma e código',
    variants: [
      {
        id: 'u2_map_nota', name: 'associar cada linha do pseudocódigo ao bloco do fluxograma',
        prompt: 'Cada linha do pseudocódigo vira um bloco do fluxograma. Escolha a letra correspondente.',
        flowKind: 'branch',
        blocks: { A: 'Início', B: 'Ler nota', C: 'nota ≥ 7?', D: 'Aprovado', E: 'Reprovado', F: 'Fim' },
        letters: ['A', 'B', 'C', 'D', 'E', 'F'],
        lines: [
          { code: '1. leia nota', answer: 'B' },
          { code: '2. se nota >= 7', answer: 'C' },
          { code: '3. escreva "Aprovado"', answer: 'D' },
          { code: '4. escreva "Reprovado"', answer: 'E' }
        ],
        nudge: 'Alguma linha está apontando para o bloco errado. Compare o comando (leia, se, escreva) com o texto dentro de cada forma.',
        hint1: '"leia" é entrada, "se" é decisão e "escreva" é saída.',
        example: { title: 'Exemplo de equivalência', steps: ['leia idade → Ler idade', 'se idade >= 18 → idade ≥ 18?', 'escreva "Maior" → Maior'] },
        ok: 'Fluxograma e pseudocódigo contam a mesma história, em formas diferentes.'
      },
      {
        id: 'u2_map_desconto', name: 'relacionar as linhas com os blocos do fluxograma de desconto',
        prompt: 'Relacione as linhas com os blocos do fluxograma de cálculo de desconto.',
        flowKind: 'linear',
        blocks: { A: 'Início', B: 'Ler preço', C: 'desconto = preço / 10', D: 'Escrever desconto', E: 'Fim' },
        letters: ['A', 'B', 'C', 'D', 'E'],
        lines: [
          { code: '1. leia preco', answer: 'B' },
          { code: '2. desconto = preco / 10', answer: 'C' },
          { code: '3. escreva desconto', answer: 'D' }
        ],
        nudge: 'Observe a sequência de cima para baixo: primeiro a entrada (Ler preço), depois o cálculo (retângulo) e por fim a saída.',
        hint1: 'Calcular o desconto é um processo (retângulo C), enquanto ler é B e escrever é D.',
        example: { title: 'Fluxo sequencial', steps: ['1. leia preco → bloco B', '2. desconto = preco / 10 → bloco C', '3. escreva desconto → bloco D'] },
        ok: 'Excelente! Você conectou entrada, processamento e saída entre o pseudocódigo e o fluxograma.'
      }
    ]
  },
  {
    code: '2.4', unit: 'U2', type: 'u2_pseudoorder', title: 'Monte o pseudocódigo', short: 'Monte o pseudocódigo',
    variants: [
      {
        id: 'u2_order_soma', name: 'ler dois números e mostrar a soma',
        steps: [
          ['leia a', 'code'],
          ['leia b', 'code'],
          ['soma = a + b', 'layers'],
          ['escreva soma', 'printer']
        ],
        acceptOrders: [[0, 1, 2, 3], [1, 0, 2, 3]],
        nudge: 'O computador não consegue somar nem mostrar um resultado antes de ler os dois números.',
        hint1: 'Primeiro entram os dados (leia a e leia b em qualquer ordem), depois o cálculo e, por último, o resultado aparece na tela.',
        example: { title: 'Dobro de um número', steps: ['1. leia n', '2. dobro = n * 2', '3. escreva dobro'] },
        ok: 'Ler, calcular e escrever: a ordem de quase todo algoritmo simples. Os dois "leia" podem trocar de lugar!'
      },
      {
        id: 'u2_order_area', name: 'ler a base e a altura de um retângulo e mostrar a área',
        steps: [
          ['leia base', 'code'],
          ['leia altura', 'code'],
          ['area = base * altura', 'layers'],
          ['escreva area', 'printer']
        ],
        acceptOrders: [[0, 1, 2, 3], [1, 0, 2, 3]],
        nudge: 'Verifique se tanto a base quanto a altura já foram lidas antes de calcular area = base * altura.',
        hint1: 'Os dois comandos "leia" podem trocar de lugar: ambos precisam acontecer antes do cálculo.',
        example: { title: 'Dobro de um número', steps: ['1. leia n', '2. dobro = n * 2', '3. escreva dobro'] },
        ok: 'Perfeito! Entrada dos dados, cálculo da área e escrita do resultado na ordem lógica.'
      }
    ]
  },
  {
    code: '2.5', unit: 'U2', type: 'choice', title: 'Do pseudocódigo ao texto', short: 'Pseudocódigo ao texto',
    variants: [
      {
        id: 'u2_code2text_desconto', name: 'interpretar o pseudocódigo de desconto em linguagem natural',
        prompt: 'Qual texto descreve corretamente este pseudocódigo em linguagem natural?',
        codeBlock: 'leia preco\ndesconto = preco / 10\nfinal = preco - desconto\nescreva final',
        opts: [
          'Ler o preço, calcular 10% de desconto, subtrair do preço e mostrar o valor final.',
          'Ler o preço, somar 10% e mostrar o valor final.',
          'Ler o desconto, subtrair do preço e mostrar o preço.',
          'Mostrar o preço e depois ler o preço.'
        ],
        okIdx: 0,
        nudge: 'Repare no sinal de subtração (-) na terceira linha e na ordem em que leia e escreva aparecem.',
        hint1: 'Leia cada linha em voz alta e pergunte o que ela pede para o computador fazer.',
        example: { title: 'Leitura linha a linha', steps: ['leia n → ler um número', 'dobro = n * 2 → multiplicar por 2', 'escreva dobro → mostrar o resultado'] },
        ok: 'Cada linha vira uma frase: ler, calcular o desconto, subtrair e mostrar.'
      },
      {
        id: 'u2_code2text_media', name: 'interpretar o pseudocódigo que calcula a média',
        prompt: 'Qual texto descreve corretamente o pseudocódigo que calcula a média?',
        codeBlock: 'leia a\nleia b\nmedia = (a + b) / 2\nescreva media',
        opts: [
          'Ler dois números, somar os dois, dividir por 2 e mostrar o resultado.',
          'Ler dois números, multiplicar os dois e mostrar o resultado.',
          'Ler um número, dividir por 2 e mostrar o resultado.',
          'Mostrar os dois números sem fazer nenhuma conta.'
        ],
        okIdx: 0,
        nudge: 'Observe quantos comandos "leia" existem e quais operações matemáticas estão em (a + b) / 2.',
        hint1: 'São lidos dois valores (a e b), somados entre parênteses (+) e divididos por 2 (/).',
        example: { title: 'Leitura linha a linha', steps: ['leia n → ler um número', 'dobro = n * 2 → multiplicar por 2', 'escreva dobro → mostrar o resultado'] },
        ok: 'Isso aí! Você traduziu cada comando do pseudocódigo para linguagem natural com precisão.'
      }
    ]
  },
  {
    code: '2.6', unit: 'U2', type: 'u2_pseudofill', title: 'Do texto ao pseudocódigo', short: 'Texto ao pseudocódigo',
    variants: [
      {
        id: 'u2_text2code_salario', name: 'ler o salário, calcular um aumento de 10% e mostrar o novo salário',
        prompt: 'Complete o pseudocódigo: ler o salário, calcular um aumento de 10% e mostrar o novo salário.',
        codeLines: [
          'leia salario',
          'aumento = salario [ 0 ] 10',
          'novo = salario [ 1 ] aumento',
          'escreva [ 2 ]'
        ],
        blanks: [
          { label: 'Lacuna [ 0 ] (10% do salário)', opts: ['/', '*', '+'], answer: '/' },
          { label: 'Lacuna [ 1 ] (aplicar aumento)', opts: ['+', '-', '*'], answer: '+' },
          { label: 'Lacuna [ 2 ] (valor exibido)', opts: ['novo', 'salario', 'aumento'], answer: 'novo' }
        ],
        nudge: 'Verifique como calcular 10% (dividir por 10), como somar o aumento ao salário e qual variável guarda o resultado final.',
        hint1: '10% de um valor é esse valor dividido por 10. O novo salário é o salário mais o aumento.',
        example: { title: 'Desconto de 10%', steps: ['leia preco', 'desconto = preco / 10', 'final = preco - desconto', 'escreva final'] },
        ok: 'Traduzir é transformar cada ideia do texto em uma linha: ler, calcular o aumento, somar e mostrar.'
      },
      {
        id: 'u2_text2code_metros', name: 'ler a altura em metros, converter para centímetros e mostrar o resultado',
        prompt: 'Complete o pseudocódigo: ler a altura em metros, converter para centímetros e mostrar o resultado.',
        codeLines: [
          'leia metros',
          'cm = metros [ 0 ] 100',
          'escreva [ 1 ]'
        ],
        blanks: [
          { label: 'Lacuna [ 0 ] (conversão)', opts: ['*', '/', '+'], answer: '*' },
          { label: 'Lacuna [ 1 ] (valor exibido)', opts: ['cm', 'metros', '100'], answer: 'cm' }
        ],
        nudge: 'Para converter metros em centímetros, multiplicamos por 100 e mostramos a variável que recebeu o cálculo.',
        hint1: 'Um metro tem 100 centímetros: multiplique por 100 (*) e escreva cm.',
        example: { title: 'Desconto de 10%', steps: ['leia preco', 'desconto = preco / 10', 'final = preco - desconto', 'escreva final'] },
        ok: 'Muito bem! Você transformou a regra em metros para comandos válidos de pseudocódigo.'
      }
    ]
  },
  {
    code: '2.7', unit: 'U2', type: 'u2_boss', title: 'Desafio-chefe: Três representações', short: 'Desafio-chefe',
    isBoss: true, hasReflect: true,
    reflectQ: 'Qual forma (texto, fluxograma ou pseudocódigo) ajudou mais você a entender o algoritmo? Por quê?',
    reflectBridge: 'Excelente! A lógica é a mesma nas três representações: <strong>linguagem natural</strong> explica os passos no cotidiano, <strong>fluxograma</strong> mostra visualmente as decisões e <strong>pseudocódigo</strong> organiza em comandos estruturados.',
    variants: [
      {
        id: 'u2_boss_maioridade', name: 'converter o fluxograma da maioridade para pseudocódigo',
        prompt: 'Qual pseudocódigo corresponde ao fluxograma abaixo?',
        flow: { read: 'Ler idade', cond: 'idade ≥ 18?', yes: 'Maior de idade', no: 'Menor de idade' },
        opts: [
          'leia idade\nse idade >= 18\n    escreva "Maior de idade"\nsenão\n    escreva "Menor de idade"',
          'leia idade\nse idade >= 18\n    escreva "Menor de idade"\nsenão\n    escreva "Maior de idade"',
          'leia idade\nescreva "Maior de idade"\nescreva "Menor de idade"',
          'leia idade\nse idade > 18\n    escreva "Maior de idade"\nsenão\n    escreva "Menor de idade"'
        ],
        okIdx: 0,
        nudge: 'Compare com atenção o símbolo dentro do losango (≥) e qual saída está ligada ao ramo Sim e ao ramo Não.',
        hint1: 'A pergunta do losango e os dois caminhos precisam aparecer iguais no "se" e no "senão". Observe que ">" é diferente de ">=".',
        example: { title: 'Conversão completa (nota ≥ 7)', steps: ['Ler nota → leia nota', 'nota ≥ 7? → se nota >= 7', 'Sim: Aprovado → escreva "Aprovado"', 'Não: Reprovado → senão escreva "Reprovado"'] },
        ok: 'Fluxograma, texto e pseudocódigo são três jeitos de escrever o mesmo algoritmo!'
      },
      {
        id: 'u2_boss_avaliacao', name: 'converter o fluxograma de avaliação (nota) para pseudocódigo',
        prompt: 'Qual pseudocódigo representa este fluxograma de avaliação?',
        flow: { read: 'Ler nota', cond: 'nota ≥ 7?', yes: 'Aprovado', no: 'Em recuperação' },
        opts: [
          'leia nota\nse nota >= 7\n    escreva "Aprovado"\nsenão\n    escreva "Em recuperação"',
          'leia nota\nse nota < 7\n    escreva "Aprovado"\nsenão\n    escreva "Em recuperação"',
          'leia nota\nse nota >= 7\n    escreva "Em recuperação"\nsenão\n    escreva "Aprovado"',
          'leia nota\nescreva "Aprovado"\nsenão\n    escreva "Em recuperação"'
        ],
        okIdx: 0,
        nudge: 'Mantenha a mesma comparação (nota >= 7) e a mesma resposta em cada ramo (Sim → Aprovado; Não → Em recuperação).',
        hint1: 'A estrutura deve conter: leia nota, se nota >= 7, escreva "Aprovado" no caminho Sim e senão escreva "Em recuperação".',
        example: { title: 'Conversão completa', steps: ['Ler nota → leia nota', 'nota ≥ 7? → se nota >= 7', 'Sim → escreva "Aprovado"', 'Não → senão escreva "Em recuperação"'] },
        ok: 'Parabéns! Você concluiu o Desafio-chefe da Unidade 2 dominando a conversão entre fluxograma e pseudocódigo.'
      }
    ]
  }
];

/* Mini-unidade paralela de Git (Módulo Transversal: Primeiros passos com Git) */
const GIT_CHALLENGES = [
  {
    code: 'G.1', unit: 'GIT', type: 'order', title: 'O ciclo básico do Git', short: 'Ciclo básico',
    hasExample: true,
    customExample: {
      title: 'Enviar uma encomenda pelos Correios',
      exList: ['Colocar os itens na caixa', 'Fechar e etiquetar a caixa', 'Postar na agência', 'Confirmar rastreio'],
      exIcons: ['layers', 'save', 'send', 'cloud'],
      exShuf: [2, 0, 3, 1],
      legend: 'No Git, você primeiro prepara o pacote (add), depois lacra com uma etiqueta (commit) e só então envia para a nuvem (push).'
    },
    variants: [
      {
        id: 'git_ciclo', name: 'salvar e enviar alterações para o GitHub',
        steps: [
          ['Editar o arquivo do projeto no editor', 'code'],
          ['Selecionar alterações com git add', 'layers'],
          ['Registrar versão com git commit', 'save'],
          ['Enviar para a nuvem com git push', 'cloud']
        ],
        nudge: 'Lembre-se da analogia da caixa: você não envia (push) o que ainda não foi registrado (commit).',
        hint1: 'A ordem do Git local para o remoto é sempre: editar -> add -> commit -> push.',
        example: { title: 'Publicar um vídeo', steps: ['Gravar o vídeo', 'Editar os cortes', 'Salvar o arquivo final', 'Fazer upload'] },
        ok: 'Perfeito! Editou -> preparou (add) -> registrou checkpoint (commit) -> publicou no remoto (push).'
      },
      {
        id: 'git_inicio', name: 'iniciar um repositório e subir o primeiro código',
        steps: [
          ['Criar a pasta do projeto no computador', 'layers'],
          ['Iniciar o controle de versão com git init', 'branch'],
          ['Adicionar o arquivo inicial com git add', 'file'],
          ['Criar o primeiro marco com git commit', 'save'],
          ['Enviar para o GitHub com git push', 'cloud']
        ],
        nudge: 'Você precisa inicializar o Git na pasta antes de usar add, commit ou push.',
        hint1: 'Primeiro crie a pasta, depois execute git init, e siga o fluxo add -> commit -> push.',
        example: { title: 'Criar um álbum de fotos', steps: ['Comprar o álbum', 'Selecionar as fotos', 'Colar nas páginas', 'Mostrar aos amigos'] },
        ok: 'Com git init + add + commit + push, seu projeto já tem histórico seguro!'
      }
    ]
  },
  {
    code: 'G.2', unit: 'GIT', type: 'choice', title: 'Código sumiu no GitHub?', short: 'Passo ausente',
    variants: [
      {
        id: 'git_push_missing', name: 'compartilhar código com a equipe do grupo',
        prompt: 'Você salvou o arquivo, rodou git add e git commit, mas seu colega abriu o GitHub e não viu nada novo. Qual passo faltou na posição 4?',
        sequence: ['1. Salvar o código no editor', '2. git add .', '3. git commit -m "Implementa tela"', '4. [ PASSO AUSENTE ]'],
        opts: ['git push (enviar commits para o repositório remoto)', 'git init (criar novo repositório vazio)', 'Apagar a pasta do projeto', 'Desligar o Wi-Fi'],
        okIdx: 0,
        nudge: 'O git commit salva apenas no seu próprio computador!',
        hint1: 'Para que o commit saia da sua máquina e apareça no GitHub, falta o comando de envio.',
        example: { title: 'Mandar foto no grupo', steps: ['Tirar foto', 'Selecionar na galeria', 'Escrever legenda', 'Tocar em enviar'] },
        ok: 'Isso mesmo! O commit é local; é o git push que sincroniza suas versões com o GitHub.'
      },
      {
        id: 'git_pull_missing', name: 'continuar um trabalho feito em equipe',
        prompt: 'Seu colega avisou que subiu melhorias no GitHub ontem à noite. Antes de começar a editar hoje, qual passo evita conflitos na posição 1?',
        sequence: ['1. [ PASSO AUSENTE ]', '2. Editar os novos arquivos', '3. git add e git commit', '4. git push'],
        opts: ['git pull (baixar as atualizações do repositório remoto)', 'git push --force (sobrescrever o trabalho do colega)', 'Criar uma conta nova no GitHub', 'Formatar o computador'],
        okIdx: 0,
        nudge: 'Antes de modificar um projeto compartilhado, você precisa trazer as mudanças recentes da nuvem.',
        hint1: 'Assim como push empurra suas alterações, existe um comando que puxa (pull) as novidades.',
        example: { title: 'Editar planilha compartilhada', steps: ['Recarregar a página', 'Preencher sua parte', 'Salvar', 'Avisar o grupo'] },
        ok: 'Usar git pull antes de começar mantém sua cópia local sincronizada com a equipe.'
      }
    ]
  },
  {
    code: 'G.3', unit: 'GIT', type: 'choice', title: 'Caçada ao erro no Git', short: 'Caçada ao erro',
    hasReflect: true,
    reflectQ: 'Módulo Git concluído! Em uma frase: por que salvar versões (commits) reduz o medo de errar ao programar?',
    reflectBridge: 'Exato! Com histórico de versões no Git, você pode testar ideias à vontade e voltar a um ponto funcional a qualquer momento.',
    variants: [
      {
        id: 'git_nothing_to_commit', name: 'diagnosticar mensagem "nothing added to commit"',
        prompt: 'Você editou o arquivo index.html, digitou direto git commit -m "Ajuste" e o Git avisou que não havia nada preparado para gravar. Por quê?',
        sequence: ['1. Editar index.html e salvar', '2. Executar git commit direto (ERRO!)', '3. Mensagem: nothing added to commit'],
        opts: ['Faltou executar git add para colocar o arquivo na área de preparação', 'O Git não funciona com arquivos HTML', 'É obrigatório reiniciar o PC antes de cada commit', 'O comando git commit apaga o arquivo'],
        okIdx: 0,
        nudge: 'O Git exige que você escolha explicitamente quais arquivos modificados entrarão na foto (commit).',
        hint1: 'Entre editar o arquivo e dar commit, existe uma etapa intermediária de seleção (stage).',
        example: { title: 'Passar no caixa', steps: ['Pegar produto', 'Colocar na esteira', 'Passar no leitor', 'Pagar'] },
        ok: 'O git add funciona como a esteira do caixa: só o que você coloca lá entra no commit!'
      }
    ]
  }
];

/* Unidade 3: variáveis, entrada, saída e operações */
const rot = (arr, k) => { const n = arr.length, s = k % n; return [...arr.slice(s), ...arr.slice(0, s)]; };
const mk = (label, ans, others, k) => ({ label, opts: rot([ans, ...others], k), answer: ans });
const TIPOS3 = ['Número', 'Texto', 'Verdadeiro ou falso'];
const U3_CHALLENGES = [
  {
    code: '3.1', unit: 'U3', type: 'u2_match', title: 'Tipos das variáveis', short: 'Tipos das variáveis',
    variants: [
      {
        id: 'u3_tipos_valor', name: 'identificar o tipo de cada valor',
        prompt: 'Qual é o tipo de cada valor?',
        options: TIPOS3,
        rows: [
          { label: '18', answer: 'Número' }, { label: '"Maria"', answer: 'Texto' },
          { label: 'verdadeiro', answer: 'Verdadeiro ou falso' }, { label: '"18"', answer: 'Texto' }
        ],
        nudge: 'Algum tipo não combina com o valor. Observe se há aspas e se o valor é uma quantidade ou uma resposta de sim ou não.',
        hint1: 'Observe as aspas. O que está entre aspas é texto, mesmo que pareça número.',
        example: { title: 'Outros valores', steps: ['preco = 4.50  →  número', 'cidade = "Natal"  →  texto', 'chovendo = falso  →  verdadeiro ou falso'] },
        ok: 'O tipo diz que espécie de valor a variável guarda e o que dá para fazer com ele.'
      },
      {
        id: 'u3_tipos_outros', name: 'identificar o tipo de outros valores',
        prompt: 'Agora com outros valores: qual é o tipo de cada um?',
        options: TIPOS3,
        rows: [
          { label: '4.50', answer: 'Número' }, { label: '"Natal"', answer: 'Texto' },
          { label: 'falso', answer: 'Verdadeiro ou falso' }, { label: '"104"', answer: 'Texto' }
        ],
        nudge: 'Algum tipo não combina com o valor. Repare nas aspas: elas mudam o tipo.',
        hint1: 'Observe as aspas. O que está entre aspas é texto, mesmo que pareça número.',
        example: { title: 'Outros valores', steps: ['preco = 4.50  →  número', 'cidade = "Natal"  →  texto', 'chovendo = falso  →  verdadeiro ou falso'] },
        ok: 'As aspas mudam o tipo: "104" é texto, e 104 é número.'
      }
    ]
  },
  {
    code: '3.2', unit: 'U3', type: 'choice', title: 'Nomes de variáveis', short: 'Nomes de variáveis',
    variants: [
      {
        id: 'u3_nome_lanche', name: 'escolher o melhor nome para guardar o preço de um lanche',
        prompt: 'Qual é o melhor nome para guardar o preço de um lanche?',
        opts: ['preco_lanche', 'x', 'preco do lanche', '2preco'], okIdx: 0,
        nudge: 'Alguma regra de nome não foi respeitada, ou o nome não diz o que a variável guarda.',
        hint1: 'O nome precisa explicar o conteúdo e seguir as regras: sem espaço e sem número no começo.',
        example: { title: 'A idade de um aluno', steps: ['idade_aluno é melhor que a', 'idade do aluno tem espaço', '1idade começa com número'] },
        ok: 'Um bom nome deixa o algoritmo legível sem precisar adivinhar o que cada caixa guarda.'
      },
      {
        id: 'u3_nome_turma', name: 'escolher o melhor nome para o total de alunos de uma turma',
        prompt: 'Qual é o melhor nome para guardar o total de alunos de uma turma?',
        opts: ['total_alunos', 't', 'total alunos', '1turma'], okIdx: 0,
        nudge: 'Alguma regra de nome não foi respeitada, ou o nome não diz o que a variável guarda.',
        hint1: 'O nome precisa explicar o conteúdo e seguir as regras: sem espaço e sem número no começo.',
        example: { title: 'A idade de um aluno', steps: ['idade_aluno é melhor que a', 'idade do aluno tem espaço', '1idade começa com número'] },
        ok: 'Um bom nome dispensa adivinhação sobre o que a variável guarda.'
      }
    ]
  },
  {
    code: '3.3', unit: 'U3', type: 'u2_pseudofill', title: 'Entrada, saída e atribuição', short: 'Entrada, saída e atribuição',
    variants: [
      {
        id: 'u3_idade_proxima', name: 'ler nome e idade e mostrar a idade após o aniversário',
        prompt: 'Leia nome e idade, calcule a idade após o próximo aniversário e mostre o nome e a nova idade.',
        codeLines: ['leia nome', 'leia idade', 'proxima = idade [ 0 ] 1', '[ 1 ] nome', 'escreva [ 2 ]'],
        blanks: [mk('Lacuna [ 0 ] (operação)', '+', ['-', '*'], 0), mk('Lacuna [ 1 ] (comando)', 'escreva', ['leia', 'se'], 1), mk('Lacuna [ 2 ] (valor mostrado)', 'proxima', ['idade', '"proxima"'], 2)],
        nudge: 'Confira a conta da idade e qual comando mostra um dado na tela.',
        hint1: '“leia” traz um dado para o programa e “escreva” mostra um dado. Sem aspas, o nome indica o valor guardado.',
        example: { title: 'Pontos de um jogo', steps: ['leia pontos', 'novo = pontos + 10', 'escreva novo'] },
        ok: 'Os dados entram, são transformados e o resultado sai.'
      },
      {
        id: 'u3_total_compra', name: 'ler preço e quantidade e mostrar o total da compra',
        prompt: 'Leia o preço e a quantidade, calcule o total da compra e mostre o total.',
        codeLines: ['leia preco', 'leia quantidade', 'total = preco [ 0 ] quantidade', 'escreva [ 1 ]'],
        blanks: [mk('Lacuna [ 0 ] (operação)', '*', ['+', '-'], 0), mk('Lacuna [ 1 ] (valor mostrado)', 'total', ['preco', '"total"'], 1)],
        nudge: 'Pense em como se calcula o valor de várias unidades de um mesmo preço.',
        hint1: '“leia” traz um dado para o programa e “escreva” mostra um dado. Sem aspas, o nome indica o valor guardado.',
        example: { title: 'Pontos de um jogo', steps: ['leia pontos', 'novo = pontos + 10', 'escreva novo'] },
        ok: 'A ideia é a mesma: os dados entram, são calculados e o resultado sai.'
      }
    ]
  },
  {
    code: '3.4', unit: 'U3', type: 'u2_pseudofill', title: 'Operações e resto', short: 'Operações e resto',
    variants: [
      {
        id: 'u3_horas_minutos', name: 'separar minutos em horas completas e minutos que sobram',
        prompt: 'Leia uma duração em minutos e separe em horas completas e minutos que sobram. O operador % calcula o resto da divisão inteira.',
        codeLines: ['leia total', 'sobra = total [ 0 ] 60', 'horas = (total [ 1 ] sobra) [ 2 ] 60', 'escreva horas', 'escreva sobra'],
        blanks: [mk('Lacuna [ 0 ] (resto)', '%', ['/', '-'], 0), mk('Lacuna [ 1 ] (tirar a sobra)', '-', ['+', '*'], 1), mk('Lacuna [ 2 ] (dividir)', '/', ['%', '*'], 2)],
        nudge: 'Confira qual operador dá o resto e qual divide. Retire a sobra antes de dividir.',
        hint1: 'O resto é o que não completa um grupo. Retire essa sobra antes de dividir.',
        example: { title: 'Figurinhas em pacotes de 5', steps: ['17 % 5  →  2 sobram', '(17 - 2) / 5  →  3 pacotes'] },
        ok: '% encontra a sobra. Subtraindo a sobra, a divisão dá só os grupos completos.'
      },
      {
        id: 'u3_dias_semanas', name: 'separar dias em semanas completas e dias que sobram',
        prompt: 'Leia uma quantidade de dias e separe em semanas completas e dias que sobram.',
        codeLines: ['leia dias', 'resto = dias [ 0 ] 7', 'semanas = (dias [ 1 ] resto) / 7', 'escreva semanas', 'escreva resto'],
        blanks: [mk('Lacuna [ 0 ] (resto)', '%', ['/', '-'], 0), mk('Lacuna [ 1 ] (tirar a sobra)', '-', ['+', '*'], 1)],
        nudge: 'Separe primeiro o que não completa uma semana e depois divida.',
        hint1: 'O resto é o que não completa um grupo. Retire essa sobra antes de dividir.',
        example: { title: 'Figurinhas em pacotes de 5', steps: ['17 % 5  →  2 sobram', '(17 - 2) / 5  →  3 pacotes'] },
        ok: 'Uma semana tem 7 dias: o resto são os dias que não completam uma semana.'
      }
    ]
  },
  {
    code: '3.5', unit: 'U3', type: 'u3_trace', title: 'Teste de mesa', short: 'Teste de mesa',
    variants: [
      {
        id: 'u3_trace_xy', name: 'rastrear x e y linha por linha',
        prompt: 'Execute o algoritmo linha por linha e complete a tabela.',
        table: { head: ['Linha executada', 'x', 'y'], rows: [['x = 5', '5', '—'], ['y = 3', '5', '3'], ['x = x + y', '[ 0 ]', '3'], ['y = x - y', '{ 0 }', '[ 1 ]'], ['x = x * 2', '[ 2 ]', '[ 3 ]']] },
        blanks: [mk('Lacuna [ 0 ] (x)', '8', ['5', '53'], 0), mk('Lacuna [ 1 ] (y)', '5', ['2', '3'], 1), mk('Lacuna [ 2 ] (x)', '16', ['10', '13'], 2), mk('Lacuna [ 3 ] (y)', '5', ['3', '10'], 0)],
        nudge: 'Alguma célula não bate. Em cada linha, use o valor que a variável tem naquele momento.',
        hint1: 'Em cada linha, use o valor que a variável tem naquele momento. Só a variável à esquerda do = muda.',
        example: { title: 'Atualizar um valor', steps: ['Com m = 4, a linha m = m + 1 calcula 4 + 1', 'e guarda 5 em m'] },
        ok: 'A atribuição usa os valores atuais e substitui o que havia na variável da esquerda.'
      },
      {
        id: 'u3_trace_ab', name: 'rastrear a e b linha por linha',
        prompt: 'Complete o teste de mesa deste outro algoritmo.',
        table: { head: ['Linha executada', 'a', 'b'], rows: [['a = 10', '10', '—'], ['b = 4', '10', '4'], ['a = a - b', '[ 0 ]', '4'], ['b = a * b', '{ 0 }', '[ 1 ]'], ['a = b % 5', '[ 2 ]', '{ 1 }']] },
        blanks: [mk('Lacuna [ 0 ] (a)', '6', ['10', '14'], 0), mk('Lacuna [ 1 ] (b)', '24', ['40', '4'], 1), mk('Lacuna [ 2 ] (a)', '4', ['1', '4.8'], 2)],
        nudge: 'Alguma célula não bate. O lado direito é calculado com os valores atuais.',
        hint1: 'Em cada linha, use o valor que a variável tem naquele momento. Só a variável à esquerda do = muda.',
        example: { title: 'Atualizar um valor', steps: ['Com m = 4, a linha m = m + 1 calcula 4 + 1', 'e guarda 5 em m'] },
        ok: 'O lado direito é calculado com os valores atuais, antes de a variável da esquerda mudar.'
      }
    ]
  },
  {
    code: '3.6', unit: 'U3', type: 'choice', title: 'Caçada ao erro', short: 'Caçada ao erro',
    variants: [
      {
        id: 'u3_erro_taxa', name: 'achar a variável usada antes de receber valor',
        prompt: 'Em qual linha uma variável é usada antes de receber um valor?',
        codeBlock: '1  leia preco\n2  total = preco + taxa\n3  taxa = 5\n4  escreva total',
        opts: ['Linha 1', 'Linha 2', 'Linha 3', 'Linha 4'], okIdx: 1, fixedOrder: true,
        nudge: 'Essa linha não tem o problema. Para cada variável usada, procure uma linha anterior em que ela recebeu valor.',
        hint1: 'Leia de cima para baixo. Para cada variável usada, procure uma linha anterior em que ela recebeu valor.',
        example: { title: 'Dobro antes da leitura', steps: ['dobro = n * 2', 'leia n', 'O erro está na primeira linha: n ainda não tem valor.'] },
        ok: 'O programa executa em ordem: um valor definido depois não serve para uma linha anterior.'
      },
      {
        id: 'u3_erro_area', name: 'achar a variável usada antes de receber valor na área',
        prompt: 'Encontre a linha que usa uma variável antes de ela receber um valor.',
        codeBlock: '1  leia base\n2  leia altura\n3  escreva area\n4  area = base * altura',
        opts: ['Linha 1', 'Linha 2', 'Linha 3', 'Linha 4'], okIdx: 2, fixedOrder: true,
        nudge: 'Essa linha não tem o problema. Para cada variável usada, procure uma linha anterior em que ela recebeu valor.',
        hint1: 'Leia de cima para baixo. Para cada variável usada, procure uma linha anterior em que ela recebeu valor.',
        example: { title: 'Dobro antes da leitura', steps: ['dobro = n * 2', 'leia n', 'O erro está na primeira linha: n ainda não tem valor.'] },
        ok: 'O programa executa as linhas na ordem em que foram escritas.'
      }
    ]
  },
  {
    code: '3.7', unit: 'U3', type: 'u3_trace', title: 'Desafio-chefe: média de três notas', short: 'Desafio-chefe',
    isBoss: true, hasReflect: true,
    reflectQ: 'Em uma frase: em que momento o teste de mesa ajudou você a entender o que o algoritmo fazia?',
    reflectBridge: 'Na programação, isso se chama <strong>rastreio</strong>: acompanhar o valor de cada variável a cada linha para entender o que o algoritmo faz.',
    variants: [
      {
        id: 'u3_boss_8_5_8', name: 'rastrear a média das notas 8, 5 e 8',
        prompt: 'As notas digitadas são 8, 5 e 8, nessa ordem. Rastreie o algoritmo e indique o que aparece na tela.',
        code: 'leia n1\nleia n2\nleia n3\nsoma = n1 + n2\nsoma = soma + n3\nmedia = soma / 3\nescreva media',
        table: { head: ['Momento do rastreio', 'Valor'], rows: [['soma após: soma = n1 + n2', '[ 0 ]'], ['soma após: soma = soma + n3', '[ 1 ]'], ['media', '[ 2 ]'], ['saída na tela', '[ 3 ]']] },
        blanks: [mk('Lacuna [ 0 ] (soma)', '13', ['16', '85'], 0), mk('Lacuna [ 1 ] (soma)', '21', ['8', '13'], 1), mk('Lacuna [ 2 ] (media)', '7', ['21', '18'], 2), mk('Lacuna [ 3 ] (saída)', '7', ['21', '"media"'], 0)],
        nudge: 'Algum valor não bate. A segunda linha de soma aproveita o valor que ela já guardava.',
        hint1: 'A segunda linha de soma aproveita o valor que ela já guardava. A média usa a soma completa.',
        example: { title: 'Outras notas', steps: ['Com as notas 4, 6 e 8', 'soma vale 10, depois 18', 'media vale 6'] },
        ok: 'Você acompanhou a entrada, a atualização da soma, o cálculo e a saída.'
      },
      {
        id: 'u3_boss_9_6_9', name: 'rastrear a média das notas 9, 6 e 9',
        prompt: 'Agora as notas são 9, 6 e 9, nessa ordem. Complete o mesmo rastreio.',
        code: 'leia n1\nleia n2\nleia n3\nsoma = n1 + n2\nsoma = soma + n3\nmedia = soma / 3\nescreva media',
        table: { head: ['Momento do rastreio', 'Valor'], rows: [['soma após: soma = n1 + n2', '[ 0 ]'], ['soma após: soma = soma + n3', '[ 1 ]'], ['media', '[ 2 ]'], ['saída na tela', '[ 3 ]']] },
        blanks: [mk('Lacuna [ 0 ] (soma)', '15', ['18', '96'], 0), mk('Lacuna [ 1 ] (soma)', '24', ['9', '15'], 1), mk('Lacuna [ 2 ] (media)', '8', ['24', '12'], 2), mk('Lacuna [ 3 ] (saída)', '8', ['24', '"media"'], 0)],
        nudge: 'Algum valor não bate. Acompanhe o valor de soma antes de calcular a média.',
        hint1: 'A segunda linha de soma aproveita o valor que ela já guardava. A média usa a soma completa.',
        example: { title: 'Outras notas', steps: ['Com as notas 4, 6 e 8', 'soma vale 10, depois 18', 'media vale 6'] },
        ok: 'Acompanhar o valor de soma antes de calcular a média evita erros de conta.'
      }
    ]
  }
];

/* U0: nivelamento (diagnóstico, sem nota). ok = índice da opção correta. */
const QS = [
  { tema: 'Sequência', q: 'Qual é a ordem mais lógica para fazer um suco de laranja?', opts: ['Cortar as laranjas, espremer, servir, beber', 'Beber, espremer, cortar as laranjas, servir', 'Servir, cortar as laranjas, espremer, beber', 'Espremer, beber, cortar as laranjas, servir'], ok: 0 },
  { tema: 'Sequência', q: 'Qual passo falta? 1. Abrir o app de transporte. 2. Digitar o destino. 3. ______ 4. Esperar o carro chegar.', opts: ['Confirmar a corrida', 'Avaliar o motorista', 'Fechar o app', 'Pagar a corrida de volta'], ok: 0 },
  { tema: 'Algoritmo e fluxograma', q: 'O que é um algoritmo?', opts: ['Uma sequência de passos precisos para resolver um problema', 'Um tipo de computador', 'Uma linguagem de programação', 'Um erro dentro de um programa'], ok: 0 },
  { tema: 'Algoritmo e fluxograma', q: 'Em um fluxograma, qual símbolo representa uma decisão, isto é, uma pergunta com resposta sim ou não?', opts: ['Losango', 'Retângulo', 'Oval', 'Seta'], ok: 0 },
  { tema: 'Variáveis', q: 'Uma variável funciona como uma caixa com etiqueta. O que ela guarda?', opts: ['Um valor que pode mudar durante o programa', 'Apenas o nome do programa', 'Uma cópia de todo o programa', 'O resultado de um erro'], ok: 0 },
  { tema: 'Variáveis', q: 'Qual valor aparece na tela?', code: 'idade = 17\nidade = idade + 1\nescreva idade', opts: ['18', '17', '1', '171'], ok: 0 },
  { tema: 'Condição e repetição', q: 'O que aparece na tela?', code: 'nota = 5\nse nota >= 7\n    escreva "Aprovado"\nsenão\n    escreva "Em recuperação"', opts: ['Em recuperação', 'Aprovado', 'Os dois textos', 'Nada'], ok: 0 },
  { tema: 'Condição e repetição', q: 'Quantas vezes aparece "Oi" na tela?', code: 'contador = 0\nenquanto contador < 3\n    escreva "Oi"\n    contador = contador + 1', opts: ['3 vezes', '2 vezes', 'Nenhuma vez', 'Para sempre'], ok: 0 }
];
const TEMAS = ['Sequência', 'Algoritmo e fluxograma', 'Variáveis', 'Condição e repetição'];
const NIVEIS = [
  { u: 'U1', t: 'Pensamento lógico e sequência', d: 'Você começa pela base: pensar em sequência e em passos precisos.' },
  { u: 'U2', t: 'Algoritmos, fluxogramas e pseudocódigo', d: 'Você já pensa em sequência. A sugestão é começar por algoritmos, fluxogramas e pseudocódigo.' },
  { u: 'U3', t: 'Variáveis, entrada, saída e operações', d: 'Você já domina boa parte da base. A sugestão é começar por variáveis, entrada, saída e operações.' }
];
const SKIP = -1;
function startPlacement() { S.qi = 0; S.ans = Array(QS.length).fill(null); S.qopts = QS.map(q => shuffle(q.opts.map((_, i) => i))); track('nivelamento_iniciado', { unidade: 'U0' }); }

const DEFAULT_EX = {
  title: 'Exemplo: fazer um café',
  exList: ['Ferver a água', 'Colocar o pó no filtro', 'Passar a água', 'Servir'],
  exIcons: ['pot', 'funnel', 'drop', 'cup'],
  exShuf: [2, 0, 3, 1],
  legend: 'Se você trocar a ordem, o resultado muda. Um algoritmo é uma sequência de passos precisos.'
};

/* Estado */
const S = {
  screen: 'welcome', back: 'welcome',
  qi: 0, ans: Array(8).fill(null), qopts: [], placed: null,
  xp: 0,
  track: 'U1',
  cIdx: 0,
  u1Progress: {},
  u2Progress: {},
  u3Progress: {},
  gitProgress: {},
  practice: false,
  vIdx: 0, slots: [], pool: [], sel: null, drag: null, choiceSel: null, choiceOpts: [],
  u2Answers: [],
  simQueue: [], simState: null, simActiveIdx: -1, simErrIdx: -1, simAnim: false, parPlan: [], showCode: false,
  errors: 0, level: 0, attempts: 0, totalAttempts: 0, hintsBase: 0, variations: 0,
  wrong: new Set(), strip: null, started: Date.now(), last: null, reflection: '', log: [],
  fs: store.get('fs', 1), sound: store.get('snd', false), exAnim: false
};

/* Progresso salvo no aparelho (acréscimo da versão publicada: o piloto perdia XP e progresso ao recarregar).
   Só restaura o que estiver no formato esperado; dado corrompido é ignorado e o app começa do zero. */
const PROGRESSO = {
  xp: v => Number.isFinite(v) && v >= 0,
  placed: v => v === null || (typeof v === 'object' && Number.isFinite(v.score) && Number.isFinite(v.nivel) && v.temas && typeof v.temas === 'object'),
  u1Progress: v => !!v && typeof v === 'object' && !Array.isArray(v),
  u2Progress: v => !!v && typeof v === 'object' && !Array.isArray(v),
  u3Progress: v => !!v && typeof v === 'object' && !Array.isArray(v),
  gitProgress: v => !!v && typeof v === 'object' && !Array.isArray(v),
  log: v => Array.isArray(v)
};
{
  const salvo = store.get('progresso', null);
  if (salvo && typeof salvo === 'object') Object.entries(PROGRESSO).forEach(([k, ok]) => { if (k in salvo && ok(salvo[k])) S[k] = salvo[k]; });
}
function salvarProgresso() {
  store.set('progresso', Object.fromEntries(Object.keys(PROGRESSO).map(k => [k, k === 'log' ? S.log.slice(-500) : S[k]])));
}
window.addEventListener('pagehide', salvarProgresso);

const listOf = (tr = S.track) => tr === 'GIT' ? GIT_CHALLENGES : tr === 'U3' ? U3_CHALLENGES : tr === 'U2' ? U2_CHALLENGES : U1_CHALLENGES;
const progOf = (tr = S.track) => tr === 'GIT' ? S.gitProgress : tr === 'U3' ? S.u3Progress : tr === 'U2' ? S.u2Progress : S.u1Progress;
const U2_TYPES = ['u2_match', 'u2_flowfill', 'u2_blockmap', 'u2_pseudofill', 'u2_boss', 'u3_trace'];
const ch = () => listOf()[S.cIdx];
const sc = () => ch().variants[S.vIdx];
const isOrderType = (t = ch().type) => t === 'order' || t === 'u2_pseudoorder';
const hintsTotal = () => S.hintsBase + Math.floor(S.level);

/* Telemetria (src/telemetry.js): só acrescenta chamadas track(); não altera a lógica do piloto. */
const tBase = () => ({ unidade: S.track, desafio: ch().code, variacao: sc().id, treino: S.practice });
let tNovoDesafio = false;
function tTentativa(acertou, dados = null) {
  track('tentativa', { ...tBase(), tentativa: S.totalAttempts, acertou, erros: S.totalAttempts - (acertou ? 1 : 0), dicas: hintsTotal(), dados });
}
const u1DoneCount = () => U1_CHALLENGES.filter(c => S.u1Progress[c.code]?.done).length;
const u1Within2Count = () => U1_CHALLENGES.filter(c => S.u1Progress[c.code]?.within2).length;
const u1UnlockedNext = () => u1DoneCount() === U1_CHALLENGES.length && u1Within2Count() >= 5;
const u3UnlockedNext = () => u3DoneCount() === U3_CHALLENGES.length && u3Within2Count() >= 5;
const u2DoneCount = () => U2_CHALLENGES.filter(c => S.u2Progress[c.code]?.done).length;
const u2Within2Count = () => U2_CHALLENGES.filter(c => S.u2Progress[c.code]?.within2).length;
const u2UnlockedNext = () => u2DoneCount() === U2_CHALLENGES.length && u2Within2Count() >= 5;
const u3DoneCount = () => U3_CHALLENGES.filter(c => S.u3Progress[c.code]?.done).length;
const u3Within2Count = () => U3_CHALLENGES.filter(c => S.u3Progress[c.code]?.within2).length;
const gitDoneCount = () => GIT_CHALLENGES.filter(c => S.gitProgress[c.code]?.done).length;
const view = $('#view');

function shuffle(a) {
  if (a.length <= 1) return a.slice();
  let out;
  do {
    out = a.slice();
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  } while (out.filter((v, i) => v === i).length > 1);
  return out;
}
function announce(msg) { const l = $('#live'); l.textContent = ''; setTimeout(() => { l.textContent = msg; }, 30); }
function beep(f = 520, d = .08) {
  if (!S.sound) return;
  try {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    beep.ctx = beep.ctx || new A(); const c = beep.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.value = f; g.gain.value = .05; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + d);
  } catch (e) {}
}
const wait = ms => new Promise(r => setTimeout(r, RM.matches ? 40 : ms));

function initSimState(c, v) {
  if (c.type === 'factory') return { base: 'white', stripe: false, visor: false, cap: false };
  if (c.type === 'registers') return { ...v.init };
  if (c.type === 'blindmaze') return { pos: [...v.start], gateOpen: false };
  if (c.type === 'hanoi') {
    const pegs = { A: [], B: [], C: [] };
    for (let d = v.disks; d >= 1; d--) pegs[v.fromPeg].push(d);
    return pegs;
  }
  return null;
}

function startRun(vIdx, keep) {
  const c = ch();
  S.vIdx = vIdx % c.variants.length;
  const v = sc();
  S.simQueue = [];
  S.simActiveIdx = -1;
  S.simErrIdx = -1;
  S.simAnim = false;
  S.showCode = false;
  S.u2Answers = [];
  S.simState = initSimState(c, v);
  if (c.type === 'parallel') {
    S.parPlan = Array.from({ length: v.turns }, () => ({ a1: 'none', a2: 'none' }));
  } else {
    S.parPlan = [];
  }
  if (isOrderType(c.type)) {
    const n = v.steps.length, order = shuffle([...Array(n).keys()]);
    if (NARROW.matches) { S.slots = order; S.pool = []; } else { S.slots = Array(n).fill(null); S.pool = order; }
  } else if (c.type === 'choice' || c.type === 'u2_boss') {
    S.choiceSel = null;
    { const ids = v.opts.map((_, i) => i); S.choiceOpts = v.fixedOrder ? ids : shuffle(ids); }
  } else if (c.type === 'u2_match') {
    S.u2Answers = Array(v.rows.length).fill('');
  } else if (c.type === 'u2_flowfill' || c.type === 'u2_pseudofill' || c.type === 'u3_trace') {
    S.u2Answers = Array(v.blanks.length).fill('');
  } else if (c.type === 'u2_blockmap') {
    S.u2Answers = Array(v.lines.length).fill('');
  }
  S.sel = null; S.errors = 0; S.level = 0; S.attempts = 0; S.wrong = new Set(); S.strip = null;
  if (!keep) { S.totalAttempts = 0; S.hintsBase = 0; S.variations = 0; S.started = Date.now(); tNovoDesafio = true; }
}

function launchChallenge(track, idx, practice = false) {
  S.track = track;
  S.cIdx = idx;
  S.practice = practice;
  startRun(0, false);
  const c = ch();
  if (idx === 0 && track === 'U1') {
    go('mission');
  } else if (idx === 0 && track === 'U2') {
    go('u2Intro');
  } else if (idx === 0 && track === 'U3') {
    go('u3Intro');
  } else if (c.hasExample) {
    go('example');
  } else {
    go('challenge');
  }
}

/* Telas */
const SCREENS = {
  welcome: {
    html: () => `
    <section class="screen" aria-labelledby="h">
      <div class="mission-card">
        ${codi()}
        <div class="bubble">
          <p class="eyebrow">Unidade 0</p>
          <h1 id="h" tabindex="-1">Boas-vindas ao Codei</h1>
          <p>Aqui você aprende lógica de programação resolvendo desafios curtos. Errar faz parte e não tira XP. Antes de tudo, 8 perguntas rápidas mostram por onde começar.</p>
        </div>
      </div>
      <div class="chips"><span class="chip">Sem nota</span><span class="chip">Sem limite de tempo</span><span class="chip">Você escolhe o ponto de partida</span></div>
      <div class="actions"><button class="btn primary" id="go" type="button" data-autofocus>Começar o nivelamento</button></div>
    </section>`,
    mount() { $('#go').onclick = () => { startPlacement(); go('placement'); }; }
  },

  placement: {
    html: () => {
      const q = QS[S.qi], last = S.qi === QS.length - 1, cur = S.ans[S.qi];
      const order = S.qopts[S.qi];
      return `
    <section class="screen" aria-labelledby="h">
      <div><p class="eyebrow">Questão ${S.qi + 1} de ${QS.length} · ${q.tema}</p><h2 id="h" tabindex="-1">${esc(q.q)}</h2></div>
      ${q.code ? `<pre class="code" aria-label="Código de exemplo">${esc(q.code)}</pre>` : ''}
      <form id="qf" class="screen">
        <fieldset class="opts"><legend class="sr-only">Escolha uma resposta</legend>
          ${order.map(i => `<label class="opt"><input type="radio" name="q" value="${i}" ${cur === i ? 'checked' : ''}><span>${esc(q.opts[i])}</span></label>`).join('')}
          <label class="opt skip"><input type="radio" name="q" value="${SKIP}" ${cur === SKIP ? 'checked' : ''}><span>Ainda não sei</span></label>
        </fieldset>
        <div class="actions">
          <button class="btn primary" id="nx" type="submit" ${cur == null ? 'disabled' : ''}>${last ? 'Ver meu resultado' : 'Próxima'}</button>
          ${S.qi > 0 ? '<button class="btn ghost" id="pv" type="button">Voltar</button>' : ''}
        </div>
      </form>
    </section>`;
    },
    mount() {
      $$('input[name="q"]', view).forEach(r => r.addEventListener('change', () => { S.ans[S.qi] = +r.value; $('#nx').disabled = false; }));
      $('#qf').addEventListener('submit', e => {
        e.preventDefault(); if (S.ans[S.qi] == null) return;
        { const q = QS[S.qi], a = S.ans[S.qi]; track('nivelamento_resposta', { unidade: 'U0', acertou: a === q.ok, dados: { questao: S.qi + 1, tema: q.tema, alternativa: a === SKIP ? 'nao_sei' : a, acertou: a === q.ok } }); }
        if (S.qi < QS.length - 1) { S.qi++; go('placement'); } else finishPlacement();
      });
      const pv = $('#pv'); if (pv) pv.onclick = () => { S.qi--; go('placement'); };
    }
  },

  placeResult: {
    html: () => {
      const P = S.placed, N = NIVEIS[P.nivel];
      return `
    <section class="screen" aria-labelledby="h">
      <div><p class="eyebrow">Resultado do nivelamento</p><h2 id="h" tabindex="-1">Você acertou ${P.score} de ${QS.length}</h2><p class="sub">Isso não vale nota. É só um ponto de partida.</p></div>
      <div class="themes" aria-label="Acertos por tema">${TEMAS.map(t => `<span class="chip">${t}: ${P.temas[t]}/2</span>`).join('')}</div>
      <div class="suggest"><p class="eyebrow">Ponto de entrada sugerido</p><p class="big">${N.u} · ${N.t}</p><p>${N.d}</p></div>
      <div class="actions">
        ${P.nivel === 2 ? '<button class="btn primary" id="acceptU3" type="button" data-autofocus>Começar pela U3 (Sugerido)</button>' : ''}
        ${P.nivel === 1 ? '<button class="btn primary" id="acceptU2" type="button" data-autofocus>Começar pela U2 (Sugerido)</button>' : ''}
        <button class="btn ${P.nivel === 0 ? 'primary' : 'ghost'}" id="accept" type="button" ${P.nivel === 0 ? 'data-autofocus' : ''}>Começar pela U1</button>
        ${P.nivel === 2 ? '<button class="btn ghost" id="acceptU2" type="button">Começar pela U2</button>' : ''}
        ${P.nivel === 0 ? '<button class="btn ghost" id="acceptU2" type="button">Começar pela U2</button>' : ''}
        <button class="btn ghost" id="openmap" type="button">Ver mapa da trilha</button>
        <button class="btn ghost" id="redo" type="button">Refazer o nivelamento</button>
      </div>
    </section>`;
    },
    mount() {
      const next = (tr, escolha) => { S.log.push({ evento: 'ponto_de_entrada', sugerido: NIVEIS[S.placed.nivel].u, escolhido: escolha }); track('ponto_de_entrada', { unidade: 'U0', dados: { sugerido: NIVEIS[S.placed.nivel].u, escolhido: escolha } }); launchChallenge(tr, 0, false); };
      $('#accept').onclick = () => next('U1', 'U1');
      const a2 = $('#acceptU2'); if (a2) a2.onclick = () => next('U2', 'U2');
      const a3 = $('#acceptU3'); if (a3) a3.onclick = () => next('U3', 'U3');
      $('#openmap').onclick = () => { S.log.push({ evento: 'ponto_de_entrada', sugerido: NIVEIS[S.placed.nivel].u, escolhido: 'mapa' }); track('ponto_de_entrada', { unidade: 'U0', dados: { sugerido: NIVEIS[S.placed.nivel].u, escolhido: 'mapa' } }); go('map'); };
      $('#redo').onclick = () => { startPlacement(); go('placement'); };
    }
  },

  u2Intro: {
    html: () => `
    <section class="screen" aria-labelledby="h">
      <div class="mission-card">
        ${codi()}
        <div class="bubble">
          <p class="eyebrow">Unidade 2 · Algoritmos, fluxogramas e pseudocódigo</p>
          <h1 id="h" tabindex="-1">Uma tarefa, três formas</h1>
          <p>Uma mesma solução pode ser descrita em texto, representada por símbolos no fluxograma ou organizada em comandos no pseudocódigo. A lógica é a mesma; o que muda é a forma.</p>
        </div>
      </div>
      <div class="ref-grid" aria-label="Exemplo: ler a nota e dizer se o aluno passou">
        <div class="ref-card">
          <p class="eyebrow">1. Linguagem natural</p>
          <p>1. Ler a nota.<br>2. Se a nota for 7 ou mais, escrever "Aprovado".<br>3. Senão, escrever "Reprovado".</p>
        </div>
        <div class="ref-card">
          <p class="eyebrow">2. Fluxograma (símbolos)</p>
          ${branchFlowSVG({ read: 'Ler nota', cond: 'nota ≥ 7?', yes: 'Aprovado', no: 'Reprovado', hasEnd: true })}
        </div>
        <div class="ref-card">
          <p class="eyebrow">3. Pseudocódigo</p>
          <pre class="code" style="font-size:.82rem">leia nota
se nota >= 7
    escreva "Aprovado"
senão
    escreva "Reprovado"</pre>
          <p class="sub" style="font-size:.85rem"><strong>Oval:</strong> início/fim · <strong>Paralelogramo:</strong> entrada/saída · <strong>Retângulo:</strong> ação/processo · <strong>Losango:</strong> decisão.</p>
        </div>
      </div>
      <div class="chips"><span class="chip">7 desafios (2.1 a 2.7)</span><span class="chip">Critério: 5 de 7 em até 2 tentativas</span><span class="chip">Errar não tira XP</span></div>
      <div class="actions"><button class="btn primary" id="goU2" type="button" data-autofocus>Começar Desafio 2.1</button></div>
    </section>`,
    mount() { $('#goU2').onclick = () => { startRun(0); S.practice = false; go('challenge'); }; }
  },

  u3Intro: {
    html: () => `
    <section class="screen" aria-labelledby="h">
      <div class="mission-card">
        ${codi()}
        <div class="bubble">
          <p class="eyebrow">Unidade 3 · Variáveis, entrada, saída e operações</p>
          <h1 id="h" tabindex="-1">A caixa etiquetada</h1>
          <p>Uma variável é como uma caixa com etiqueta: o nome identifica, e o valor guardado pode mudar. O sinal = calcula o lado direito e guarda o resultado na variável da esquerda.</p>
        </div>
      </div>
      <div class="u3-types" aria-label="Tipos de valor">
        <div class="ref-card"><p class="eyebrow">Número</p><pre class="code" style="font-size:.85rem">idade = 18</pre><p class="sub">Quantidades usadas em contas.</p></div>
        <div class="ref-card"><p class="eyebrow">Texto</p><pre class="code" style="font-size:.85rem">nome = "Maria"</pre><p class="sub">Caracteres entre aspas.</p></div>
        <div class="ref-card"><p class="eyebrow">Verdadeiro ou falso</p><pre class="code" style="font-size:.85rem">matriculado = verdadeiro</pre><p class="sub">Uma de duas respostas.</p></div>
      </div>
      <p class="legend">Nomes dizem o que a variável guarda, não têm espaço nem acento e não começam com número. Para juntar palavras, use _ (nota_final). Decimais usam ponto (8.5). Não há comando para declarar: a variável passa a existir quando recebe um valor por = ou leia.</p>
      <div class="ref-grid" aria-label="Operadores e teste de mesa">
        <div class="ref-card" style="grid-column: span 2">
          <p class="eyebrow">Operadores</p>
          <div class="scroll"><table class="meta"><thead><tr><th scope="col">Operador</th><th scope="col">Operação</th><th scope="col">Exemplo</th></tr></thead><tbody>
            ${[['+', 'Soma', '7 + 2 → 9'], ['-', 'Subtração', '7 - 2 → 5'], ['*', 'Multiplicação', '7 * 2 → 14'], ['/', 'Divisão', '7 / 2 → 3.5'], ['%', 'Resto da divisão inteira', '7 % 2 → 1']].map(([a, b, c]) => `<tr><td><code>${a}</code></td><td>${b}</td><td><code>${c}</code></td></tr>`).join('')}
          </tbody></table></div>
          <p class="sub">Parênteses são calculados primeiro.</p>
        </div>
        <div class="ref-card">
          <p class="eyebrow">Teste de mesa · exemplo</p>
          <table class="trace-table"><thead><tr><th scope="col">Linha</th><th scope="col">a</th><th scope="col">b</th></tr></thead><tbody>
            <tr><th scope="row">a = 2</th><td>2</td><td>—</td></tr><tr><th scope="row">b = a + 3</th><td>2</td><td>5</td></tr><tr><th scope="row">a = b * 2</th><td>10</td><td>5</td></tr></tbody></table>
          <p class="sub">Execute uma linha por vez e anote o valor de cada variável.</p>
        </div>
      </div>
      <div class="chips"><span class="chip">7 desafios (3.1 a 3.7)</span><span class="chip">Critério: 5 de 7 em até 2 tentativas</span><span class="chip">Errar não tira XP</span></div>
      <div class="actions"><button class="btn primary" id="goU3" type="button" data-autofocus>Começar Desafio 3.1</button></div>
    </section>`,
    mount() { $('#goU3').onclick = () => { S.track = 'U3'; S.cIdx = 0; startRun(0); S.practice = false; go('challenge'); }; }
  },

  mission: {
    html: () => `
    <section class="screen" aria-labelledby="h">
      <div class="mission-card">
        ${codi()}
        <div class="bubble">
          <p class="eyebrow">Missão 1 · Unidade 1</p>
          <h1 id="h" tabindex="-1">Ordene a matrícula</h1>
          <p>Você vai colocar em ordem os passos para se matricular em uma disciplina. Leva uns 5 minutos.</p>
        </div>
      </div>
      <div class="chips"><span class="chip">Tentativas ilimitadas</span><span class="chip">Errar não tira XP</span><span class="chip">6 desafios na U1</span></div>
      <div class="actions"><button class="btn primary" id="go" type="button" data-autofocus>Vamos lá</button></div>
    </section>`,
    mount() { $('#go').onclick = () => { startRun(0); S.practice = false; go('example'); }; }
  },

  example: {
    html: () => {
      const ex = ch().customExample || DEFAULT_EX;
      return `
    <section class="screen" aria-labelledby="h">
      <div><p class="eyebrow">${esc(ex.title)}</p><h2 id="h" tabindex="-1">Primeiro, um exemplo</h2></div>
      <p class="sr-only">À esquerda, os quatro passos fora de ordem. À direita, os mesmos passos na ordem certa.</p>
      <div class="ex">
        <div class="col"><p class="lab">Embaralhado</p><ul class="stack" id="shuf"></ul></div>
        <div class="arrow" aria-hidden="true">${icon('arrow')}</div>
        <div class="col"><p class="lab">Na ordem certa</p>
          <ol class="stack">${ex.exList.map((t, i) => `<li class="slot"><span class="num" aria-hidden="true">${i + 1}</span><div class="card sm drop" style="flex:1"><span class="tile">${icon(ex.exIcons[i])}</span><span>${esc(t)}</span></div></li>`).join('')}</ol>
        </div>
      </div>
      <p class="legend">${esc(ex.legend)}</p>
      <div class="actions">
        <button class="btn primary" id="ok" type="button" data-autofocus>Entendi</button>
        <button class="btn ghost" id="again" type="button">${icon('play')} Ver de novo</button>
      </div>
    </section>`;
    },
    mount() {
      const ex = ch().customExample || DEFAULT_EX;
      $('#ok').onclick = () => { startRun(S.vIdx); go('challenge'); };
      $('#again').onclick = playEx;
      if (RM.matches) { $('#again').hidden = true; renderShuf(ex.exShuf, false); }
      else { renderShuf(ex.exShuf, false); setTimeout(() => { if (S.screen === 'example') playEx(); }, 700); }
    }
  },

  challenge: {
    html: () => {
      const c = ch(), v = sc(), isOrder = isOrderType(c.type);
      const titleText = c.type === 'order'
        ? (NARROW.matches ? 'Coloque os passos na ordem certa.' : 'Arraste os passos para a ordem certa.')
        : c.type === 'u2_pseudoorder'
          ? `Tarefa: ${esc(v.name)}. Organize as linhas na sequência correta.`
          : esc(v.prompt);
      let bodyHTML = '';
      if (isOrder) {
        bodyHTML = `<p class="selinfo" id="selinfo"></p><div class="board" id="board"></div>`;
      } else if (c.type === 'choice') {
        bodyHTML = `<div class="pool" aria-label="Sequência do problema"${(v.codeBlock || v.sequence) ? '' : ' hidden'}>
             <p class="lab">${v.codeBlock ? 'Pseudocódigo' : 'Sequência'}</p>
             ${v.codeBlock
               ? `<pre class="code">${esc(v.codeBlock)}</pre>`
               : `<ol class="stack">${(v.sequence || []).map(line => `<li class="card sm" style="cursor:default;${line.includes('PASSO AUSENTE') || line.includes('ERRO') ? 'border-color:var(--warn);background:var(--warn-soft);' : ''}"><span>${esc(line)}</span></li>`).join('')}</ol>`}
           </div>
           <fieldset class="opts" id="choiceOpts"><legend class="sr-only">Escolha a opção correta</legend>
             ${S.choiceOpts.map(oi => `<label class="opt"><input type="radio" name="chopt" value="${oi}" ${S.choiceSel === oi ? 'checked' : ''}><span>${esc(v.opts[oi])}</span></label>`).join('')}
           </fieldset>`;
      } else if (U2_TYPES.includes(c.type)) {
        bodyHTML = `<div id="u2Mount"></div>`;
      } else {
        bodyHTML = `<div id="simMount"></div>`;
      }
      const btnLabel = ['factory', 'registers', 'blindmaze', 'hanoi', 'parallel'].includes(c.type) ? 'Conferir / Executar' : 'Conferir';
      return `
    <section class="screen" aria-labelledby="h">
      <div>
        <p class="eyebrow">Desafio ${c.code}${c.isBoss ? ' · Desafio-chefe' : ''}${S.variations || S.vIdx ? ' · variação' : ''}${S.practice ? ' · treino' : ''}</p>
        <h2 id="h" tabindex="-1">${titleText}</h2>
        <p class="sub">Situação: ${esc(v.name)}.</p>
      </div>
      ${bodyHTML}
      <div class="strip" id="strip" role="status" hidden></div>
      <div class="actions">
        <button class="btn primary" id="check" type="button">${btnLabel}</button>
        <button class="btn ghost" id="hint" type="button">${icon('bulb')} Pedir dica</button>
      </div>
    </section>`;
    },
    mount() {
      if (tNovoDesafio) { tNovoDesafio = false; track('desafio_iniciado', tBase()); }
      $('#check').onclick = check; $('#hint').onclick = askHint;
      const c = ch();
      if (isOrderType(c.type)) {
        const b = $('#board');
        b.addEventListener('click', onClick); b.addEventListener('keydown', onKey);
        b.addEventListener('dragstart', onDragStart); b.addEventListener('dragend', onDragEnd);
        b.addEventListener('dragover', onDragOver); b.addEventListener('dragleave', onDragLeave); b.addEventListener('drop', onDrop);
        renderBoard();
      } else if (c.type === 'choice') {
        $('#check').disabled = S.choiceSel == null;
        $$('input[name="chopt"]', view).forEach(r => r.addEventListener('change', () => {
          S.choiceSel = +r.value;
          $('#check').disabled = false;
        }));
      } else if (U2_TYPES.includes(c.type)) {
        renderU2Challenge();
      } else {
        renderSim();
      }
      renderStrip();
    }
  },

  success: {
    html: () => {
      const c = ch(), v = sc(), L = S.last, tot = L.gain + L.bonus;
      const hasCode = ['factory', 'registers', 'blindmaze', 'hanoi', 'parallel'].includes(c.type);
      let summaryList = '';
      if (isOrderType(c.type)) {
        summaryList = S.slots.map((id, i) => `<li class="slot"><span class="num" aria-hidden="true">${i + 1}</span><div class="card ok sm drop" style="flex:1"><span class="tile">${icon('tick')}</span><span>${esc(v.steps[id][0])}</span></div></li>`).join('');
      } else if (c.type === 'choice') {
        summaryList = `<li class="slot"><span class="num" aria-hidden="true">✓</span><div class="card ok sm drop" style="flex:1"><span class="tile">${icon('tick')}</span><span>${esc(v.opts[v.okIdx])}</span></div></li>`;
      } else if (c.type === 'u2_boss') {
        summaryList = `<li class="slot"><span class="num" aria-hidden="true">✓</span><div class="card ok sm drop" style="flex:1"><span class="tile">${icon('tick')}</span><pre style="margin:0;font-family:var(--mono);font-size:.82rem;white-space:pre-wrap">${esc(v.opts[v.okIdx])}</pre></div></li>`;
      } else if (c.type === 'u2_match') {
        summaryList = v.rows.map((r, i) => `<li class="slot"><span class="num" aria-hidden="true">${i + 1}</span><div class="card ok sm drop" style="flex:1"><span class="tile">${icon('tick')}</span><span>${esc(r.label)} → ${esc(r.answer)}</span></div></li>`).join('');
      } else if (c.type === 'u2_flowfill' || c.type === 'u2_pseudofill' || c.type === 'u3_trace') {
        summaryList = v.blanks.map((b, i) => `<li class="slot"><span class="num" aria-hidden="true">[${i}]</span><div class="card ok sm drop" style="flex:1"><span class="tile">${icon('tick')}</span><span>${esc(b.label)}: <strong>${esc(b.answer)}</strong></span></div></li>`).join('');
      } else if (c.type === 'u2_blockmap') {
        summaryList = v.lines.map((ln, i) => `<li class="slot"><span class="num" aria-hidden="true">${i + 1}</span><div class="card ok sm drop" style="flex:1"><span class="tile">${icon('tick')}</span><span><code class="mono">${esc(ln.code)}</code> → Bloco <strong>${esc(ln.answer)}</strong> (${esc(v.blocks[ln.answer])})</span></div></li>`).join('');
      } else if (c.type === 'parallel') {
        summaryList = S.parPlan.map((t, i) => {
          const l1 = v.arm1Opts.find(o => o.id === t.a1)?.label || 'Aguardar';
          const l2 = v.arm2Opts.find(o => o.id === t.a2)?.label || 'Aguardar';
          return `<li class="slot"><span class="num" aria-hidden="true">T${i + 1}</span><div class="card ok sm drop" style="flex:1"><span class="tile">${icon('tick')}</span><span>B1: ${esc(l1)} · B2: ${esc(l2)}</span></div></li>`;
        }).join('');
      } else {
        summaryList = S.simQueue.map((cmd, i) => `<li class="slot"><span class="num" aria-hidden="true">${i + 1}</span><div class="card ok sm drop" style="flex:1"><span class="tile">${icon('tick')}</span><span>${esc(formatSimCmd(c, v, cmd))}</span></div></li>`).join('');
      }
      let extraBadges = '';
      if (c.type === 'blindmaze' && L.attempts === 1) {
        extraBadges = `<p class="sub" style="font-weight:800;color:var(--ok)">★★★ Teste de mesa perfeito! Acertou de primeira na execução às cegas.</p>`;
      } else if (c.type === 'hanoi') {
        extraBadges = S.simQueue.length === v.optimal
          ? `<p class="sub" style="font-weight:800;color:var(--ok)">★★★ Eficiência máxima! Resolvido exatamente no mínimo matemático de ${v.optimal} passos.</p>`
          : `<p class="sub" style="font-weight:700;color:var(--accent-text)">★ Resolvido em ${S.simQueue.length} passos (o mínimo matemático é ${v.optimal} passos).</p>`;
      }
      return `
    <section class="screen" aria-labelledby="h">
      <div><p class="eyebrow">Desafio ${c.code} · resolvido</p><h2 id="h" tabindex="-1">Isso aí!</h2></div>
      <div class="win">
        <ol class="stack" aria-label="Resposta correta">${summaryList}</ol>
        <div class="result">
          <p>${esc(v.ok)}</p>
          ${extraBadges}
          ${L.practice
            ? `<p class="big">Treino</p><p class="sub">Você já ganhou o XP deste desafio. Treinar de novo só ajuda.</p>`
            : `<p class="big" aria-label="${tot} XP ganhos">+${L.gain} XP</p>
               <div class="xpbar" aria-hidden="true"><i id="xpfill"></i></div>
               <p class="sub">${L.bonus ? `+${L.bonus} de bônus por resolver sem dicas/otimizado. Total: ${tot} de 15 XP.` : 'O bônus de +5 vem de resolver sem dicas. Na próxima você consegue.'}</p>`}
          <p class="stats mono"><span>Tentativas: ${L.attempts}</span><span>Dicas: ${L.hints}</span><span>${L.attempts <= 2 ? 'Conta para os 70% ✓' : 'Acima de 2 tentativas'}</span></p>
          ${hasCode ? `<div class="actions"><button class="btn ghost" id="toggleCode" type="button">${icon('code')} ${S.showCode ? 'Ocultar código' : 'Ver como código'}</button></div>` : ''}
        </div>
      </div>
      ${hasCode && S.showCode ? `<div class="code-drawer"><p class="eyebrow">Sua solução traduzida para Portugol estruturado (Codei)</p><pre class="code">${esc(buildPortugolTranslation(c, v))}</pre></div>` : ''}
      <div class="actions"><button class="btn primary" id="cont" type="button" data-autofocus>Continuar</button></div>
    </section>`;
    },
    mount() {
      $('#cont').onclick = () => go(ch().hasReflect ? 'reflect' : 'closing');
      const tc = $('#toggleCode');
      if (tc) tc.onclick = () => { S.showCode = !S.showCode; render(); };
      const f = $('#xpfill'); if (f) { const w = ((S.last.gain + S.last.bonus) / 15) * 100; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.width = w + '%'; })); }
      beep(660, .12); setTimeout(() => beep(880, .14), 140);
    }
  },

  reflect: {
    html: () => {
      const c = ch();
      return `
    <section class="screen" aria-labelledby="h">
      <div><p class="eyebrow">Minute paper</p><h2 id="h" tabindex="-1">${esc(c.reflectQ || 'Em uma frase: por que a ordem dos passos importa?')}</h2></div>
      <div id="ask" class="screen">
        <div class="field"><label for="ref" class="sr-only">Sua resposta em uma frase</label>
          <input id="ref" type="text" maxlength="140" autocomplete="off" placeholder="Escreva aqui, em uma linha"><span class="count mono" id="cnt" aria-hidden="true">0/140</span></div>
        <div class="actions"><button class="btn primary" id="send" type="button" disabled>Enviar</button><button class="btn ghost" id="skip" type="button">Pular</button></div>
      </div>
      <div class="bridge" id="bridge" role="status" hidden>
        <p>${c.reflectBridge || 'Em programação, isso se chama <strong>sequência</strong>. Um programa executa as instruções na ordem em que você as escreve.'}</p>
        <div class="actions"><button class="btn primary" id="cont2" type="button">Continuar</button></div>
      </div>
    </section>`;
    },
    mount() {
      const inp = $('#ref'), send = $('#send');
      const sync = () => { $('#cnt').textContent = inp.value.length + '/140'; send.disabled = !inp.value.trim(); };
      inp.addEventListener('input', sync);
      const doSend = () => {
        if (!inp.value.trim()) return;
        S.reflection = inp.value.trim(); S.log.push({ evento: 'minute_paper', desafio: ch().code, resposta: S.reflection });
        track('minute_paper', { unidade: S.track, desafio: ch().code, dados: { texto: S.reflection } });
        $('#ask').hidden = true; $('#bridge').hidden = false; $('#cont2').focus();
      };
      send.onclick = doSend; inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doSend(); } });
      $('#skip').onclick = () => { S.log.push({ evento: 'minute_paper', desafio: ch().code, resposta: null }); track('minute_paper', { unidade: S.track, desafio: ch().code, dados: { texto: null, pulou: true } }); go('closing'); };
      $('#cont2').onclick = () => go('closing');
      inp.focus();
    }
  },

  closing: {
    html: () => {
      const c = ch(), list = listOf(), isLast = S.cIdx === list.length - 1;
      const done = S.track === 'GIT' ? gitDoneCount() : S.track === 'U3' ? u3DoneCount() : S.track === 'U2' ? u2DoneCount() : u1DoneCount();
      const max = list.length;
      const nextCh = !isLast ? list[S.cIdx + 1] : null;
      const u1Ok = u1UnlockedNext();
      const u2Ok = u2UnlockedNext();
      let msg = '';
      if (!isLast) {
        msg = `Próxima missão: <strong>${esc(nextCh.code)} – ${esc(nextCh.title)}</strong>.`;
      } else if (S.track === 'U1') {
        msg = u1Ok
          ? `Você concluiu toda a U1 com ${u1Within2Count()} de 6 acertos em até 2 tentativas (≥ 70%)! A <strong>Unidade 2 (U2)</strong> e o <strong>Módulo Extra de Git</strong> estão desbloqueados.`
          : `Você concluiu os 6 desafios da U1, mas teve ${u1Within2Count()} de 6 acertos em até 2 tentativas (mínimo: 5 de 6 para 70%). Você já pode explorar a U2 ou treinar os desafios da U1!`;
      } else if (S.track === 'U2') {
        msg = u2Ok
          ? `Você concluiu toda a Unidade 2 com ${u2Within2Count()} de 7 acertos em até 2 tentativas (≥ 70%)! Agora você consegue descrever, representar e converter um algoritmo entre linguagem natural, fluxograma e pseudocódigo.`
          : `Você concluiu os 7 desafios da Unidade 2, com ${u2Within2Count()} de 7 acertos em até 2 tentativas (critério: pelo menos 5 de 7). Treine as variações para consolidar!`;
      } else if (S.track === 'U3') {
        msg = u3UnlockedNext()
          ? `Você concluiu toda a Unidade 3 com ${u3Within2Count()} de 7 acertos em até 2 tentativas (≥ 70%)! Agora você consegue nomear variáveis, usar entrada, saída e operações e rastrear valores passo a passo.`
          : `Você concluiu os 7 desafios da Unidade 3, com ${u3Within2Count()} de 7 acertos em até 2 tentativas (critério: pelo menos 5 de 7). Treine as variações para consolidar!`;
      } else {
        msg = `Você concluiu o <strong>Módulo Extra de Git</strong> e desbloqueou a conquista <em>Versionador</em>!`;
      }
      return `
    <section class="screen" aria-labelledby="h">
      <div class="close">
        ${codi('thumb')}
        <div class="screen">
          <h2 id="h" tabindex="-1">Desafio ${c.code} concluído</h2>
          <p>${msg}</p>
          <div class="prog" style="width:100%"><span class="lbl">${done} de ${max}</span><div class="bar"><i style="width:${(done / max) * 100}%"></i></div></div>
        </div>
      </div>
      <div class="actions">
        ${!isLast ? `<button class="btn primary" id="next" type="button" data-autofocus>Próximo desafio (${nextCh.code})</button>` : ''}
        ${isLast && S.track === 'U1' ? `<button class="btn primary" id="gou2" type="button" data-autofocus>Avançar para Unidade 2 (U2)</button><button class="btn ghost" id="gogit" type="button">Explorar Módulo Git (Opcional)</button>` : ''}
        ${isLast && S.track === 'U2' ? `<button class="btn primary" id="gou3" type="button" data-autofocus>Avançar para Unidade 3 (U3)</button><button class="btn ghost" id="gogit" type="button">Explorar Módulo Git (Opcional)</button>` : ''}
        ${isLast && S.track === 'U3' ? `<button class="btn primary" id="gogit" type="button" data-autofocus>Explorar Módulo Git (Opcional)</button>` : ''}
        <button class="btn ghost" id="map" type="button">Ver mapa da trilha</button>
        <button class="btn ghost" id="train" type="button">Treinar variação</button>
      </div>
    </section>`;
    },
    mount() {
      const nx = $('#next'); if (nx) nx.onclick = () => launchChallenge(S.track, S.cIdx + 1, false);
      const gu3 = $('#gou3'); if (gu3) gu3.onclick = () => launchChallenge('U3', 0, false);
      const gu2 = $('#gou2'); if (gu2) gu2.onclick = () => launchChallenge('U2', 0, false);
      const gg = $('#gogit'); if (gg) gg.onclick = () => launchChallenge('GIT', 0, false);
      $('#map').onclick = () => go('map');
      $('#train').onclick = train;
    }
  },

  map: {
    html: () => {
      const u1Ok = u1UnlockedNext();
      const u2Ok = u2UnlockedNext();
      const units = [
        ['U4', 'Condicionais (se / senão)', 'Versão futura'],
        ['U5', 'Repetições (enquanto / para)', 'Versão futura'],
        ['U6', 'Missão final: desafio integrado', 'Versão futura']
      ];
      return `
    <section class="screen" aria-labelledby="h">
      <div><p class="eyebrow">Trilha de lógica</p><h2 id="h" tabindex="-1">Mapa da trilha</h2><p class="sub">Clique em qualquer desafio disponível para iniciar ou treinar. Cada unidade abre com 70% de acertos na anterior.</p></div>
      <div class="units">
        <div class="unitc"><span class="st">${S.placed ? `Concluída · ${S.placed.score} de ${QS.length} acertos` : 'Ponto de entrada'}</span><h3>U0 · Boas-vindas e nivelamento</h3></div>

        <div class="unitc ${S.track === 'U1' ? 'now' : ''}" style="grid-column:1 / -1">
          <span class="st">Unidade 1 · ${u1DoneCount()} de 6 concluídos · ${u1Within2Count()} de 6 dentro do critério (70%)</span>
          <h3>U1 · Pensamento lógico e sequência</h3>
          <div class="nodes">
            ${U1_CHALLENGES.map((c, idx) => {
              const st = S.u1Progress[c.code];
              const done = st?.done;
              return `<button type="button" class="node ${done ? 'done' : ''}" data-launch="U1:${idx}" style="text-align:left;cursor:pointer;">
                <span class="mono">${c.code} ${done ? '· feito' : ''}</span>
                <span>${esc(c.short)}</span>
                <small>${done ? (st.within2 ? 'Resolvido ✓' : 'Refazer (≤2 tent.)') : 'Disponível'}</small>
              </button>`;
            }).join('')}
          </div>
        </div>

        <div class="unitc ${S.track === 'U2' ? 'now' : ''}" style="grid-column:1 / -1;border-color:var(--accent);">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px">
            <div>
              <span class="st">Unidade 2 · ${u2DoneCount()} de 7 concluídos · ${u2Within2Count()} de 7 dentro do critério (5/7) ${u1Ok ? '· Desbloqueada ✓' : '· Disponível'}</span>
              <h3>U2 · Algoritmos, fluxogramas e pseudocódigo</h3>
            </div>
            <button type="button" class="link" id="openU2Intro">Ver guia: Uma tarefa, três formas</button>
          </div>
          <div class="nodes">
            ${U2_CHALLENGES.map((c, idx) => {
              const st = S.u2Progress[c.code];
              const done = st?.done;
              return `<button type="button" class="node ${done ? 'done' : ''}" data-launch="U2:${idx}" style="text-align:left;cursor:pointer;">
                <span class="mono">${c.code} ${done ? '· feito' : ''}</span>
                <span>${esc(c.short)}</span>
                <small>${done ? (st.within2 ? 'Resolvido ✓' : 'Refazer (≤2 tent.)') : 'Disponível'}</small>
              </button>`;
            }).join('')}
          </div>
        </div>

        <div class="unitc ${S.track === 'U3' ? 'now' : ''}" style="grid-column:1 / -1;border-color:var(--accent);">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px">
            <div>
              <span class="st">Unidade 3 · ${u3DoneCount()} de 7 concluídos · ${u3Within2Count()} de 7 dentro do critério (5/7) ${u2Ok ? '· Desbloqueada ✓' : '· Disponível'}</span>
              <h3>U3 · Variáveis, entrada, saída e operações</h3>
            </div>
            <button type="button" class="link" id="openU3Intro">Ver guia: A caixa etiquetada</button>
          </div>
          <div class="nodes">
            ${U3_CHALLENGES.map((c, idx) => {
              const st = S.u3Progress[c.code];
              const done = st?.done;
              return `<button type="button" class="node ${done ? 'done' : ''}" data-launch="U3:${idx}" style="text-align:left;cursor:pointer;">
                <span class="mono">${c.code} ${done ? '· feito' : ''}</span>
                <span>${esc(c.short)}</span>
                <small>${done ? (st.within2 ? 'Resolvido ✓' : 'Refazer (≤2 tent.)') : 'Disponível'}</small>
              </button>`;
            }).join('')}
          </div>
        </div>

        <div class="unitc" style="grid-column:1 / -1;border-color:var(--accent);border-style:dashed;">
          <span class="st">Módulo transversal opcional · ${gitDoneCount()} de ${GIT_CHALLENGES.length} concluídos · Não bloqueia U2/U3</span>
          <h3>Kit Prático · Primeiros passos com Git</h3>
          <div class="nodes">
            ${GIT_CHALLENGES.map((c, idx) => {
              const st = S.gitProgress[c.code];
              const done = st?.done;
              return `<button type="button" class="node ${done ? 'done' : ''}" data-launch="GIT:${idx}" style="text-align:left;cursor:pointer;">
                <span class="mono">${c.code} ${done ? '· feito' : ''}</span>
                <span>${esc(c.short)}</span>
                <small>${done ? 'Concluído ✓' : 'Disponível'}</small>
              </button>`;
            }).join('')}
          </div>
        </div>

        ${units.map(([u, t, s]) => `<div class="unitc"><span class="st">${s}</span><h3>${u} · ${t}</h3></div>`).join('')}
      </div>
      <div class="actions"><button class="btn primary" id="contNext" type="button" data-autofocus>Continuar de onde parei</button><button class="btn ghost" id="back" type="button">Voltar</button></div>
    </section>`;
    },
    mount() {
      const u2i = $('#openU2Intro');
      if (u2i) u2i.onclick = () => { S.track = 'U2'; S.cIdx = 0; go('u2Intro'); };
      const u3i = $('#openU3Intro'); if (u3i) u3i.onclick = () => { S.track = 'U3'; S.cIdx = 0; go('u3Intro'); };
      $$('[data-launch]', view).forEach(btn => btn.onclick = () => {
        const [tr, idxStr] = btn.dataset.launch.split(':');
        const idx = +idxStr;
        const prog = progOf(tr);
        const code = listOf(tr)[idx].code;
        launchChallenge(tr, idx, !!prog[code]?.done);
      });
      $('#contNext').onclick = () => {
        const nextU1 = U1_CHALLENGES.findIndex(c => !S.u1Progress[c.code]?.done);
        if (nextU1 >= 0) return launchChallenge('U1', nextU1, false);
        const nextU2 = U2_CHALLENGES.findIndex(c => !S.u2Progress[c.code]?.done);
        if (nextU2 >= 0) return launchChallenge('U2', nextU2, false);
        const nextU3 = U3_CHALLENGES.findIndex(c => !S.u3Progress[c.code]?.done);
        if (nextU3 >= 0) return launchChallenge('U3', nextU3, false);
        const nextGit = GIT_CHALLENGES.findIndex(c => !S.gitProgress[c.code]?.done);
        launchChallenge(nextGit >= 0 ? 'GIT' : 'U3', nextGit >= 0 ? nextGit : 0, nextGit < 0);
      };
      $('#back').onclick = () => go(S.back === 'map' ? 'welcome' : S.back);
    }
  },

  about: {
    html: () => {
      const rows = [
        ['Título', 'Codei – Trilha de Lógica (U0, U1, U2, U3 + Módulo Git)'],
        ['Escopo desta build', 'U0 (nivelamento de 8 questões), U1 completa (Desafios 1.1 a 1.6), U2 completa (Desafios 2.1 a 2.7: algoritmos, fluxogramas e pseudocódigo), U3 completa (Desafios 3.1 a 3.7: variáveis, entrada, saída, operações e teste de mesa) e Módulo Transversal Git (G.1 a G.3)'],
        ['Projeto, módulo e unidade', 'Codei · Trilha de lógica · U1 a U3'],
        ['Objetivo', 'Ordenar ações, simular mutações de estado, alocar memória auxiliar, realizar teste de mesa, operar pilhas LIFO, sincronizar pistas paralelas converter algoritmos entre texto, fluxograma e pseudocódigo, nomear variáveis, usar entrada, saída e operações e rastrear valores passo a passo (U3).'],
        ['Domínio e nível (Bloom)', 'Cognitivo: aplicar, analisar e compreender'],
        ['Tipo de mídia', 'Mídia composta: texto curto, cartões ilustrados, fluxogramas interativos em SVG, simulações e quizzes diagnósticos'],
        ['Avaliação', 'Formativa automática. Acerto em até 2 tentativas (critério ≥ 70%: 5/6 na U1 e 5/7 na U2 e na U3); tentativas ilimitadas e sem perda de XP.'],
        ['Design de multimídia', 'Multimídia, proximidade espacial, coerência, modalidade, redundância, personalização e prática'],
        ['Acessibilidade (DUA)', 'Arrastar e soltar com alternativa por teclado e por botões, contraste AA, texto ajustável, movimento reduzido'],
        ['Versão e data', 'v1.4 (Piloto U1 + U2 + U3 + Git) · 07/12/2026'],
        ['Designer responsável', 'Grupo 4 (Design Instrucional)'],
        ['Equipe', 'Artur Eduardo Lisboa Trigueiro, Gabriela Neres de Oliveira e Silva, Hanniel Tales de Barros Câmara, Mateus Carvalho dos Santos, Matheus Klemer Gomes Rosendo'],
        ['Direitos', 'Código sob MIT; conteúdos sob CC BY-SA 4.0'],
        ['Contexto', 'UFRN · Instituto Metrópole Digital · IMD0253 Tópicos Especiais em Informática Educacional D · ADDIE, fase de Implementação (Piloto)']
      ];
      return `
    <section class="screen" aria-labelledby="h">
      <div><p class="eyebrow">Objeto de aprendizagem</p><h2 id="h" tabindex="-1">Ficha técnica</h2></div>
      <div class="scroll"><table class="meta"><tbody>${rows.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('')}</tbody></table></div>
      <div>
        <h3 style="font-size:1.05rem;margin-bottom:6px">Dados desta sessão, para a equipe</h3>
        <p class="sub" style="margin-bottom:8px">Sem nome nem identificação. Ficam só neste navegador; copie para levar à fase de Avaliação.</p>
        <label for="logbox" class="sr-only">Dados da sessão</label>
        <textarea class="log" id="logbox" readonly></textarea>
        <div class="actions" style="margin-top:8px"><button class="btn ghost" id="copy" type="button">Copiar dados</button><span id="copied" class="sub" role="status"></span></div>
      </div>
      <div class="actions"><button class="btn primary" id="back" type="button" data-autofocus>Voltar</button></div>
    </section>`;
    },
    mount() {
      const box = $('#logbox');
      box.value = JSON.stringify({
        versao: '1.4',
        xp: S.xp,
        u1_concluidos: u1DoneCount(),
        u1_dentro_2_tentativas: u1Within2Count(),
        u1_liberou_u2: u1UnlockedNext(),
        u2_concluidos: u2DoneCount(),
        u2_dentro_2_tentativas: u2Within2Count(),
        u2_liberou_u3: u2UnlockedNext(),
        u3_concluidos: u3DoneCount(),
        u3_dentro_2_tentativas: u3Within2Count(),
        git_concluidos: gitDoneCount(),
        eventos: S.log
      }, null, 1);
      $('#back').onclick = () => go(S.back);
      $('#copy').onclick = async () => {
        try { await navigator.clipboard.writeText(box.value); $('#copied').textContent = 'Copiado.'; }
        catch (e) { box.select(); $('#copied').textContent = 'Selecionado. Use Ctrl+C.'; }
      };
    }
  }
};

/* Exemplo: embaralhado e animação */
function renderShuf(order, done) {
  const ex = ch().customExample || DEFAULT_EX;
  $('#shuf').innerHTML = order.map(id => `<li><div class="card sm ${done ? 'ok' : ''}"><span class="tile">${icon(done ? 'tick' : ex.exIcons[id])}</span><span>${esc(ex.exList[id])}</span></div></li>`).join('');
}
function playEx() {
  if (S.exAnim || RM.matches) return;
  const ex = ch().customExample || DEFAULT_EX;
  S.exAnim = true; $('#again').disabled = true; renderShuf(ex.exShuf, false);
  const items = $$('#shuf li'), tops = items.map(li => li.getBoundingClientRect().top);
  const runs = items.map((li, j) => {
    const dy = tops[ex.exShuf[j]] - tops[j];
    return li.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${dy}px)` }], { duration: 1800, delay: j * 350, easing: 'ease-in-out', fill: 'forwards' }).finished;
  });
  Promise.all(runs).then(() => {
    S.exAnim = false;
    if (S.screen !== 'example') return;
    renderShuf([0, 1, 2, 3], true); $('#again').disabled = false;
  }).catch(() => { S.exAnim = false; });
}

/* Tabuleiro (U1.1, U2.4 e G.1) */
const stepOf = id => sc().steps[id];
function cardHTML(id, { off = false, pos = null } = {}) {
  const [t, ic] = stepOf(id), where = pos == null ? 'Grupo de passos embaralhados.' : `Posição ${pos + 1} de ${S.slots.length}.`;
  return `<div class="card${S.sel === id ? ' sel' : ''}${off ? ' off' : ''}" data-id="${id}" role="button" tabindex="0" draggable="true" aria-pressed="${S.sel === id}" aria-label="${esc(t)}. ${where}${off ? ' Fora do lugar.' : ''}"><span class="tile">${icon(ic)}</span><span>${esc(t)}</span>${off ? `<span class="tag">${icon('alert')} fora do lugar</span>` : ''}</div>`;
}
function ensureMode() {
  if (NARROW.matches && S.pool.length) S.slots = S.slots.map(x => (x == null ? S.pool.shift() : x));
}
function renderBoard(focus) {
  const b = $('#board'); if (!b) return;
  ensureMode();
  const list = NARROW.matches, n = S.slots.length;
  b.classList.toggle('list', list);
  const pool = list ? '' : `<section class="pool" id="pool" aria-label="Passos embaralhados"><p class="lab">Passos embaralhados</p><ul class="plist">${
    S.pool.length ? S.pool.map(id => `<li>${cardHTML(id)}</li>`).join('') : '<li class="empty">Todos os passos já estão na coluna ao lado.</li>'}</ul></section>`;
  const slots = S.slots.map((id, i) => {
    const body = id == null
      ? `<div class="drop empty" role="button" tabindex="0" aria-label="Posição ${i + 1} de ${n}, vazia">Solte o passo aqui</div>`
      : `<div class="drop">${cardHTML(id, { off: S.wrong.has(id), pos: i })}</div>`;
    const mv = list ? `<div class="mv"><button type="button" data-mv="-1" data-i="${i}" aria-label="Subir ${id == null ? 'posição ' + (i + 1) : esc(stepOf(id)[0])}" ${i === 0 ? 'disabled' : ''}>${icon('up')}</button><button type="button" data-mv="1" data-i="${i}" aria-label="Descer ${id == null ? 'posição ' + (i + 1) : esc(stepOf(id)[0])}" ${i === n - 1 ? 'disabled' : ''}>${icon('dn')}</button></div>` : '';
    return `<li class="slot" data-i="${i}"><span class="num" aria-hidden="true">${i + 1}</span>${body}${mv}</li>`;
  }).join('');
  b.innerHTML = `${pool}<section aria-label="Ordem certa">${list ? '' : '<p class="lab">Ordem certa</p>'}<ol class="slots">${slots}</ol></section>`;
  const full = S.slots.every(x => x != null), placed = S.slots.filter(x => x != null).length;
  $('#check').disabled = !full;
  const info = $('#selinfo');
  if (S.sel != null) {
    info.innerHTML = `<span>Passo selecionado: <strong>${esc(stepOf(S.sel)[0])}</strong>. Escolha uma posição.</span>${!list && S.slots.includes(S.sel) ? '<button class="link" type="button" data-return="1">Devolver ao grupo</button>' : ''}`;
  } else {
    info.textContent = full ? 'Todos os passos estão posicionados. Confira quando quiser.' : `${placed} de ${n} passos posicionados.${list ? '' : ' Com teclado: Enter pega um passo e escolhe a posição; setas movem.'}`;
  }
  if (focus) {
    const el = focus.card != null ? $(`.card[data-id="${focus.card}"]`, b) : $(`.slot[data-i="${focus.slot}"] .drop`, b);
    if (el) el.focus({ preventScroll: true });
  }
}
function loc(id) { const i = S.slots.indexOf(id); return i >= 0 ? { slot: i } : { pool: true }; }
function dirty() { S.wrong.clear(); }
function place(id, si) {
  const from = loc(id), occ = S.slots[si];
  if (from.pool) S.pool = S.pool.filter(x => x !== id); else S.slots[from.slot] = null;
  S.slots[si] = id;
  if (occ != null && occ !== id) { if (from.slot != null) S.slots[from.slot] = occ; else S.pool.push(occ); }
  S.sel = null; dirty(); beep(520); renderBoard({ card: id });
  announce(`${stepOf(id)[0]} na posição ${si + 1}.`);
}
function toPool(id) {
  const i = S.slots.indexOf(id); if (i < 0) return;
  S.slots[i] = null; S.pool.push(id); S.sel = null; dirty(); renderBoard({ card: id });
  announce(`${stepOf(id)[0]} devolvido ao grupo.`);
}
function moveSlot(i, d) {
  const j = i + d; if (j < 0 || j >= S.slots.length) return;
  const id = S.slots[i]; [S.slots[i], S.slots[j]] = [S.slots[j], S.slots[i]]; S.sel = null; dirty(); beep(480);
  renderBoard(id != null ? { card: id } : { slot: j });
  if (id != null) announce(`${stepOf(id)[0]} na posição ${j + 1}.`);
}
function activateCard(id, slotIdx) {
  if (S.sel != null && S.sel !== id && slotIdx != null) return place(S.sel, slotIdx);
  S.sel = S.sel === id ? null : id; renderBoard({ card: id });
  if (S.sel != null) announce(`${stepOf(id)[0]} selecionado. Escolha uma posição.`);
}
function onClick(e) {
  const mv = e.target.closest('[data-mv]');
  if (mv) return moveSlot(+mv.dataset.i, +mv.dataset.mv);
  if (e.target.closest('[data-return]')) { if (S.sel != null) toPool(S.sel); return; }
  const card = e.target.closest('.card'), slot = e.target.closest('.slot');
  if (card) return activateCard(+card.dataset.id, slot ? +slot.dataset.i : null);
  if (slot && e.target.closest('.drop') && S.sel != null) return place(S.sel, +slot.dataset.i);
}
function onKey(e) {
  const card = e.target.closest('.card'), drop = e.target.closest('.drop.empty');
  if (e.key === 'Escape' && S.sel != null) { const id = S.sel; S.sel = null; renderBoard({ card: id }); return; }
  if (card) {
    const id = +card.dataset.id, slot = card.closest('.slot'), si = slot ? +slot.dataset.i : null;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateCard(id, si); }
    else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && si != null) { e.preventDefault(); moveSlot(si, e.key === 'ArrowUp' ? -1 : 1); }
  } else if (drop && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault(); const si = +drop.closest('.slot').dataset.i; if (S.sel != null) place(S.sel, si); else announce('Escolha primeiro um passo.');
  }
}
function onDragStart(e) {
  const c = e.target.closest('.card'); if (!c) return;
  S.drag = +c.dataset.id; e.dataTransfer.setData('text/plain', String(S.drag)); e.dataTransfer.effectAllowed = 'move'; c.classList.add('dragging');
}
function onDragEnd() { S.drag = null; $$('.dragging,.over').forEach(el => el.classList.remove('dragging', 'over')); }
function dropTarget(e) { return e.target.closest('.slot') || e.target.closest('#pool'); }
function onDragOver(e) { const t = dropTarget(e); if (t && S.drag != null) { e.preventDefault(); $$('.over').forEach(x => x !== t && x.classList.remove('over')); t.classList.add('over'); } }
function onDragLeave(e) { const t = dropTarget(e); if (t && !t.contains(e.relatedTarget)) t.classList.remove('over'); }
function onDrop(e) {
  const t = dropTarget(e); if (!t || S.drag == null) return; e.preventDefault();
  const id = S.drag; S.drag = null;
  if (t.classList.contains('slot')) place(id, +t.dataset.i); else toPool(id);
}

/* Renderizadores específicos dos desafios da Unidade 2 */
function symbolMiniSVG(shape) {
  if (shape === 'oval') return `<svg viewBox="0 0 84 42" width="76" height="38" aria-hidden="true"><rect x="4" y="5" width="76" height="32" rx="16" class="flow-shape"/></svg>`;
  if (shape === 'rect') return `<svg viewBox="0 0 84 42" width="76" height="38" aria-hidden="true"><rect x="6" y="5" width="72" height="32" rx="4" class="flow-shape"/></svg>`;
  if (shape === 'diamond') return `<svg viewBox="0 0 84 46" width="76" height="42" aria-hidden="true"><polygon points="42,3 80,23 42,43 4,23" class="flow-shape"/></svg>`;
  return `<svg viewBox="0 0 84 42" width="76" height="38" aria-hidden="true"><polygon points="14,5 80,5 70,37 4,37" class="flow-shape"/></svg>`;
}

function branchFlowSVG({ start = 'Início', read, cond, yes, no, end = 'Fim', hasEnd = false, blankMode = false }) {
  const h = hasEnd ? 340 : 284;
  return `
  <svg class="flow-svg" viewBox="0 0 420 ${h}" role="img" aria-label="Fluxograma: ${esc(start)}, ${esc(read)}, ${esc(cond)}, Sim ${esc(yes)}, Não ${esc(no)}${hasEnd ? ', ' + esc(end) : ''}">
    <rect x="145" y="10" width="130" height="40" rx="20" class="flow-shape"/>
    <text x="210" y="30" class="flow-txt">${esc(start)}</text>
    <line x1="210" y1="50" x2="210" y2="72" class="flow-line"/>
    <polygon points="130,72 305,72 290,114 115,114" class="flow-shape${blankMode ? ' blank' : ''}"/>
    <text x="210" y="93" class="flow-txt">${esc(read)}</text>
    <line x1="210" y1="114" x2="210" y2="136" class="flow-line"/>
    <polygon points="210,136 305,176 210,216 115,176" class="flow-shape${blankMode ? ' blank' : ''}"/>
    <text x="210" y="176" class="flow-txt">${esc(cond)}</text>
    <line x1="150" y1="192" x2="95" y2="226" class="flow-line"/>
    <text x="108" y="204" class="flow-lbl">SIM</text>
    <line x1="270" y1="192" x2="325" y2="226" class="flow-line"/>
    <text x="312" y="204" class="flow-lbl">NÃO</text>
    <polygon points="20,226 185,226 170,270 5,270" class="flow-shape${blankMode ? ' blank' : ''}"/>
    <text x="95" y="248" class="flow-txt">${esc(yes)}</text>
    <polygon points="250,226 415,226 400,270 235,270" class="flow-shape${blankMode ? ' blank' : ''}"/>
    <text x="325" y="248" class="flow-txt">${esc(no)}</text>
    ${hasEnd ? `
      <line x1="95" y1="270" x2="180" y2="294" class="flow-line"/>
      <line x1="325" y1="270" x2="240" y2="294" class="flow-line"/>
      <rect x="145" y="292" width="130" height="38" rx="19" class="flow-shape"/>
      <text x="210" y="311" class="flow-txt">${esc(end)}</text>
    ` : ''}
  </svg>`;
}

function linearFlowSVG(blocks) {
  return `
  <svg class="flow-svg" viewBox="0 0 360 326" role="img" aria-label="Fluxograma sequencial com blocos A a E">
    <rect x="115" y="8" width="130" height="38" rx="19" class="flow-shape"/>
    <text x="180" y="27" class="flow-txt">A · ${esc(blocks.A)}</text>
    <line x1="180" y1="46" x2="180" y2="68" class="flow-line"/>
    <polygon points="95,68 280,68 265,110 80,110" class="flow-shape"/>
    <text x="180" y="89" class="flow-txt">B · ${esc(blocks.B)}</text>
    <line x1="180" y1="110" x2="180" y2="134" class="flow-line"/>
    <rect x="65" y="134" width="230" height="44" rx="6" class="flow-shape"/>
    <text x="180" y="156" class="flow-txt">C · ${esc(blocks.C)}</text>
    <line x1="180" y1="178" x2="180" y2="202" class="flow-line"/>
    <polygon points="80,202 295,202 280,244 65,244" class="flow-shape"/>
    <text x="180" y="223" class="flow-txt">D · ${esc(blocks.D)}</text>
    <line x1="180" y1="244" x2="180" y2="268" class="flow-line"/>
    <rect x="115" y="268" width="130" height="38" rx="19" class="flow-shape"/>
    <text x="180" y="287" class="flow-txt">E · ${esc(blocks.E)}</text>
  </svg>`;
}

function renderU2Challenge() {
  const mount = $('#u2Mount'); if (!mount) return;
  const c = ch(), v = sc();

  if (c.type === 'u2_match') {
    mount.innerHTML = `
      <div class="match-list">
        ${v.rows.map((r, i) => `
          <div class="match-row${S.wrong.has(i) ? ' err' : ''}">
            <div style="display:flex;align-items:center;gap:12px">
              ${r.shape ? symbolMiniSVG(r.shape) : ''}
              <span>${esc(r.label)}</span>
            </div>
            <div>
              <label class="sr-only" for="u2m_${i}">Correspondência para ${esc(r.label)}</label>
              <select id="u2m_${i}" data-u2-idx="${i}">
                <option value="">Selecione...</option>
                ${v.options.map(op => `<option value="${esc(op)}" ${S.u2Answers[i] === op ? 'selected' : ''}>${esc(op)}</option>`).join('')}
              </select>
            </div>
          </div>`).join('')}
      </div>`;
  } else if (c.type === 'u2_flowfill') {
    const readTxt = v.flow.read.replace('[ 0 ]', S.u2Answers[0] || '[ 0 ]');
    const condTxt = v.flow.cond.replace('[ 1 ]', S.u2Answers[1] || '[ 1 ]');
    const yesTxt = v.flow.yes.replace('[ 2 ]', S.u2Answers[2] || '[ 2 ]');
    const noTxt = v.flow.no.replace('[ 3 ]', S.u2Answers[3] || '[ 3 ]');
    mount.innerHTML = `
      <div class="flow-wrap">
        <p class="lab" style="margin:0">Fluxograma</p>
        ${branchFlowSVG({ read: readTxt, cond: condTxt, yes: yesTxt, no: noTxt, blankMode: true })}
      </div>
      <div class="blank-grid">
        ${v.blanks.map((b, i) => `
          <div class="blank-item${S.wrong.has(i) ? ' err' : ''}">
            <label for="u2b_${i}">${esc(b.label)}</label>
            <select id="u2b_${i}" class="blank-sel" data-u2-idx="${i}">
              <option value="">Escolha...</option>
              ${b.opts.map(op => `<option value="${esc(op)}" ${S.u2Answers[i] === op ? 'selected' : ''}>${esc(op)}</option>`).join('')}
            </select>
          </div>`).join('')}
      </div>`;
  } else if (c.type === 'u2_blockmap') {
    const svgHTML = v.flowKind === 'branch'
      ? branchFlowSVG({
          start: `A · ${v.blocks.A}`,
          read: `B · ${v.blocks.B}`,
          cond: `C · ${v.blocks.C}`,
          yes: `D · ${v.blocks.D}`,
          no: `E · ${v.blocks.E}`,
          end: `F · ${v.blocks.F}`,
          hasEnd: true
        })
      : linearFlowSVG(v.blocks);
    mount.innerHTML = `
      <div class="sim-grid">
        <div class="flow-wrap">
          <p class="lab" style="margin:0">Fluxograma · Identifique os blocos</p>
          ${svgHTML}
        </div>
        <div class="sim-box">
          <p class="lab" style="margin:0">Associe cada linha a um bloco</p>
          <div class="match-list">
            ${v.lines.map((ln, i) => `
              <div class="match-row${S.wrong.has(i) ? ' err' : ''}" style="grid-template-columns:1fr 120px">
                <code class="mono" style="font-size:.92rem">${esc(ln.code)}</code>
                <div>
                  <label class="sr-only" for="u2f_${i}">Bloco para ${esc(ln.code)}</label>
                  <select id="u2f_${i}" data-u2-idx="${i}">
                    <option value="">Bloco...</option>
                    ${v.letters.map(lt => `<option value="${lt}" ${S.u2Answers[i] === lt ? 'selected' : ''}>Bloco ${lt}</option>`).join('')}
                  </select>
                </div>
              </div>`).join('')}
          </div>
        </div>
      </div>`;
  } else if (c.type === 'u2_pseudofill') {
    const preview = v.codeLines.map(line => {
      let out = line;
      v.blanks.forEach((_, bi) => {
        out = out.replace(`[ ${bi} ]`, S.u2Answers[bi] || `[ ${bi} ]`);
      });
      return out;
    }).join('\n');
    mount.innerHTML = `
      <div class="pool">
        <p class="lab">Pseudocódigo</p>
        <pre class="code">${esc(preview)}</pre>
      </div>
      <div class="blank-grid">
        ${v.blanks.map((b, i) => `
          <div class="blank-item${S.wrong.has(i) ? ' err' : ''}">
            <label for="u2c_${i}">${esc(b.label)}</label>
            <select id="u2c_${i}" class="blank-sel" data-u2-idx="${i}">
              <option value="">Escolha...</option>
              ${b.opts.map(op => `<option value="${esc(op)}" ${S.u2Answers[i] === op ? 'selected' : ''}>${esc(op)}</option>`).join('')}
            </select>
          </div>`).join('')}
      </div>`;
  } else if (c.type === 'u3_trace') {
    const cell = txt => txt.split(/(\[ \d+ \]|\{ \d+ \})/).map(p => {
      let m = p.match(/^\[ (\d+) \]$/);
      if (m) { const i = +m[1], b = v.blanks[i]; return `<select data-u2-idx="${i}" aria-label="${esc(b.label)}"><option value="">?</option>${b.opts.map(op => `<option value="${esc(op)}" ${S.u2Answers[i] === op ? 'selected' : ''}>${esc(op)}</option>`).join('')}</select>`; }
      m = p.match(/^\{ (\d+) \}$/);
      if (m) return `<span class="mirror" title="Mesmo valor escolhido acima">${esc(S.u2Answers[+m[1]] || '?')}</span>`;
      return esc(p);
    }).join('');
    const errCell = txt => { const m = txt.match(/\[ (\d+) \]/); return m && S.wrong.has(+m[1]) ? ' err' : ''; };
    mount.innerHTML = `
      ${v.code ? `<div class="pool"><p class="lab">Pseudocódigo</p><pre class="code">${esc(v.code)}</pre></div>` : ''}
      <div class="scroll"><table class="trace-table"><caption class="sr-only">Teste de mesa</caption>
        <thead><tr>${v.table.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
        <tbody>${v.table.rows.map(([first, ...rest]) => `<tr><th scope="row">${esc(first)}</th>${rest.map(t => `<td class="${errCell(t).trim()}">${cell(t)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  } else if (c.type === 'u2_boss') {
    mount.innerHTML = `
      <div class="sim-grid">
        <div class="flow-wrap">
          <p class="lab" style="margin:0">Fluxograma</p>
          ${branchFlowSVG({ read: v.flow.read, cond: v.flow.cond, yes: v.flow.yes, no: v.flow.no })}
        </div>
        <fieldset class="opts"><legend class="sr-only">Escolha o pseudocódigo correspondente</legend>
          ${S.choiceOpts.map(oi => `<label class="code-opt"><input type="radio" name="u2f2c" value="${oi}" ${S.choiceSel === oi ? 'checked' : ''}><pre>${esc(v.opts[oi])}</pre></label>`).join('')}
        </fieldset>
      </div>`;
  }

  if (c.type === 'u2_boss') {
    $('#check').disabled = S.choiceSel == null;
    $$('input[name="u2f2c"]', mount).forEach(r => r.addEventListener('change', () => {
      S.choiceSel = +r.value;
      $('#check').disabled = false;
    }));
  } else {
    $('#check').disabled = S.u2Answers.some(val => !val);
    $$('[data-u2-idx]', mount).forEach(sel => sel.onchange = () => {
      S.u2Answers[+sel.dataset.u2Idx] = sel.value;
      S.wrong.clear();
      renderU2Challenge();
    });
  }
}

/* Simulações interativas (U1: 1.2 a 1.6) */
function factorySVG(st, label) {
  const fill = st.base === 'blue' ? '#2563EB' : st.base === 'green' ? '#16A34A' : '#E2E8F0';
  const body = `<circle cx="60" cy="56" r="36" fill="${fill}" stroke="#14202B" stroke-width="3"/>`;
  const stripe = st.stripe
    ? `<rect x="24" y="49" width="72" height="14" fill="#FFFFFF" stroke="#14202B" stroke-width="2"/>`
    : '';
  const visor = st.visor
    ? `<rect x="38" y="34" width="44" height="16" rx="6" fill="#0F172A" stroke="#F2B33D" stroke-width="2.5"/><circle cx="48" cy="42" r="2.5" fill="#4CCDB8"/><circle cx="72" cy="42" r="2.5" fill="#4CCDB8"/>`
    : '';
  const cap = st.cap
    ? `<path d="M30 42 A34 34 0 0 1 90 42 Z" fill="#F2B33D" stroke="#14202B" stroke-width="2.5"/>`
    : '';
  return `<svg viewBox="0 0 120 104" width="112" height="96" role="img" aria-label="${esc(label)}">${body}${stripe}${cap}${visor}</svg>`;
}

function crystalSVG(color) {
  if (!color) return `<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true"><rect x="10" y="14" width="28" height="22" rx="6" fill="none" stroke="#94A3B8" stroke-width="2" stroke-dasharray="4 3"/></svg>`;
  const fill = color === 'red' ? '#DC2626' : '#2563EB';
  return `<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true"><polygon points="24,4 38,18 32,42 16,42 10,18" fill="${fill}" stroke="#14202B" stroke-width="2.5"/></svg>`;
}

function formatSimCmd(c, v, cmd) {
  if (c.type === 'factory') return v.tools.find(t => t.id === cmd)?.label || cmd;
  if (c.type === 'registers') return `Mover ${cmd.from} → ${cmd.to}`;
  if (c.type === 'blindmaze') return ({ U: '↑ Cima', D: '↓ Baixo', L: '← Esquerda', R: '→ Direita' }[cmd] || cmd);
  if (c.type === 'hanoi') return `Mover ${cmd.from} → ${cmd.to}`;
  return String(cmd);
}

function buildPortugolTranslation(c, v) {
  if (c.type === 'factory') {
    const map = {
      tape: '  aplicar_fita_central(esfera)',
      paint_blue: '  mergulhar_tinta(esfera, "azul")',
      paint_green: '  mergulhar_tinta(esfera, "verde")',
      untape: '  remover_fita(esfera)',
      visor: '  acoplar_visor(esfera)',
      cap_yellow: '  aplicar_touca(esfera, "amarela")'
    };
    return `algoritmo "LinhaDeMontagem"\ninicio\n  esfera <- "branca"\n${S.simQueue.map(id => map[id] || `  ${id}(esfera)`).join('\n')}\nfimalgoritmo`;
  }
  if (c.type === 'registers') {
    const lines = S.simQueue.map(m => `  ${m.to} <- ${m.from}\n  ${m.from} <- vazio`);
    return `algoritmo "TrocaComAuxiliar"\nvar A, B, C: caractere\ninicio\n  A <- "${v.labels[v.init.A]}"\n  B <- "${v.labels[v.init.B]}"\n  C <- vazio\n${lines.join('\n')}\nfimalgoritmo`;
  }
  if (c.type === 'blindmaze') {
    const map = { U: '  mover_cima(codi)', D: '  mover_baixo(codi)', L: '  mover_esquerda(codi)', R: '  mover_direita(codi)' };
    return `algoritmo "TesteDeMesaLabirinto"\ninicio\n${S.simQueue.map(d => map[d]).join('\n')}\nfimalgoritmo`;
  }
  if (c.type === 'hanoi') {
    return `algoritmo "TorreDeHanoiPilha"\ninicio\n${S.simQueue.map(m => `  empilhar(${m.to}, desempilhar(${m.from}))`).join('\n')}\nfimalgoritmo`;
  }
  if (c.type === 'parallel') {
    return `algoritmo "PistasParalelas"\ninicio\n${S.parPlan.map((t, i) => `  // Turno ${i + 1}\n  em_paralelo(\n    braco1: "${t.a1}",\n    braco2: "${t.a2}"\n  )`).join('\n')}\nfimalgoritmo`;
  }
  return '';
}

function queueHTML(c, v) {
  if (!S.simQueue.length) return `<li class="empty" style="color:var(--muted);font-size:.88rem;padding:8px 4px">Nenhum comando na fila. Use os botões ao lado para montar sua sequência.</li>`;
  return S.simQueue.map((cmd, idx) => `
    <li class="q-item${S.simActiveIdx === idx ? ' active' : ''}${S.simErrIdx === idx ? ' err' : ''}">
      <span><strong class="mono">${idx + 1}.</strong> ${esc(formatSimCmd(c, v, cmd))}</span>
      <span class="q-acts">
        <button type="button" data-qact="up" data-qi="${idx}" aria-label="Subir comando ${idx + 1}" ${idx === 0 || S.simAnim ? 'disabled' : ''}>↑</button>
        <button type="button" data-qact="dn" data-qi="${idx}" aria-label="Descer comando ${idx + 1}" ${idx === S.simQueue.length - 1 || S.simAnim ? 'disabled' : ''}>↓</button>
        <button type="button" data-qact="del" data-qi="${idx}" aria-label="Remover comando ${idx + 1}" ${S.simAnim ? 'disabled' : ''}>✕</button>
      </span>
    </li>`).join('');
}

function renderSim() {
  const mount = $('#simMount'); if (!mount) return;
  const c = ch(), v = sc();
  if (c.type === 'factory') {
    const cur = S.simState || { base: 'white', stripe: false, visor: false, cap: false };
    mount.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <p class="lab">Bancada de inspeção</p>
          <div style="display:flex;justify-content:space-around;align-items:center;gap:12px;text-align:center">
            <div>${factorySVG(cur, 'Objeto atual na bancada')}<p class="mono" style="font-size:.8rem">Objeto Atual</p></div>
            <div aria-hidden="true">${icon('arrow')}</div>
            <div>${factorySVG(v.target, 'Modelo alvo esperado')}<p class="mono" style="font-size:.8rem">Modelo Alvo</p></div>
          </div>
          <p class="lab">Ferramentas da linha</p>
          <div class="sim-row">
            ${v.tools.map(t => `<button type="button" class="tool-btn" data-add-tool="${t.id}" ${S.simAnim || S.simQueue.length >= 6 ? 'disabled' : ''}>${icon(t.icon)}<span>${esc(t.label)}</span></button>`).join('')}
          </div>
        </div>
        <div class="sim-box">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <p class="lab" style="margin:0">Fila de comandos (${S.simQueue.length}/6)</p>
            ${S.simQueue.length ? `<button type="button" class="link" data-clear-q="1" ${S.simAnim ? 'disabled' : ''}>Limpar fila</button>` : ''}
          </div>
          <ol class="queue-list">${queueHTML(c, v)}</ol>
        </div>
      </div>`;
  } else if (c.type === 'registers') {
    const st = S.simState || v.init;
    const moves = [['A', 'C'], ['B', 'A'], ['C', 'B'], ['A', 'B'], ['B', 'C'], ['C', 'A']];
    mount.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <p class="lab">Pedestais (Máximo 1 cristal por pedestal)</p>
          <div class="ped-grid">
            ${['A', 'B', 'C'].map(p => `
              <div class="ped-card${st[p] ? ' has-item' : ''}">
                <span class="mono" style="font-weight:700;font-size:.82rem">Pedestal ${p}${p === 'C' ? ' (temp)' : ''}</span>
                ${crystalSVG(st[p])}
                <span style="font-size:.8rem;font-weight:700">${st[p] ? esc(v.labels[st[p]]) : '<span style="color:var(--muted)">Vazio</span>'}</span>
              </div>`).join('')}
          </div>
          <p class="sub" style="font-size:.85rem">Objetivo: A = <strong>${esc(v.labels[v.goal.A])}</strong> · B = <strong>${esc(v.labels[v.goal.B])}</strong> · C = Vazio.</p>
          <p class="lab">Comandos do braço robótico</p>
          <div class="sim-row">
            ${moves.map(([f, t]) => `<button type="button" class="tool-btn" data-add-reg="${f}:${t}" ${S.simAnim || S.simQueue.length >= 6 ? 'disabled' : ''}>Mover ${f} → ${t}</button>`).join('')}
          </div>
        </div>
        <div class="sim-box">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <p class="lab" style="margin:0">Fila de transferência (${S.simQueue.length}/6)</p>
            ${S.simQueue.length ? `<button type="button" class="link" data-clear-q="1" ${S.simAnim ? 'disabled' : ''}>Limpar</button>` : ''}
          </div>
          <ol class="queue-list">${queueHTML(c, v)}</ol>
        </div>
      </div>`;
  } else if (c.type === 'blindmaze') {
    const st = S.simState || { pos: [...v.start], gateOpen: false };
    let cells = '';
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        const isRobot = st.pos[0] === x && st.pos[1] === y;
        const isWall = v.walls.some(w => w[0] === x && w[1] === y);
        const isGoal = v.goal[0] === x && v.goal[1] === y;
        const isBtn = v.button[0] === x && v.button[1] === y;
        const isGate = v.gate[0] === x && v.gate[1] === y;
        const belt = v.belts && v.belts[`${x},${y}`];
        let cls = 'm-cell', txt = '';
        if (isWall) { cls += ' wall'; txt = '■'; }
        else if (isGoal) { cls += ' goal'; txt = '⚑'; }
        else if (isGate) { cls += st.gateOpen ? ' gate-open' : ' gate-closed'; txt = st.gateOpen ? 'C:OK' : 'C:🔒'; }
        else if (isBtn) { cls += ' btn-cell'; txt = '[B]'; }
        else if (belt) { cls += ' belt'; txt = belt[0] > 0 ? '→' : '↓'; }
        if (isRobot) { cls += ' robot'; txt = 'CODI'; }
        cells += `<div class="${cls}" aria-label="Casa ${x},${y} ${txt}">${txt}</div>`;
      }
    }
    mount.innerHTML = `
      <div class="maze-wrap">
        <div class="sim-box">
          <p class="lab">Tabuleiro dinâmico (5×5)</p>
          <div class="maze-grid">${cells}</div>
          <p class="sub" style="font-size:.82rem"><strong>CODI</strong> Início · <strong>[B]</strong> Botão · <strong>C</strong> Comporta · <strong>→/↓</strong> Esteira (+1 casa) · <strong>⚑</strong> Bandeira</p>
          <div class="sim-row">
            <button type="button" class="tool-btn" data-add-dir="U" ${S.simAnim || S.simQueue.length >= 14 ? 'disabled' : ''}>↑ Cima</button>
            <button type="button" class="tool-btn" data-add-dir="D" ${S.simAnim || S.simQueue.length >= 14 ? 'disabled' : ''}>↓ Baixo</button>
            <button type="button" class="tool-btn" data-add-dir="L" ${S.simAnim || S.simQueue.length >= 14 ? 'disabled' : ''}>← Esquerda</button>
            <button type="button" class="tool-btn" data-add-dir="R" ${S.simAnim || S.simQueue.length >= 14 ? 'disabled' : ''}>→ Direita</button>
          </div>
        </div>
        <div class="sim-box">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <p class="lab" style="margin:0">Movimentos planejados (${S.simQueue.length}/14)</p>
            ${S.simQueue.length ? `<button type="button" class="link" data-clear-q="1" ${S.simAnim ? 'disabled' : ''}>Limpar rota</button>` : ''}
          </div>
          <ol class="queue-list">${queueHTML(c, v)}</ol>
        </div>
      </div>`;
  } else if (c.type === 'hanoi') {
    const pegs = S.simState || initSimState(c, v);
    const pairs = [['A', 'C'], ['A', 'B'], ['C', 'B'], ['B', 'A'], ['B', 'C'], ['C', 'A']];
    const pegNames = { A: 'Pino A (Origem)', B: 'Pino B (Aux)', C: 'Pino C (Destino)' };
    if (v.toPeg === 'B') { pegNames.B = 'Pino B (Destino)'; pegNames.C = 'Pino C (Aux)'; }
    mount.innerHTML = `
      <div class="sim-grid">
        <div class="sim-box">
          <p class="lab">Pinos LIFO (Mínimo: ${v.optimal} passos)</p>
          <div class="hanoi-stage">
            ${['A', 'B', 'C'].map(p => `
              <div class="peg-col">
                <div class="peg-area" aria-label="${pegNames[p]} com ${pegs[p].length} discos">
                  ${pegs[p].map(d => `<div class="disk d${d}">D${d}</div>`).join('')}
                </div>
                <span class="mono" style="font-weight:700;font-size:.76rem;text-align:center">${pegNames[p]}</span>
              </div>`).join('')}
          </div>
          <p class="lab">Adicionar transferência em lote</p>
          <div class="sim-row">
            ${pairs.map(([f, t]) => `<button type="button" class="tool-btn" data-add-hanoi="${f}:${t}" ${S.simAnim || S.simQueue.length >= 15 ? 'disabled' : ''}>${f} → ${t}</button>`).join('')}
          </div>
        </div>
        <div class="sim-box">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <p class="lab" style="margin:0">Lista de transferências (${S.simQueue.length}/15)</p>
            ${S.simQueue.length ? `<button type="button" class="link" data-clear-q="1" ${S.simAnim ? 'disabled' : ''}>Limpar lista</button>` : ''}
          </div>
          <ol class="queue-list">${queueHTML(c, v)}</ol>
        </div>
      </div>`;
  } else if (c.type === 'parallel') {
    mount.innerHTML = `
      <div class="scroll">
        <table class="par-table">
          <thead>
            <tr><th style="width:84px">Turno</th><th>Braço 1</th><th>Braço 2</th></tr>
          </thead>
          <tbody>
            ${S.parPlan.map((row, idx) => `
              <tr class="${S.simActiveIdx === idx ? 'active-row' : ''}${S.simErrIdx === idx ? ' err-row' : ''}">
                <td class="mono" style="font-weight:700">Turno ${idx + 1}</td>
                <td>
                  <label class="sr-only" for="p1_${idx}">Braço 1 no Turno ${idx + 1}</label>
                  <select id="p1_${idx}" data-par-arm="a1" data-par-t="${idx}" ${S.simAnim ? 'disabled' : ''}>
                    ${v.arm1Opts.map(o => `<option value="${o.id}" ${row.a1 === o.id ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
                  </select>
                </td>
                <td>
                  <label class="sr-only" for="p2_${idx}">Braço 2 no Turno ${idx + 1}</label>
                  <select id="p2_${idx}" data-par-arm="a2" data-par-t="${idx}" ${S.simAnim ? 'disabled' : ''}>
                    ${v.arm2Opts.map(o => `<option value="${o.id}" ${row.a2 === o.id ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
                  </select>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }

  $('#check').disabled = S.simAnim || (c.type !== 'parallel' && S.simQueue.length === 0);
  $('#hint').disabled = S.simAnim;

  $$('[data-add-tool]', mount).forEach(b => b.onclick = () => {
    S.simQueue.push(b.dataset.addTool); S.simErrIdx = -1; S.simActiveIdx = -1; S.simState = initSimState(c, v); beep(520); renderSim();
  });
  $$('[data-add-reg]', mount).forEach(b => b.onclick = () => {
    const [from, to] = b.dataset.addReg.split(':');
    S.simQueue.push({ from, to }); S.simErrIdx = -1; S.simActiveIdx = -1; S.simState = initSimState(c, v); beep(520); renderSim();
  });
  $$('[data-add-dir]', mount).forEach(b => b.onclick = () => {
    S.simQueue.push(b.dataset.addDir); S.simErrIdx = -1; S.simActiveIdx = -1; S.simState = initSimState(c, v); beep(520); renderSim();
  });
  $$('[data-add-hanoi]', mount).forEach(b => b.onclick = () => {
    const [from, to] = b.dataset.addHanoi.split(':');
    S.simQueue.push({ from, to }); S.simErrIdx = -1; S.simActiveIdx = -1; S.simState = initSimState(c, v); beep(520); renderSim();
  });
  $$('[data-qact]', mount).forEach(b => b.onclick = () => {
    const i = +b.dataset.qi, act = b.dataset.qact;
    if (act === 'del') S.simQueue.splice(i, 1);
    else if (act === 'up' && i > 0) [S.simQueue[i - 1], S.simQueue[i]] = [S.simQueue[i], S.simQueue[i - 1]];
    else if (act === 'dn' && i < S.simQueue.length - 1) [S.simQueue[i + 1], S.simQueue[i]] = [S.simQueue[i], S.simQueue[i + 1]];
    S.simErrIdx = -1; S.simActiveIdx = -1; S.simState = initSimState(c, v); beep(460); renderSim();
  });
  const clr = $('[data-clear-q]', mount);
  if (clr) clr.onclick = () => { S.simQueue = []; S.simErrIdx = -1; S.simActiveIdx = -1; S.simState = initSimState(c, v); renderSim(); };
  $$('[data-par-arm]', mount).forEach(sel => sel.onchange = () => {
    S.parPlan[+sel.dataset.parT][sel.dataset.parArm] = sel.value;
    S.simErrIdx = -1; S.simActiveIdx = -1;
    renderSim();
  });
}

function failSim(customMsg, errIdx = -1) {
  S.simAnim = false;
  S.simActiveIdx = -1;
  S.errors++;
  S.simErrIdx = errIdx;
  S.level = Math.max(S.level, S.errors === 1 ? .5 : S.errors === 2 ? 1 : 2);
  S.strip = { kind: 'error', custom: customMsg };
  tTentativa(false, { mensagem: customMsg || null, passo: errIdx >= 0 ? errIdx + 1 : null });
  beep(300, .12);
  renderSim();
  renderStrip();
  announce('Ainda não está certo. ' + $('#strip').innerText);
}

async function runSimCheck() {
  if (S.simAnim) return;
  const c = ch(), v = sc();
  S.attempts++; S.totalAttempts++;
  S.simErrIdx = -1;
  S.simActiveIdx = -1;
  S.strip = null;
  renderStrip();

  if (c.type === 'factory') {
    S.simAnim = true;
    const st = { base: 'white', stripe: false, visor: false, cap: false };
    S.simState = { ...st };
    renderSim();
    for (let i = 0; i < S.simQueue.length; i++) {
      S.simActiveIdx = i;
      const cmd = S.simQueue[i];
      if (cmd === 'tape') st.stripe = true;
      else if (cmd === 'paint_blue') {
        st.base = 'blue';
        if (st.visor) st.visor = 'painted';
        if (st.cap) st.cap = false;
      } else if (cmd === 'paint_green') {
        st.base = 'green';
        if (st.visor) st.visor = 'painted';
        if (st.cap) st.cap = false;
      } else if (cmd === 'untape') {
        if (!st.stripe) { S.simState = { ...st }; return failSim(`Erro no passo ${i + 1}: não havia fita aplicada para remover.`, i); }
      } else if (cmd === 'visor') {
        st.visor = true;
      } else if (cmd === 'cap_yellow') {
        st.cap = true;
      }
      S.simState = { ...st };
      beep(520, .06);
      renderSim();
      await wait(380);
    }
    S.simAnim = false; S.simActiveIdx = -1;
    if (st.visor === 'painted') return failSim('O visor foi acoplado antes da tinta e acabou sendo coberto pela pintura!', S.simQueue.indexOf('visor'));
    const okBase = st.base === v.target.base;
    const okStripe = st.stripe === v.target.stripe && (!v.target.stripe || S.simQueue.includes('untape'));
    const okVisor = st.visor === v.target.visor;
    const okCap = st.cap === v.target.cap;
    if (okBase && okStripe && okVisor && okCap) return success();
    return failSim();
  }

  if (c.type === 'registers') {
    S.simAnim = true;
    const st = { ...v.init };
    S.simState = { ...st };
    renderSim();
    for (let i = 0; i < S.simQueue.length; i++) {
      S.simActiveIdx = i;
      const { from, to } = S.simQueue[i];
      if (!st[from]) { S.simState = { ...st }; return failSim(`Erro no passo ${i + 1}: o Pedestal ${from} está vazio!`, i); }
      if (st[to]) { S.simState = { ...st }; return failSim(`Colisão de memória no passo ${i + 1}: o Pedestal ${to} já contém "${v.labels[st[to]]}".`, i); }
      st[to] = st[from];
      st[from] = null;
      S.simState = { ...st };
      beep(540, .06);
      renderSim();
      await wait(420);
    }
    S.simAnim = false; S.simActiveIdx = -1;
    if (st.A === v.goal.A && st.B === v.goal.B && st.C === null) return success();
    return failSim('A fila executou sem colisões, mas os cristais ainda não ficaram invertidos entre A e B.');
  }

  if (c.type === 'blindmaze') {
    S.simAnim = true;
    let [x, y] = v.start;
    let gateOpen = false;
    S.simState = { pos: [x, y], gateOpen };
    renderSim();
    const dirs = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
    for (let i = 0; i < S.simQueue.length; i++) {
      S.simActiveIdx = i;
      const [dx, dy] = dirs[S.simQueue[i]];
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || nx > 4 || ny < 0 || ny > 4) { S.simState = { pos: [x, y], gateOpen }; return failSim(`Passo ${i + 1}: Codi saiu dos limites da sala.`, i); }
      if (v.walls.some(w => w[0] === nx && w[1] === ny)) { S.simState = { pos: [x, y], gateOpen }; return failSim(`Passo ${i + 1}: colisão com parede na casa (${nx},${ny}).`, i); }
      if (v.gate[0] === nx && v.gate[1] === ny && !gateOpen) { S.simState = { pos: [x, y], gateOpen }; return failSim(`Passo ${i + 1}: a Comporta [C] estava fechada! Pise no Botão [B] antes.`, i); }
      x = nx; y = ny;
      if (v.button[0] === x && v.button[1] === y) gateOpen = true;
      S.simState = { pos: [x, y], gateOpen };
      beep(500, .05);
      renderSim();
      await wait(300);
      if (v.belts && v.belts[`${x},${y}`]) {
        const [bx, by] = v.belts[`${x},${y}`];
        const ex = x + bx, ey = y + by;
        if (ex >= 0 && ex <= 4 && ey >= 0 && ey <= 4 && !v.walls.some(w => w[0] === ex && w[1] === ey)) {
          x = ex; y = ey;
          if (v.button[0] === x && v.button[1] === y) gateOpen = true;
          S.simState = { pos: [x, y], gateOpen };
          beep(620, .05);
          renderSim();
          await wait(260);
        }
      }
    }
    S.simAnim = false; S.simActiveIdx = -1;
    if (x === v.goal[0] && y === v.goal[1]) return success();
    return failSim(`Codi parou na casa (${x},${y}) e não alcançou a bandeira ⚑ em (${v.goal[0]},${v.goal[1]}).`);
  }

  if (c.type === 'hanoi') {
    S.simAnim = true;
    const pegs = initSimState(c, v);
    S.simState = pegs;
    renderSim();
    for (let i = 0; i < S.simQueue.length; i++) {
      S.simActiveIdx = i;
      const { from, to } = S.simQueue[i];
      if (!pegs[from].length) {
        S.simState = pegs;
        return failSim(`Runtime Error no passo ${i + 1}: tentativa de desempilhar de um pino vazio (${from}).`, i);
      }
      const disk = pegs[from][pegs[from].length - 1];
      const topDest = pegs[to][pegs[to].length - 1];
      if (topDest && disk > topDest) {
        S.simState = pegs;
        return failSim(`Runtime Error no passo ${i + 1}: o disco D${disk} é maior que o disco D${topDest} no pino ${to}!`, i);
      }
      pegs[from].pop();
      pegs[to].push(disk);
      S.simState = pegs;
      beep(460 + disk * 60, .06);
      renderSim();
      await wait(340);
    }
    S.simAnim = false; S.simActiveIdx = -1;
    if (pegs[v.toPeg].length === v.disks) return success();
    return failSim(`Nenhum erro ocorreu, mas os ${v.disks} discos ainda não estão todos no Pino ${v.toPeg}.`);
  }

  if (c.type === 'parallel') {
    S.simAnim = true;
    let basePlaced = false, coreFetched = false, coreFitted = false, laserCalib = false, soldered = false, sealed = false;
    for (let t = 0; t < S.parPlan.length; t++) {
      S.simActiveIdx = t;
      renderSim();
      await wait(340);
      const { a1, a2 } = S.parPlan[t];
      const o1 = v.arm1Opts.find(o => o.id === a1);
      const o2 = v.arm2Opts.find(o => o.id === a2);
      if (o1?.bench && o2?.bench) {
        return failSim(`Colisão no Turno ${t + 1}: ambos os braços tentaram usar a Bancada Central simultaneamente!`, t);
      }
      if (a2 === 'fit_core' && (!basePlaced || !coreFetched)) {
        return failSim(`Erro de dependência no Turno ${t + 1}: para Encaixar núcleo, a base precisa estar posicionada e o núcleo buscado antes.`, t);
      }
      if (a1 === 'solder' && (!coreFitted || !laserCalib)) {
        return failSim(`Erro de dependência no Turno ${t + 1}: para Soldar circuito, o núcleo precisa estar encaixado e o laser calibrado antes.`, t);
      }
      if (a2 === 'seal' && !soldered) {
        return failSim(`Erro de dependência no Turno ${t + 1}: não é possível Selar cápsula antes de Soldar o circuito.`, t);
      }
      if (a1 === 'place_base') basePlaced = true;
      if (a2 === 'fetch_core') coreFetched = true;
      if (a2 === 'fit_core') coreFitted = true;
      if (a1 === 'calib_laser') laserCalib = true;
      if (a1 === 'solder') soldered = true;
      if (a2 === 'seal') sealed = true;
      beep(520, .05);
    }
    S.simAnim = false; S.simActiveIdx = -1;
    if (basePlaced && coreFetched && coreFitted && laserCalib && soldered && sealed) return success();
    return failSim('O cronograma não concluiu todas as etapas obrigatórias nos 5 turnos. Combine ações na Bancada e na Lateral em paralelo!');
  }
}

/* Conferir, dicas e feedback */
function check() {
  const c = ch(), v = sc();
  if (isOrderType(c.type)) {
    if (S.slots.some(x => x == null)) return;
    S.attempts++; S.totalAttempts++;
    let wrong = [];
    if (v.acceptOrders) {
      const ok = v.acceptOrders.some(ord => ord.every((id, i) => S.slots[i] === id));
      if (!ok) {
        wrong = S.slots.filter((id, i) => !(i < 2 ? (id === 0 || id === 1) : id === i));
      }
    } else {
      wrong = S.slots.filter((id, i) => id !== i);
    }
    if (!wrong.length) return success();
    S.errors++; S.wrong = new Set(wrong);
    S.level = Math.max(S.level, S.errors === 1 ? .5 : S.errors === 2 ? 1 : 2);
    tTentativa(false, { itens_errados: wrong });
    S.strip = { kind: 'error' }; beep(300, .1);
    renderBoard(); renderStrip(); announce('Ainda não está certo. ' + $('#strip').innerText);
  } else if (c.type === 'choice' || c.type === 'u2_boss') {
    if (S.choiceSel == null) return;
    S.attempts++; S.totalAttempts++;
    if (S.choiceSel === v.okIdx) return success();
    S.errors++;
    S.level = Math.max(S.level, S.errors === 1 ? .5 : S.errors === 2 ? 1 : 2);
    tTentativa(false, { escolhida: S.choiceSel });
    S.strip = { kind: 'error' }; beep(300, .1);
    renderStrip(); announce('Ainda não está certo. ' + $('#strip').innerText);
  } else if (['u2_match', 'u2_flowfill', 'u2_blockmap', 'u2_pseudofill', 'u3_trace'].includes(c.type)) {
    if (S.u2Answers.some(val => !val)) return;
    S.attempts++; S.totalAttempts++;
    const expected = c.type === 'u2_match' ? v.rows.map(r => r.answer)
      : c.type === 'u2_blockmap' ? v.lines.map(l => l.answer)
      : v.blanks.map(b => b.answer);
    const wrongIdx = expected.map((ans, i) => S.u2Answers[i] !== ans ? i : -1).filter(i => i >= 0);
    if (!wrongIdx.length) return success();
    S.errors++; S.wrong = new Set(wrongIdx);
    S.level = Math.max(S.level, S.errors === 1 ? .5 : S.errors === 2 ? 1 : 2);
    tTentativa(false, { itens_errados: wrongIdx });
    S.strip = { kind: 'error' }; beep(300, .1);
    renderU2Challenge(); renderStrip(); announce('Ainda não está certo. ' + $('#strip').innerText);
  } else {
    runSimCheck();
  }
}
function askHint() {
  const was = S.level; S.level = S.level < 1 ? 1 : 2;
  track('dica_pedida', { ...tBase(), erros: S.errors, dicas: hintsTotal(), dados: { nivel: S.level } });
  S.strip = { kind: 'hint', exhausted: was >= 2 }; renderStrip();
  announce($('#strip').innerText);
}
function renderStrip() {
  const el = $('#strip'); if (!el) return;
  if (!S.strip) { el.hidden = true; el.innerHTML = ''; return; }
  const c = ch(), s = sc(), L = S.level, hint = S.strip.kind === 'hint';
  let tit = '', msg = '', ex = '';
  if (!hint && S.strip.custom) { tit = 'Atenção na execução'; msg = S.strip.custom; }
  else if (L <= .5) { msg = s.nudge; tit = 'Ainda não'; }
  else if (L < 2) { tit = 'Dica 1'; msg = s.hint1; }
  else { tit = 'Dica 2'; msg = `Veja um exemplo parecido, com outra situação: “${s.example.title}”.`; ex = `<ol>${s.example.steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol>`; }
  if (S.strip.exhausted) msg += ' Essas são todas as dicas.';
  const hasMoreVariants = c.variants.length > 1;
  const offer = (S.errors >= 4 && hasMoreVariants) ? `<p>Está difícil? Experimente uma variação, com outra situação. Seu XP continua.</p>` : '';
  el.className = 'strip' + (hint ? ' hint' : '');
  el.innerHTML = `<span class="si">${icon(hint ? 'bulb' : 'alert')}</span><div class="body"><p class="tit">${tit}</p><p>${esc(msg)}</p>${ex}${offer}
    <div class="actions"><button class="btn ghost" id="retry" type="button">Tentar de novo</button>${(S.errors >= 4 && hasMoreVariants) ? '<button class="btn primary" id="vari" type="button">Tentar uma variação</button>' : ''}</div></div>`;
  el.hidden = false;
  $('#retry').onclick = () => {
    S.strip = null; renderStrip();
    const board = $('#board'); // só existe nos desafios de ordenar (correção: antes lançava TypeError nos demais)
    const f = (board && ($('.card', board) || $('.drop', board))) || $('input[name="chopt"], input[name="u2f2c"]', view) || $('.tool-btn, select', view);
    if (f) f.focus();
  };
  const v = $('#vari'); if (v) v.onclick = variation;
}
function variation() {
  S.hintsBase += Math.floor(S.level); S.variations++;
  S.log.push({ evento: 'variacao_pedida', desafio: ch().code, cenario: sc().id, erros: S.errors });
  const tAnterior = { variacao: sc().id, erros: S.errors };
  startRun((S.vIdx + 1) % ch().variants.length, true);
  track('variacao_iniciada', { ...tBase(), erros: tAnterior.erros, dados: { variacao_anterior: tAnterior.variacao } });
  go('challenge');
  announce('Nova situação: ' + sc().name + '.');
}
function train() {
  S.practice = true;
  startRun((S.vIdx + 1) % ch().variants.length, false);
  go('challenge');
}

function finishPlacement() {
  const temas = Object.fromEntries(TEMAS.map(t => [t, 0]));
  let score = 0;
  QS.forEach((q, i) => { if (S.ans[i] === q.ok) { score++; temas[q.tema]++; } });
  const nivel = score <= 3 ? 0 : score <= 6 ? 1 : 2;
  S.placed = { score, nivel, temas };
  S.log.push({ evento: 'nivelamento', acertos: score, de: QS.length, por_tema: temas, nao_sei: S.ans.filter(a => a === SKIP).length });
  track('nivelamento_resultado', { unidade: 'U0', dados: { acertos: score, de: QS.length, nivel_sugerido: NIVEIS[nivel].u, acertos_por_eixo: temas, nao_sei: S.ans.filter(a => a === SKIP).length } });
  go('placeResult');
}

function success() {
  const c = ch(), v = sc(), hints = hintsTotal(), elapsed = Math.round((Date.now() - S.started) / 1000);
  const prog = progOf();
  const prev = prog[c.code];
  const alreadyDone = !!prev?.done;
  const within2 = S.totalAttempts <= 2;

  let gain = 0, bonus = 0;
  if (!alreadyDone && !S.practice) {
    gain = 10;
    const isOptimalHanoi = c.type === 'hanoi' && S.simQueue.length === v.optimal;
    const isFirstTryMaze = c.type === 'blindmaze' && S.totalAttempts === 1;
    bonus = (hints === 0 || isOptimalHanoi || isFirstTryMaze) ? 5 : 0;
    S.xp += gain + bonus;
  }
  const tFeitosAntes = listOf().filter(x => prog[x.code]?.done).length;
  prog[c.code] = {
    done: true,
    within2: (prev?.within2 || false) || within2
  };

  S.last = { gain, bonus, hints, attempts: S.totalAttempts, elapsed, practice: gain === 0 };
  S.log.push({
    evento: 'desafio_resolvido',
    trilha: S.track,
    desafio: c.code,
    cenario: sc().id,
    tentativas: S.totalAttempts,
    erros_ultima_situacao: S.errors,
    dicas: hints,
    variacoes: S.variations,
    tempo_s: elapsed,
    acerto_ate_2_tentativas: within2,
    treino: S.practice || gain === 0,
    xp: gain + bonus
  });
  tTentativa(true);
  track('desafio_concluido', {
    ...tBase(), tentativa: S.totalAttempts, erros: S.totalAttempts - 1, dicas: hints,
    tempo_ms: Date.now() - S.started, treino: S.practice || gain === 0,
    dados: { dentro_do_criterio: within2, variacoes: S.variations, xp: gain + bonus }
  });
  {
    const lista = listOf(), feitos = lista.filter(x => prog[x.code]?.done).length;
    if (feitos === lista.length && tFeitosAntes < lista.length) {
      const dentro = lista.filter(x => prog[x.code]?.within2).length;
      track('unidade_concluida', { unidade: S.track, dados: { concluidos: feitos, de: lista.length, dentro_de_2_tentativas: dentro, atingiu_70: S.track === 'GIT' ? null : dentro >= 5 } });
    }
  }
  go('success');
}

/* Navegação */
const U0S = ['welcome', 'placement', 'placeResult'];
function updateHeader() {
  const u0 = U0S.includes(S.screen);
  const isGit = !u0 && S.track === 'GIT';
  const isU2 = !u0 && S.track === 'U2';
  const isU3 = !u0 && S.track === 'U3';
  const max = u0 ? QS.length : (isGit ? GIT_CHALLENGES.length : isU3 ? U3_CHALLENGES.length : isU2 ? U2_CHALLENGES.length : U1_CHALLENGES.length);
  const val = u0
    ? (S.screen === 'placeResult' ? max : S.screen === 'placement' ? S.qi : 0)
    : (isGit ? gitDoneCount() : isU3 ? u3DoneCount() : isU2 ? u2DoneCount() : u1DoneCount());
  $('#xp').textContent = S.xp;
  $('#unit').textContent = u0
    ? 'U0 · Boas-vindas e nivelamento'
    : (isGit ? 'Kit Prático · Primeiros passos com Git' : isU3 ? 'U3 · Variáveis, entrada, saída e operações' : isU2 ? 'U2 · Algoritmos, fluxogramas e pseudocódigo' : 'U1 · Pensamento lógico e sequência');
  $('#plabel').textContent = `${val} de ${max}`;
  $('#pfill').style.width = (val / max) * 100 + '%';
  const b = $('#pbar'); b.setAttribute('aria-valuenow', val); b.setAttribute('aria-valuemax', max);
  b.setAttribute('aria-label', u0 ? 'Perguntas respondidas' : 'Desafios concluídos na unidade');
}
function go(name) {
  if (name === 'about' || name === 'map') { if (S.screen !== 'about' && S.screen !== 'map') S.back = S.screen; }
  S.screen = name; render();
}
function render() {
  const sc_ = SCREENS[S.screen];
  view.innerHTML = sc_.html(); sc_.mount(); updateHeader();
  const f = $('[data-autofocus]', view) || $('[tabindex="-1"]', view);
  if (f && S.screen !== 'reflect') f.focus({ preventScroll: S.screen === 'welcome' });
  if (S.screen !== 'welcome') view.scrollIntoView({ block: 'start', behavior: 'auto' });
  const t = $('h1, h2', view); if (t) announce(t.textContent);
  salvarProgresso();
}

/* Rodapé */
const FS = [1, 1.125, 1.25, 1.5];
function applyFs() {
  document.documentElement.style.setProperty('--fs', S.fs);
  const i = FS.indexOf(S.fs); $('#fsDown').disabled = i <= 0; $('#fsUp').disabled = i >= FS.length - 1; store.set('fs', S.fs);
}
$('#fsDown').onclick = () => { S.fs = FS[Math.max(0, FS.indexOf(S.fs) - 1)]; applyFs(); };
$('#fsUp').onclick = () => { S.fs = FS[Math.min(FS.length - 1, FS.indexOf(S.fs) + 1)]; applyFs(); };
function applySound() { const b = $('#btnSound'); b.setAttribute('aria-pressed', S.sound); b.textContent = 'Som: ' + (S.sound ? 'ligado' : 'desligado'); store.set('snd', S.sound); }
$('#btnSound').onclick = () => { S.sound = !S.sound; applySound(); beep(600); };
$('#btnAbout').onclick = () => go('about');
$('#btnMap').onclick = () => go('map');
if (!FS.includes(S.fs)) S.fs = 1;
applyFs(); applySound();

NARROW.addEventListener('change', () => { if (S.screen === 'challenge' && isOrderType(ch().type)) { renderBoard(); renderStrip(); } });

startRun(0);
render();
iniciarTelemetria();
iniciarConsentimento();

/* Gancho para os testes automatizados (Playwright). Só existe com ?e2e na URL; não altera o app. */
if (new URLSearchParams(location.search).has('e2e')) window.__codei = { S, ch, sc };
})();
