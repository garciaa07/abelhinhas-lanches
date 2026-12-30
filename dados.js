/* ============================================================
   DADOS DA LANCHERIA
   Este é o único arquivo que precisa mudar no dia a dia.

   Regras simples:
   1. Mude só o que está entre aspas "assim" ou os números de preço.
   2. Preço vai com PONTO e sem R$:  26.00  (e não 26,00)
   3. Não apague vírgulas, aspas, chaves { } nem colchetes [ ].
   4. Salve e abra o site de novo para conferir.
   ============================================================ */

const LOJA = {
  nome: "Abelhinhas Lanches",
  endereco: "Rua Duque de Caxias, 672, bairro Centenário, Sapiranga/RS",
  enderecoCurto: "Rua Duque de Caxias, 672, bairro Centenário.",
  mapa: "https://www.google.com/maps/dir/?api=1&destination=Rua%20Duque%20de%20Caxias%2C%20672%2C%20Centen%C3%A1rio%2C%20Sapiranga%20-%20RS",

  // Número que recebe os pedidos, só com números: país + DDD + telefone.
  // Vazio = o WhatsApp abre e a pessoa escolhe para quem enviar (demonstração).
  whatsapp: "",

  // Taxa de entrega. VALOR FICTÍCIO: trocar pelo real antes de usar de verdade.
  taxaEntrega: 7.00,

  // Formas de pagamento. A pessoa escolhe aqui e paga pela conversa do WhatsApp.
  pagamentos: ["Pix", "Cartão", "Dinheiro"],

  // PIX: a chave e o link do QR Code vão escritos na mensagem do pedido.
  // Para usar de verdade: 1) troque a chave e o recebedor; 2) mude exemplo para false;
  // 3) salve o QR Code do banco por cima de img/pix-qr.png, com o mesmo nome.
  pix: {
    chave: "CHAVE-DE-EXEMPLO-NAO-PAGUE",
    recebedor: "Abelhinhas Lanches (exemplo)",
    exemplo: true
  },

  // Abertura. Vazio = a cena 3D do xis no balcão.
  // Para usar uma foto real: "fotos/abertura.jpg". Use foto deitada, com o lanche à direita e 2000 px de largura.
  fotoAbertura: "",

  // false = esconde a parte em que o xis 3D se monta.
  mostrarMontagem: true,

  // Uma linha por dia ou grupo de dias.
  horarios: [
    { dia: "Segunda",         hora: "Fechado" },
    { dia: "Terça a quinta",  hora: "18h30 às 23h" },
    { dia: "Sexta e sábado",  hora: "18h30 à meia-noite" },
    { dia: "Domingo",         hora: "18h30 às 23h" }
  ]
};

/* ADICIONAIS: o que a pessoa pode colocar a mais, com o preço de cada um.
   Cada categoria do cardápio escolhe uma destas listas pelo nome. */
const ADICIONAIS = {
  lanche: [
    { nome: "Hambúrguer extra", preco: 8.00 },
    { nome: "Bacon",            preco: 6.00 },
    { nome: "Calabresa",        preco: 6.00 },
    { nome: "Queijo",           preco: 4.00 },
    { nome: "Ovo",              preco: 3.00 },
    { nome: "Cebola na chapa",  preco: 2.50 }
  ],
  dog: [
    { nome: "Salsicha extra",   preco: 4.00 },
    { nome: "Bacon",            preco: 6.00 },
    { nome: "Queijo ralado",    preco: 3.00 },
    { nome: "Batata palha",     preco: 2.00 }
  ],
  porcao: [
    { nome: "Queijo derretido", preco: 6.00 },
    { nome: "Bacon",            preco: 6.00 },
    { nome: "Maionese",         preco: 2.00 }
  ]
};

