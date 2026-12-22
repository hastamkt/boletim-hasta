// Aviso de cookies e Google Analytics 4 dos sites da Hasta. O mesmo arquivo vive em
// SDR, IA para Leigos/Calendario, Marketplace e Boletim: mudou aqui, copie nos outros.
// - Nada do Google carrega antes de "Aceitar medicao"; anuncios ficam sempre negados.
// - A escolha fica num cookie valido em todos os subdominios da Hasta.
// - Do endereco, so vao ao GA4 o caminho e os parametros de SEGUROS: token, e-mail e
//   session_id do link nunca saem daqui.
// Uso: <div id="hasta-cookies" data-politica="/cookies"></div> e, no rodape, um
// <button data-cookies> para mudar a escolha.
(function () {
  if (window.parent !== window) return; // boletim embutido: quem mede e a pagina de fora

  var ID = "G-SL0PKJ5MQ7";
  // Paginas com dado pessoal na tela, no endereco ou nos links: nunca medidas.
  var PRIVADAS = /^\/(admin|painel|pedido|redefinir-senha|verificar)(\/|$)/;
  var SEGUROS = /^(utm_[a-z_]+|fbclid|gclid|igsh|igshid|q)$/;
  var DOMINIO = /(^|\.)hastamarketing\.com$/.test(location.hostname) ? "; domain=.hastamarketing.com" : "";
  var carregado = false;
  var endereco = "";
  var atual = "";
  var origemSuja = false;

  function escolha() {
    var m = document.cookie.match(/(?:^|; )hasta_medicao=(sim|nao)(?:;|$)/);
    return m ? m[1] : null;
  }

  function suja(url) {
    var u = new URL(url);
    if (PRIVADAS.test(u.pathname)) return true;
    return Array.from(u.searchParams.keys()).some(function (nome) { return !SEGUROS.test(nome); });
  }

  function limpar(url) {
    if (!url) return "";
    try {
      var u = new URL(url);
      if (u.origin === location.origin && PRIVADAS.test(u.pathname)) return u.origin + "/";
      var seguros = new URLSearchParams();
      u.searchParams.forEach(function (valor, nome) {
        if (SEGUROS.test(nome)) seguros.append(nome, valor);
      });
      var busca = seguros.toString();
      return u.origin + u.pathname + (busca ? "?" + busca : "");
    } catch (e) {
      return "";
    }
  }

  function medir() {
    var aqui = location.href.split("#")[0];
    var mudou = aqui !== endereco;
    var anterior = atual || limpar(document.referrer);
    if (mudou) {
      // Na troca de pagina sem recarregar, o proprio GA4 manda o endereco anterior inteiro
      // como referencia. Se ele tinha dado sensivel, esta pagina fica fora da medicao.
      origemSuja = carregado && suja(endereco);
      endereco = aqui;
      atual = limpar(aqui);
    }
    var pode = escolha() === "sim" && !origemSuja && !PRIVADAS.test(location.pathname);
    window["ga-disable-" + ID] = !pode;
    if (!pode) return;

    if (!carregado) {
      carregado = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("consent", "default", {
        analytics_storage: "granted",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied"
      });
      window.gtag("js", new Date());
      window.gtag("set", { page_location: atual, page_referrer: mudou ? anterior : limpar(document.referrer) });
      window.gtag("config", ID);
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
      document.head.appendChild(s);
    } else if (mudou) {
      window.gtag("set", { page_location: atual, page_referrer: anterior });
    }
  }

  function decidir(valor) {
    document.cookie = "hasta_medicao=" + valor + "; path=/; max-age=31536000; samesite=lax" + DOMINIO +
      (location.protocol === "https:" ? "; secure" : "");
    if (valor === "nao") {
      document.cookie.split("; ").forEach(function (c) {
        var nome = c.split("=")[0];
        if (!/^_ga(_|$)/.test(nome)) return;
        document.cookie = nome + "=; path=/; max-age=0" + DOMINIO;
        document.cookie = nome + "=; path=/; max-age=0";
      });
    }
    medir();
  }

  function aviso(focar) {
    var caixa = document.getElementById("hasta-cookies");
    if (!caixa) return;
    // Shadow DOM: o CSS do site nao interfere e a hidratacao do React nao enxerga o aviso.
    var raiz = caixa.shadowRoot || caixa.attachShadow({ mode: "open" });
    raiz.innerHTML =
      "<style>" +
      ":host{all:initial}" +
      ".a{position:fixed;left:0;right:0;bottom:0;z-index:101;box-sizing:border-box;padding:16px;background:#fff;color:#141018;border-top:1px solid #4f196440;box-shadow:0 -6px 24px #360f471f;font-family:Inter,Arial,sans-serif;font-size:calc(14px*var(--fs,1));line-height:1.5}" +
      ".b{max-width:1152px;margin:0 auto;display:flex;flex-wrap:wrap;gap:12px 24px;align-items:center;justify-content:space-between}" +
      "p{margin:0;flex:1 1 320px}a{color:#4f1964}" +
      ".c{display:flex;gap:8px;flex-wrap:wrap}" +
      "button{min-height:44px;padding:6px 16px;font:inherit;font-weight:600;border:1px solid #4f196440;background:#fff;color:#4f1964;cursor:pointer}" +
      "button:hover{background:#f4ecf8}button.s{background:#ffb600;border-color:#ffb600;color:#141018}button.s:hover{background:#d98d00}" +
      ":focus-visible{outline:2px solid #4f1964;outline-offset:3px}" +
      "</style>" +
      '<div class="a" role="region" aria-label="Preferências de cookies"><div class="b">' +
      "<p>Usamos cookies essenciais para o site funcionar. Com o seu aceite, usamos também o Google Analytics para medir, de forma agregada, como os sites da Hasta são usados. Não usamos cookies de anúncio. <a>Política de cookies</a></p>" +
      '<div class="c"><button type="button" data-v="nao">Só essenciais</button><button type="button" class="s" data-v="sim">Aceitar medição</button></div>' +
      "</div></div>";
    raiz.querySelector("a").href = caixa.getAttribute("data-politica") || "https://hastamarketing.com/cookies";
    raiz.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        raiz.innerHTML = "";
        decidir(b.getAttribute("data-v"));
      });
    });
    if (focar) raiz.querySelector("button").focus();
  }

  // Antes do gtag.js: a cada troca de pagina sem recarregar, o endereco limpo entra primeiro.
  ["pushState", "replaceState"].forEach(function (nome) {
    var original = history[nome];
    history[nome] = function () {
      var r = original.apply(this, arguments);
      medir();
      return r;
    };
  });
  window.addEventListener("popstate", medir);
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("[data-cookies]")) aviso(true);
  });

  medir();
  if (!escolha()) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { aviso(false); });
    else aviso(false);
  }
})();
