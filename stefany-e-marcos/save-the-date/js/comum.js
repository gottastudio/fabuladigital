/* Funções e dados compartilhados entre o convite (index.html) e o painel (admin.html).
   Arquivo JavaScript comum — abre direto do computador, sem servidor. */
(function () {
  var LARGURA = 1080; // largura da arte, em px

  var FONTES = {
    serifa: ["Cormorant Garamond", "Bodoni Moda", "Playfair Display", "EB Garamond", "Libre Caslon Text", "Cinzel", "Italiana"],
    script: ["Pinyon Script", "Great Vibes", "Allura", "Parisienne", "Mrs Saint Delafield", "Monsieur La Doulaise", "Italianno", "Corinthia"],
    sans: ["Montserrat", "Jost", "Raleway", "Poppins", "Josefin Sans"],
  };
  var TODAS = [].concat(FONTES.serifa, FONTES.script, FONTES.sans);

  var n = 0;
  function novoId() { return "b" + Date.now().toString(36) + (n++).toString(36); }

  function novoBloco(tipo, extra) {
    var base = { id: novoId(), tipo: tipo, y: 500, x: 540, largura: 820, visivel: true, animar: true };
    var porTipo = {
      texto: { texto: "Novo texto", fonte: "Cormorant Garamond", tamanho: 36, cor: "#333333", peso: 400, espacamento: 0, entrelinha: 1.35, maiusculas: false, italico: false, alinhamento: "center" },
      botoes: {
        largura: 520, fonte: "Cormorant Garamond", tamanho: 26, cor: "#333333", peso: 400, corFundo: "transparent", corBorda: "#333333",
        raio: 60, altura: 74, espaco: 26, maiusculas: true, espacamento: 1,
        botoes: [{ rotulo: "Novo botão", url: "" }],
      },
      mapa: { local: "", largura: 900, altura: 560, raio: 24 },
      incorporar: { url: "", largura: 940, altura: 1400, raio: 24 },
      contagem: { fonte: "Cormorant Garamond", tamanho: 64, cor: "#333333", peso: 400, espacamento: 0, rotuloTamanho: 20, largura: 760, rotulos: true, centros: "" },
      area: { url: "", largura: 290, altura: 114, raio: 40, animar: false },
      spotify: { url: "", largura: 900, altura: 352 },
    };
    return Object.assign(base, porTipo[tipo], extra || {});
  }

  function padrao(modelo) {
    function t(texto, y, o) { return novoBloco("texto", Object.assign({ texto: texto, y: y }, o || {})); }
    var base = {
      versao: 2,
      modelo: modelo || "convite",
      geral: {
        tituloAba: "Stefany & Marcos Jr",
        dataEvento: "2027-02-14T10:00",
        corPagina: "#d9d9db",
        corFundoArte: "#d9d9db",
        larguraMax: 480,
        fundoDesktop: "desfoque",
      },
      abertura: {
        ativa: true,
        titulo: "Stefany & Marcos",
        fonteTitulo: "Pinyon Script",
        subtitulo: "Toque para abrir o convite",
        corFundo: "#1f1f1f",
        corTexto: "#f4f1ec",
        imagem: "",
        modo: "toque",
        imagemTipo: "fundo",
        duracao: 1.8,
      },
      fontes: [],
      // Arquivos dentro da pasta "midia". Cada fatia: { arquivo, w, h }
      fundo: { fatias: [], alturaVazia: 9600 },
      musica: { arquivo: "", volume: 0.6, iniciarEm: 0 },
    };

    if (modelo === "save-the-date") {
      // 3 telas: 1080 × 5760
      base.geral.tituloAba = "Save the date · Stefany & Marcos Jr";
      base.abertura.subtitulo = "Toque para abrir";
      base.fundo.alturaVazia = 5760;
      base.blocos = [
        t("SAVE THE DATE", 1100, { tamanho: 26, espacamento: 8, cor: "#ffffff" }),
        t("Stefany\n& Marcos", 1170, { fonte: "Bodoni Moda", tamanho: 170, entrelinha: 0.9, cor: "#ffffff", largura: 900 }),
        t("Reserve essa data", 2160, { fonte: "Pinyon Script", tamanho: 104, cor: "#2a2a2a" }),
        t("14.02.27", 2330, { tamanho: 150, cor: "#2a2a2a" }),
        t("DOMINGO", 2530, { tamanho: 26, espacamento: 4, cor: "#3a3a3a" }),
        t("NOVA IGUAÇU - RJ", 2590, { tamanho: 26, espacamento: 4, cor: "#3a3a3a" }),
        novoBloco("contagem", { y: 2880, cor: "#2a2a2a" }),
        t("O convite formal chega em breve.\nAté lá, conta pra gente se você\npretende celebrar com a gente:", 4060, { tamanho: 34, largura: 760, cor: "#3a3a3a" }),
        novoBloco("botoes", {
          y: 4330,
          largura: 560,
          botoes: [{ rotulo: "Pretendo ir!", url: "http://bit.ly/4jhG8Gv" }],
        }),
        t("Com carinho,", 4720, { tamanho: 30, italico: true, cor: "#3a3a3a" }),
        t("Stefany & Marcos", 4780, { fonte: "Pinyon Script", tamanho: 96, cor: "#2a2a2a" }),
      ];
      return base;
    }

    // Convite formal completo: 5 telas, 1080 × 9600
    base.blocos = [
      t("O NOSSO CASAMENTO", 1120, { tamanho: 24, espacamento: 6, cor: "#ffffff" }),
      t("Stefany\n& Marcos", 1180, { fonte: "Bodoni Moda", tamanho: 170, entrelinha: 0.9, cor: "#ffffff", largura: 900 }),
      t("A verdadeira felicidade torna-se ainda mais especial quando partilhada, e por esse motivo queremos celebrar este momento único ao teu lado.", 2180, { tamanho: 34, largura: 720, cor: "#3a3a3a" }),
      t("É COM IMENSA ALEGRIA QUE CONVIDAMOS VOCÊ\nPARA COMEMORAR ESSE MOMENTO ÚNICO", 3420, { tamanho: 24, espacamento: 2, largura: 860, cor: "#3a3a3a" }),
      t("DIZEMOS SIM PARA O AMOR NO DIA", 3700, { tamanho: 26, espacamento: 2, cor: "#3a3a3a" }),
      t("14.02.27", 3760, { tamanho: 120, cor: "#2a2a2a" }),
      t("DOMINGO ÀS 10:00H", 3920, { tamanho: 24, espacamento: 2, cor: "#3a3a3a" }),
      t("local", 5600, { fonte: "Pinyon Script", tamanho: 120, cor: "#2a2a2a" }),
      t("CERIMÔNIA & RECEPÇÃO", 5740, { tamanho: 22, espacamento: 2, cor: "#3a3a3a" }),
      t("BALLROOM NOVA IGUAÇU", 5900, { tamanho: 46, espacamento: 2, cor: "#2a2a2a" }),
      t("NOVA IGUAÇU - RJ", 5980, { tamanho: 28, espacamento: 2, cor: "#3a3a3a" }),
      novoBloco("mapa", { y: 6080, altura: 480, local: "-22.748864,-43.446878", visivel: false }),
      t("CLIQUE NO BOTÃO:", 6620, { tamanho: 26, espacamento: 2, cor: "#3a3a3a" }),
      novoBloco("botoes", {
        y: 6700,
        botoes: [
          { rotulo: "Localização", url: "https://maps.app.goo.gl/nTvwMxRbvSQjiDHu5" },
          { rotulo: "Lista de presentes", url: "https://cha-de-panela-rxsf.listaideal.com.br/pt/" },
          { rotulo: "Confirmação de presença", url: "http://bit.ly/4jhG8Gv" },
        ],
      }),
      t("Esperamos você!", 7300, { fonte: "Pinyon Script", tamanho: 96, cor: "#2a2a2a" }),
      novoBloco("contagem", { y: 4200, visivel: false }),
      novoBloco("incorporar", { y: 7500, visivel: false }),
      novoBloco("spotify", { y: 5200, visivel: false }),
    ];
    return base;
  }

  // Garante que conteúdos antigos ganhem campos novos sem quebrar.
  function completar(d) {
    d = d || {};
    var p = padrao(d.modelo);
    var out = Object.assign({}, p, d);
    ["geral", "abertura", "fundo", "musica"].forEach(function (k) { out[k] = Object.assign({}, p[k], d[k] || {}); });
    out.fontes = d.fontes || p.fontes || [];
    out.blocos = (d.blocos || p.blocos).map(function (b) { return Object.assign(novoBloco(b.tipo), b); });
    return out;
  }

  var carregadas = {};
  function carregarFontes(lista) {
    var comVariantes = ["Cormorant Garamond", "Bodoni Moda", "Playfair Display", "EB Garamond", "Montserrat", "Jost", "Raleway", "Poppins", "Josefin Sans"];
    var novas = lista.filter(function (f, i) { return f && lista.indexOf(f) === i && !carregadas[f] && TODAS.indexOf(f) >= 0; });
    if (!novas.length) return;
    novas.forEach(function (f) { carregadas[f] = 1; });
    var q = novas.map(function (f) { return "family=" + f.replace(/ /g, "+") + (comVariantes.indexOf(f) >= 0 ? ":ital,wght@0,300;0,400;0,500;0,600;1,400" : ""); }).join("&");
    var l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?" + q + "&display=swap";
    document.head.appendChild(l);
  }

  // Fontes próprias (arquivos .otf/.ttf/.woff2 na pasta midia): [{ nome, arquivo }]
  var registradas = {};
  function registrarFontes(lista) {
    (lista || []).forEach(function (f) {
      if (!f || !f.nome || !f.arquivo) return;
      var chave = f.nome + "|" + f.arquivo;
      if (registradas[chave]) return;
      registradas[chave] = 1;
      var st = document.createElement("style");
      st.textContent = "@font-face{font-family:'" + f.nome.replace(/'/g, "") + "';src:url('" + midia(f.arquivo) + "');font-display:swap}";
      document.head.appendChild(st);
    });
  }
  function midia(arquivo) { return arquivo ? (/^(https?:|data:|blob:)/.test(arquivo) ? arquivo : "midia/" + arquivo) : ""; }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }

  function toast(msg, ms) {
    var t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove("on"); }, ms || 2600);
  }

  // Mapa do Google sem chave de API: aceita "lat,lng", endereço ou nome do lugar.
  function mapaEmbed(local) {
    if (!local) return "";
    return "https://maps.google.com/maps?q=" + encodeURIComponent(local) + "&z=16&hl=pt-BR&output=embed";
  }
  function spotifyEmbed(url) {
    var m = String(url || "").match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(?:embed\/)?(playlist|album|track|artist)\/([A-Za-z0-9]+)/);
    return m ? "https://open.spotify.com/embed/" + m[1] + "/" + m[2] + "?utm_source=generator" : "";
  }
  // Google Forms precisa do parâmetro embedded=true para aparecer incorporado.
  function incorporarUrl(url) {
    if (!url) return "";
    if (/docs\.google\.com\/forms/.test(url) && !/embedded=true/.test(url)) url += (url.indexOf("?") >= 0 ? "&" : "?") + "embedded=true";
    return url;
  }

  window.Convite = {
    LARGURA: LARGURA, FONTES: FONTES, TODAS: TODAS,
    novoBloco: novoBloco, padrao: padrao, completar: completar,
    carregarFontes: carregarFontes, esc: esc, toast: toast,
    mapaEmbed: mapaEmbed, spotifyEmbed: spotifyEmbed, incorporarUrl: incorporarUrl,
    midia: midia, registrarFontes: registrarFontes,
  };
})();
