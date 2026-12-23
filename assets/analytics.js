/* Google Analytics 4 — só carrega depois que a pessoa clica em "Aceitar" no aviso de cookies (LGPD).
   Quem rejeita (ou ainda não escolheu) não é medido e nada é enviado ao Google.
   ID da propriedade "Fábula Digital": G-LFE1XKX3T3 */
(function(){
  var ID = 'G-LFE1XKX3T3';
  var ligado = false;

  function carregar(){
    if(ligado) return; ligado = true;
    window['ga-disable-' + ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ window.dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', ID);
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }

  function desligar(){
    window['ga-disable-' + ID] = true;
    try{
      document.cookie.split(';').forEach(function(c){
        var n = c.split('=')[0].trim();
        if(n === '_ga' || n.indexOf('_ga_') === 0){
          ['', '.' + location.hostname.replace(/^www\./,'')].forEach(function(d){
            document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
          });
        }
      });
    }catch(e){}
  }

  /* a escolha das páginas (cookieConsent) passa por aqui também */
  var original = window.cookieConsent;
  window.cookieConsent = function(choice){
    if(typeof original === 'function') original.apply(this, arguments);
    if(choice === 'accepted') carregar(); else desligar();
  };

  var aceito = false;
  try{ aceito = localStorage.getItem('fabula_cookie_consent') === 'accepted'; }catch(e){}
  if(aceito) carregar();
  window.addEventListener('fabula:cookies-aceitos', carregar);
})();
