/* =========================================================================
   CALENDARIO — Fábula Digital
   =========================================================================
   Componente visual de calendário mensal, usado em 3 lugares: no Orçamento
   (agenda de projetos), no Finalizar pedido (data de envio) e no painel da
   administradora. Ele não sabe nada de regras: quem manda é a função
   `getDia(chave, data)`, que devolve para cada dia:
       { estado, selecionavel, rotulo?, titulo? }
   "estado" vira a classe CSS fcal-<estado>. Estados prontos para a cliente:
       livre | urgente | indisponivel
   e para o painel: adm-livre | adm-parcial | adm-cheio | adm-bloq | adm-fechado

   Uso:
       const cal = criarCalendario(elemento, {
         getDia: (k, d) => ({ estado: 'livre', selecionavel: true }),
         onSelect: (k) => { ... },
         legenda: [{ estado: 'livre', texto: 'Disponível' }]
       });
       cal.atualizar();     // redesenha (depois de mudar as regras ou os dados)
       cal.selecionar(k);   // marca um dia (null limpa)
       cal.mesAtual();      // Date do 1º dia do mês exibido
   ========================================================================= */

const NOMES_MES = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const SEMANA = ['D','S','T','Q','Q','S','S'];

const CSS = `
.fcal{ font-family:'Quicksand',sans-serif; color:var(--ink,#3B2E73); max-width:420px; }
.fcal *{ box-sizing:border-box; }
.fcal-head{ display:flex; align-items:center; justify-content:space-between; margin-bottom:10px; }
.fcal-head strong{ font-size:1rem; }
.fcal-head strong::first-letter{ text-transform:uppercase; }
.fcal-nav{ width:34px; height:34px; border-radius:50%; border:1.5px solid var(--placeholder-border,#C9BEEF); background:var(--white,#fff); color:var(--purple,#7D79D8); font-size:1.1rem; line-height:1; cursor:pointer; }
.fcal-nav:disabled{ opacity:.3; cursor:default; }
.fcal-sem, .fcal-grid{ display:grid; grid-template-columns:repeat(7,1fr); gap:5px; }
.fcal-sem span{ text-align:center; font-size:.7rem; font-weight:700; color:#8A7FC0; padding-bottom:4px; }
.fcal-vazio{ aspect-ratio:1; }
.fcal-dia{ aspect-ratio:1; min-height:42px; border-radius:12px; border:1.5px solid transparent; background:var(--bg-tint,#F6F4FE); color:var(--ink,#3B2E73); font-family:inherit; font-size:.88rem; font-weight:600; cursor:pointer; display:flex; flex-direction:column; align-items:center; justify-content:center; line-height:1.1; padding:2px; }
.fcal-dia small{ font-size:.58rem; font-weight:600; opacity:.8; margin-top:1px; }
.fcal-dia:disabled{ cursor:default; }
.fcal-livre{ background:var(--mint,#C2F9DC); }
.fcal-livre:hover:not(:disabled){ border-color:var(--purple,#7D79D8); }
.fcal-urgente{ background:#FFE7B8; }
.fcal-urgente:hover:not(:disabled){ border-color:#D9962B; }
.fcal-indisponivel, .fcal-adm-fechado{ background:transparent; color:#B9B0DD; text-decoration:line-through; }
.fcal-adm-livre{ background:var(--mint,#C2F9DC); }
.fcal-adm-parcial{ background:var(--blue,#B3DBFF); }
.fcal-adm-cheio{ background:var(--pink,#F1B3FF); }
.fcal-adm-bloq{ background:#FFD9D9; color:#B03030; }
.fcal-adm-livre:hover, .fcal-adm-parcial:hover, .fcal-adm-cheio:hover, .fcal-adm-bloq:hover{ border-color:var(--purple,#7D79D8); }
.fcal-sel{ border-color:var(--purple-deep,#5F58C4) !important; box-shadow:0 0 0 2px var(--purple-deep,#5F58C4) inset; }
.fcal-leg{ list-style:none; display:flex; flex-wrap:wrap; gap:6px 16px; margin-top:12px; font-size:.74rem; color:#6A5FA8; }
.fcal-leg li{ display:flex; align-items:center; gap:6px; }
.fcal-leg i{ width:14px; height:14px; border-radius:5px; display:inline-block; border:1px solid var(--placeholder-border,#C9BEEF); }
`;

