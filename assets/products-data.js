/* =========================================================================
   PRODUCTS-DATA — Fábula Digital
   =========================================================================
   Catálogo de exemplo, só pra deixar a loja, os favoritos e o carrinho
   funcionando de ponta a ponta enquanto o catálogo de verdade não entra.
   Quando tiver os produtos reais, é só editar (ou substituir) esta lista
   — "cor" é só pra escolher o tom de fundo do quadrinho de cada produto
   (blue, mint, lavender ou pink), igual à paleta usada no resto do site.

   "pecas" diz como o produto usa as AGENDAS (ver assets/agenda.js):
     digital: qualquer número > 0 = o produto tem parte digital (o pedido
              inteiro ocupa CONFIG.kitDigital.horas na agenda de projetos,
              não importa a quantidade)
     fisico:  nº de peças físicas por unidade (1 peça = 1 unidade da agenda
              de produção; o pedido inteiro cai num único dia de envio)
   Exemplos:
     convite digital simples        → pecas: { digital: 1 }
     kit com arte + item impresso   → pecas: { digital: 1, fisico: 1 }

   "pesoKg" (só itens físicos) é o peso de envio, para o frete mais pra frente.
   Regra definida: um kit de 30 peças pesa 1 kg (na prática menos), então
   1 kg é o mínimo usado por item físico.
   ========================================================================= */

export const PRODUCTS = [
  { id:'convite-aquarela-floral',  nome:'Convite Aquarela Floral',                         categoria:'Convites',       preco:18.90,  cor:'blue',     pecas:{ digital:1 } },
  { id:'kit-festa-unicornio',      nome:'Kit Festa Unicórnio Pastel',                       categoria:'Kits de Festa',  preco:149.90, cor:'lavender', pecas:{ digital:4 } },
  { id:'cenario-digital-jardim',   nome:'Cenário Digital Jardim Encantado',                 categoria:'Cenário Digital',preco:39.90,  cor:'mint',     pecas:{ digital:2 } },
  { id:'topo-bolo-personalizado',  nome:'Topo de Bolo Personalizado',                       categoria:'Topo de Bolo',   preco:24.90,  cor:'pink',     pecas:{ fisico:1 }, pesoKg:1 },
  { id:'rotulos-festa-doces',      nome:'Rótulos para Doces Personalizados',                categoria:'Rótulos',        preco:14.90,  cor:'blue',     pecas:{ digital:1 } },
  { id:'caixinha-lembrancinha',    nome:'Caixinha Lembrancinha Personalizada',              categoria:'Lembrancinha',   preco:9.90,   cor:'mint',     pecas:{ fisico:1 }, pesoKg:1 },
  { id:'adesivos-tema-festa',      nome:'Cartela de Adesivos Tema da Festa',                categoria:'Adesivos',       preco:12.90,  cor:'lavender', pecas:{ fisico:1 }, pesoKg:1 },
  { id:'kit-completo-premium',     nome:'Kit Completo Premium (convite + cenário + topo)',  categoria:'Kits de Festa',  preco:219.90, cor:'pink',     pecas:{ digital:3, fisico:1 }, pesoKg:1 }
];
