/* =====================================================================
   CATÁLOGO DE PACOTES (pacotes.html)

   Pra mudar valores, textos ou ordem, é só editar aqui — a página atualiza sozinha.
   - preco: número em reais (ex.: 450). Deixe null para aparecer "Valor sob consulta".
   - aPartirDe: true mostra "a partir de" antes do valor.
   - inclui: lista do que vem no pacote.
   - prazo: texto curto sobre o prazo.
   - destaque: true coloca a etiqueta "Mais pedido" no cartão.
   - imagem: miniatura do cartão (imagens/pacotes/NOME.jpg, formato 4:3).
   - zap: (opcional) mensagem do WhatsApp. Se existir, o botão abre o WhatsApp já com essa mensagem;
     se não existir, usa o link do campo link.
   - mostrar: (consultoria) false esconde o cartão da página (use enquanto o valor não estiver definido).
   - abate: (só consultoria) percentual do valor que vira desconto se o projeto for contratado.
   - link: botão do cartão (texto + endereço).
   ===================================================================== */
const pacotes = [
  {
    id: 'identidade',
    imagem: 'imagens/pacotes/identidade.jpg',
    nome: 'Identidade Visual',
    resumo: 'A base de toda festa autoral. É o único serviço que vendemos sozinho.',
    inclui: [
      'Nome, idade e frase da festa (se quiser)',
      'Paleta de cores e elementos do tema',
      '2 estampas exclusivas',
      'Mockups (amostras) para você visualizar',
      'Indicação das fontes usadas',
      'Arquivos em PDF, PNG e JPG (até 5.000 px, 300 dpi)',
      '3 rodadas de aprovação'
    ],
    prazo: 'Você escolhe a data de entrega no calendário.',
    preco: 210, aPartirDe: false, destaque: false,
    zap: 'Olá! Tenho interesse na Identidade Visual (R$ 210). Podemos conversar?',
    link: { texto: 'Quero este pacote' }
  },
  {
    id: 'convite',
    imagem: 'imagens/pacotes/convite.jpg',
    nome: 'Pacote Convite',
    resumo: 'Identidade visual + convite digital ou interativo, pronto para compartilhar.',
    inclui: [
      'Tudo da Identidade Visual',
      'Convite digital ou interativo, personalizado com a identidade da festa'
    ],
    prazo: 'Você escolhe a data de entrega no calendário.',
    preco: 290, aPartirDe: false, destaque: true,
    zap: 'Olá! Tenho interesse no Pacote Convite (R$ 290). Podemos conversar?',
    link: { texto: 'Quero este pacote' }
  },
  {
    id: 'cenario3d',
    imagem: 'imagens/pacotes/cenario3d.jpg',
    nome: 'Pacote Cenário com simulação 3D',
    resumo: 'Identidade visual + artes do cenário, com simulação 3D para aprovar antes de produzir.',
    inclui: [
      'Tudo da Identidade Visual',
      '1 arte para painel de até 4 x 3 m',
      '1 arte para piso de até 4 x 3 m',
      '2 artes para display de até 1,20 m de altura',
      'Visualização da simulação em 3D'
    ],
    nota: 'Não inclui itens de decoração, como acessórios de mesa, bolo etc.',
    prazo: 'Cerca de 2 dias úteis de criação. A data final você escolhe no calendário.',
    preco: 520, aPartirDe: false, destaque: false,
    zap: 'Olá! Tenho interesse no Pacote Cenário com simulação 3D (R$ 520). Podemos conversar?',
    link: { texto: 'Quero este pacote' }
  },
  {
    id: 'hotsite',
    imagem: 'imagens/pacotes/hotsite.jpg',
    nome: 'Pacote Hotsite',
    resumo: 'Identidade visual + convite interativo + um site só da sua festa.',
    inclui: [
      'Tudo da Identidade Visual',
      'Convite interativo',
      'Landing page no domínio da Fábula Digital',
      'Até 5 funcionalidades à sua escolha: contagem regressiva, música ou playlist, confirmação de presença por WhatsApp ou e-mail (com planilha entregue semanalmente), localização, mural de fotos, mural de recados, recomendação de hotel ou prestadores de serviço, lista de presentes ou animação interativa'
    ],
    prazo: 'Cerca de 2 dias úteis de criação. A data final você escolhe no calendário.',
    preco: 750, aPartirDe: false, destaque: false,
    zap: 'Olá! Tenho interesse no Pacote Hotsite (R$ 750). Podemos conversar?',
    link: { texto: 'Quero este pacote' }
  },
  {
    id: 'impressos',
    imagem: 'imagens/pacotes/impressos.jpg',
    nome: 'Pacote Impressos',
    resumo: 'Identidade visual + papelaria personalizada impressa, produzida e enviada para você.',
    inclui: [
      'Tudo da Identidade Visual',
      'Itens impressos à sua escolha (topos, embalagens, adesivos, quadros e mais)',
      'Impressão e envio'
    ],
    nota: 'O valor depende da quantidade de itens e do frete, por isso fazemos sob consulta.',
    prazo: 'Criação e aprovação, mais cerca de 8 dias úteis de impressão e envio.',
    preco: null, aPartirDe: false, destaque: false,
    zap: 'Olá! Tenho interesse no Pacote Impressos. Podemos conversar sobre valores?',
    link: { texto: 'Quero este pacote' }
  },
  {
    id: 'personalizado',
    imagem: 'imagens/pacotes/personalizado.jpg',
    nome: 'Pacote personalizado',
    resumo: 'Não achou o pacote ideal? Monte o seu, escolhendo só o que a sua festa precisa.',
    inclui: [
      'Você escolhe os itens e serviços',
      'Orçamento feito sob medida',
      'Escolha da data direto no calendário'
    ],
    prazo: 'Resposta do orçamento em até 2 dias úteis.',
    preco: null, rotuloPreco: 'Sob orçamento', aPartirDe: false, destaque: false,
    link: { texto: 'Pedir orçamento', href: 'orcamento.html' }
  }
];

/* Consultoria para eventos: cartão à parte, no fim da página.
   mostrar: false esconde o cartão. */
const consultoria = {
  mostrar: true,
  nome: 'Consultoria para eventos',
  resumo: 'Uma hora de conversa para organizar a sua ideia antes de decidir o que contratar.',
  duracao: '1 hora, online',
  inclui: [
    'Conversa de 1 hora sobre o seu evento, com sugestões de uma especialista',
    'Resumo em PDF com o moodboard das decisões e os próximos passos',
    'Lista de itens e fornecedores com checklist do que precisa ser feito'
  ],
  preco: 250,
  abate: 50,
  link: { texto: 'Agendar consultoria', href: 'agendar.html?s=Consultoria%20para%20eventos&h=1&u=1' }
};
