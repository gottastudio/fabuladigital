/* =====================================================================
   LISTA DE POSTS DO BLOG

   Pra publicar um post novo:
   1) Duplique um post existente (ex: post-livraria-encantada.html), renomeie
      (ex: post-checklist-3-meses.html) e edite o título, imagens e texto.
   2) Adicione UMA entrada aqui embaixo com os dados desse post.
   A home do blog atualiza sozinha. O slider de destaques mostra os posts
   marcados com  destaque: true  (até 5); se nenhum estiver marcado, mostra
   os 3 mais recentes (maior "date"). A linha de baixo mostra sempre os
   4 posts mais recentes (inclusive os que estão no slider). Em caso de empate de data, vale a ordem da lista.

   Campos:
   - slug: identificador único (sem espaços/acentos)
   - title: título do post
   - excerpt: resumo curto (aparece nos cards)
   - category: categoria (aparece como etiqueta colorida)
   - local: (opcional) cidade e estado da festa, ex.: "Aracaju, SE". Cria a etiqueta de local
     e o reunidor em blog-todos.html?local=Aracaju%2C%20SE (use sempre o mesmo texto nos posts da mesma cidade)
   - date: data no formato AAAA-MM-DD (usada só pra ordenar)
   - dateLabel: data já formatada do jeito que você quer mostrar
   - readTime: tempo estimado de leitura
   - image: caminho da imagem de capa
   - url: nome do arquivo HTML do post
   - destaque: (opcional) true pra fixar o post no slider do blog
   ===================================================================== */
const posts = [
  {
    slug: "kit-festa",
    title: "Kit de planejamento de festa: 4 printables grátis",
    excerpt: "Checklist, lista de convidados, orçamentinho e planner para imprimir e organizar a sua festa. Baixe de graça.",
    category: "Freebie",
    date: "2026-12-21",
    dateLabel: "21 de dezembro de 2026",
    readTime: "1 min de leitura",
    image: "imagens/blog/freebie-capa.jpg",
    url: "post-freebie-kit-festa.html"
  },
  {
    slug: "novo-site",
    title: "Um novo lugar para a sua história",
    excerpt: "A Fábula ganhou casa nova: conheça o novo site e o jeito mais fácil de pedir o orçamento da sua festa.",
    category: "Novidades",
    destaque: true,
    date: "2026-12-19",
    dateLabel: "19 de dezembro de 2026",
    readTime: "2 min de leitura",
    image: "imagens/blog/novo-site-capa.jpg",
    url: "post-novo-site.html"
  },
  {
    slug: "livraria-encantada",
    title: "Lulududu's Enchanted Library: como nasce uma festa autoral",
    excerpt: "Do conceito às embalagens: o passo a passo da identidade criada para o aniversário de 2 anos de Luísa e Eduardo.",
    category: "Bastidores",
    local: "Aracaju, SE",
    destaque: true,
    date: "2026-12-19",
    dateLabel: "19 de dezembro de 2026",
    readTime: "3 min de leitura",
    image: "imagens/blog/livraria-capa.jpg",
    url: "post-livraria-encantada.html"
  }
];
