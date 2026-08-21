/**
 * ============================================================
 * app.js — Camada de interface (frontend)
 * ------------------------------------------------------------
 * Único arquivo que toca no DOM. Toda leitura/escrita de dados
 * passa pelo objeto DB (js/db.js). Formatação vem de utils.js.
 * ============================================================
 */

const Estado = {
  mesAtual: chaveMes(hojeISO()),
  tipoSelecionado: "saida",
};

const el = {
  saldoValor: document.getElementById("saldo-valor"),
  saldoEntradas: document.getElementById("saldo-entradas"),
  saldoSaidas: document.getElementById("saldo-saidas"),
  mesLabel: document.getElementById("seletor-mes-label"),
  btnMesAnterior: document.getElementById("btn-mes-anterior"),
  btnMesProximo: document.getElementById("btn-mes-proximo"),
  tabExtrato: document.getElementById("tab-extrato"),
  tabResumo: document.getElementById("tab-resumo"),
  painelExtrato: document.getElementById("painel-extrato"),
  painelResumo: document.getElementById("painel-resumo"),
  listaRecibo: document.getElementById("lista-recibo"),
  estadoVazio: document.getElementById("estado-vazio"),
  resumoCategorias: document.getElementById("resumo-categorias"),
  resumoVazio: document.getElementById("resumo-vazio"),
  btnAbrirModal: document.getElementById("btn-abrir-modal"),
  modal: document.getElementById("modal-transacao"),
  modalFundo: document.getElementById("modal-fundo"),
  form: document.getElementById("form-transacao"),
  btnFecharModal: document.getElementById("btn-fechar-modal"),
  toggleEntrada: document.getElementById("toggle-entrada"),
  toggleSaida: document.getElementById("toggle-saida"),
  campoDescricao: document.getElementById("campo-descricao"),
  campoValor: document.getElementById("campo-valor"),
  campoData: document.getElementById("campo-data"),
  gradeCategorias: document.getElementById("grade-categorias"),
  campoCategoriaOculto: document.getElementById("campo-categoria-oculto"),
  tituloModal: document.getElementById("titulo-modal"),
};

// ---------- Mês: navegação ----------

function trocarMes(delta) {
  const [ano, mes] = Estado.mesAtual.split("-").map(Number);
  const d = new Date(ano, mes - 1 + delta, 1);
  Estado.mesAtual = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  renderizarTudo();
}

// ---------- Cálculos ----------

function transacoesDoMes() {
  return DB.listar().filter((t) => chaveMes(t.data) === Estado.mesAtual);
}

function calcularTotais(transacoes) {
  let entradas = 0;
  let saidas = 0;
  for (const t of transacoes) {
    if (t.tipo === "entrada") entradas += t.valor;
    else saidas += t.valor;
  }
  return { entradas, saidas, saldo: entradas - saidas };
}

// ---------- Render: cabeçalho / mostrador LCD ----------

function renderCabecalho() {
  el.mesLabel.textContent = nomeMes(Estado.mesAtual);
  const totais = calcularTotais(transacoesDoMes());

  el.saldoValor.textContent = formatarMoeda(totais.saldo);
  el.saldoValor.classList.toggle("text-[var(--lcd-neg)]", totais.saldo < 0);
  el.saldoValor.classList.toggle("text-[var(--lcd-pos)]", totais.saldo >= 0);

  el.saldoEntradas.textContent = formatarMoeda(totais.entradas);
  el.saldoSaidas.textContent = formatarMoeda(totais.saidas);
}

// ---------- Render: recibo (extrato) ----------

