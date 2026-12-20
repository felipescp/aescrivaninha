/* ==========================================================================
   config.js — Credenciais do Firebase, OWNER_UID, detecção do modo ?lab=1,
   catálogo das seções/blocos e utilitários compartilhados (SP.util).
   Todos os módulos vivem no namespace global window.SP (sem bundler).
   ========================================================================== */
window.SP = window.SP || {};

SP.config = (function () {
    var host = location.hostname;
    var local = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
    var lab = local && /[?&]lab=1(&|$)/.test(location.search);
    var labVisitante = false;
    try { labVisitante = lab && (/[?&]visitante=1(&|$)/.test(location.search) || localStorage.getItem('sp_v1__lab_visitante') === '1'); } catch (e) {}

    return {
        // ── Cole aqui a configuração do app Web do seu projeto Firebase
        //    (Console → Configurações do projeto → Seus apps → SDK do Firebase).
        FIREBASE: {
            apiKey: 'AIzaSyBH6XORIEiCIZG0Sz9knw0kGu4nfn7SO6U',
            authDomain: 'a-escrivaninha.firebaseapp.com',
            projectId: 'a-escrivaninha',
            storageBucket: 'a-escrivaninha.firebasestorage.app',
            messagingSenderId: '455715764116',
            appId: '1:455715764116:web:e345be96c28985020a4181'
        },
        // ── UID do proprietário (o mesmo valor que vai em storage.rules e
        //    firestore.rules). Veja no README como obtê-lo.
        OWNER_UID: 'DOFsMlrjOuMQuL3QBUQAztrDFZh1',
        SDK: 'https://www.gstatic.com/firebasejs/10.14.1/',
        LAB: lab,                       // localhost + ?lab=1 → sem Firebase, dados em localStorage
        LAB_VISITANTE: labVisitante,    // no lab: simula a visão de um visitante logado
        PREFIXO: 'sp_v1__',             // prefixo de todas as chaves de localStorage
        NOME_SITE: 'Acervo'
    };
})();

/* Firebase configurado? (evita tentar logar com os placeholders) */
SP.config.firebaseConfigurado = function () {
    return !/COLE_|SEU-PROJETO/.test(SP.config.FIREBASE.apiKey + SP.config.FIREBASE.projectId);
};

/* ── Catálogo das seções ──────────────────────────────────────────────────
   modos: organização disponível no seletor segmentado (o 1º é o padrão).
   rotuloAutor: como o campo "autor" aparece (Cinema → "Diretor").        */
SP.SECOES = {
    diario:     { nome: 'Diário Pessoal',      mono: 'DI', cor: '#b45309', bloco: 'pessoal', privado: true },
    notas:      { nome: 'Notas e Oficina',     mono: 'NO', cor: '#a16207', bloco: 'pessoal', privado: true },
    poesia:     { nome: 'Poesia',              mono: 'PO', cor: '#be185d', bloco: 'letras', modos: ['autor', 'titulos', 'temas'], rotuloAutor: 'Autor', hierarquiaLivro: true },
    literatura: { nome: 'Literatura',          mono: 'LI', cor: '#9333ea', bloco: 'letras', modos: ['autor', 'titulos', 'temas'], rotuloAutor: 'Autor', hierarquiaLivro: true },
    cinema:     { nome: 'Cinema',              mono: 'CI', cor: '#dc2626', bloco: 'letras', modos: ['temas', 'autor', 'titulos'], rotuloAutor: 'Diretor' },
    critica:    { nome: 'Crítica',             mono: 'CR', cor: '#ea580c', bloco: 'letras', modos: ['temas', 'autor', 'titulos'], rotuloAutor: 'Autor' },
    escrita:    { nome: 'Escrita e Criação',   mono: 'EC', cor: '#0d9488', bloco: 'letras', modos: ['temas', 'autor', 'titulos'], rotuloAutor: 'Autor' },
    filosofia:  { nome: 'Filosofia',           mono: 'FI', cor: '#2563eb', bloco: 'pensamento', modos: ['temas', 'autor', 'titulos'], rotuloAutor: 'Autor' },
    sociologia: { nome: 'Sociologia',          mono: 'SO', cor: '#0891b2', bloco: 'pensamento', modos: ['temas', 'autor', 'titulos'], rotuloAutor: 'Autor' },
    biblia:     { nome: 'Bíblia',              mono: 'BI', cor: '#4f46e5', bloco: 'pensamento', modos: ['livro', 'temas', 'titulos'], rotuloAutor: 'Autor' }
};
SP.TIPOS_PUBLICOS = ['poesia', 'literatura', 'cinema', 'critica', 'escrita', 'filosofia', 'sociologia', 'biblia'];
SP.BLOCOS = [
    { id: 'pessoal',    titulo: 'Pessoal',                 cor: '#b45309', privado: true, secoes: ['diario', 'notas'] },
    { id: 'letras',     titulo: 'Letras & Artes',          cor: '#be185d', secoes: ['poesia', 'literatura', 'cinema', 'critica', 'escrita'] },
    { id: 'pensamento', titulo: 'Pensamento & Escrituras', cor: '#2563eb', secoes: ['filosofia', 'sociologia', 'biblia'] },
    { id: 'explorar',   titulo: 'Explorar',                cor: '#334155', explorar: true }
];
SP.EXPLORAR = [
    { id: 'estante', nome: 'Estante', mono: 'ES', cor: '#475569' },
    { id: 'autores', nome: 'Autores', mono: 'AU', cor: '#475569' },
    { id: 'temas',   nome: 'Temas / Tags', mono: 'TT', cor: '#475569' }
];
SP.MODOS_ROTULO = { autor: 'Por Autor', titulos: 'Por Títulos', temas: 'Por Temas', livro: 'Por Livro' };
SP.SUBTIPOS = {
    literatura: [['romance', 'Romance'], ['conto', 'Conto'], ['cronica', 'Crônica']],
    notas: [['avulsa', 'Avulsa'], ['restricao', 'Restrição'], ['inventario', 'Inventário'], ['sem_backspace', 'Sem Backspace'], ['esqueleto', 'Esqueleto'], ['fragmento', 'Fragmento']]
};
SP.OBJETOS_CRITICA = [['literatura', 'Literatura'], ['poesia', 'Poesia'], ['cinema', 'Cinema'], ['cultura', 'Cultura']];
SP.CATEGORIAS_PENSAMENTO = [['obra', 'Obra Completa'], ['fichamento', 'Fichamento'], ['conceito', 'Conceito']];

