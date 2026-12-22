// Tamanho do texto (botoes A- / A+). Aplica --fs no <html> antes da pintura e
// guarda a escolha num cookie que vale para todos os subdominios da Hasta.
(function () {
  var PASSOS = [0.9, 1, 1.15, 1.3];
  var raiz = document.documentElement;
  var salvo = document.cookie.match(/(?:^|; )hasta_fonte=([\d.]+)/);
  var i = PASSOS.indexOf(salvo ? Number(salvo[1]) : 1);
  if (i < 0) i = 1;

  function aplicar() {
    raiz.style.setProperty("--fs", PASSOS[i]);
    document.querySelectorAll("[data-fonte]").forEach(function (b) {
      b.setAttribute("aria-disabled", String(!PASSOS[i + Number(b.dataset.fonte)]));
    });
  }

  aplicar();
  document.addEventListener("DOMContentLoaded", aplicar);
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-fonte]");
    if (!b || !PASSOS[i + Number(b.dataset.fonte)]) return;
    i += Number(b.dataset.fonte);
    aplicar();
    var dominio = /(^|\.)hastamarketing\.com$/.test(location.hostname) ? "; domain=.hastamarketing.com" : "";
    document.cookie = "hasta_fonte=" + PASSOS[i] + "; path=/; max-age=31536000; samesite=lax" + dominio;
  });
})();