/* CARDÁPIO
   id            apelido interno. Não repita e não mude depois de publicado.
   nome          como aparece no site e na mensagem.
   descricao     o que vem no lanche.
   preco         com ponto: 26.00
   ingredientes  o que a pessoa pode TIRAR.
   escolha       (opcional) pergunta obrigatória, como o sabor do refri.
   destaque      true = aparece também em "Mais pedidos".
   esgotado      true = continua no cardápio, mas não dá para pedir.
   foto          (opcional) foto do item. Sem ela, o site procura fotos/<id>.webp

   FOTO REAL: salve em "fotos" com final .jpg e escreva na linha do item,
              por exemplo  foto: "fotos/xis-salada.jpg"
              Arquivo .jpg preenche o quadro inteiro; .webp é lanche recortado, sem fundo.
   TIRAR ITEM: apague da { até a }, dele.
   CRIAR ITEM: copie um item, cole embaixo e troque os dados.
   CRIAR CATEGORIA: copie um bloco inteiro, com id, categoria, adicionais e itens.
*/
const CARDAPIO = [
  {
    id: "xis",
    categoria: "Xis",
    adicionais: "lanche",
    itens: [
      { id: "xis-salada", nome: "Xis Salada", preco: 26.00, destaque: true,
        descricao: "Hambúrguer, ovo, queijo, milho, ervilha, tomate e alface.",
        ingredientes: ["Ovo", "Queijo", "Milho", "Ervilha", "Tomate", "Alface", "Maionese"] },
      { id: "xis-bacon", nome: "Xis Bacon", preco: 31.00,
        descricao: "O Xis Salada com fatias de bacon.",
        ingredientes: ["Bacon", "Ovo", "Queijo", "Milho", "Ervilha", "Tomate", "Alface", "Maionese"] },
      { id: "xis-coracao", nome: "Xis Coração", preco: 33.00,
        descricao: "Coração de galinha, ovo, queijo, milho, ervilha, tomate e alface.",
        ingredientes: ["Ovo", "Queijo", "Milho", "Ervilha", "Tomate", "Alface", "Maionese"] },
      { id: "xis-frango", nome: "Xis Frango", preco: 29.00,
        descricao: "Frango em cubos, ovo, queijo, milho, ervilha, tomate e alface.",
        ingredientes: ["Ovo", "Queijo", "Milho", "Ervilha", "Tomate", "Alface", "Maionese"] },
      { id: "xis-calabresa", nome: "Xis Calabresa", preco: 29.00,
        descricao: "Calabresa fatiada, ovo, queijo, milho, ervilha, tomate e alface.",
        ingredientes: ["Ovo", "Queijo", "Milho", "Ervilha", "Tomate", "Alface", "Maionese"] },
      { id: "xis-tudo", nome: "Xis Tudo", preco: 39.00, destaque: true,
        descricao: "Hambúrguer, coração, calabresa, bacon, ovo, queijo e salada.",
        ingredientes: ["Coração", "Calabresa", "Bacon", "Ovo", "Queijo", "Milho", "Ervilha", "Tomate", "Alface", "Maionese"] }
    ]
  },
  {
    id: "hamburgueres",
    categoria: "Hambúrgueres",
    adicionais: "lanche",
    itens: [
      { id: "burger-queijo", nome: "Hambúrguer com Queijo", preco: 20.00,
        descricao: "Pão, hambúrguer e queijo derretido.",
        ingredientes: ["Queijo"] },
      { id: "burger-salada", nome: "Hambúrguer Salada", preco: 23.00,
        descricao: "Pão, hambúrguer, queijo, alface e tomate.",
        ingredientes: ["Queijo", "Alface", "Tomate"] },
      { id: "burger-bacon", nome: "Hambúrguer Bacon", preco: 27.00,
        descricao: "Pão, hambúrguer, queijo, bacon e cebola na chapa.",
        ingredientes: ["Queijo", "Bacon", "Cebola na chapa"] },
      { id: "burger-duplo", nome: "Hambúrguer Duplo", preco: 32.00, destaque: true,
        descricao: "Pão, dois hambúrgueres, queijo em dobro e cebola na chapa.",
        ingredientes: ["Queijo", "Cebola na chapa"] }
    ]
  },
  {
    id: "cachorro-quente",
    categoria: "Cachorro-quente",
    adicionais: "dog",
    itens: [
      { id: "dog-simples", nome: "Cachorro-quente Simples", preco: 16.00,
        descricao: "Uma salsicha, molho, milho, ervilha e batata palha.",
        ingredientes: ["Molho", "Milho", "Ervilha", "Batata palha"] },
      { id: "dog-duplo", nome: "Cachorro-quente Duplo", preco: 20.00, destaque: true,
        descricao: "Duas salsichas, molho, milho, ervilha, queijo ralado e batata palha.",
        ingredientes: ["Molho", "Milho", "Ervilha", "Queijo ralado", "Batata palha"] },
      { id: "dog-calabresa", nome: "Cachorro-quente de Calabresa", preco: 22.00,
        descricao: "Calabresa, molho, milho, ervilha, queijo ralado e batata palha.",
        ingredientes: ["Molho", "Milho", "Ervilha", "Queijo ralado", "Batata palha"] }
    ]
  },
  {
    id: "porcoes",
    categoria: "Porções",
    adicionais: "porcao",
    itens: [
      { id: "batata-frita", nome: "Batata Frita", preco: 22.00,
        descricao: "Porção de batata frita com sal.",
        ingredientes: ["Sal"] },
      { id: "batata-bacon", nome: "Batata com Queijo e Bacon", preco: 32.00,
        descricao: "Batata frita coberta com queijo derretido e bacon.",
        ingredientes: ["Queijo derretido", "Bacon", "Sal"] },
      { id: "polenta-frita", nome: "Polenta Frita", preco: 24.00,
        descricao: "Palitos de polenta com queijo ralado.",
        ingredientes: ["Queijo ralado"] }
    ]
  },
  {
    id: "bebidas",
    categoria: "Bebidas",
    itens: [
      { id: "refri-lata", nome: "Refrigerante Lata", preco: 7.00,
        descricao: "350 ml, em três sabores.",
        escolha: { titulo: "Sabor", opcoes: ["Cola", "Guaraná", "Laranja"] } },
      { id: "refri-2l", nome: "Refrigerante 2 Litros", preco: 15.00,
        descricao: "Pra dividir, em três sabores.",
        escolha: { titulo: "Sabor", opcoes: ["Cola", "Guaraná", "Laranja"] } },
      { id: "suco-laranja", nome: "Suco de Laranja", preco: 11.00,
        descricao: "Copo de 400 ml.",
        ingredientes: ["Gelo", "Açúcar"] },
      { id: "agua", nome: "Água Mineral", preco: 5.00,
        descricao: "Garrafa de 500 ml.",
        escolha: { titulo: "Tipo", opcoes: ["Sem gás", "Com gás"] } }
    ]
  }
];
