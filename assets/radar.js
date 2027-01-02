/* Radar B3 — monta radar.html a partir de data/radar.json (gerado pelo projeto Radar B3) */
(function () {
  "use strict";
  const S1 = "#7a3a96", S2 = "#b07a00", TXT2 = "#4a4a4a";
  const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const PRAZOS = Array.from({ length: 12 }, (_, i) => 21 * (i + 1)); // pregões: 21 por mês
  const CRITERIOS = [["valor", "Valor"], ["qualidade", "Qualidade"], ["crescimento", "Crescimento"], ["tendencia", "Tendência"], ["baixo_risco", "Baixo risco"], ["combinado", "Os cinco juntos"]];
  const $ = id => document.getElementById(id);
  const num = (v, d = 2) => v == null || isNaN(v) ? "–" : Number(v).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (v, d = 1) => v == null ? "–" : (v > 0 ? "+" : "") + num(+v.toFixed(d) || 0, d) + "%";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const url = u => /^https?:\/\//.test(u) ? esc(u) : "#";
  const dataBR = s => s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4);
  const seta = v => v == null ? "" : '<span class="seta" aria-hidden="true">' + (v > 0 ? "▲" : v < 0 ? "▼" : "■") + "</span>";
  const kpi = (nome, valor, linha, sub, neutro) => `<div class="kpi${neutro ? " neutro" : ""}"><div class="kpi-nome">${nome}</div><div class="kpi-valor">${valor}</div><div class="kpi-var">${linha}</div><div class="kpi-sub">${sub}</div></div>`;
  const secao = (id, etq, titulo, corpo) => `<section id="${id}" class="secao"><div class="sec-cab"><span class="sec-etq">${etq}</span><h2>${titulo}</h2></div>${corpo}</section>`;
  // col: [título, classe]; linhas: matriz de HTML já escapado
  const tabela = (rot, cols, linhas, cls = "") => `<div class="rolagem" tabindex="0" role="region" aria-label="${rot}"><table class="tabela ${cls}"><thead><tr>${cols.map(c => `<th scope="col" class="${c[1] || ""}">${c[0]}</th>`).join("")}</tr></thead><tbody>${linhas.map(l => "<tr>" + l.map((v, i) => `<td class="${cols[i][1] || ""}">${v}</td>`).join("") + "</tr>").join("")}</tbody></table></div>`;

  function avisarAltura() {
    if (window.parent === window) return;
    try { window.parent.postMessage({ boletimHasta: true, altura: document.documentElement.scrollHeight }, "*"); } catch (e) {}
  }
  function segmento(id, opcoes, ativo, aoMudar) {
    const cx = $(id);
    cx.setAttribute("role", "group");
    cx.innerHTML = opcoes.map(o => `<button type="button" data-v="${o[0]}">${o[1]}</button>`).join("");
    const marcar = v => { for (const b of cx.children) { const on = b.dataset.v === String(v); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); } };
    cx.onclick = e => { const b = e.target.closest("button"); if (b) { marcar(b.dataset.v); aoMudar(b.dataset.v); } };
    marcar(ativo); aoMudar(String(ativo));
  }

  /* ---------------- gráficos ---------------- */
  const graficos = {};
  const dica = { backgroundColor: "#fff", titleColor: "#111", bodyColor: "#111", borderColor: "#ececec", borderWidth: 1, padding: 10, displayColors: false, titleFont: { family: "Inter", weight: "700" }, bodyFont: { family: "Montserrat" } };
  const letra = () => ({ family: "Inter", size: 11 * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--fs")) || 1) });
  function novo(id, cfg) { if (graficos[id]) graficos[id].destroy(); if (window.Chart) graficos[id] = new Chart($(id), cfg); }

  // Histórico (linha) + faixa projetada (área). anos = quanto do passado mostrar.
  function linha(id, d, v, proj, casas, anos) {
    const t = s => Date.parse(s + "T00:00:00Z"), fim = t(d[d.length - 1]), ini = anos ? fim - anos * 365.25 * 864e5 : 0;
    const hist = d.map((x, i) => ({ x: t(x), y: v[i] })).filter(p => p.x >= ini && p.y != null), ult = hist[hist.length - 1];
    const pts = k => [{ x: ult.x, y: ult.y }].concat(proj.map(p => ({ x: t(p.d), y: p[k] })));
    const base = { borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: 0 };
    const ds = [Object.assign({ data: hist, borderColor: S1, pointHoverBackgroundColor: S1 }, base)];
    if (proj.length) ds.push(Object.assign({ data: pts("hi"), borderColor: S2, pointHoverBackgroundColor: S2 }, base, { borderWidth: 1 }),
      Object.assign({ data: pts("lo"), borderColor: S2, pointHoverBackgroundColor: S2, fill: "-1", backgroundColor: "rgba(176,122,0,.28)" }, base, { borderWidth: 1 }));
    const ate = proj.length ? t(proj[proj.length - 1].d) : fim, curto = ate - hist[0].x < 3 * 365 * 864e5;
    novo(id, {
      type: "line", data: { datasets: ds },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false, parsing: false, interaction: { mode: "nearest", axis: "x", intersect: false },
        scales: {
          x: { type: "linear", min: hist[0].x, max: ate, grid: { display: false }, afterBuildTicks: e => {
            const a = new Date(e.min), out = [], passo = curto ? 3 : 12 * Math.ceil((e.max - e.min) / (365 * 864e5) / 8);
            for (let m = new Date(Date.UTC(a.getUTCFullYear(), curto ? Math.ceil((a.getUTCMonth() + 1) / 3) * 3 : 12, 1)); +m <= e.max; m.setUTCMonth(m.getUTCMonth() + passo)) out.push({ value: +m });
            e.ticks = out;
          }, ticks: { color: TXT2, font: letra(), maxRotation: 0, callback: x => { const m = new Date(x); return curto ? MES[m.getUTCMonth()] + "/" + String(m.getUTCFullYear()).slice(2) : m.getUTCFullYear(); } } },
          y: { position: "right", grid: { color: "#efefef" }, border: { display: false }, ticks: { color: TXT2, font: letra(), maxTicksLimit: 6, callback: x => num(x, Math.abs(ult.y) >= 1000 ? 0 : casas) } }
        },
        plugins: { legend: { display: false }, tooltip: Object.assign({
          filter: (i, n) => n === 0, callbacks: {
            title: i => i.length ? dataBR(new Date(i[0].parsed.x).toISOString()) + (i[0].datasetIndex ? " (faixa provável)" : "") : "",
            label: i => i.datasetIndex && i.dataIndex ? num(ds[2].data[i.dataIndex].y, casas) + " a " + num(ds[1].data[i.dataIndex].y, casas) : num(i.parsed.y, casas)
          } }, dica) }
      }
    });
  }
  function barras(id, rotulos, v) {
    novo(id, { type: "bar", data: { labels: rotulos, datasets: [{ data: v, backgroundColor: v.map(x => x < 0 ? S2 : S1), borderRadius: 4, maxBarThickness: 24 }] },
      options: { responsive: true, maintainAspectRatio: false, animation: false,
        scales: { x: { grid: { display: false }, ticks: { color: TXT2, font: letra(), maxRotation: 0, autoSkip: true } }, y: { grid: { color: "#efefef" }, border: { display: false }, ticks: { color: TXT2, font: letra(), maxTicksLimit: 5, callback: x => num(x, Math.max(...v.map(Math.abs)) < 2 ? 2 : 0) } } },
        plugins: { legend: { display: false }, tooltip: Object.assign({ callbacks: { label: i => "R$ " + num(i.parsed.y, 2) + " bi" } }, dica) } } });
  }
  const legenda = '<div class="legenda"><span><i style="background:' + S1 + '"></i>Observado</span><span><i class="caixa"></i>Faixa provável (8 em cada 10 casos)</span></div>';

  /* ---------------- página ---------------- */
  function iniciar(D) {
    const I = D.ibov, ultimo = I.d[I.d.length - 1], fim = a => a[a.length - 1];
    const nomeMes = h => { const m = new Date(ultimo + "T00:00:00Z").getUTCMonth() + h / 21; return MES[m % 12] + "/" + String(+ultimo.slice(0, 4) + Math.floor(m / 12)).slice(2); };
    const projecao = (base, fx) => fx ? PRAZOS.map(h => ({ d: new Date(Date.parse(base + "T00:00:00Z") + h * 1.45 * 864e5).toISOString().slice(0, 10), lo: fx[h].p10, hi: fx[h].p90 })) : [];
    const entre = (fx, h, c = 2) => fx ? num(fx[h].p10, c) + " a " + num(fx[h].p90, c) : "–";
    const rent = (a, h, k) => 100 * (a.fx[h][k] / a.preco - 1);
    const de100 = (v, c = 0) => num(100 * v, c) + "%";

    // Um papel por empresa entre as maiores notas somadas
    const vistos = new Set();
    const DEST = D.ac.filter(a => a.fx && a.cr.combinado != null).sort((x, y) => y.cr.combinado - x.cr.combinado)
      .filter(a => !vistos.has(a.t.slice(0, 4)) && vistos.add(a.t.slice(0, 4))).slice(0, 10);

    const saltos = DEST.filter(a => Math.abs(a.vluc) >= 200).map(a => esc(a.t));
    const cobertura = D.tf.filter(x => x.grupo === "ações").sort((a, b) => a.h - b.h);
    const ib1 = D.ti["1m | com clima e geopolítica"], rk = D.tr["preço+balanço | media"], rx = D.tr["preço+balanço+commodities/clima/geopolítica | media"], o3 = D.to.find(x => x.meses === 3), TC = D.tc.criterios;

    $("atualizado").innerHTML = "Pregão de<br><b>" + esc(D.pregao) + "</b>";
    const dias = Math.floor((Date.now() - Date.parse(ultimo + "T00:00:00Z")) / 864e5);
    if (dias > 7) { $("atraso").hidden = false; $("atraso").innerHTML = "<b>Dados sem atualização há " + dias + " dias.</b> Os números abaixo são do pregão de " + esc(D.pregao) + "."; }

    $("radar").removeAttribute("aria-live");
    $("radar").innerHTML =
      `<div class="grade-kpi" style="margin-top:20px">
        ${kpi("Ibovespa", num(fim(I.v), 0) + "<small>pts</small>", seta(I.r12) + pct(I.r12) + " em 12 meses", "1 mês: " + pct(I.r1))}
        ${kpi("Dólar", "<small>R$</small> " + num(D.usdv), "Faixa provável em 12 meses", "R$ " + entre(D.usd, 252))}
        ${kpi("Selic", num(D.selic) + "<small>% ao ano</small>", "Previsão do mercado (Focus)", (D.focus.Selic || []).slice(0, 2).map(x => esc(x[0]) + ": " + num(x[1]) + "%").join(" · "))}
        ${kpi("El Niño (ONI)", num(fim(D.oni.v)) + "<small>°C</small>", "Pico projetado: " + num(Math.max(...D.oni.pv)) + " °C", "Quanto o mar do Pacífico está acima do normal. Forte a partir de 1,5 °C", true)}
        ${kpi("Risco geopolítico", num(fim(D.gpr.v), 0), "Notícias de tensão entre países", "Acima de " + num(D.gpr.pct, 0) + "% dos meses desde 1985", true)}
      </div>` +

      secao("ibovespa", "Ibovespa", "Ibovespa e faixa para 12 meses",
        `<div class="cartao"><div class="cartao-cab"><h3>${entre(I.fx, 252, 0)} pontos</h3><div class="seg" id="sel-ibov" aria-label="Período do gráfico"></div></div>
          <p class="sub">Faixa provável em 12 meses. Ela mede incerteza e não aponta direção.</p>
          <div class="graf"><canvas id="g-ibov" role="img" aria-label="Histórico do Ibovespa e faixa provável de ${entre(I.fx, 252, 0)} pontos em 12 meses"></canvas></div>${legenda}</div>`) +

      secao("testes", "Como ler", "O que funciona e o que não funciona",
        `<p class="texto">Cada modelo foi avaliado só com informação disponível na data da previsão.</p>
        <div class="cartao">${tabela("Resultado dos testes", [["Projeção", "livre"], ["Funciona?"], ["Resultado", "livre"]], [
          ["<b>Faixa provável de preço</b>", "Sim, para medir risco", `A faixa conteve o preço em ${de100(Math.min(...cobertura.map(x => x.cobertura)))} a ${de100(Math.max(...cobertura.map(x => x.cobertura)))} dos casos, conforme o prazo`],
          ["<b>El Niño, até 9 meses</b>", "Sim", `Erro de ${num(o3.modelo)} °C em 3 meses, contra ${num(o3.persistencia)} °C ao repetir o último valor`],
          ["<b>Direção do Ibovespa</b>", "Não", `Acertou ${de100(ib1.acerto_direcao)} dos meses; dizer sempre "sobe" acerta ${de100(ib1.sempre_alta)}`],
          ["<b>Quais ações vão superar as outras</b>", "Não", `Correlação de ${num(rk.ic_medio, 3)} entre previsto e realizado; com clima, commodities e geopolítica, ${num(rx.ic_medio, 3)}`],
          ["<b>Notas por critério</b>", "Só para comparar", `As cinco juntas renderam ${pct(TC.combinado.excesso_aa)} ao ano acima da média, mas ${pct(D.rb.combinado.excesso_aa)} quando só entram as ações já bem negociadas na época`]], "empilha")}
          <details><summary>Ver quanto cada critério rendeu no passado (${esc(D.tc.info.inicio)} a ${esc(D.tc.info.fim)})</summary>
            ${tabela("Rendimento passado por critério", [["Critério"], ["Ganho ao ano sobre a média", "num"], ["Só bem negociadas", "num"], ["Anos acima da média", "num"], ["Maior queda", "num"], ["Confiável?"]],
              CRITERIOS.map(([k, r]) => [`<b>${r}</b>`, pct(TC[k].excesso_aa), pct(D.rb[k].excesso_aa), de100(TC[k].anos_acima), pct(TC[k].queda_max, 0), TC[k].q < .1 && D.rb[k].t > 2 ? "Sim" : "Não"]), "fixa")}
            <p class="nota">Carteira simulada com as 20% de maior nota, trocada todo mês, com custo de 0,3% por negociação. A média das ações rendeu ${num(TC.valor.universo_aa, 1)}% ao ano e o Ibovespa, ${num(TC.valor.ibov_aa, 1)}%. Boa parte dessa diferença existe porque só entram empresas que hoje estão no índice, ou seja, as que deram certo.</p></details></div>`) +

      secao("destaques", "Notas", "10 maiores notas nos cinco critérios",
        `<p class="texto">As notas somam preço baixo, qualidade, crescimento, tendência e baixo risco. <b>Não é lista de compra</b>: nos testes, a nota não previu com segurança quais ações renderiam mais. Entra um papel por empresa.</p>
        <div class="cartao"><div class="cartao-cab"><h3>Faixa provável de rentabilidade</h3><div class="seg" id="sel-prazo" aria-label="Prazo da faixa"></div></div>
          <p class="sub" id="ref-prazo"></p><div id="faixas"></div>
          <p class="nota">Rentabilidade acumulada desde o pregão de ${esc(D.pregao)}, com proventos. A linha preta marca o zero. Nos outros 2 casos em cada 10, o resultado fica fora da barra, para cima ou para baixo. O lado direito ser maior não indica alta: o modelo não presume direção.</p>${saltos.length ? `<p class="nota">${saltos.join(", ")}: variação de lucro muito grande, causa não verificada.</p>` : ""}
          <details><summary>Ver mês a mês, receita, lucro e chance de queda</summary>
            ${tabela("Projeção mês a mês das ações em destaque", [["Papel"], ["Preço", "num"], ["Receita", "num"], ["Lucro", "num"], ...PRAZOS.map(h => [nomeMes(h), "num"]), ["Cair mais de 20%", "num"]],
              DEST.map(a => [`<b>${esc(a.t)}</b>`, "R$ " + num(a.preco), pct(a.vrec, 0), pct(a.vluc, 0), ...PRAZOS.map(h => pct(rent(a, h, "p90"), 0) + "<br>" + pct(rent(a, h, "p10"), 0)), de100(a.fx[252].prob_queda_20)]), "fixa")}
            <p class="nota">Nos meses, o número de cima é o topo da faixa e o de baixo é a base. Receita e lucro já aconteceram: último trimestre contra o mesmo trimestre do ano anterior. A chance de cair mais de 20% é para 12 meses.</p></details></div>`) +

      secao("empresa", "Empresa", "Consulte uma ação",
        `<label class="campo" for="sel-acao">Escolha a ação <select id="sel-acao">${[...D.ac].sort((a, b) => a.t.localeCompare(b.t)).map(a => `<option value="${esc(a.t)}">${esc(a.t)} · ${esc(a.e)}</option>`).join("")}</select></label><div id="ficha"></div>`) +

      secao("acoes", "Todas as ações", `As ${D.ac.length} ações do Ibovespa`,
        `<details class="cartao dobra" id="dobra-acoes"><summary>Ver a tabela com as ${D.ac.length} ações</summary><div class="cartao-cab"><div class="seg" id="sel-tab" aria-label="O que mostrar na tabela"></div><label class="campo" style="margin:0" for="busca">Buscar <input id="busca" type="search" placeholder="Código ou nome"></label></div>
          <label class="campo so-cel" for="sel-col">Mostrar <select id="sel-col"></select></label>
          <p class="sub" id="ref-tab" role="status"></p><div class="rolagem alta" id="tab-acoes" tabindex="0" role="region" aria-label="Tabela de ações"></div><p class="nota" id="nota-tab"></p></details>`) +

      secao("cenario", "Cenário", "Commodities, clima e geopolítica",
        `<details class="cartao dobra"><summary>Commodities: cotações no exterior</summary>${tabela("Commodities", [["Produto"], ["Último", "num"], ["1 mês", "num"], ["12 meses", "num"], ["Faixa em 3 meses", "num"], ["Faixa em 12 meses", "num"]],
          D.com.map(x => [`<b>${esc(x.n)}</b>`, num(x.v), pct(x.r1), pct(x.r12), entre(x.fx, 63), entre(x.fx, 252)]), "fixa")}<p class="nota">Na moeda e unidade de cada contrato.</p></details>
        <details class="cartao dobra" data-g="oni"><summary>Clima: El Niño e chuva</summary>${D.ep.length ? `<p class="texto">Dos ${D.ept} produtos testados desde 1972, só ${esc([...new Set(D.ep.map(x => x[0]))].join(", ").toLowerCase())} teve relação estatística com o El Niño: ${D.ep.map(x => pc1(x)).join(" e ")}, por grau.</p>` : ""}
          <h3>El Niño: observado e projetado</h3><p class="sub">Índice ONI, em °C</p><div class="graf"><canvas id="g-oni" role="img" aria-label="Índice ONI observado e projetado. Pico projetado de ${num(Math.max(...D.oni.pv))} graus"></canvas></div>${legenda}
          <h3>Chuva prevista em relação ao normal</h3><p class="sub">Modelo sazonal ECMWF</p>
          ${tabela("Chuva prevista por região", [["Região"], ["Relevância"], ...D.meses.map(m => [esc(m), "num"])], D.clima.map(x => [`<b>${esc(x.r)}</b>`, esc(x.uso), ...x.a.map(a => pct(a, 0))]), "fixa")}
          <details><summary>Ver o efeito histórico do El Niño na chuva</summary>${tabela("Efeito do El Niño na chuva", [["Região"], ["Período"], ["Chuva, por grau", "num"]], D.chuva.map(x => [esc(x[0]), esc(x[1]), pct(x[2], 0)]))}<p class="nota">Só relações que resistem à correção para múltiplos testes.</p></details></details>
        <details class="cartao dobra" data-g="gpr"><summary>Geopolítica: índice de risco (GPR)</summary><p class="sub">Conta notícias de tensão entre países em jornais de língua inglesa</p><div class="graf"><canvas id="g-gpr" role="img" aria-label="Índice de risco geopolítico desde 2012. Último valor: ${num(fim(D.gpr.v), 0)}"></canvas></div>
          <p class="nota">Não capta risco político interno do Brasil.</p></details>`) +

      secao("limites", "Limites", "O que o Radar não mostra",
        `<div class="cartao"><ul><li>Só entram as ações da carteira atual do Ibovespa. Empresas que saíram ou quebraram ficam fora, o que melhora artificialmente o passado.</li><li>As faixas supõem que o futuro oscile como o passado recente. Em 2 de cada 10 casos, o preço termina fora da faixa.</li><li>As frases dos resultados são escolhidas por regras automáticas. Confira no documento original antes de usar um número.</li></ul>
          <p class="nota">Fontes: B3, Yahoo Finance, Banco Central, CVM, NOAA, NASA POWER, Open-Meteo/ECMWF, índice GPR e Banco Mundial. Radar gerado em ${esc(D.gerado)}. Não é recomendação de investimento. Antes de investir, procure um profissional habilitado.</p></div>`);

    segmento("sel-prazo", [[21, "1 mês"], [63, "3 meses"], [126, "6 meses"], [252, "12 meses"]], 252, h => {
      const L = DEST.map(a => ({ a, lo: rent(a, h, "p10"), hi: rent(a, h, "p90") })), min = Math.min(0, ...L.map(x => x.lo)), tot = Math.max(0, ...L.map(x => x.hi)) - min;
      $("ref-prazo").textContent = "Até " + nomeMes(+h) + ". Em 8 de cada 10 casos o resultado deve ficar dentro da barra.";
      $("faixas").innerHTML = '<div class="faixa-linha cab"><span>Papel</span><span>Nota</span><span>Faixa</span><span class="val">Base a topo</span></div>' + L.map(x =>
        `<div class="faixa-linha"><button type="button" class="link" data-t="${esc(x.a.t)}" aria-label="Abrir a ficha de ${esc(x.a.t)}">${esc(x.a.t)}</button><span>Nota ${num(x.a.cr.combinado, 0)}</span><div class="faixa" style="--zero:${-min / tot * 100}%" aria-hidden="true"><i style="left:${(x.lo - min) / tot * 100}%;width:${(x.hi - x.lo) / tot * 100}%"></i></div><span class="val">${pct(x.lo, 0)} a ${pct(x.hi, 0)}</span></div>`).join("");
      avisarAltura();
    });
    const PERIODOS = [[1, "1 ano"], [5, "5 anos"], [0, "Tudo"]];
    segmento("sel-ibov", PERIODOS, 5, n => linha("g-ibov", I.d, I.v, projecao(ultimo, I.fx), 0, +n));
    const cenario = {
      oni: () => linha("g-oni", D.oni.d, D.oni.v, D.oni.pd.map((d, i) => ({ d, lo: D.oni.lo[i], hi: D.oni.hi[i] })), 1, 0),
      gpr: () => linha("g-gpr", D.gpr.d, D.gpr.v, [], 0, 0)
    };
    document.querySelectorAll("#radar details").forEach(x => x.addEventListener("toggle", () => { if (x.open && cenario[x.dataset.g]) cenario[x.dataset.g](); avisarAltura(); }));
    document.querySelector(".abas").addEventListener("click", e => { if (e.target.hash === "#acoes") $("dobra-acoes").open = true; });

    /* ficha da empresa */
    let anosFicha = 5;
    function abrir(t, rolar) {
      const a = D.ac.find(x => x.t === t); if (!a) return;
      const r = a.rel; $("sel-acao").value = t;
      const cap = s => s[0].toUpperCase() + s.slice(1);
      $("ficha").innerHTML =
        `<h3 class="tit-ficha" id="tit-ficha" tabindex="-1">${esc(a.t)} · ${esc(a.e)}</h3><div class="grade-kpi">${kpi(esc(a.t), "<small>R$</small> " + num(a.preco), seta(a.r12) + pct(a.r12) + " em 12 meses", "1 mês: " + pct(a.r1))}
          ${kpi("Faixa em 12 meses", a.fx ? `<small>R$</small> ${entre(a.fx, 252)}` : "–", a.fx ? "Chance de cair mais de 20%: " + de100(a.fx[252].prob_queda_20) : "", a.fx ? "3 meses: R$ " + entre(a.fx, 63) : "", true)}
          ${kpi("Receita", pct(a.vrec), "Último trimestre", "contra o mesmo do ano anterior", true)}${kpi("Lucro", pct(a.vluc), "Último trimestre", "contra o mesmo do ano anterior", true)}</div>
        <div class="cartao"><div class="cartao-cab"><h3>Preço de ${esc(a.t)} e faixa provável</h3><div class="seg" id="sel-ficha" aria-label="Período do gráfico"></div></div>
          <div class="graf"><canvas id="g-preco" role="img" aria-label="Preço de ${esc(a.t)} e faixa provável de ${entre(a.fx, 252)} reais em 12 meses"></canvas></div>${legenda}
          <p class="nota">Preços ajustados por proventos.${a.corte ? " Histórico a partir de " + dataBR(a.corte) + ": antes disso a fonte tem erro." : ""}</p>
          ${a.fx ? `<details><summary>Ver a rentabilidade mês a mês</summary>${tabela("Faixa mês a mês de " + esc(a.t), [["Rentabilidade"], ...PRAZOS.map(h => [nomeMes(h), "num"])], [["Topo da faixa", "p90"], ["Base da faixa", "p10"]].map(([n, k]) => [n, ...PRAZOS.map(h => pct(rent(a, h, k), 0))]), "fixa")}</details>` : ""}</div>
        <div class="grade-2"><div class="cartao"><h3>Receita por trimestre</h3><p class="sub">Em R$ bilhões</p><div class="graf" style="height:200px"><canvas id="g-rec" role="img" aria-label="Receita trimestral. Último: ${num(fim(a.rec))} bilhões de reais"></canvas></div></div>
          <div class="cartao"><h3>Lucro líquido por trimestre</h3><p class="sub">Em R$ bilhões</p><div class="graf" style="height:200px"><canvas id="g-luc" role="img" aria-label="Lucro trimestral. Último: ${num(fim(a.luc))} bilhões de reais"></canvas></div></div></div>
        <div class="grade-2"><div class="cartao"><h3>O que mexe com a ação</h3><p class="sub">Efeito de uma alta típica do fator no mês, além do mercado</p>${a.sens.length ? tabela("Sensibilidade de " + esc(a.t), [["Fator"], ["Efeito", "num"]], a.sens.map(s => [esc(s[0]), pct(s[1])])) : '<p class="sub">Nenhum fator com relação estatística confiável.</p>'}</div>
          <div class="cartao"><h3>Fatos relevantes</h3><p class="sub">Últimos 60 dias</p>${a.fatos.length ? "<ul>" + a.fatos.map(x => `<li>${esc(x[0])}: <a href="${url(x[2])}" target="_blank" rel="noopener">${esc(x[1])}</a></li>`).join("") + "</ul>" : '<p class="sub">Nenhum.</p>'}</div></div>
        <div class="cartao"><h3>Resultado divulgado pela empresa</h3>${r ? `<p class="sub">${esc(r.referencia)}, entregue em ${dataBR(r.entrega)}</p><ul>${r.destaques.map(d => `<li>${esc(d)}</li>`).join("") || "<li>Nenhuma frase com números claros foi encontrada.</li>"}</ul>
          ${Object.keys(r.temas).length ? `<details><summary>Ver por tema</summary>${Object.entries(r.temas).map(([k, v]) => `<p class="nota"><b>${esc(cap(k))}:</b> ${esc(v)}</p>`).join("")}</details>` : ""}<p><a href="${url(r.link)}" target="_blank" rel="noopener">Abrir documento na CVM</a></p>` : '<p class="sub">Documento indisponível nesta atualização. A receita e o lucro acima vêm do balanço entregue à CVM.</p>'}</div>`;
      segmento("sel-ficha", PERIODOS, anosFicha, n => { anosFicha = +n; linha("g-preco", a.s.d, a.s.v, projecao(fim(a.s.d), a.fx), 2, anosFicha); });
      barras("g-rec", a.tri, a.rec); barras("g-luc", a.tri, a.luc);
      if (rolar) { $("empresa").scrollIntoView(); $("tit-ficha").focus({ preventScroll: true }); }
      avisarAltura();
    }
    $("sel-acao").onchange = e => abrir(e.target.value);
    $("radar").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if (b) abrir(b.dataset.t, true); });

    /* tabela de ações: mesma lista, duas visões */
    const papel = { t: 1, e: 1 }, n0 = v => num(v, 0);
    const VISOES = {
      mercado: { ordem: "peso", nota: "Receita e lucro comparam o último trimestre com o mesmo trimestre do ano anterior. Toque no código para abrir a ficha. Variações de lucro muito grandes podem vir de uma base pequena.",
        cols: [["t", "Papel"], ["e", "Empresa"], ["preco", "Preço", num], ["r1", "1 mês", pct], ["r12", "12 meses", pct], ["vrec", "Receita", pct], ["vluc", "Lucro", pct], ["roe", "ROE 12m", v => v == null ? "–" : num(v, 1) + "%"], ["vol", "Oscilação anual", v => v == null ? "–" : n0(v) + "%"], ["peso", "Peso no índice", v => num(v) + "%"]] },
      notas: { ordem: "combinado", nota: "Notas de 0 a 100: posição da ação entre as demais hoje. Não é lista de compra: no teste, nenhuma nota previu com segurança quais ações renderiam mais. Valor: lucro e patrimônio em relação ao preço. Qualidade: retorno sobre patrimônio e pouca dívida. Crescimento: lucro e receita em 12 meses. Tendência: alta em 12 meses, sem o último mês. Baixo risco: pouca oscilação. P/L vazio indica prejuízo ou dado indisponível; P/L muito alto costuma indicar lucro próximo de zero.",
        cols: [["t", "Papel"], ["e", "Empresa"], ["combinado", "Nota geral", n0], ...CRITERIOS.slice(0, 5).map(c => [c[0], c[1], n0]), ["pl", "P/L", v => num(v, 1)], ["pvp", "P/VP", num]] }
    };
    if (D.ac.every(a => a.peso == null)) { VISOES.mercado.cols.pop(); VISOES.mercado.ordem = "t"; } // B3 fora do ar na coleta
    const val = (a, k) => k in a ? a[k] : a.cr[k], limpo = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    let visao, ordem, dir, coluna;
    function desenhar() {
      const V = VISOES[visao], q = limpo($("busca").value.trim());
      const L = D.ac.filter(a => limpo(a.t + " " + a.e).includes(q)).sort((x, y) => { const a = val(x, ordem), b = val(y, ordem); return a == null ? (b == null ? 0 : 1) : b == null ? -1 : (papel[ordem] ? a.localeCompare(b) : a - b) * dir; });
      $("ref-tab").textContent = L.length + " de " + D.ac.length + " ações. Toque no título de uma coluna para ordenar.";
      $("nota-tab").textContent = V.nota;
      const oculta = c => c[0] === "t" || c[0] === "e" || c[0] === coluna ? "" : " outras";
      $("tab-acoes").innerHTML = `<table class="tabela fixa"><thead><tr>${V.cols.map(c => `<th scope="col" class="${papel[c[0]] ? "" : "num"}${oculta(c)}"${ordem === c[0] ? ` aria-sort="${dir > 0 ? "ascending" : "descending"}"` : ""}><button type="button" data-k="${c[0]}">${c[1]}${ordem === c[0] ? (dir > 0 ? " ▴" : " ▾") : ""}</button></th>`).join("")}</tr></thead><tbody>${L.map(a => "<tr>" + V.cols.map(c => c[0] === "t" ? `<td><button type="button" class="link" data-t="${esc(a.t)}" aria-label="Abrir a ficha de ${esc(a.t)}">${esc(a.t)}</button></td>` : c[0] === "e" ? `<td>${esc(a.e)}</td>` : `<td class="num${oculta(c)}">${c[2](val(a, c[0]))}</td>`).join("") + "</tr>").join("") || `<tr><td colspan="${V.cols.length}">Nenhuma ação encontrada para esse código ou nome.</td></tr>`}</tbody></table>`;
      avisarAltura();
    }
    segmento("sel-tab", [["mercado", "Preço e resultado"], ["notas", "Notas por critério"]], "mercado", v => { visao = v; ordem = VISOES[v].ordem; dir = papel[ordem] ? 1 : -1; coluna = v === "mercado" ? "r12" : "combinado";
      $("sel-col").innerHTML = VISOES[v].cols.slice(2).map(c => `<option value="${c[0]}">${c[1]}</option>`).join(""); $("sel-col").value = coluna; desenhar(); });
    $("sel-col").onchange = e => { coluna = ordem = e.target.value; dir = coluna === "pl" || coluna === "pvp" ? 1 : -1; desenhar(); };
    $("tab-acoes").onclick = e => {
      const b = e.target.closest("button[data-k]"); if (!b) return;
      const k = b.dataset.k; dir = ordem === k ? -dir : (papel[k] || k === "pl" || k === "pvp" ? 1 : -1); ordem = k; desenhar();
      $("tab-acoes").querySelector(`button[data-k="${k}"]`).focus({ preventScroll: true });
    };
    $("busca").oninput = desenhar;

    const pedido = new URLSearchParams(location.search).get("acao");
    abrir(D.ac.some(a => a.t === pedido) ? pedido : D.ac[0].t);
    if (location.hash === "#acoes") $("dobra-acoes").open = true;
    if (location.hash.length > 1 && $(location.hash.slice(1))) $(location.hash.slice(1)).scrollIntoView();
    if (window.parent !== window || /[?&]embed=1/.test(location.search)) { document.documentElement.classList.add("embed"); document.querySelector('.abas a[href^="./"]').href = "./?embed=1#mercado"; }
    document.addEventListener("click", e => { if (e.target.closest("[data-fonte]")) for (const k in graficos) { const s = graficos[k].options.scales; s.x.ticks.font = s.y.ticks.font = letra(); graficos[k].update(); } });
    avisarAltura(); window.addEventListener("resize", avisarAltura); setInterval(avisarAltura, 1500);
  }
  const pc1 = x => pct(x[2]) + " em " + x[1] + " meses";

  fetch("data/radar.json?v=" + new Date().toISOString().slice(0, 13)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(iniciar).catch(e => {
    $("atualizado").textContent = ""; console.error(e);
    $("radar").innerHTML = '<p class="texto">Não foi possível carregar o Radar agora. Tente de novo em instantes ou <a href="./">volte ao Boletim</a>.</p>';
  });
})();
