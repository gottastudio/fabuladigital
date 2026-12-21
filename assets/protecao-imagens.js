/* Dificulta o "salvar imagem como" por clique direito, arrastar e toque longo.
   Não é proteção total: quem quiser ainda consegue pelas ferramentas do navegador
   ou por print. Só atua em imagens; o clique direito no resto da página segue normal. */
(function(){
  var st = document.createElement('style');
  st.textContent = 'img,picture,svg image{-webkit-user-drag:none;user-drag:none;-webkit-touch-callout:none;}img{-webkit-user-select:none;user-select:none;}';
  document.head.appendChild(st);

  function ehImagem(el){
    if(!el || el.nodeType !== 1) return false;
    if(el.closest && el.closest('input,textarea,a[download],[contenteditable]')) return false;
    if(el.tagName === 'IMG' || el.tagName === 'PICTURE' || el.tagName === 'VIDEO') return true;
    for(var n = el, i = 0; n && n.nodeType === 1 && i < 4; n = n.parentElement, i++){
      var bg = getComputedStyle(n).backgroundImage;
      if(bg && bg !== 'none' && bg.indexOf('url(') > -1) return true;
    }
    return !!(el.closest && el.closest('.gallery,.ggrid,.hs-frame,.hs-slide,.lightbox,[class*="lightbox"]'));
  }
  document.addEventListener('contextmenu', function(e){ if(ehImagem(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', function(e){ if(e.target && e.target.tagName === 'IMG') e.preventDefault(); });
})();