function injetarCss(){
  if(document.getElementById('fcal-css')) return;
  const s = document.createElement('style');
  s.id = 'fcal-css';
  s.textContent = CSS;
  document.head.appendChild(s);
}

const p2 = (n) => String(n).padStart(2, '0');
const chaveDe = (a, m, d) => `${a}-${p2(m + 1)}-${p2(d)}`;

export function criarCalendario(raiz, opcoes = {}){
  injetarCss();
  const cfg = {
    getDia: () => ({ estado: 'indisponivel', selecionavel: false }),
    onSelect: () => {},
    legenda: [],
    mesesAFrente: 4,   // quantos meses além do atual dá para navegar
    mesesAtras: 0,
    ...opcoes
  };
  const agora = new Date();
  const primeiroMes = new Date(agora.getFullYear(), agora.getMonth() - cfg.mesesAtras, 1);
  const ultimoMes = new Date(agora.getFullYear(), agora.getMonth() + cfg.mesesAFrente, 1);
  let mes = new Date(agora.getFullYear(), agora.getMonth(), 1);
  let selecionada = null;

  function desenhar(){
    const a = mes.getFullYear(), m = mes.getMonth();
    const primeiroDiaSemana = new Date(a, m, 1).getDay();
    const total = new Date(a, m + 1, 0).getDate();

    let celulas = '';
    for(let i = 0; i < primeiroDiaSemana; i++) celulas += '<span class="fcal-vazio"></span>';
    for(let dia = 1; dia <= total; dia++){
      const k = chaveDe(a, m, dia);
      const info = cfg.getDia(k, new Date(a, m, dia, 12)) || { estado: 'indisponivel', selecionavel: false };
      const sel = k === selecionada ? ' fcal-sel' : '';
      const rotulo = info.rotulo ? `<small>${info.rotulo}</small>` : '';
      const titulo = info.titulo ? ` title="${String(info.titulo).replace(/"/g, '&quot;')}"` : '';
      celulas += `<button type="button" class="fcal-dia fcal-${info.estado}${sel}" data-k="${k}" ${info.selecionavel ? '' : 'disabled'}${titulo}
        aria-label="${dia} de ${NOMES_MES[m]}: ${info.estado}">${dia}${rotulo}</button>`;
    }

    const leg = cfg.legenda.map(l => `<li><i class="fcal-${l.estado}"></i>${l.texto}</li>`).join('');
    raiz.innerHTML = `
      <div class="fcal">
        <div class="fcal-head">
          <button type="button" class="fcal-nav" data-nav="-1" aria-label="Mês anterior" ${mes <= primeiroMes ? 'disabled' : ''}>‹</button>
          <strong>${NOMES_MES[m]} de ${a}</strong>
          <button type="button" class="fcal-nav" data-nav="1" aria-label="Próximo mês" ${mes >= ultimoMes ? 'disabled' : ''}>›</button>
        </div>
        <div class="fcal-sem">${SEMANA.map(s => `<span>${s}</span>`).join('')}</div>
        <div class="fcal-grid">${celulas}</div>
        ${leg ? `<ul class="fcal-leg">${leg}</ul>` : ''}
      </div>`;
  }

  raiz.addEventListener('click', (e) => {
    const nav = e.target.closest('[data-nav]');
    if(nav){
      if(nav.disabled) return;
      mes = new Date(mes.getFullYear(), mes.getMonth() + Number(nav.dataset.nav), 1);
      desenhar();
      return;
    }
    const btn = e.target.closest('.fcal-dia');
    if(!btn || btn.disabled) return;
    selecionada = btn.dataset.k;
    desenhar();
    cfg.onSelect(selecionada);
  });

  desenhar();

  return {
    atualizar: desenhar,
    selecionar(k){ selecionada = k || null; desenhar(); },
    selecionada: () => selecionada,
    mesAtual: () => new Date(mes),
    irParaMes(d){ mes = new Date(d.getFullYear(), d.getMonth(), 1); desenhar(); }
  };
}
