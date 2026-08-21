/**
 * ============================================================
 * DB.js — Camada de dados ("backend" local)
 * ------------------------------------------------------------
 * Nenhum servidor, nenhum banco real: usamos o localStorage do
 * navegador como armazenamento nativo, persistente e 100% offline.
 * O restante do app (app.js) NUNCA acessa localStorage direto —
 * sempre passa por aqui, como se isso fosse uma API.
 * ============================================================
 */

const DB = (() => {
  const STORAGE_KEY = "controle-gastos:transacoes:v1";

  function _lerTudo() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (erro) {
      console.error("[DB] Falha ao ler dados locais:", erro);
      return [];
    }
  }

  function _salvarTudo(lista) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
      return true;
    } catch (erro) {
      console.error("[DB] Falha ao salvar dados locais:", erro);
      return false;
    }
  }

  function _gerarId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "id-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  }

  /** Retorna todas as transações, mais recentes primeiro */
  function listar() {
    return _lerTudo().sort((a, b) => {
      const diffData = new Date(b.data) - new Date(a.data);
      if (diffData !== 0) return diffData;
      return b.criadoEm - a.criadoEm;
    });
  }

  /** Adiciona uma nova transação. Retorna o registro criado. */
  function adicionar({ tipo, descricao, valor, categoria, data }) {
    const lista = _lerTudo();
    const registro = {
      id: _gerarId(),
      tipo, // "entrada" | "saida"
      descricao: (descricao || "").trim(),
      valor: Math.abs(Number(valor) || 0),
      categoria,
      data, // "YYYY-MM-DD"
      criadoEm: Date.now(),
    };
    lista.push(registro);
    _salvarTudo(lista);
    return registro;
  }

  /** Remove uma transação pelo id */
  function remover(id) {
    const lista = _lerTudo().filter((t) => t.id !== id);
    return _salvarTudo(lista);
  }

  /** Apaga tudo (usado no botão "zerar dados") */
  function limparTudo() {
    return _salvarTudo([]);
  }

  /** Exporta tudo como JSON (para backup manual do usuário) */
  function exportarJSON() {
    return JSON.stringify(_lerTudo(), null, 2);
  }

  return { listar, adicionar, remover, limparTudo, exportarJSON };
})();
