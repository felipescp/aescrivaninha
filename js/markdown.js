/* ==========================================================================
   markdown.js — Wrapper seguro de Markdown (marked.js + DOMPurify via CDN).
   • Nunca injeta HTML sem sanitizar: se o DOMPurify não carregar, cai num
     renderizador mínimo que escapa tudo (parágrafos + quebras de linha).
   • Poesia: os versos são preservados pelo CSS (.sp-poesia p → pre-wrap),
     então aqui só garantimos que o texto não perca recuos no início dos versos.
   ========================================================================== */
window.SP = window.SP || {};

SP.md = (function () {
    var U = SP.util;

    function fallback(md) {
        return String(md).split(/\n{2,}/).map(function (p) {
            return '<p>' + U.esc(p).replace(/\n/g, '<br>') + '</p>';
        }).join('');
    }

    /* Recuos de verso: espaços no início de linha viram espaços não
       separáveis para o Markdown não descartá-los (nem virar bloco de código). */
    function protegerRecuos(md) {
        return String(md).replace(/^( {1,})(?=\S)/gm, function (m) { return m.replace(/ /g, '\u00a0'); });
    }

    function render(md, opcoes) {
        opcoes = opcoes || {};
        if (md == null || md === '') return '';
        var fonte = opcoes.poesia ? protegerRecuos(md) : String(md);
        if (!window.marked || !window.DOMPurify) return fallback(fonte);
        try {
            var html = window.marked.parse(fonte, { gfm: true, breaks: !!opcoes.quebras });
            return window.DOMPurify.sanitize(html, { USE_PROFILES: { html: true } });
        } catch (e) {
            console.warn('[MD] Falha ao renderizar, usando texto simples:', e);
            return fallback(fonte);
        }
    }

    /* Texto puro (para resumos, contagens e busca) */
    function texto(md) {
        var d = document.createElement('div');
        d.innerHTML = render(md);
        return d.textContent || '';
    }

    return { render: render, texto: texto };
})();
