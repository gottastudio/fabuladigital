/* Convite: monta a página a partir de window.CONTEUDO (conteudo.js). */
(function () {
  var C = window.Convite;
  var PREVIA = /[?&]previa/.test(location.search);
  var $ = function (s) { return document.querySelector(s); };
  var palco = $("#palco");
  var site = null;
  var selecionado = null;
  var timerContagem = null;

  // ------------------------------------------------------------ Renderização
  function renderizar(dados) {
    site = C.completar(dados);
    var g = site.geral;
    document.title = g.tituloAba || document.title;
    var raiz = document.documentElement.style;
    raiz.setProperty("--max", (g.larguraMax || 480) + "px");
    raiz.setProperty("--cor-pagina", g.corPagina);
    raiz.setProperty("--cor-arte", g.corFundoArte);
    raiz.setProperty("--cor-musica", g.corMusica || "#222222");

    C.registrarFontes(site.fontes);
    C.carregarFontes(site.blocos.map(function (b) { return b.fonte; }).concat([site.abertura.fonteTitulo]));

    // Fundo em fatias (arquivos da pasta midia)
    var fatias = $("#fatias");
    fatias.innerHTML = "";
    var alturaArte = 0;
    var primeira = "";
    if (site.fundo.fatias.length) {
      site.fundo.fatias.forEach(function (f, i) {
        var img = document.createElement("img");
        img.src = C.midia(f.arquivo);
        img.alt = "";
        img.decoding = "async";
        if (i > 1) img.loading = "lazy";
        if (f.w && f.h) img.style.aspectRatio = f.w + " / " + f.h;
        fatias.appendChild(img);
        if (!primeira) primeira = img.src;
        alturaArte += f.w ? (f.h * C.LARGURA) / f.w : 0;
      });
    } else {
      alturaArte = site.fundo.alturaVazia || 9600;
      var v = document.createElement("div");
      v.className = "fatia-vazia";
      v.style.height = "calc(var(--u) * " + alturaArte + ")";
      fatias.appendChild(v);
    }
    $("#fundoDesktop").style.backgroundImage = g.fundoDesktop === "desfoque" && primeira ? 'url("' + primeira + '")' : "none";

    desenharRegua(alturaArte || 9600);

    // Blocos
    Array.prototype.forEach.call(palco.querySelectorAll(".bloco"), function (b) { b.remove(); });
    clearInterval(timerContagem);
    site.blocos.forEach(function (b) {
      if (!b.visivel && !PREVIA) return;
      var el = criarBloco(b);
      if (!el) return;
      if (!b.visivel) el.classList.add("oculto");
      if (b.id === selecionado) el.classList.add("sel");
      palco.appendChild(el);
    });
    animarAoRolar();
    configurarAbertura();
    configurarMusica();
  }

  function estiloTexto(b) {
    return [
      "font-family:'" + b.fonte + "',serif",
      "font-size:calc(var(--u) * " + b.tamanho + ")",
      "color:" + b.cor,
      "font-weight:" + (b.peso || 400),
      "letter-spacing:" + (b.espacamento || 0) * 0.05 + "em",
      "line-height:" + (b.entrelinha || 1.3),
      "text-align:" + (b.alinhamento || "center"),
      b.maiusculas ? "text-transform:uppercase" : "",
      b.italico ? "font-style:italic" : "",
    ].join(";");
  }

  function quadroIframe(src, b, extra) {
    return '<iframe src="' + C.esc(src) + '" style="width:100%;height:calc(var(--u) * ' + b.altura + ");border:0;border-radius:calc(var(--u) * " + (b.raio || 0) + ');display:block;background:#fff" loading="lazy" ' + (extra || "") + "></iframe>";
  }
  function aviso(txt) {
    return '<div style="border:1px dashed #888;padding:18px;text-align:center;font:13px system-ui;color:#555;background:rgba(255,255,255,.5)">' + txt + "</div>";
  }

  function criarBloco(b) {
    var el = document.createElement("div");
    el.className = "bloco" + (b.animar && !PREVIA ? " anim" : "");
    el.setAttribute("data-id", b.id);
    el.style.setProperty("--x", b.x == null ? C.LARGURA / 2 : b.x);
    el.style.setProperty("--y", b.y);
    el.style.setProperty("--larg", b.largura);

    if (b.tipo === "texto") {
      el.style.cssText += ";" + estiloTexto(b);
      el.textContent = b.texto;
    } else if (b.tipo === "botoes") {
      el.style.cssText += ";" + estiloTexto(Object.assign({}, b, { alinhamento: "center", entrelinha: 1 }));
      var box = document.createElement("div");
      box.className = "botoes";
      box.style.gap = "calc(var(--u) * " + b.espaco + ")";
      b.botoes.forEach(function (bt) {
        var a = document.createElement("a");
        a.textContent = bt.rotulo;
        a.href = bt.url || "#";
        if (bt.url) { a.target = "_blank"; a.rel = "noopener"; }
        a.style.height = "calc(var(--u) * " + b.altura + ")";
        a.style.borderRadius = "calc(var(--u) * " + b.raio + ")";
        a.style.border = "calc(var(--u) * 2) solid " + b.corBorda;
        a.style.background = b.corFundo;
        box.appendChild(a);
      });
      el.appendChild(box);
    } else if (b.tipo === "mapa") {
      var src = C.mapaEmbed(b.local);
      if (!src) { if (!PREVIA) return null; el.innerHTML = aviso("Informe o endereço ou as coordenadas do local no painel"); }
      else el.innerHTML = quadroIframe(src, b, 'referrerpolicy="no-referrer-when-downgrade" title="Mapa"');
    } else if (b.tipo === "incorporar") {
      var u = C.incorporarUrl(b.url);
      if (!u) { if (!PREVIA) return null; el.innerHTML = aviso("Cole o link da página a incorporar (ex.: Google Forms)"); }
      else el.innerHTML = quadroIframe(u, b, 'title="Conteúdo incorporado"');
    } else if (b.tipo === "spotify") {
      var emb = C.spotifyEmbed(b.url);
      if (!emb) { if (!PREVIA) return null; el.innerHTML = aviso("Cole o link da playlist do Spotify no painel"); }
      else el.innerHTML = quadroIframe(emb, Object.assign({ raio: 24 }, b), 'allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" title="Spotify"');
    } else if (b.tipo === "contagem") {
      el.style.cssText += ";" + estiloTexto(b);
      var cx = document.createElement("div");
      var centros = String(b.centros || "").split(/[,;\s]+/).map(Number).filter(function (v) { return v > 0; });
      var rot = ["dias", "horas", "min", "seg"];
      if (centros.length === 4) {
        // Colunas em posições exatas da arte (x de cada centro, em px da arte)
        cx.className = "contagem livre";
        var esquerda = (b.x == null ? C.LARGURA / 2 : b.x) - b.largura / 2;
        cx.innerHTML = centros.map(function (c, i) {
          return '<div style="left:calc(var(--u) * ' + (c - esquerda) + ')"><b>00</b>' + (b.rotulos ? '<small style="font-size:calc(var(--u) * ' + b.rotuloTamanho + ')">' + rot[i] + "</small>" : "") + "</div>";
        }).join("");
      } else {
        cx.className = "contagem";
        cx.innerHTML = rot.map(function (r) {
          return "<div><b>00</b>" + (b.rotulos ? '<small style="font-size:calc(var(--u) * ' + b.rotuloTamanho + ')">' + r + "</small>" : "") + "</div>";
        }).join("");
      }
      el.appendChild(cx);
      var alvo = new Date(site.geral.dataEvento).getTime();
      var tick = function () {
        var s = Math.max(0, Math.floor((alvo - Date.now()) / 1000));
        var v = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
        Array.prototype.forEach.call(cx.querySelectorAll("b"), function (n, i) { n.textContent = String(v[i]).padStart(2, "0"); });
      };
      tick();
      timerContagem = setInterval(tick, 1000);
    } else if (b.tipo === "area") {
      // Área clicável invisível sobre um botão desenhado na arte
      var a2 = document.createElement("a");
      a2.className = "area-link";
      a2.href = b.url || "#";
      if (b.url) { a2.target = "_blank"; a2.rel = "noopener"; }
      a2.setAttribute("aria-label", b.rotulo || "Abrir link");
      a2.style.height = "calc(var(--u) * " + b.altura + ")";
      a2.style.borderRadius = "calc(var(--u) * " + (b.raio || 0) + ")";
      el.appendChild(a2);
    }
    return el;
  }

  function animarAoRolar() {
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("vis"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    Array.prototype.forEach.call(palco.querySelectorAll(".bloco.anim"), function (b) { io.observe(b); });
  }

  // ------------------------------------------------------------ Abertura + música
  var audio = $("#audio");
  var btnMusica = $("#btnMusica");
  var musicaAtual = null;

  function configurarAbertura() {
    var ab = $("#abertura");
    var a = site.abertura;
    if (PREVIA || !a.ativa || ab.getAttribute("data-aberta")) { ab.classList.add("fechada"); return; }
    var auto = a.modo === "automatica";
    ab.classList.toggle("auto", auto);
    $("#abTitulo").textContent = a.titulo || "";
    $("#abTitulo").hidden = !a.titulo;
    $("#abTitulo").style.fontFamily = "'" + a.fonteTitulo + "', serif";
    $("#abSub").textContent = auto ? "" : a.subtitulo;
    $("#abSub").hidden = auto || !a.subtitulo;
    ab.style.setProperty("--ab-fundo", a.corFundo);
    ab.style.setProperty("--ab-texto", a.corTexto);
    var logo = $("#abLogo");
    if (a.imagem && (auto || a.imagemTipo === "logo")) { logo.src = C.midia(a.imagem); logo.hidden = false; ab.style.backgroundImage = "none"; }
    else {
      logo.hidden = true;
      ab.style.backgroundImage = a.imagem ? 'linear-gradient(rgba(0,0,0,.38), rgba(0,0,0,.38)), url("' + C.midia(a.imagem) + '")' : "none";
    }
    ab.classList.remove("fechada");
    document.body.style.overflow = "hidden";
    var abrir = function () {
      if (ab.getAttribute("data-aberta")) return;
      ab.setAttribute("data-aberta", "1");
      ab.classList.add("fechada");
      document.body.style.overflow = "";
      tocar();
    };
    ab.onclick = abrir;
    if (auto) setTimeout(abrir, Math.max(0.5, a.duracao || 1.8) * 1000);
  }

  function configurarMusica() {
    if (PREVIA || !site.musica.arquivo) { btnMusica.hidden = true; return; }
    if (musicaAtual !== site.musica.arquivo) {
      audio.src = C.midia(site.musica.arquivo);
      audio.volume = site.musica.volume == null ? 0.6 : site.musica.volume;
      audio.addEventListener("loadedmetadata", function () { audio.currentTime = site.musica.iniciarEm || 0; }, { once: true });
      musicaAtual = site.musica.arquivo;
    }
    btnMusica.hidden = false;
    btnMusica.onclick = function () { if (audio.paused) tocar(); else pausar(); };
    // Sem tela de abertura: o navegador só libera som depois de um toque.
    if (!site.abertura.ativa && audio.paused) {
      btnMusica.classList.add("dica");
      var primeiroToque = function () { tocar(); document.removeEventListener("pointerdown", primeiroToque); };
      document.addEventListener("pointerdown", primeiroToque);
    }
  }
  var esperandoToque = false;
  function tocar() {
    if (!site.musica.arquivo) return;
    var alvo = site.musica.volume == null ? 0.6 : site.musica.volume;
    audio.volume = 0;
    var p = audio.play();
    var ok = function () {
      btnMusica.classList.add("tocando");
      btnMusica.classList.remove("dica");
      // entrada suave do volume (~2 s)
      var t0 = Date.now();
      var f = setInterval(function () {
        var k = Math.min(1, (Date.now() - t0) / 2000);
        audio.volume = alvo * k;
        if (k >= 1) clearInterval(f);
      }, 50);
    };
    var falhou = function () {
      // O navegador bloqueou o som (sem toque ainda): toca no primeiro toque na tela.
      audio.volume = alvo;
      btnMusica.classList.add("dica");
      if (esperandoToque) return;
      esperandoToque = true;
      var primeiro = function () { esperandoToque = false; document.removeEventListener("pointerdown", primeiro); tocar(); };
      document.addEventListener("pointerdown", primeiro);
    };
    if (p && p.then) p.then(ok).catch(falhou); else ok();
  }
  // Pausa quando o convidado sai do app/aba e retoma ao voltar
  var pausadoPorSaida = false;
  document.addEventListener("visibilitychange", function () {
    if (!site || !site.musica.arquivo) return;
    if (document.hidden && !audio.paused) { audio.pause(); pausadoPorSaida = true; }
    else if (!document.hidden && pausadoPorSaida) { pausadoPorSaida = false; audio.play().catch(function () {}); }
  });
  function pausar() { audio.pause(); btnMusica.classList.remove("tocando"); }

  // ------------------------------------------------------------ Modo prévia (dentro do painel)
  function desenharRegua(alturaArte) {
    var h = "";
    for (var y = 0; y <= alturaArte; y += 100) {
      var forte = y % 500 === 0;
      h += '<i class="' + (forte ? "forte" : "") + '" style="top:calc(var(--u) * ' + y + ')">' + (forte ? "<span>" + y + "</span>" : "") + "</i>";
    }
    h += '<div class="margem" style="left:calc(var(--u) * 80)"></div><div class="margem" style="left:calc(var(--u) * 1000)"></div>';
    $("#regua").innerHTML = h;
  }

  if (PREVIA) {
    document.body.classList.add("previa");
    var etiqueta = $("#etiquetaY");
    window.addEventListener("message", function (e) {
      var m = e.data || {};
      if (m.tipo === "dados") renderizar(m.site);
      if (m.tipo === "regua") document.body.classList.toggle("com-regua", m.on);
      if (m.tipo === "rolarPara") window.scrollTo(0, (m.y * palco.clientWidth) / C.LARGURA - innerHeight * 0.3);
      if (m.tipo === "perguntarY") parent.postMessage({ tipo: "respostaY", y: ((scrollY + innerHeight * 0.4) * C.LARGURA) / palco.clientWidth }, "*");
      if (m.tipo === "selecionar") {
        selecionado = m.id;
        Array.prototype.forEach.call(palco.querySelectorAll(".bloco"), function (b) { b.classList.toggle("sel", b.getAttribute("data-id") === m.id); });
        var el = palco.querySelector('.bloco[data-id="' + m.id + '"]');
        if (el && m.rolar) el.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    });
    // Arrastar blocos para posicionar
    var arr = null;
    palco.addEventListener("pointerdown", function (e) {
      var el = e.target.closest(".bloco");
      if (!el) return;
      e.preventDefault();
      arr = {
        el: el, id: el.getAttribute("data-id"), x0: e.clientX, y0: e.clientY,
        bx: +el.style.getPropertyValue("--x"), by: +el.style.getPropertyValue("--y"),
        u: palco.clientWidth / C.LARGURA, moveu: false,
      };
      el.setPointerCapture(e.pointerId);
      selecionado = arr.id;
      Array.prototype.forEach.call(palco.querySelectorAll(".bloco"), function (b) { b.classList.toggle("sel", b === el); });
      parent.postMessage({ tipo: "selecionado", id: arr.id }, "*");
    });
    palco.addEventListener("pointermove", function (e) {
      if (!arr) return;
      var dx = (e.clientX - arr.x0) / arr.u, dy = (e.clientY - arr.y0) / arr.u;
      if (Math.abs(dx) + Math.abs(dy) > 2) arr.moveu = true;
      if (!arr.moveu) return;
      arr.el.classList.add("arrastando");
      arr.nx = e.shiftKey ? arr.bx : Math.round(arr.bx + dx); // Shift = só vertical
      arr.ny = Math.round(arr.by + dy);
      if (Math.abs(arr.nx - 540) < 8) arr.nx = 540; // ímã no centro
      arr.el.style.setProperty("--x", arr.nx);
      arr.el.style.setProperty("--y", arr.ny);
      etiqueta.style.display = "block";
      etiqueta.style.left = e.clientX + 14 + "px";
      etiqueta.style.top = e.clientY + 14 + "px";
      etiqueta.textContent = "y " + arr.ny + " · x " + arr.nx;
    });
    var soltar = function () {
      if (!arr) return;
      arr.el.classList.remove("arrastando");
      etiqueta.style.display = "none";
      if (arr.moveu) parent.postMessage({ tipo: "mover", id: arr.id, x: arr.nx, y: arr.ny }, "*");
      arr = null;
    };
    palco.addEventListener("pointerup", soltar);
    palco.addEventListener("pointercancel", soltar);
    parent.postMessage({ tipo: "pronto" }, "*");
  } else {
    renderizar(window.CONTEUDO);
  }
})();
