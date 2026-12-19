/* ==========================================================================
   ui-reader.js — Leitor de cards simples: cabeçalho por seção (rótulo de
   autor/diretor, metadados), corpo em Markdown, notas de contexto
   recolhíveis, tags, Conexões / Referenciado em (backlinks automáticos)
   e o aviso suave de quarentena (exercício "sem backspace" da Oficina).
   ========================================================================== */
window.SP = window.SP || {};

SP.reader = (function () {
    var U = SP.util, S = SP.SECOES;

    /* Linha de autoria com os metadados pertinentes a cada seção */
    function autoriaHtml(it) {
        var p = [], m = it.meta || {};
        if (it.autor) p.push('<span>' + SP.nav.rotuloAutor(it.tipo) + ': <b>' + U.esc(it.autor) + '</b></span>');
        if (it.tipo === 'biblia') {
            var l = SP.bibliaLivro(it.subtipo);
            if (l) p.push('<span>Livro: <b>' + U.esc(l.nome) + '</b> (' + l.testamento + ')</span>');
            if (m.referencia) p.push('<span>Referência: <b>' + U.esc(m.referencia) + '</b></span>');
            if (m.traducao) p.push('<span>Tradução: ' + U.esc(m.traducao) + '</span>');
        }
        if (m.livro && it.tipo !== 'biblia') p.push('<span>' + (it.tipo === 'escrita' ? 'Fonte' : 'Livro') + ': <i>' + U.esc(m.livro) + '</i></span>');
        if (m.ano_obra) p.push('<span>' + U.esc(m.ano_obra) + '</span>');
        if (it.tipo === 'cinema' && m.pais) p.push('<span>' + U.esc(m.pais) + '</span>');
        if (m.obra_referencia) p.push('<span>Obra: <i>' + U.esc(m.obra_referencia) + '</i></span>');
        if (it.tema) p.push('<span>Tema: <a class="sp-tag" data-tag="' + U.esc(it.tema) + '">' + U.esc(it.tema) + '</a></span>');
        return p.join('');
    }

    function kickerHtml(it) {
        var sec = S[it.tipo] || { nome: it.tipo };
        return '<div class="sp-kicker">' + U.esc(sec.nome) + ' ' + SP.nav.selosHtml(it) + '</div>';
    }

    function tagsHtml(it) {
        if (!it.tags || !it.tags.length) return '';
        return '<div class="sp-tags-linha">' + it.tags.map(function (t) { return '<a class="sp-tag" data-tag="' + U.esc(t) + '">#' + U.esc(t) + '</a>'; }).join('') + '</div>';
    }

    /* Conexões (saída) e Referenciado em (entrada), calculadas do manifesto.
       Para o dono, notas e diário privados também entram como referências. */
    function backlinks(it) {
        return Promise.all([SP.store.manifesto(), SP.store.privado('notas'), SP.store.privado('diario')]).then(function (r) {
            var pub = r[0], priv = r[1].concat(r[2]);
            var todos = pub.concat(priv);
            var saida = (it.conexoes || []).map(function (id) { return todos.find(function (x) { return x.id === id; }); }).filter(Boolean);
            var entrada = todos.filter(function (x) { return x.id !== it.id && (x.conexoes || []).indexOf(it.id) >= 0; });
            if (!saida.length && !entrada.length) return '';
            function lista(l) {
                if (!l.length) return '<p class="sp-mudo sp-peq">—</p>';
                return l.map(function (x) {
                    if (S[x.tipo] && S[x.tipo].privado) {
                        return '<button class="sp-li" data-href="#/' + x.tipo + '/' + x.id + '" style="--sec-cor:' + S[x.tipo].cor + '"><span class="sp-li-tit">🔒 ' + U.esc(x.titulo || 'Nota sem título') + '</span><span class="sp-li-sub">' + U.esc(S[x.tipo].nome) + '</span></button>';
                    }
                    return SP.nav.liHtml(x, null, false);
                }).join('');
            }
            return '<section class="sp-backlinks"><div><h4>Conexões</h4>' + lista(saida) + '</div><div><h4>Referenciado em</h4>' + lista(entrada) + '</div></section>';
        });
    }

    /* Quarentena: devolve true se o item ainda está "de molho" */
    function emQuarentena(it) {
        var q = it && it.meta && it.meta.quarentena_ate;
        return !!q && q > U.hoje();
    }
    /* Renderiza o aviso suave; chama aoAbrir() se a pessoa insistir */
    function avisoQuarentena(container, it, aoAbrir) {
        container.innerHTML = '<div class="sp-artigo"><div class="sp-aviso">' +
            '<b>⏳ Este texto está em quarentena até ' + U.esc(U.fmtData(it.meta.quarentena_ate)) + '.</b>' +
            '<span>A ideia do exercício é reler com olhos frescos. Abrir agora pode estragar a distância.</span>' +
            '<button class="sp-btn" data-abrir-mesmo>Abrir mesmo assim</button></div></div>';
        container.querySelector('[data-abrir-mesmo]').onclick = aoAbrir;
    }

    /* Abre um card público no painel do leitor */
    function abrir(tipo, id, pane) {
        pane.innerHTML = '<div class="sp-carregando">Carregando…</div>';
        pane.scrollTop = 0;
        SP.store.item(id).then(function (it) {
            if (!it || it.tipo !== tipo) {
                pane.innerHTML = '<div class="sp-leitor-vazio"><b>Item não encontrado.</b><button class="sp-btn" data-href="#/secao/' + tipo + '">Voltar à lista</button></div>';
                return;
            }
            if (it.formato === 'obra') { location.hash = '#/obra/' + it.id; return; }
            var sec = S[tipo], m = it.meta || {};
            var dono = SP.auth.ehDono();
            pane.innerHTML = '<article class="sp-artigo" style="--sec-cor:' + sec.cor + '">' +
                '<div class="sp-artigo-acoes"><button class="sp-btn peq sp-voltar-mob" data-href="#/secao/' + tipo + '">‹ ' + U.esc(sec.nome) + '</button><span class="sp-espaco"></span>' +
                (dono ? '<button class="sp-btn peq" data-editar>✏️ Editar</button><button class="sp-btn peq perigo" data-excluir>🗑️ Excluir</button>' : '') + '</div>' +
                kickerHtml(it) +
                '<h1 class="sp-titulo">' + U.esc(it.titulo || '(sem título)') + '</h1>' +
                '<div class="sp-autoria">' + autoriaHtml(it) + '</div>' +
                (it.resumo ? '<p class="sp-resumo">' + U.esc(it.resumo) + '</p>' : '') +
                '<div class="sp-texto' + (tipo === 'poesia' ? ' sp-poesia' : '') + '">' + (SP.md.render(it.corpo_md, { poesia: tipo === 'poesia' }) || '<p class="sp-mudo">(sem texto)</p>') + '</div>' +
                (m.notas_contexto_md ? '<details class="sp-contexto"><summary>Notas de contexto</summary><div class="sp-texto">' + SP.md.render(m.notas_contexto_md) + '</div></details>' : '') +
                tagsHtml(it) +
                '<div data-backlinks></div>' +
                '<p class="sp-mudo sp-peq" style="margin-top:22px">Atualizado em ' + U.esc(U.fmtData(it.atualizado_em, true)) + '</p>' +
                '</article>';
            backlinks(it).then(function (h) { var b = pane.querySelector('[data-backlinks]'); if (b) b.innerHTML = h; });
            if (dono) {
                pane.querySelector('[data-editar]').onclick = function () { SP.cms.editarCard(it); };
                pane.querySelector('[data-excluir]').onclick = function () { SP.cms.excluir(it); };
            }
        }).catch(function (e) {
            pane.innerHTML = '<div class="sp-vazio">Erro ao abrir: ' + U.esc(e.message) + '</div>';
        });
    }

    return { abrir: abrir, backlinks: backlinks, autoriaHtml: autoriaHtml, tagsHtml: tagsHtml, emQuarentena: emQuarentena, avisoQuarentena: avisoQuarentena };
})();