function linhaTransacaoHTML(t) {
  const cat = buscarCategoria(t.tipo, t.categoria);
  const sinal = t.tipo === "entrada" ? "+" : "\u2212";
  const corValor = t.tipo === "entrada" ? "text-[var(--verde-cash)]" : "text-[var(--vermelho-selo)]";
  return `
    <li class="recibo-linha" data-id="${t.id}">
      <div class="flex items-start justify-between gap-3 py-2.5">
        <div class="flex items-start gap-2.5 min-w-0">
          <span class="selo-categoria shrink-0" title="${cat.nome}">${cat.emoji}</span>
          <div class="min-w-0">
            <p class="font-mono text-[13px] text-[var(--tinta)] truncate">${escapeHTML(t.descricao || cat.nome)}</p>
            <p class="font-mono text-[11px] text-[var(--tinta-suave)] tracking-wide">${cat.nome.toUpperCase()}</p>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <span class="font-mono text-[13px] font-semibold ${corValor}">${sinal} ${formatarMoeda(t.valor)}</span>
          <button class="btn-remover" data-id="${t.id}" aria-label="Remover lançamento">✕</button>
        </div>
      </div>
    </li>`;
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function renderRecibo() {
  const transacoes = transacoesDoMes();

  if (transacoes.length === 0) {
    el.listaRecibo.innerHTML = "";
    el.estadoVazio.classList.remove("hidden");
    return;
  }
  el.estadoVazio.classList.add("hidden");

  const grupos = agruparPorData(transacoes);
  const datasOrdenadas = Object.keys(grupos).sort((a, b) => new Date(b) - new Date(a));

  el.listaRecibo.innerHTML = datasOrdenadas
    .map((data) => {
      const linhas = grupos[data].map(linhaTransacaoHTML).join("");
      return `
        <div class="mb-1">
          <p class="text-center font-mono text-[10px] tracking-[0.2em] text-[var(--tinta-suave)] py-2 border-b border-dashed border-[var(--papel-sombra)]">
            ${formatarDataLonga(data)}
          </p>
          <ul class="divide-y divide-dashed divide-[var(--papel-sombra)]">${linhas}</ul>
        </div>`;
    })
    .join("");

  document.querySelectorAll(".btn-remover").forEach((btn) => {
    btn.addEventListener("click", () => {
      const linha = btn.closest(".recibo-linha");
      linha.classList.add("recibo-linha--saindo");
      setTimeout(() => {
        DB.remover(btn.dataset.id);
        renderizarTudo();
      }, 180);
    });
  });
}

// ---------- Render: resumo por categoria ----------

function renderResumo() {
  const transacoes = transacoesDoMes().filter((t) => t.tipo === "saida");
  const totalSaidas = transacoes.reduce((s, t) => s + t.valor, 0);

  if (transacoes.length === 0) {
    el.resumoCategorias.innerHTML = "";
    el.resumoVazio.classList.remove("hidden");
    return;
  }
  el.resumoVazio.classList.add("hidden");

  const porCategoria = {};
  for (const t of transacoes) {
    porCategoria[t.categoria] = (porCategoria[t.categoria] || 0) + t.valor;
  }

  const ordenado = Object.entries(porCategoria).sort((a, b) => b[1] - a[1]);

  el.resumoCategorias.innerHTML = ordenado
    .map(([catId, valor]) => {
      const cat = buscarCategoria("saida", catId);
      const pct = totalSaidas > 0 ? Math.round((valor / totalSaidas) * 100) : 0;
      return `
        <div class="mb-4">
          <div class="flex items-center justify-between mb-1.5">
            <span class="font-mono text-[12px] text-white/85 flex items-center gap-1.5">
              <span>${cat.emoji}</span>${cat.nome}
            </span>
            <span class="font-mono text-[12px] text-white/45">${formatarMoeda(valor)} · ${pct}%</span>
          </div>
          <div class="barra-trilho">
            <div class="barra-preenchimento" style="width:${pct}%"></div>
          </div>
        </div>`;
    })
    .join("");
}

function renderizarTudo() {
  renderCabecalho();
  renderRecibo();
  renderResumo();
}

// ---------- Abas ----------

function trocarAba(nome) {
  const extratoAtivo = nome === "extrato";
  el.painelExtrato.classList.toggle("hidden", !extratoAtivo);
  el.painelResumo.classList.toggle("hidden", extratoAtivo);
  el.tabExtrato.classList.toggle("aba-ativa", extratoAtivo);
  el.tabResumo.classList.toggle("aba-ativa", !extratoAtivo);
}

// ---------- Modal / formulário ----------

function popularGradeCategorias() {
  const lista = CATEGORIAS[Estado.tipoSelecionado];
  el.gradeCategorias.innerHTML = lista
    .map(
      (c, i) => `
      <button type="button" class="chip-categoria ${i === 0 ? "chip-categoria--ativa" : ""}" data-cat="${c.id}">
        <span class="text-base">${c.emoji}</span>
        <span>${c.nome}</span>
      </button>`
    )
    .join("");
  el.campoCategoriaOculto.value = lista[0].id;

  el.gradeCategorias.querySelectorAll(".chip-categoria").forEach((chip) => {
    chip.addEventListener("click", () => {
      el.gradeCategorias.querySelectorAll(".chip-categoria").forEach((c) => c.classList.remove("chip-categoria--ativa"));
      chip.classList.add("chip-categoria--ativa");
      el.campoCategoriaOculto.value = chip.dataset.cat;
    });
  });
}

function selecionarTipo(tipo) {
  Estado.tipoSelecionado = tipo;
  el.toggleEntrada.classList.toggle("toggle-tipo--ativa-entrada", tipo === "entrada");
  el.toggleSaida.classList.toggle("toggle-tipo--ativa-saida", tipo === "saida");
  el.tituloModal.textContent = tipo === "entrada" ? "Nova entrada" : "Novo gasto";
  popularGradeCategorias();
}

function abrirModal() {
  el.campoData.value = hojeISO();
  el.campoDescricao.value = "";
  el.campoValor.value = "";
  selecionarTipo("saida");
  el.modal.classList.remove("hidden");
  requestAnimationFrame(() => el.modal.classList.add("modal--visivel"));
  setTimeout(() => el.campoDescricao.focus(), 200);
}

function fecharModal() {
  el.modal.classList.remove("modal--visivel");
  setTimeout(() => el.modal.classList.add("hidden"), 200);
}

function handleSubmit(evento) {
  evento.preventDefault();
  const valor = parseFloat(el.campoValor.value.replace(",", "."));
  if (!valor || valor <= 0) {
    el.campoValor.focus();
    return;
  }
  DB.adicionar({
    tipo: Estado.tipoSelecionado,
    descricao: el.campoDescricao.value,
    valor,
    categoria: el.campoCategoriaOculto.value,
    data: el.campoData.value || hojeISO(),
  });
  fecharModal();
  Estado.mesAtual = chaveMes(el.campoData.value || hojeISO());
  renderizarTudo();
}

// ---------- Inicialização ----------

function init() {
  el.btnMesAnterior.addEventListener("click", () => trocarMes(-1));
  el.btnMesProximo.addEventListener("click", () => trocarMes(1));
  el.tabExtrato.addEventListener("click", () => trocarAba("extrato"));
  el.tabResumo.addEventListener("click", () => trocarAba("resumo"));
  el.btnAbrirModal.addEventListener("click", abrirModal);
  el.btnFecharModal.addEventListener("click", fecharModal);
  el.modalFundo.addEventListener("click", fecharModal);
  el.toggleEntrada.addEventListener("click", () => selecionarTipo("entrada"));
  el.toggleSaida.addEventListener("click", () => selecionarTipo("saida"));
  el.form.addEventListener("submit", handleSubmit);

  renderizarTudo();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

document.addEventListener("DOMContentLoaded", init);
