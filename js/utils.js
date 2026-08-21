/**
 * ============================================================
 * utils.js — Funções puras de apoio (formatação, categorias)
 * Sem dependência de DOM. Reaproveitável em qualquer parte do app.
 * ============================================================
 */

const CATEGORIAS = {
  saida: [
    { id: "alimentacao", nome: "Alimentação", emoji: "🍔" },
    { id: "transporte", nome: "Transporte", emoji: "🚌" },
    { id: "moradia", nome: "Moradia", emoji: "🏠" },
    { id: "lazer", nome: "Lazer", emoji: "🎮" },
    { id: "saude", nome: "Saúde", emoji: "💊" },
    { id: "compras", nome: "Compras", emoji: "🛍️" },
    { id: "outros_saida", nome: "Outros", emoji: "📎" },
  ],
  entrada: [
    { id: "salario", nome: "Salário", emoji: "💼" },
    { id: "freelance", nome: "Freelance", emoji: "💻" },
    { id: "presente", nome: "Presente", emoji: "🎁" },
    { id: "outros_entrada", nome: "Outros", emoji: "✨" },
  ],
};

function buscarCategoria(tipo, categoriaId) {
  const lista = CATEGORIAS[tipo] || [];
  return lista.find((c) => c.id === categoriaId) || { nome: categoriaId, emoji: "📎" };
}

function formatarMoeda(valor) {
  return Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatarDataCurta(isoDate) {
  const [ano, mes, dia] = isoDate.split("-");
  return `${dia}/${mes}`;
}

function formatarDataLonga(isoDate) {
  const d = new Date(isoDate + "T00:00:00");
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

function hojeISO() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 10);
}

function chaveMes(isoDate) {
  return isoDate.slice(0, 7); // "YYYY-MM"
}

function nomeMes(chave) {
  const [ano, mes] = chave.split("-");
  const d = new Date(Number(ano), Number(mes) - 1, 1);
  const nome = d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

function agruparPorData(transacoes) {
  const grupos = {};
  for (const t of transacoes) {
    if (!grupos[t.data]) grupos[t.data] = [];
    grupos[t.data].push(t);
  }
  return grupos;
}
