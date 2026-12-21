/* Configuração pública dos formulários — edite só aqui.
   FORM_URL: cole a URL do Apps Script (termina em /exec). Enquanto estiver
   como "COLE_AQUI...", o site abre o WhatsApp com a mensagem pronta. */
window.FABULA = {
  FORM_URL: "https://script.google.com/macros/s/AKfycbx9-_oLC93ElOKsj3DZjqLWPZzE8rxrLbqK2iZ8jPlrsgcojn-qQX6q4NWBkwVijEdVTQ/exec",
  WHATSAPP: "5521997787956",
  EMAIL: "contato@fabuladigital.com.br"
};
async function fabulaEnviar(tipo, campos){
  const u = window.FABULA.FORM_URL;
  if(!/^https:\/\/script\.google\.com\//.test(u)) throw new Error('nao-configurado');
  await fetch(u, { method:'POST', mode:'no-cors', headers:{ 'Content-Type':'text/plain;charset=utf-8' }, body: JSON.stringify({ tipo, campos }) });
}
function fabulaZapLink(titulo, campos){
  const txt = titulo + '\n' + campos.filter(c=>c[1]).map(c=>c[0]+': '+(Array.isArray(c[1])?c[1].join(', '):c[1])).join('\n');
  return 'https://wa.me/'+window.FABULA.WHATSAPP+'?text='+encodeURIComponent(txt);
}
