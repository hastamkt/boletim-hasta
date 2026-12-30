/* Boletim Hasta — cadastro que libera o boletim e o Radar B3 (usado por index.html e radar.html) */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }

  /* ---------------- Cadastro (nome, telefone, e-mail) ---------------- */
  var CHAVE = "boletimHastaCadastro";
  function jaCadastrado() {
    try { if (localStorage.getItem(CHAVE)) return true; } catch (e) {}
    return document.cookie.split("; ").some(function (c) { return c.indexOf(CHAVE + "=") === 0; });
  }
  function lembrar() {
    var agora = new Date().toISOString();
    try { localStorage.setItem(CHAVE, agora); } catch (e) {}
    try { document.cookie = CHAVE + "=" + encodeURIComponent(agora) + "; max-age=" + (60 * 60 * 24 * 730) + "; path=/; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : ""); } catch (e) {}
  }
  function mascaraTel(v) {
    v = v.replace(/\D/g, "").slice(0, 11);
    if (v.length > 10) return "(" + v.slice(0, 2) + ") " + v.slice(2, 7) + "-" + v.slice(7);
    if (v.length > 6) return "(" + v.slice(0, 2) + ") " + v.slice(2, 6) + "-" + v.slice(6);
    if (v.length > 2) return "(" + v.slice(0, 2) + ") " + v.slice(2);
    return v;
  }
  function cadastro() {
    var modal = $("cadastro"); if (!modal || jaCadastrado()) return;
    // Quem já entrou na Conta Hasta não precisa se cadastrar de novo.
    var decidido = false;
    function decidir(logado) { if (decidido) return; decidido = true; if (logado) lembrar(); else pedirCadastro(modal); }
    setTimeout(function () { decidir(false); }, 2500);
    fetch("https://hastamarketing.com/api/boletim/acesso", { credentials: "include" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { decidir(!!(j && j.logado)); }, function () { decidir(false); });
  }
  function pedirCadastro(modal) {
    document.documentElement.classList.add("bloqueado"); modal.hidden = false;
    var f = $("cad-form"), erro = $("cad-erro"), btn = $("cad-btn");
    f.telefone.addEventListener("input", function () { f.telefone.value = mascaraTel(f.telefone.value); });
    setTimeout(function () { try { f.nome.focus(); } catch (e) {} }, 50);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var nome = f.nome.value.trim(), tel = f.telefone.value.replace(/\D/g, ""), email = f.email.value.trim();
      if (nome.length < 2) { erro.textContent = "Informe seu nome."; f.nome.focus(); return; }
      if (tel.length < 10) { erro.textContent = "Informe um telefone com DDD."; f.telefone.focus(); return; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { erro.textContent = "Informe um e-mail válido."; f.email.focus(); return; }
      if (!f.aceite.checked) { erro.textContent = "Marque a autorização para continuar."; return; }
      erro.textContent = ""; btn.disabled = true; btn.textContent = "Enviando…";
      var corpo = new URLSearchParams({ nome: nome, telefone: f.telefone.value, email: email, aceite: "sim", site: f.site.value,
        origem: (document.referrer || location.href).slice(0, 200), ua: navigator.userAgent.slice(0, 200) });
      var url = (window.BOLETIM_CONFIG || {}).cadastroUrl;
      var envio = url ? fetch(url, { method: "POST", mode: "no-cors", body: corpo }) : Promise.resolve();
      envio.then(liberar, function () {
        btn.disabled = false; btn.textContent = "Acessar o boletim";
        erro.textContent = "Não foi possível enviar agora. Verifique sua conexão e tente de novo.";
      });
      function liberar() { lembrar(); modal.hidden = true; document.documentElement.classList.remove("bloqueado"); window.dispatchEvent(new Event("resize")); }
    });
    // "Já me cadastrei": confere o e-mail na planilha e libera sem pedir os dados de novo
    var volta = $("cad-volta"), vErro = $("cad-volta-erro"), vBtn = $("cad-volta-btn");
    $("cad-ja").onclick = function () { f.hidden = true; volta.hidden = false; volta.email.value = f.email.value; setTimeout(function () { volta.email.focus(); }, 30); };
    $("cad-novo").onclick = function () { volta.hidden = true; f.hidden = false; };
    volta.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var email = volta.email.value.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { vErro.textContent = "Informe um e-mail válido."; return; }
      // Não consulta mais o servidor (evitava enumeração de e-mail): o gate é só
      // captura de lead, não login. Confia em quem diz já ser cadastrado e libera.
      vErro.textContent = "";
      lembrar(); modal.hidden = true; document.documentElement.classList.remove("bloqueado"); window.dispatchEvent(new Event("resize"));
    });
  }

  cadastro();
})();
