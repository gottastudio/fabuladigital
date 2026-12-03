/* Painel do convite — funciona abrindo admin.html direto do computador.
   Salva em conteudo.js (direto na pasta, se conectada; ou baixando o arquivo). */
(() => {
  const C = window.Convite;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const painel = $("#painel");
  const previa = $("#previa");
  const CHAVE_RASCUNHO = "convite-rascunho:" + location.pathname;

  let site = C.completar(window.CONTEUDO);
  let salvoJSON = JSON.stringify(site);
  let aba = "blocos";
  let selecionado = null;
  const abertos = new Set();
  let pasta = null; // FileSystemDirectoryHandle
  let arquivosMidia = []; // [{nome, tipo, w, h, tam}]

  // =============================================================== Rascunho (nada se perde ao fechar)
  try {
    const r = JSON.parse(localStorage.getItem(CHAVE_RASCUNHO) || "null");
    if (r && JSON.stringify(C.completar(r)) !== salvoJSON) {
      site = C.completar(r);
      faixa(`Continuando alterações que ainda não foram salvas no conteudo.js. <button class="bt mini" id="btDescartar">Descartar e voltar ao arquivo</button>`);
      $("#btDescartar").onclick = () => {
        if (!confirm("Descartar as alterações não salvas?")) return;
        localStorage.removeItem(CHAVE_RASCUNHO);
        location.reload();
      };
    }
  } catch (e) {}

  function faixa(html) { const f = $("#faixa"); f.innerHTML = html; f.hidden = !html; }

  // =============================================================== Estado / prévia
  const sujo = () => JSON.stringify(site) !== salvoJSON;
  function marcar() {
    const s = sujo();
    $("#status").textContent = s ? "Alterações não salvas" : "Tudo salvo";
    $("#status").classList.toggle("sujo", s);
    try { s ? localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(site)) : localStorage.removeItem(CHAVE_RASCUNHO); } catch (e) {}
    enviarPrevia();
  }
  let tPrevia;
  function enviarPrevia() {
    clearTimeout(tPrevia);
    tPrevia = setTimeout(() => previa.contentWindow && previa.contentWindow.postMessage({ tipo: "dados", site: JSON.parse(JSON.stringify(site)) }, "*"), 90);
  }
  const msgPrevia = (m) => previa.contentWindow && previa.contentWindow.postMessage(m, "*");

  window.addEventListener("message", (e) => {
    if (e.source !== previa.contentWindow) return;
    const m = e.data || {};
    if (m.tipo === "pronto") { enviarPrevia(); msgPrevia({ tipo: "regua", on: $("#chkRegua").checked }); if (selecionado) msgPrevia({ tipo: "selecionar", id: selecionado }); }
    if (m.tipo === "selecionado") selecionar(m.id, false);
    if (m.tipo === "respostaY" && esperandoY) { esperandoY(m.y); esperandoY = null; }
    if (m.tipo === "mover") {
      const b = site.blocos.find((x) => x.id === m.id);
      if (!b) return;
      b.x = m.x; b.y = m.y;
      $$(`[data-b="${m.id}"][data-k="x"]`).forEach((i) => (i.value = m.x));
      $$(`[data-b="${m.id}"][data-k="y"]`).forEach((i) => (i.value = m.y));
      const yp = $(`.bloco-c[data-id="${m.id}"] .ypos`);
      if (yp) yp.textContent = "y " + m.y;
      marcar();
    }
  });
  $("#chkRegua").onchange = (e) => msgPrevia({ tipo: "regua", on: e.target.checked });

  let esperandoY = null;
  const yVisivelNaPrevia = () => new Promise((ok) => { esperandoY = ok; msgPrevia({ tipo: "perguntarY" }); setTimeout(() => { if (esperandoY) { esperandoY(500); esperandoY = null; } }, 400); });

  function selecionar(id, rolarPrevia = true, abrir = true) {
    selecionado = id;
    msgPrevia({ tipo: "selecionar", id, rolar: rolarPrevia });
    if (aba !== "blocos") trocarAba("blocos");
    if (abrir) abertos.add(id);
    $$(".bloco-c").forEach((c) => {
      c.classList.toggle("sel", c.dataset.id === id);
      if (abrir && c.dataset.id === id) c.classList.add("aberto");
    });
    const card = $(`.bloco-c[data-id="${id}"]`);
    if (card) card.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  // =============================================================== Salvar
  function gerarArquivo() {
    return "// Conteúdo do convite. Este arquivo é gerado pelo painel (admin.html) — não precisa editar à mão.\n" +
      "// Salvo em " + new Date().toLocaleString("pt-BR") + "\n" +
      "window.CONTEUDO = " + JSON.stringify(site, null, 2) + ";\n";
  }
  async function salvar() {
    const texto = gerarArquivo();
    if (pasta) {
      try {
        if ((await pasta.requestPermission({ mode: "readwrite" })) !== "granted") throw new Error("sem permissão");
        const arq = await pasta.getFileHandle("conteudo.js", { create: true });
        const w = await arq.createWritable();
        await w.write(texto);
        await w.close();
        salvoJSON = JSON.stringify(site);
        marcar();
        faixa("");
        C.toast("Salvo no conteudo.js ✓");
        return;
      } catch (e) {
        console.error(e);
        C.toast("Não consegui gravar na pasta — vou baixar o arquivo.");
      }
    }
    baixar(new Blob([texto], { type: "text/javascript" }), "conteudo.js");
    salvoJSON = JSON.stringify(site);
    marcar();
    faixa("");
    C.toast("Baixado! Substitua o conteudo.js da pasta do site por este arquivo.", 5000);
  }
  $("#btSalvar").onclick = salvar;
  addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); salvar(); } });
  addEventListener("beforeunload", (e) => { if (sujo()) { e.preventDefault(); e.returnValue = ""; } });

  // =============================================================== Pasta do site (Chrome/Edge no computador)
  const temPasta = "showDirectoryPicker" in window;
  if (!temPasta) $("#btPasta").hidden = true;

  // Guarda a pasta escolhida para não precisar procurar de novo (só pede um clique de permissão).
  const idb = (modo, fn) => new Promise((ok, erro) => {
    const r = indexedDB.open("convite-painel", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => { const t = r.result.transaction("kv", modo); const q = fn(t.objectStore("kv")); t.oncomplete = () => ok(q && q.result); t.onerror = () => erro(t.error); };
    r.onerror = () => erro(r.error);
  });
  if (temPasta) {
    idb("readonly", (s) => s.get("pasta")).then((h) => {
      if (!h) return;
      pasta = h;
      atualizarBotaoPasta(false);
    }).catch(() => {});
  }
  function atualizarBotaoPasta(ativa) {
    const b = $("#btPasta");
    b.textContent = ativa ? "📁 " + pasta.name : pasta ? "Reconectar pasta" : "Conectar pasta";
    b.classList.toggle("ok", !!ativa);
  }
  $("#btPasta").onclick = async () => {
    try {
      if (pasta && (await pasta.requestPermission({ mode: "readwrite" })) === "granted") {
        // já conhecida: só renovou a permissão
      } else {
        pasta = await window.showDirectoryPicker({ id: "convite", mode: "readwrite" });
        await idb("readwrite", (s) => s.put(pasta, "pasta"));
      }
      try { await pasta.getFileHandle("index.html"); }
      catch { C.toast("Essa pasta não tem o index.html. Escolha a pasta do site (a que tem admin.html e index.html).", 5000); pasta = null; atualizarBotaoPasta(false); return; }
      atualizarBotaoPasta(true);
      await lerMidia();
      C.toast("Pasta conectada — o Salvar agora grava direto no conteudo.js");
      if (aba === "arte" || aba === "abertura") renderAba();
    } catch (e) { if (e.name !== "AbortError") console.error(e); }
  };

  async function lerMidia() {
    arquivosMidia = [];
    if (!pasta) return;
    let dir;
    try { dir = await pasta.getDirectoryHandle("midia", { create: true }); } catch { return; }
    for await (const [nome, h] of dir.entries()) {
      if (h.kind !== "file") continue;
      const tipo = /\.(jpe?g|png|webp|gif|avif)$/i.test(nome) ? "imagem" : /\.(mp3|m4a|aac|ogg|wav)$/i.test(nome) ? "audio" : null;
      if (!tipo) continue;
      const f = await h.getFile();
      const item = { nome, tipo, tam: f.size };
      if (tipo === "imagem") Object.assign(item, await dimensoes(f).catch(() => ({})));
      arquivosMidia.push(item);
    }
    arquivosMidia.sort((a, b) => a.nome.localeCompare(b.nome, "pt", { numeric: true }));
  }
  function dimensoes(arquivo) {
    return new Promise((ok, erro) => {
      const i = new Image();
      i.onload = () => { ok({ w: i.naturalWidth, h: i.naturalHeight }); URL.revokeObjectURL(i.src); };
      i.onerror = erro;
      i.src = URL.createObjectURL(arquivo);
    });
  }

  // =============================================================== Abas
  $("#abas").onclick = (e) => {
    const b = e.target.closest("button[data-aba]");
    if (!b) return;
    if (b.dataset.aba === "previa") {
      document.body.classList.toggle("ver-previa");
      b.classList.toggle("on", document.body.classList.contains("ver-previa"));
      return;
    }
    document.body.classList.remove("ver-previa");
    trocarAba(b.dataset.aba);
  };
  function trocarAba(n) {
    aba = n;
    $$("#abas button").forEach((b) => b.classList.toggle("on", b.dataset.aba === n));
    renderAba();
  }
  const telas = {};
  const depois = {};
  function renderAba() {
    painel.innerHTML = `<div class="secao">${telas[aba]()}</div>`;
    if (depois[aba]) depois[aba]();
  }

  // =============================================================== Campos genéricos
  // data-k = campo; data-b = id do bloco; data-bi = índice do botão; data-t = num|bool|txt
  const opt = (o, v) => {
    const [val, rot] = Array.isArray(o) ? o : [o, o];
    return `<option value="${C.esc(val)}" ${String(val) === String(v) ? "selected" : ""}>${C.esc(rot)}</option>`;
  };
  function campo(rot, k, valor, { t = "txt", tipo = "text", b, bi, largo, opcoes, attrs = "", passo } = {}) {
    const d = `data-k="${k}" data-t="${t}"${b ? ` data-b="${b}"` : ""}${bi != null ? ` data-bi="${bi}"` : ""}`;
    let input;
    if (tipo === "textarea") input = `<textarea ${d} ${attrs}>${C.esc(valor)}</textarea>`;
    else if (tipo === "select") input = `<select ${d}>${opcoes.map((o) => (o.grupo ? `<optgroup label="${o.grupo}">${o.itens.map((i) => opt(i, valor)).join("")}</optgroup>` : opt(o, valor))).join("")}</select>`;
    else if (tipo === "cor") input = `<div class="cor"><input type="color" ${d} value="${/^#[0-9a-f]{6}$/i.test(valor) ? valor : "#ffffff"}"><input type="text" ${d} value="${C.esc(valor)}"></div>`;
    else if (tipo === "check") return `<label class="chk"><input type="checkbox" ${d} ${valor ? "checked" : ""}> ${rot}</label>`;
    else input = `<input type="${tipo}" ${d} value="${C.esc(valor)}" ${passo ? `step="${passo}"` : ""} ${attrs}>`;
    return `<label class="campo ${largo ? "largo" : ""}">${rot}${input}</label>`;
  }
  const opcoesFonte = () => {
    const proprias = (site.fontes || []).filter((f) => f.nome).map((f) => f.nome);
    return (proprias.length ? [{ grupo: "Fontes próprias (pasta midia)", itens: proprias }] : [])
      .concat([{ grupo: "Serifadas", itens: C.FONTES.serifa }, { grupo: "Manuscritas", itens: C.FONTES.script }, { grupo: "Sem serifa", itens: C.FONTES.sans }]);
  };

  function alvo(el) {
    if (el.dataset.b) {
      const b = site.blocos.find((x) => x.id === el.dataset.b);
      return el.dataset.bi != null ? b.botoes[+el.dataset.bi] : b;
    }
    return site;
  }
  function setCaminho(obj, caminho, v) {
    const p = caminho.split(".");
    const ult = p.pop();
    p.reduce((o, k) => (o[k] = o[k] || {}), obj)[ult] = v;
  }
  function aoEditar(e) {
    const el = e.target.closest("[data-k]");
    if (!el) return;
    let v = el.type === "checkbox" ? el.checked : el.value;
    if (el.dataset.t === "num") v = v === "" ? 0 : Number(v);
    setCaminho(alvo(el), el.dataset.k, v);
    if (el.closest(".cor")) $$("input", el.closest(".cor")).forEach((i) => { if (i !== el) i.value = v; });
    if (el.dataset.b) atualizarCabecalho(el.dataset.b);
    marcar();
  }
  painel.addEventListener("input", aoEditar);
  painel.addEventListener("change", (e) => { if (e.target.type === "checkbox" || e.target.tagName === "SELECT") aoEditar(e); });

  // =============================================================== Aba: textos & botões
  const NOMES = { texto: "Texto", botoes: "Botões", area: "Área clicável", mapa: "Mapa", incorporar: "Incorporar página", contagem: "Contagem", spotify: "Spotify" };
  function resumo(b) {
    if (b.tipo === "texto") return C.esc(b.texto.replace(/\n/g, " / ")) || "<i>vazio</i>";
    if (b.tipo === "botoes") return C.esc(b.botoes.map((x) => x.rotulo).join(" · "));
    if (b.tipo === "mapa") return b.local ? "Mapa: " + C.esc(b.local) : "<i>sem local</i>";
    if (b.tipo === "incorporar") return b.url ? C.esc(b.url) : "<i>sem link</i>";
    if (b.tipo === "contagem") return "Contagem regressiva";
    if (b.tipo === "area") return (b.rotulo ? C.esc(b.rotulo) + " → " : "") + (b.url ? C.esc(b.url) : "<i>sem link</i>");
    if (b.tipo === "spotify") return b.url ? "Playlist do Spotify" : "<i>sem link</i>";
  }
  function atualizarCabecalho(id) {
    const b = site.blocos.find((x) => x.id === id);
    const c = $(`.bloco-c[data-id="${id}"]`);
    if (!b || !c) return;
    $(".resumo", c).innerHTML = resumo(b);
    $(".ypos", c).textContent = "y " + b.y;
    $(".olho", c).textContent = b.visivel ? "👁" : "🚫";
    c.classList.toggle("oculto", !b.visivel);
  }

  telas.blocos = () => `
    <h2>Textos & botões</h2>
    <p class="ajuda">Tudo é posicionado em <b>px da arte</b> (largura ${C.LARGURA}) — as mesmas medidas do seu arquivo de design. Arraste direto na prévia ou digite o Y. Ligue a régua para conferir o alinhamento.</p>
    <div class="add-blocos">${Object.keys(NOMES).map((t) => `<button class="bt mini" data-acao="add" data-tipo="${t}">+ ${NOMES[t]}</button>`).join("")}</div>
    ${[...site.blocos].sort((a, b) => a.y - b.y).map(cartao).join("")}`;

  function cartao(b) {
    const id = b.id;
    const c = (rot, k, o = {}) => campo(rot, k, b[k], { ...o, b: id });
    const pos = `
      <div class="sub-tit">Posição</div>
      <div class="grade-campos">
        ${c("Y (topo)", "y", { t: "num", tipo: "number" })}
        ${c("X (centro)", "x", { t: "num", tipo: "number" })}
        ${c("Largura", "largura", { t: "num", tipo: "number" })}
      </div>
      <div class="acoes-b">${c("Visível", "visivel", { t: "bool", tipo: "check" })}${c("Animar ao rolar", "animar", { t: "bool", tipo: "check" })}</div>`;
    const tipografia = (extra = "") => `
      <div class="sub-tit">Tipografia</div>
      <div class="grade-campos">
        ${c("Fonte", "fonte", { tipo: "select", opcoes: opcoesFonte() })}
        ${c("Tamanho (px)", "tamanho", { t: "num", tipo: "number" })}
        ${c("Cor", "cor", { tipo: "cor" })}
        ${c("Peso", "peso", { t: "num", tipo: "select", opcoes: [[300, "Leve"], [400, "Normal"], [500, "Médio"], [600, "Seminegrito"]] })}
        ${c("Espaço entre letras", "espacamento", { t: "num", tipo: "number", passo: "0.5" })}
        ${extra}
      </div>`;
    const quadro = `${c("Altura (px)", "altura", { t: "num", tipo: "number" })}${c("Arredondamento", "raio", { t: "num", tipo: "number" })}`;
    let corpo = "";
    if (b.tipo === "texto") {
      corpo = `
        <div class="grade-campos" style="margin-top:12px">${c("Texto (Enter = nova linha)", "texto", { tipo: "textarea", largo: true })}</div>
        ${tipografia(`${c("Entrelinha", "entrelinha", { t: "num", tipo: "number", passo: "0.05" })}${c("Alinhamento", "alinhamento", { tipo: "select", opcoes: [["center", "Centro"], ["left", "Esquerda"], ["right", "Direita"]] })}`)}
        <div class="acoes-b">${c("MAIÚSCULAS", "maiusculas", { t: "bool", tipo: "check" })}${c("Itálico", "italico", { t: "bool", tipo: "check" })}</div>
        ${pos}`;
    } else if (b.tipo === "botoes") {
      corpo = `
        <div class="sub-tit">Botões (abrem em nova aba)</div>
        <div class="lista-bt">
          ${b.botoes.map((bt, i) => `
            <div class="linha linha2">
              ${campo("", "rotulo", bt.rotulo, { b: id, bi: i, attrs: 'placeholder="Texto do botão"' })}
              ${campo("", "url", bt.url, { b: id, bi: i, attrs: 'placeholder="https://…"' })}
              <div style="display:flex;gap:4px">
                <button class="bt mini" data-acao="bt-sobe" data-b="${id}" data-i="${i}" title="Subir">↑</button>
                <button class="bt mini perigo" data-acao="bt-del" data-b="${id}" data-i="${i}" title="Remover">×</button>
              </div>
            </div>`).join("")}
        </div>
        <button class="bt mini" style="margin-top:8px" data-acao="bt-add" data-b="${id}">+ botão</button>
        ${tipografia(`
          ${c("Cor da borda", "corBorda", { tipo: "cor" })}
          ${c("Fundo (ou transparent)", "corFundo", { tipo: "cor" })}
          ${c("Altura", "altura", { t: "num", tipo: "number" })}
          ${c("Arredondamento", "raio", { t: "num", tipo: "number" })}
          ${c("Espaço entre botões", "espaco", { t: "num", tipo: "number" })}`)}
        <div class="acoes-b">${c("MAIÚSCULAS", "maiusculas", { t: "bool", tipo: "check" })}</div>
        ${pos}`;
    } else if (b.tipo === "mapa") {
      corpo = `
        <div class="grade-campos" style="margin-top:12px">
          ${c("Local: endereço, nome do lugar ou coordenadas (lat,lng)", "local", { largo: true, attrs: 'placeholder="Ex.: Ballroom Casa de Festas, Nova Iguaçu"' })}
          ${quadro}
        </div>
        <p class="ajuda" style="margin-top:8px">Links curtos (maps.app.goo.gl) não funcionam aqui — abra o link, copie o endereço ou as coordenadas. Mantenha também um botão “Como chegar” com o link, que abre o app de mapas no celular.</p>
        ${pos}`;
    } else if (b.tipo === "incorporar") {
      corpo = `
        <div class="grade-campos" style="margin-top:12px">
          ${c("Link da página (ex.: Google Forms)", "url", { largo: true, attrs: 'placeholder="https://docs.google.com/forms/…"' })}
          ${quadro}
        </div>
        <p class="ajuda" style="margin-top:8px">Muitos sites (listas de presentes, lojas, bit.ly) bloqueiam aparecer dentro de outra página — se a prévia ficar em branco ou com erro, use um botão. Google Forms funciona: o painel adiciona o “embedded=true” sozinho.</p>
        ${pos}`;
    } else if (b.tipo === "contagem") {
      corpo = `<p class="ajuda" style="margin-top:12px">Conta até a data do evento (aba Geral). Para alinhar com rótulos desenhados na arte, desligue os rótulos e informe o centro (x) de cada número.</p>
        ${tipografia(c("Tamanho dos rótulos", "rotuloTamanho", { t: "num", tipo: "number" }))}
        <div class="grade-campos" style="margin-top:12px">${c("Centros das 4 colunas (x, separados por vírgula — opcional)", "centros", { largo: true, attrs: 'placeholder="279, 454, 633, 793"' })}</div>
        <div class="acoes-b">${c("Mostrar rótulos (dias, horas…)", "rotulos", { t: "bool", tipo: "check" })}</div>
        ${pos}`;
    } else if (b.tipo === "area") {
      corpo = `
        <p class="ajuda" style="margin-top:12px">Área invisível e clicável por cima de um botão desenhado na arte. Na prévia ela aparece tracejada em azul — ajuste até cobrir o botão.</p>
        <div class="grade-campos">
          ${c("Link", "url", { largo: true, attrs: 'placeholder="https://…"' })}
          ${c("Nome (para leitores de tela)", "rotulo", { attrs: 'placeholder="Lista de presentes"' })}
          ${c("Altura", "altura", { t: "num", tipo: "number" })}
          ${c("Arredondamento", "raio", { t: "num", tipo: "number" })}
        </div>
        ${pos}`;
    } else if (b.tipo === "spotify") {
      corpo = `
        <div class="grade-campos" style="margin-top:12px">
          ${c("Link da playlist/álbum/música do Spotify", "url", { largo: true, attrs: 'placeholder="https://open.spotify.com/playlist/…"' })}
          ${c("Altura (152 compacto · 352 grande)", "altura", { t: "num", tipo: "number" })}
        </div>
        <p class="ajuda" style="margin-top:8px">Quem não está logado no Spotify ouve prévias de 30 s. Para música de fundo, use um MP3 na aba Arte & música.</p>
        ${pos}`;
    }
    return `
      <div class="bloco-c ${abertos.has(id) ? "aberto" : ""} ${selecionado === id ? "sel" : ""} ${b.visivel ? "" : "oculto"}" data-id="${id}">
        <div class="cab" data-acao="abrir" data-b="${id}">
          <span class="tipo">${NOMES[b.tipo]}</span>
          <span class="resumo">${resumo(b)}</span>
          <span class="ypos">y ${b.y}</span>
          <button class="olho" data-acao="olho" data-b="${id}" title="Mostrar/ocultar">${b.visivel ? "👁" : "🚫"}</button>
        </div>
        <div class="corpo-b">
          ${corpo}
          <div class="acoes-b" style="border-top:1px solid var(--linha);padding-top:12px">
            <button class="bt mini" data-acao="centro" data-b="${id}">Centralizar (x 540)</button>
            <button class="bt mini" data-acao="dup" data-b="${id}">Duplicar</button>
            <button class="bt mini perigo" data-acao="del" data-b="${id}">Excluir</button>
          </div>
        </div>
      </div>`;
  }

  const acoes = {
    abrir: (a, b, id) => {
      const c = a.closest(".bloco-c");
      c.classList.toggle("aberto");
      c.classList.contains("aberto") ? abertos.add(id) : abertos.delete(id);
      selecionar(id, true, false);
    },
    olho: (a, b, id) => {
      b.visivel = !b.visivel;
      atualizarCabecalho(id);
      const chk = $(`[data-b="${id}"][data-k="visivel"]`);
      if (chk) chk.checked = b.visivel;
      marcar();
    },
    add: async (a) => {
      const y = Math.round(await yVisivelNaPrevia());
      const nb = C.novoBloco(a.dataset.tipo, { y });
      site.blocos.push(nb);
      abertos.add(nb.id);
      renderAba(); marcar(); selecionar(nb.id);
    },
    dup: (a, b) => {
      const nb = Object.assign(JSON.parse(JSON.stringify(b)), { id: C.novoBloco("texto").id, y: b.y + 80 });
      site.blocos.push(nb); abertos.add(nb.id); renderAba(); marcar(); selecionar(nb.id);
    },
    del: (a, b) => { if (!confirm("Excluir este bloco?")) return; site.blocos = site.blocos.filter((x) => x !== b); renderAba(); marcar(); },
    centro: (a, b, id) => { b.x = 540; $$(`[data-b="${id}"][data-k="x"]`).forEach((i) => (i.value = 540)); marcar(); },
    "bt-add": (a, b) => { b.botoes.push({ rotulo: "Novo botão", url: "" }); renderAba(); marcar(); },
    "bt-del": (a, b) => { b.botoes.splice(+a.dataset.i, 1); renderAba(); marcar(); },
    "bt-sobe": (a, b) => { const i = +a.dataset.i; if (i > 0) [b.botoes[i - 1], b.botoes[i]] = [b.botoes[i], b.botoes[i - 1]]; renderAba(); marcar(); },
  };
  painel.addEventListener("click", (e) => {
    const a = e.target.closest("[data-acao]");
    if (!a || !acoes[a.dataset.acao]) return;
    const id = a.dataset.b;
    const b = id && site.blocos.find((x) => x.id === id);
    acoes[a.dataset.acao](a, b, id, e);
  });

  // =============================================================== Aba: arte & música
  telas.arte = () => {
    const f = site.fundo.fatias;
    const alturaTotal = f.reduce((s, x) => s + (x.w ? (x.h * C.LARGURA) / x.w : 0), 0);
    const larguras = [...new Set(f.map((x) => x.w).filter(Boolean))];
    const alertas = [];
    if (larguras.length > 1) alertas.push(`As fatias têm larguras diferentes (${larguras.join(", ")} px). Exporte todas com a mesma largura para não aparecer emenda.`);
    if (f.some((x) => x.w && x.w < C.LARGURA)) alertas.push(`Há fatias com menos de ${C.LARGURA} px de largura — podem ficar sem nitidez.`);
    if (f.some((x) => x.tam > 1.2e6)) alertas.push("Há fatias acima de 1,2 MB. Exporte em JPG/WebP qualidade ~80 para o convite abrir rápido no 4G.");
    const naPasta = arquivosMidia.filter((m) => m.tipo === "imagem");
    const audios = arquivosMidia.filter((m) => m.tipo === "audio");
    return `
      <h2>Arte & música</h2>
      <p class="ajuda">Coloque os arquivos na pasta <b>midia</b> do site e escolha aqui quais usar. Nada é enviado para a internet — o painel só anota os nomes.</p>
      <div class="cartao">
        <h3>Especificações da arte</h3>
        <table class="spec">
          <tr><td>Largura</td><td><b>${C.LARGURA} px</b> (todas as fatias iguais)</td></tr>
          <tr><td>Altura total</td><td>Livre — ${site.modelo === "save-the-date" ? "save the date ≈ <b>5.760 px</b> (3 telas)" : "convite completo ≈ <b>9.600 px</b> (5 telas)"}. Cada 1.920 px ≈ uma tela de celular.</td></tr>
          <tr><td>Fatias</td><td>Corte a cada <b>1.920 px</b>, nomes <code>fundo-01.jpg, fundo-02.jpg…</code></td></tr>
          <tr><td>Formato</td><td>JPG ou WebP, sRGB, qualidade 75–85, até ~600 KB cada.</td></tr>
          <tr><td>Margem</td><td>80 px livres nas laterais. Use o gabarito da pasta <code>gabarito</code>.</td></tr>
        </table>
      </div>
      <div class="cartao">
        <h3>Fatias do fundo (${f.length}) · altura total ${Math.round(alturaTotal)} px</h3>
        ${pasta && naPasta.length ? `
          <p class="ajuda">Imagens na pasta midia — marque as que formam o fundo (ficam na ordem do nome):</p>
          <div class="fatias-lista">${naPasta.map((m) => `
            <label class="fatia chk"><input type="checkbox" data-acao="fat-marcar" data-nome="${C.esc(m.nome)}" ${f.some((x) => x.arquivo === m.nome) ? "checked" : ""}>
              <span class="info">${C.esc(m.nome)}<small>${m.w}×${m.h}px · ${(m.tam / 1024).toFixed(0)} KB</small></span></label>`).join("")}
          </div>
          <div class="acoes-b"><button class="bt mini" data-acao="fat-todas">Usar todas que começam com “fundo”</button><button class="bt mini" data-acao="fat-reler">Atualizar lista</button></div>`
        : `
          <label class="soltar"><input type="file" accept="image/*" multiple hidden id="inFatias">
            <b>Escolher fatias</b><br>selecione as imagens <u>de dentro da pasta midia</u> (o painel só lê o nome e o tamanho)
          </label>
          ${temPasta ? '<p class="ajuda" style="margin-top:10px">Dica: clique em <b>Conectar pasta</b> no topo e o painel lista a pasta midia sozinho.</p>' : ""}
          ${f.length ? `<div class="fatias-lista" style="margin-top:12px">${f.map((x, i) => `
            <div class="fatia"><span class="info">${C.esc(x.arquivo)}<small>${x.w || "?"}×${x.h || "?"}px</small></span>
              <button class="bt mini perigo" data-acao="fat-del" data-i="${i}">Remover</button></div>`).join("")}</div>` : ""}`}
        ${alertas.map((t) => `<div class="alerta">${t}</div>`).join("")}
      </div>
      <div class="cartao">
        <h3>Música de fundo</h3>
        <p class="ajuda">MP3 na pasta midia (128 kbps, até ~8 MB). Toca inteira e em loop; começa quando o convidado toca em “abrir o convite”.</p>
        <div class="grade-campos">
          ${pasta && audios.length
            ? campo("Arquivo", "musica.arquivo", site.musica.arquivo, { tipo: "select", opcoes: [["", "— sem música —"]].concat(audios.map((m) => [m.nome, m.nome])) })
            : campo("Nome do arquivo na pasta midia", "musica.arquivo", site.musica.arquivo, { attrs: 'placeholder="musica.mp3"' })}
          ${campo("Volume (0 a 1)", "musica.volume", site.musica.volume, { t: "num", tipo: "number", passo: "0.1", attrs: 'min="0" max="1"' })}
          ${campo("Começar no segundo", "musica.iniciarEm", site.musica.iniciarEm, { t: "num", tipo: "number" })}
          ${campo("Cor do botão de música", "geral.corMusica", site.geral.corMusica || "#222222", { tipo: "cor" })}
        </div>
        ${site.musica.arquivo ? `<audio controls src="${C.esc(C.midia(site.musica.arquivo))}" style="width:100%;margin-top:12px"></audio>` : ""}
      </div>
      <div class="cartao">
        <h3>Enquanto não há arte</h3>
        <div class="grade-campos">
          ${campo("Altura do fundo provisório (px)", "fundo.alturaVazia", site.fundo.alturaVazia, { t: "num", tipo: "number" })}
          ${campo("Cor de fundo da arte", "geral.corFundoArte", site.geral.corFundoArte, { tipo: "cor" })}
        </div>
      </div>`;
  };
  depois.arte = () => {
    const inp = $("#inFatias");
    if (inp) inp.onchange = async (e) => {
      const arqs = [...e.target.files].sort((a, b) => a.name.localeCompare(b.name, "pt", { numeric: true }));
      for (const a of arqs) {
        if (site.fundo.fatias.some((x) => x.arquivo === a.name)) continue;
        const d = await dimensoes(a).catch(() => ({}));
        site.fundo.fatias.push({ arquivo: a.name, w: d.w, h: d.h, tam: a.size });
      }
      ordenarFatias(); renderAba(); marcar();
    };
    // trocar a música pelo select re-renderiza o player
    const sel = $('[data-k="musica.arquivo"]');
    if (sel && sel.tagName === "SELECT") sel.addEventListener("change", () => setTimeout(renderAba));
  };
  function ordenarFatias() { site.fundo.fatias.sort((a, b) => a.arquivo.localeCompare(b.arquivo, "pt", { numeric: true })); }
  Object.assign(acoes, {
    "fat-marcar": (a) => {
      const m = arquivosMidia.find((x) => x.nome === a.dataset.nome);
      site.fundo.fatias = site.fundo.fatias.filter((x) => x.arquivo !== m.nome);
      if (a.checked) site.fundo.fatias.push({ arquivo: m.nome, w: m.w, h: m.h, tam: m.tam });
      ordenarFatias(); marcar(); setTimeout(renderAba);
    },
    "fat-todas": () => {
      site.fundo.fatias = arquivosMidia.filter((m) => m.tipo === "imagem" && /^fundo/i.test(m.nome)).map((m) => ({ arquivo: m.nome, w: m.w, h: m.h, tam: m.tam }));
      ordenarFatias(); renderAba(); marcar();
    },
    "fat-reler": async () => { await lerMidia(); renderAba(); },
    "fat-del": (a) => { site.fundo.fatias.splice(+a.dataset.i, 1); renderAba(); marcar(); },
  });

  // =============================================================== Aba: abertura
  telas.abertura = () => {
    const a = site.abertura;
    const c = (rot, k, o) => campo(rot, "abertura." + k, a[k], o);
    const imgs = arquivosMidia.filter((m) => m.tipo === "imagem");
    return `
      <h2>Tela de abertura</h2>
      <p class="ajuda">Os celulares só deixam tocar som depois de um toque. A tela “toque para abrir o convite” resolve isso: o toque abre o convite e já inicia a música. Ela não aparece na prévia — use “Ver site”.</p>
      <div class="cartao">
        <div class="acoes-b" style="margin:0 0 12px">${c("Mostrar tela de abertura", "ativa", { t: "bool", tipo: "check" })}</div>
        <div class="grade-campos">
          ${c("Tipo", "modo", { tipo: "select", opcoes: [["toque", "Toque para abrir (libera a música)"], ["automatica", "Automática: logo aparece e some sozinho"]] })}
          ${c("Duração da automática (s)", "duracao", { t: "num", tipo: "number", passo: "0.1" })}
          ${c("Como usar a imagem (no modo toque)", "imagemTipo", { tipo: "select", opcoes: [["fundo", "Foto de fundo"], ["logo", "Logo centralizado"]] })}
          ${c("Título (ex.: nomes — pode ficar vazio)", "titulo", { largo: true })}
          ${c("Fonte do título", "fonteTitulo", { tipo: "select", opcoes: opcoesFonte() })}
          ${c("Frase", "subtitulo")}
          ${c("Cor de fundo", "corFundo", { tipo: "cor" })}
          ${c("Cor do texto", "corTexto", { tipo: "cor" })}
          ${pasta && imgs.length
            ? c("Imagem (automática: logo PNG · toque: foto de fundo 1080×1920)", "imagem", { tipo: "select", opcoes: [["", "— sem foto —"]].concat(imgs.map((m) => [m.nome, m.nome])), largo: true })
            : c("Imagem — nome do arquivo na pasta midia (automática: logo PNG · toque: foto de fundo)", "imagem", { largo: true, attrs: 'placeholder="monograma.png"' })}
        </div>
      </div>`;
  };

  // =============================================================== Aba: QR code
  telas.qr = () => `
    <h2>QR code</h2>
    <p class="ajuda">Para cartões de mesa, convite impresso ou telão. Funciona com qualquer link: o do convite publicado, a lista de presentes, um álbum compartilhado de fotos…</p>
    <div class="cartao">
      <div class="grade-campos">
        ${campo("Endereço do convite publicado", "geral.urlPublicada", site.geral.urlPublicada || "", { largo: true, attrs: 'placeholder="https://…" id="qrUrl"' })}
        <label class="campo">Cor do código<div class="cor"><input type="color" id="qrEscura" value="#1f1f1f"></div></label>
        <label class="campo">Cor do fundo<div class="cor"><input type="color" id="qrClara" value="#ffffff"></div></label>
        <label class="chk"><input type="checkbox" id="qrTransp"> Fundo transparente</label>
      </div>
    </div>
    <div class="cartao qr-c">
      <canvas id="qrCanvas"></canvas>
      <code id="qrTexto"></code>
      <div class="acoes-b" style="justify-content:center">
        <button class="bt mini" data-acao="qr-png">Baixar PNG (1200 px)</button>
      </div>
    </div>`;
  function desenharQR(canvas, url, px, margem) {
    const qr = qrcode(0, "M");
    qr.addData(url || " ");
    qr.make();
    const n = qr.getModuleCount() + margem * 2;
    const tam = Math.floor(px / n) * n || n;
    canvas.width = canvas.height = tam;
    const k = tam / n;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, tam, tam);
    if (!$("#qrTransp").checked) { ctx.fillStyle = $("#qrClara").value; ctx.fillRect(0, 0, tam, tam); }
    ctx.fillStyle = $("#qrEscura").value;
    for (let r = 0; r < qr.getModuleCount(); r++)
      for (let c = 0; c < qr.getModuleCount(); c++) if (qr.isDark(r, c)) ctx.fillRect((c + margem) * k, (r + margem) * k, k, k);
  }
  depois.qr = () => {
    const red = () => {
      const url = $("#qrUrl").value.trim();
      $("#qrTexto").textContent = url || "Cole o link acima";
      desenharQR($("#qrCanvas"), url, 360, 2);
    };
    red();
    ["#qrUrl", "#qrEscura", "#qrClara", "#qrTransp"].forEach((s) => $(s).addEventListener("input", red));
  };
  acoes["qr-png"] = () => {
    const url = $("#qrUrl").value.trim();
    if (!url) return C.toast("Cole o link primeiro");
    const c = document.createElement("canvas");
    desenharQR(c, url, 1200, 3);
    c.toBlob((b) => baixar(b, "qr-code.png"));
  };

  // =============================================================== Aba: geral
  telas.geral = () => {
    const g = site.geral;
    const c = (rot, k, o) => campo(rot, "geral." + k, g[k], o);
    return `
      <h2>Geral</h2>
      <div class="cartao">
        <h3>Evento</h3>
        <div class="grade-campos">
          ${c("Título da aba do navegador", "tituloAba", { largo: true })}
          ${c("Data e hora (usada na contagem regressiva)", "dataEvento", { tipo: "datetime-local" })}
        </div>
        <p class="ajuda" style="margin-top:10px">O título, texto e imagem que aparecem ao mandar o link no WhatsApp ficam no topo do <code>index.html</code> (os robôs de prévia não leem o painel).</p>
      </div>
      <div class="cartao">
        <h3>Aparência no computador</h3>
        <div class="grade-campos">
          ${c("Largura do convite (px)", "larguraMax", { t: "num", tipo: "number" })}
          ${c("Fundo ao redor", "fundoDesktop", { tipo: "select", opcoes: [["desfoque", "Arte desfocada"], ["cor", "Cor sólida"]] })}
          ${c("Cor da página", "corPagina", { tipo: "cor" })}
        </div>
      </div>
      <div class="cartao">
        <h3>Fontes próprias</h3>
        <p class="ajuda">Para fontes que não são do Google Fonts: coloque o arquivo (.woff2, .otf ou .ttf) na pasta midia e cadastre aqui. Elas aparecem no topo da lista de fontes dos blocos. Confira se a licença da fonte permite uso em site.</p>
        ${(site.fontes || []).map((f, i) => `
          <div class="lista-bt"><div class="linha linha2">
            <label class="campo">Nome<input data-fonte="${i}" data-campo="nome" value="${C.esc(f.nome)}"></label>
            <label class="campo">Arquivo na pasta midia<input data-fonte="${i}" data-campo="arquivo" value="${C.esc(f.arquivo)}"></label>
            <div style="align-self:end"><button class="bt mini perigo" data-acao="fonte-del" data-i="${i}">×</button></div>
          </div></div>`).join("")}
        <button class="bt mini" style="margin-top:8px" data-acao="fonte-add">+ fonte</button>
      </div>
      <div class="cartao">
        <h3>Modelo para outros eventos</h3>
        <p class="ajuda">Para fazer outro convite: copie a pasta inteira, troque as imagens da pasta midia e edite os textos. O conteudo.js de um evento pode ser copiado para outro como ponto de partida.</p>
        <button class="bt mini perigo" data-acao="padrao">Restaurar textos de exemplo</button>
      </div>`;
  };
  acoes["fonte-add"] = () => { site.fontes = site.fontes || []; site.fontes.push({ nome: "", arquivo: "" }); renderAba(); marcar(); };
  acoes["fonte-del"] = (a) => { site.fontes.splice(+a.dataset.i, 1); renderAba(); marcar(); };
  painel.addEventListener("input", (e) => {
    const el = e.target;
    if (el.dataset.fonte == null) return;
    site.fontes[+el.dataset.fonte][el.dataset.campo] = el.value.trim();
    marcar();
  });
  acoes.padrao = () => {
    if (!confirm("Trocar todos os textos e botões pelos de exemplo? Arte e música são mantidas.")) return;
    site.blocos = C.padrao(site.modelo).blocos; renderAba(); marcar();
  };

  function baixar(blob, nome) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  renderAba();
  marcar();
})();