/* ── Utilitários ─────────────────────────────────────────────────────────── */
SP.util = (function () {
    var P = SP.config.PREFIXO;
    var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    var PREFIXO_ID = { diario: 'dia', notas: 'not', poesia: 'poe', literatura: 'lit', cinema: 'cin', critica: 'cri', escrita: 'esc', filosofia: 'fil', sociologia: 'soc', biblia: 'bib' };

    function dois(n) { return String(n).padStart(2, '0'); }
    function dataLocal(d) { return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate()); }

    return {
        MESES: MESES,
        /* Escapa texto para HTML */
        esc: function (s) {
            return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
                return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
            });
        },
        hoje: function () { return dataLocal(new Date()); },
        amanha: function () { var d = new Date(); d.setDate(d.getDate() + 1); return dataLocal(d); },
        agoraISO: function () { return new Date().toISOString(); },
        /* id no formato "esc-20261219-a1b2" */
        gerarId: function (tipo) {
            var p = PREFIXO_ID[tipo] || 'itm';
            return p + '-' + dataLocal(new Date()).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6);
        },
        /* minúsculas, sem acentos (para busca e ordenação) */
        norm: function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); },
        comparar: function (a, b) { return String(a || '').localeCompare(String(b || ''), 'pt-BR', { sensitivity: 'base' }); },
        debounce: function (fn, ms) {
            var t;
            var f = function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); };
            f.agora = function () { clearTimeout(t); fn(); };
            return f;
        },
        /* "2026-12-19" ou ISO → "19 de dezembro de 2026" (curto: "19 dez. 2026") */
        fmtData: function (s, curto) {
            if (!s) return '';
            // Data pura (AAAA-MM-DD) é lida no fuso local; ISO completo, como instante.
            var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})$/);
            var d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(s);
            if (isNaN(d)) return String(s);
            return curto ? d.getDate() + ' ' + MESES[d.getMonth()].slice(0, 3) + '. ' + d.getFullYear()
                         : d.getDate() + ' de ' + MESES[d.getMonth()] + ' de ' + d.getFullYear();
        },
        fmtHora: function (iso) { var d = new Date(iso); return isNaN(d) ? '' : dois(d.getHours()) + ':' + dois(d.getMinutes()); },
        lsGet: function (k, padrao) {
            try { var v = localStorage.getItem(P + k); return v == null ? padrao : JSON.parse(v); } catch (e) { return padrao; }
        },
        lsSet: function (k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { console.warn('[SP] localStorage cheio?', e); } },
        lsDel: function (k) { try { localStorage.removeItem(P + k); } catch (e) {} },
        contarPalavras: function (t) { var m = String(t || '').trim().match(/\S+/g); return m ? m.length : 0; },
        contarLinhas: function (t) { t = String(t || ''); return t.trim() ? t.replace(/\n+$/, '').split('\n').length : 0; },
        /* Cópia profunda via JSON (remove undefined, que o Firestore recusa) */
        clonar: function (o) { return o == null ? o : JSON.parse(JSON.stringify(o)); },
        toast: function (msg, tipo) {
            var box = document.getElementById('sp-toasts');
            if (!box) return;
            var el = document.createElement('div');
            el.className = 'sp-toast' + (tipo ? ' ' + tipo : '');
            el.textContent = msg;
            box.appendChild(el);
            setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, tipo === 'erro' ? 5200 : 2600);
            setTimeout(function () { el.remove(); }, tipo === 'erro' ? 5600 : 3000);
        },
        /* Baixa um objeto como arquivo .json */
        baixarJSON: function (obj, nome) {
            var blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = nome;
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
        },
        /* Carrega um <script> uma única vez */
        carregarScript: (function () {
            var cache = {};
            return function (src) {
                if (!cache[src]) cache[src] = new Promise(function (ok, falha) {
                    var s = document.createElement('script');
                    s.src = src; s.onload = ok;
                    s.onerror = function () { delete cache[src]; falha(new Error('Falha ao carregar ' + src)); };
                    document.head.appendChild(s);
                });
                return cache[src];
            };
        })()
    };
})();
