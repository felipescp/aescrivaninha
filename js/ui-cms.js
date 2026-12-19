/* ==========================================================================
   ui-cms.js — CMS embutido (somente OWNER_UID):
     • "+ Novo" → Novo Card | Nova Obra Completa (+ atalhos Diário/Oficina);
     • Editor de Card: tipo/subtipo, autocomplete de autor e tema (manifesto),
       Markdown Escrever/Prévia, metadados por seção, tags e conexões;
       tipo "notas" → abre na Oficina; "diario" → Escrever hoje;
     • Editor de Obra Completa: metadados + gerenciador de capítulos
       (adicionar, reordenar, editar) + importar o texto inteiro dividindo
       por cabeçalhos # / ##;
     • Pipeline de salvamento (SP.store.salvarItem): seção → obra → manifesto,
       com toast e sem recarregar a página;
     • Backup consolidado e importação em lote (merge por id).
   ========================================================================== */
window.SP = window.SP || {};

SP.cms = (function () {
    var U = SP.util, S = SP.SECOES;

    function exigirDono() { if (!SP.auth.ehDono()) { U.toast('Somente o proprietário pode editar.', 'erro'); return false; } return true; }

    /* Recarrega a visão atual depois de publicar/excluir */
    function atualizarTudo(hashDestino) {
        SP.nav.resetarSecao();
        SP.obra.sair();
        SP.nav.renderLateral();
        if (hashDestino && location.hash !== hashDestino) location.hash = hashDestino;
        else SP.app.rotear();
    }

    /* ═════════════ + NOVO ═════════════ */
    function abrirNovo(tipoSugerido) {
        if (!exigirDono()) return;
        var tipo = SP.TIPOS_PUBLICOS.indexOf(tipoSugerido) >= 0 ? tipoSugerido : null;
        var caixa = SP.ui.modal('Criar', '<div class="sp-grade2">' +
            '<button class="sp-cartao" data-op="card" style="--sec-cor:var(--app-primary)"><span class="sp-k">Acervo público</span><b>🗂 Novo Card</b><span>Poema, ensaio, crítica, fichamento, comentário…</span></button>' +
            '<button class="sp-cartao" data-op="obra" style="--sec-cor:var(--app-primary)"><span class="sp-k">Acervo público</span><b>📖 Nova Obra Completa</b><span>Texto integral dividido em capítulos</span></button>' +
            '<button class="sp-cartao" data-op="diario" style="--sec-cor:' + S.diario.cor + '"><span class="sp-k">Privado</span><b>✍️ Entrada de diário</b><span>Abre a página de hoje</span></button>' +
            '<button class="sp-cartao" data-op="notas" style="--sec-cor:' + S.notas.cor + '"><span class="sp-k">Privado</span><b>🧪 Nota / Oficina</b><span>Avulsa ou um dos 5 exercícios</span></button></div>' +
            (tipo ? '<p class="sp-mudo sp-peq">Seção sugerida: <b>' + U.esc(S[tipo].nome) + '</b></p>' : ''), { fecharFora: true });
        caixa.onclick = function (e) {
            var b = e.target.closest('[data-op]'); if (!b) return;
            var op = b.getAttribute('data-op');
            SP.ui.fechar();
            if (op === 'card') editarCard({ tipo: tipo || 'poesia' });
            else if (op === 'obra') editarObra(null, { tipo: tipo || 'literatura' });
            else if (op === 'diario') location.hash = '#/diario/hoje';
            else location.hash = '#/notas/novo';
        };
    }

    /* ═════════════ COMPONENTES DO FORMULÁRIO ═════════════ */
    function opcoes(lista, atual) {
        return lista.map(function (o) { return '<option value="' + U.esc(o[0]) + '"' + (String(atual) === String(o[0]) ? ' selected' : '') + '>' + U.esc(o[1]) + '</option>'; }).join('');
    }
    function opcoesTipo(atual, incluirPrivados) {
        var l = SP.TIPOS_PUBLICOS.map(function (t) { return [t, S[t].nome]; });
        if (incluirPrivados) l = l.concat([['notas', 'Notas (abre na Oficina)'], ['diario', 'Diário (abre a página de hoje)']]);
        return opcoes(l, atual);
    }
    function subtipoHtml(tipo, atual) {
        if (tipo === 'literatura') return '<div class="sp-campo"><label>Subtipo</label><select class="sp-select" data-f="subtipo">' + opcoes(SP.SUBTIPOS.literatura, atual || 'conto') + '</select></div>';
        if (tipo === 'biblia') {
            var at = SP.BIBLIA.filter(function (l) { return l.testamento === 'AT'; }), nt = SP.BIBLIA.filter(function (l) { return l.testamento === 'NT'; });
            function g(rot, ls) { return '<optgroup label="' + rot + '">' + ls.map(function (l) { return '<option value="' + l.sigla + '"' + (atual === l.sigla ? ' selected' : '') + '>' + U.esc(l.nome) + '</option>'; }).join('') + '</optgroup>'; }
            return '<div class="sp-campo"><label>Livro</label><select class="sp-select" data-f="subtipo">' + g('Antigo Testamento (46)', at) + g('Novo Testamento (27)', nt) + '</select></div>';
        }
        return '<div class="sp-campo"><label>Subtipo</label><input class="sp-input" value="—" readonly></div>';
    }
    /* Campos de meta pertinentes a cada seção */
    function metaHtml(tipo, m, ehObra) {
        m = m || {};
        function inp(chave, rot, tipoInput, ph) {
            return '<div class="sp-campo"><label>' + rot + '</label><input class="sp-input" data-m="' + chave + '"' + (tipoInput ? ' type="' + tipoInput + '"' : '') + ' value="' + U.esc(m[chave] == null ? '' : m[chave]) + '" placeholder="' + U.esc(ph || '') + '"></div>';
        }
        function ctx() { return '<div class="sp-campo"><label>Notas de contexto (públicas, recolhíveis · Markdown)</label><textarea class="sp-textarea" data-m="notas_contexto_md" style="min-height:80px">' + U.esc(m.notas_contexto_md || '') + '</textarea></div>'; }
        var h = '';
        if (tipo === 'poesia' || tipo === 'literatura') h = '<div class="sp-grade2">' + inp('ano_obra', 'Ano', 'number') + inp('livro', 'Livro / coletânea', '', 'usado em Autor → Livro → Texto') + '</div>' + ctx();
        else if (tipo === 'cinema') h = '<div class="sp-grade2">' + inp('ano_obra', 'Ano', 'number') + inp('pais', 'País') + '</div>' + ctx();
        else if (tipo === 'critica') h = '<div class="sp-campo"><label>Objeto da crítica</label><select class="sp-select" data-m="objeto_critica">' + opcoes(SP.OBJETOS_CRITICA, m.objeto_critica || 'literatura') + '</select></div>';
        else if (tipo === 'escrita') h = '<div class="sp-grade2">' + inp('ano_obra', 'Ano', 'number') + inp('livro', 'Fonte (livro, carta, entrevista)') + '</div>' + ctx();
        else if (tipo === 'filosofia' || tipo === 'sociologia') h = '<div class="sp-grade3"><div class="sp-campo"><label>Categoria</label><select class="sp-select" data-m="categoria_pensamento">' +
            opcoes(SP.CATEGORIAS_PENSAMENTO, m.categoria_pensamento || (ehObra ? 'obra' : 'fichamento')) + '</select></div>' + inp('ano_obra', 'Ano', 'number') + inp('obra_referencia', 'Obra de referência') + '</div>';
        else if (tipo === 'biblia') h = '<div class="sp-grade2">' + inp('referencia', 'Referência', '', 'Jo 14,1-14') + inp('traducao', 'Tradução', '', 'Bíblia de Jerusalém') + '</div>' + ctx();
        return '<span class="sp-rotulo">Metadados de ' + U.esc(S[tipo].nome) + '</span>' + h;
    }
    function coletarMeta(caixa, tipo, base) {
        var m = U.clonar(base || {}) || {};
        caixa.querySelectorAll('[data-m]').forEach(function (el) {
            var k = el.getAttribute('data-m'), v = el.value;
            if (el.type === 'number') v = v === '' ? null : +v;
            else v = v.trim ? v.trim() : v;
            if (v === '' || v == null) delete m[k]; else m[k] = v;
        });
        if (tipo === 'biblia') {
            var sub = caixa.querySelector('[data-f="subtipo"]');
            var l = sub && SP.bibliaLivro(sub.value);
            m.testamento = l ? l.testamento : null;
        } else delete m.testamento;
        return m;
    }
    function datalists(man) {
        var autores = {}, temas = {};
        man.forEach(function (i) { if (i.autor) autores[i.autor] = 1; if (i.tema) temas[i.tema] = 1; });
        return '<datalist id="sp-dl-autores">' + Object.keys(autores).sort(U.comparar).map(function (a) { return '<option value="' + U.esc(a) + '">'; }).join('') + '</datalist>' +
            '<datalist id="sp-dl-temas">' + Object.keys(temas).sort(U.comparar).map(function (a) { return '<option value="' + U.esc(a) + '">'; }).join('') + '</datalist>';
    }
    function camposComuns(it) {
        return '<div class="sp-campo"><label>Título *</label><input class="sp-input" data-f="titulo" value="' + U.esc(it.titulo || '') + '" autofocus></div>' +
            '<div class="sp-grade2"><div class="sp-campo"><label data-rot-autor>' + U.esc(SP.nav.rotuloAutor(it.tipo)) + '</label><input class="sp-input" data-f="autor" list="sp-dl-autores" value="' + U.esc(it.autor || '') + '"></div>' +
            '<div class="sp-campo"><label>Tema (agrupamento “Por Temas”)</label><input class="sp-input" data-f="tema" list="sp-dl-temas" value="' + U.esc(it.tema || '') + '"></div></div>' +
            '<div class="sp-campo"><label>Resumo / epígrafe (1–2 linhas na listagem)</label><input class="sp-input" data-f="resumo" value="' + U.esc(it.resumo || '') + '"></div>';
    }
    function camposFinais(it) {
        return '<div class="sp-campo"><label>Tags (separadas por vírgula)</label><input class="sp-input" data-f="tags" value="' + U.esc((it.tags || []).join(', ')) + '"></div>' +
            '<div class="sp-campo"><label>Conexões (backlinks automáticos)</label><div class="sp-sugestoes"><input class="sp-input" data-conex-busca placeholder="Buscar item do acervo para conectar…" autocomplete="off"><div class="sp-sugestoes-lista" data-conex-lista hidden></div></div>' +
            '<div class="sp-conexoes-chips" data-conex-chips></div></div>';
    }

    /* Seletor de conexões: busca no manifesto (+ notas privadas) e chips removíveis */
    function ligarConexoes(caixa, it, man, notas) {
        var conex = (it.conexoes || []).slice();
        var todos = man.concat(notas || []);
        var chips = caixa.querySelector('[data-conex-chips]'), busca = caixa.querySelector('[data-conex-busca]'), lista = caixa.querySelector('[data-conex-lista]');
        function nome(id) {
            var x = todos.find(function (i) { return i.id === id; });
            return x ? (S[x.tipo].privado ? '🔒 ' : '') + (x.titulo || 'Nota sem título') : id + ' (não encontrado)';
        }
        function render() {
            chips.innerHTML = conex.length ? conex.map(function (id) { return '<span class="sp-chip">' + U.esc(nome(id)) + '<button data-rem="' + U.esc(id) + '" title="Remover">×</button></span>'; }).join('') : '<span class="sp-mudo sp-peq">Nenhuma conexão.</span>';
        }
        chips.onclick = function (e) { var b = e.target.closest('[data-rem]'); if (b) { conex = conex.filter(function (x) { return x !== b.getAttribute('data-rem'); }); render(); } };
        busca.addEventListener('input', function () {
            var q = U.norm(busca.value);
            if (!q) { lista.hidden = true; return; }
            var res = todos.filter(function (i) { return i.id !== it.id && conex.indexOf(i.id) < 0 && U.norm((i.titulo || '') + ' ' + (i.autor || '') + ' ' + (i.corpo_md || '').slice(0, 80)).indexOf(q) >= 0; }).slice(0, 12);
            lista.innerHTML = res.length ? res.map(function (i) { return '<button type="button" data-add="' + U.esc(i.id) + '">' + U.esc((S[i.tipo] || {}).nome + ' · ' + (i.titulo || (i.corpo_md || '').slice(0, 50))) + '</button>'; }).join('') : '<button type="button" disabled>Nada encontrado</button>';
            lista.hidden = false;
        });
        lista.onclick = function (e) { var b = e.target.closest('[data-add]'); if (b) { conex.push(b.getAttribute('data-add')); busca.value = ''; lista.hidden = true; render(); } };
        busca.addEventListener('blur', function () { setTimeout(function () { lista.hidden = true; }, 200); });
        render();
        return function () { return conex.slice(); };
    }

    function coletarComuns(caixa) {
        var v = function (f) { var e = caixa.querySelector('[data-f="' + f + '"]'); return e ? e.value.trim() : ''; };
        return {
            titulo: v('titulo'), autor: v('autor'), tema: v('tema'), resumo: v('resumo'),
            tags: v('tags').split(',').map(function (t) { return t.trim(); }).filter(Boolean),
            subtipo: caixa.querySelector('[data-f="subtipo"]') ? caixa.querySelector('[data-f="subtipo"]').value : null
        };
    }

    /* ═════════════ EDITOR DE CARD ═════════════ */
    function editarCard(it, opts) {
        if (!exigirDono()) return;
        opts = opts || {};
        it = SP.store.normalizarItem(U.clonar(it || {}));
        it.tipo = it.tipo || 'poesia';
        var existente = !!it.id && !!it.criado_em;
        Promise.all([SP.store.manifesto(), SP.store.privado('notas')]).then(function (r) {
            var man = r[0], sujo = false;
            var caixa = SP.ui.modal(opts.titulo || (existente ? 'Editar card' : 'Novo card'),
                datalists(man) +
                '<div class="sp-grade2"><div class="sp-campo"><label>Seção (tipo)</label><select class="sp-select" data-f="tipo">' + opcoesTipo(it.tipo, !existente) + '</select></div><div data-sub-wrap>' + subtipoHtml(it.tipo, it.subtipo) + '</div></div>' +
                camposComuns(it) +
                '<div class="sp-campo"><div class="sp-linha" style="justify-content:space-between"><label class="sp-rotulo">Conteúdo (Markdown)</label><div class="sp-abas"><button class="ativa" data-aba="esc" type="button">Escrever</button><button data-aba="pre" type="button">Prévia</button></div></div>' +
                '<textarea class="sp-textarea serif" data-f="corpo" style="min-height:280px">' + U.esc(it.corpo_md || '') + '</textarea><div class="sp-previa sp-texto" data-pre hidden></div></div>' +
                '<div class="sp-cms-meta" data-meta>' + metaHtml(it.tipo, it.meta, false) + '</div>' +
                camposFinais(it),
                {
                    largo: true,
                    rodape: (existente ? '<span class="sp-mudo sp-peq" style="margin-right:auto">id: ' + U.esc(it.id) + '</span>' : '') + '<button class="sp-btn" data-fechar>Cancelar</button><button class="sp-btn prim" data-salvar>Publicar</button>',
                    aoFechar: function () { return !sujo || confirm('Descartar as alterações?'); }
                });
            caixa.addEventListener('input', function () { sujo = true; });
            var pegarConex = ligarConexoes(caixa, it, man, r[1]);
            var ta = caixa.querySelector('[data-f="corpo"]'), pre = caixa.querySelector('[data-pre]');
            caixa.querySelector('.sp-abas').onclick = function (e) {
                var b = e.target.closest('[data-aba]'); if (!b) return;
                var p = b.getAttribute('data-aba') === 'pre';
                this.querySelectorAll('button').forEach(function (x) { x.classList.toggle('ativa', x === b); });
                ta.hidden = p; pre.hidden = !p;
                pre.classList.toggle('sp-poesia', caixa.querySelector('[data-f="tipo"]').value === 'poesia');
                if (p) pre.innerHTML = SP.md.render(ta.value, { poesia: caixa.querySelector('[data-f="tipo"]').value === 'poesia' }) || '<p class="sp-mudo">(vazio)</p>';
            };
            caixa.querySelector('[data-f="tipo"]').onchange = function () {
                var t = this.value;
                if (t === 'notas' || t === 'diario') {
                    sujo = false; SP.ui.fechar();
                    location.hash = t === 'notas' ? '#/notas/novo' : '#/diario/hoje';
                    return;
                }
                var metaAtual = coletarMeta(caixa, it.tipo, it.meta);
                it.tipo = t;
                caixa.querySelector('[data-sub-wrap]').innerHTML = subtipoHtml(t, null);
                caixa.querySelector('[data-meta]').innerHTML = metaHtml(t, metaAtual, false);
                caixa.querySelector('[data-rot-autor]').textContent = SP.nav.rotuloAutor(t);
            };
            caixa.querySelector('[data-salvar]').onclick = function () {
                var btn = this;
                var c = coletarComuns(caixa);
                if (!c.titulo) { U.toast('Dê um título ao card.', 'erro'); caixa.querySelector('[data-f="titulo"]').focus(); return; }
                var tipo = caixa.querySelector('[data-f="tipo"]').value;
                var novo = Object.assign({}, it, c, {
                    formato: 'card', tipo: tipo,
                    subtipo: (tipo === 'literatura' || tipo === 'biblia') ? c.subtipo : null,
                    corpo_md: ta.value, conexoes: pegarConex(), meta: coletarMeta(caixa, tipo, it.meta)
                });
                btn.disabled = true; btn.textContent = 'Publicando…';
                SP.store.salvarItem(novo).then(function (salvo) {
                    return Promise.resolve(opts.aoSalvar && opts.aoSalvar(salvo)).then(function () { return salvo; });
                }).then(function (salvo) {
                    sujo = false; SP.ui.fechar();
                    U.toast('Publicado em ' + S[salvo.tipo].nome, 'ok');
                    atualizarTudo(SP.nav.hrefItem(salvo));
                }).catch(function (e) {
                    btn.disabled = false; btn.textContent = 'Publicar';
                    U.toast('Erro ao publicar: ' + e.message, 'erro');
                });
            };
        });
    }

    /* ═════════════ EDITOR DE OBRA COMPLETA ═════════════ */
    function idCap(n) { return 'cap-' + String(n).padStart(2, '0'); }
    function proximoIdCap(caps) {
        var max = 0;
        caps.forEach(function (c) { var n = parseInt(String(c.id).replace(/\D/g, ''), 10); if (n > max) max = n; });
        return idCap(max + 1);
    }
    /* Divide um texto inteiro em capítulos pelos cabeçalhos # e ##.
       Se o texto usa # só para o título do livro (sem corpo) e ## para os
       capítulos, o # vazio é descartado. Texto antes do 1º cabeçalho → "Abertura". */
    function dividirPorCabecalhos(texto) {
        var linhas = String(texto || '').replace(/\r/g, '').split('\n'), caps = [], atual = null, antes = [];
        linhas.forEach(function (l) {
            var m = l.match(/^(#{1,2})\s+(.+?)\s*#*\s*$/);
            if (m) { atual = { nivel: m[1].length, titulo: m[2].trim(), linhas: [] }; caps.push(atual); }
            else if (atual) atual.linhas.push(l);
            else antes.push(l);
        });
        var temNivel2 = caps.some(function (c) { return c.nivel === 2; });
        caps = caps.filter(function (c) { return !(temNivel2 && c.nivel === 1 && !c.linhas.join('').trim()); });
        if (antes.join('').trim()) caps.unshift({ titulo: 'Abertura', linhas: antes });
        if (!caps.length && String(texto).trim()) caps.push({ titulo: 'Capítulo I', linhas: linhas });
        return caps.map(function (c) { return { titulo: c.titulo, corpo_md: c.linhas.join('\n').trim() }; });
    }

    function editarObra(item, opts) {
        if (!exigirDono()) return;
        opts = opts || {};
        var existente = !!(item && item.id);
        var pFull = existente ? SP.store.item(item.id) : Promise.resolve(null);
        var pObra = existente ? SP.store.obra(item.id, true) : Promise.resolve(null);
        Promise.all([pFull, pObra, SP.store.manifesto(), SP.store.privado('notas')]).then(function (r) {
            var it = SP.store.normalizarItem(U.clonar(r[0] || item || {}));
            it.tipo = it.tipo || opts.tipo || 'literatura';
            it.formato = 'obra';
            var caps = r[1] ? U.clonar(r[1].capitulos) : [];
            var aberto = -1, sujo = false;
            var man = r[2];

            var caixa = SP.ui.modal(existente ? 'Editar obra completa' : 'Nova obra completa',
                datalists(man) +
                '<div class="sp-grade2"><div class="sp-campo"><label>Seção</label><select class="sp-select" data-f="tipo">' + opcoesTipo(it.tipo, false) + '</select></div><div data-sub-wrap>' + subtipoHtml(it.tipo, it.subtipo) + '</div></div>' +
                camposComuns(it) +
                '<div class="sp-cms-meta" data-meta>' + metaHtml(it.tipo, it.meta, true) + '</div>' +
                '<div class="sp-campo"><div class="sp-linha" style="justify-content:space-between"><label class="sp-rotulo">Capítulos <span data-ncaps></span></label>' +
                '<div class="sp-linha"><button class="sp-btn peq" type="button" data-importar-abrir>📥 Importar texto inteiro</button><button class="sp-btn peq" type="button" data-add-cap>＋ Capítulo</button></div></div>' +
                '<div class="sp-cms-meta" data-importar hidden><span class="sp-rotulo">Importar e dividir automaticamente por cabeçalhos # / ##</span>' +
                '<textarea class="sp-textarea" data-imp-texto style="min-height:200px" placeholder="# Capítulo I — Abertura&#10;Texto…&#10;&#10;# Capítulo II&#10;Texto…"></textarea>' +
                '<div class="sp-linha"><label class="sp-linha sp-peq" style="gap:5px"><input type="radio" name="sp-imp-modo" value="substituir" checked> Substituir capítulos</label>' +
                '<label class="sp-linha sp-peq" style="gap:5px"><input type="radio" name="sp-imp-modo" value="acrescentar"> Acrescentar ao final</label>' +
                '<span style="flex:1"></span><button class="sp-btn peq prim" type="button" data-imp-ok>Dividir em capítulos</button></div></div>' +
                '<div class="sp-caps" data-caps></div></div>' +
                camposFinais(it),
                {
                    largo: true,
                    rodape: (existente ? '<span class="sp-mudo sp-peq" style="margin-right:auto">id: ' + U.esc(it.id) + ' · os ids dos capítulos são preservados (grifos continuam valendo)</span>' : '') +
                        '<button class="sp-btn" data-fechar>Cancelar</button><button class="sp-btn prim" data-salvar>Publicar obra</button>',
                    aoFechar: function () { return !sujo || confirm('Descartar as alterações?'); }
                });
            caixa.addEventListener('input', function () { sujo = true; });
            var pegarConex = ligarConexoes(caixa, it, man, r[3]);
            var lista = caixa.querySelector('[data-caps]');

            function renderCaps() {
                caixa.querySelector('[data-ncaps]').textContent = '(' + caps.length + ')';
                if (!caps.length) { lista.innerHTML = '<div class="sp-vazio">Nenhum capítulo. Adicione um ou importe o texto inteiro.</div>'; return; }
                lista.innerHTML = caps.map(function (c, i) {
                    return '<div class="sp-cap-linha" data-i="' + i + '"><div class="sp-cap-linha-cab"><span class="sp-ord">' + (i + 1) + '</span>' +
                        '<input class="sp-input" data-cap-tit value="' + U.esc(c.titulo || '') + '" placeholder="Título do capítulo">' +
                        '<span class="sp-mudo sp-peq" style="white-space:nowrap">' + U.contarPalavras(c.corpo_md) + ' pal.</span>' +
                        '<button class="sp-btn peq icone" type="button" data-up title="Subir"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
                        '<button class="sp-btn peq icone" type="button" data-down title="Descer"' + (i === caps.length - 1 ? ' disabled' : '') + '>↓</button>' +
                        '<button class="sp-btn peq" type="button" data-edit>' + (aberto === i ? 'Fechar' : '✏️ Texto') + '</button>' +
                        '<button class="sp-btn peq icone perigo" type="button" data-del title="Excluir capítulo">🗑</button></div>' +
                        (aberto === i ? '<div class="sp-cap-linha-corpo"><textarea class="sp-textarea serif" data-cap-corpo>' + U.esc(c.corpo_md || '') + '</textarea></div>' : '') + '</div>';
                }).join('');
            }
            lista.addEventListener('input', function (e) {
                var linha = e.target.closest('[data-i]'); if (!linha) return;
                var c = caps[+linha.getAttribute('data-i')];
                if (e.target.matches('[data-cap-tit]')) c.titulo = e.target.value;
                if (e.target.matches('[data-cap-corpo]')) c.corpo_md = e.target.value;
            });
            lista.addEventListener('click', function (e) {
                var linha = e.target.closest('[data-i]'); if (!linha) return;
                var i = +linha.getAttribute('data-i'), x;
                if (e.target.closest('[data-up]') && i > 0) { x = caps[i - 1]; caps[i - 1] = caps[i]; caps[i] = x; if (aberto === i) aberto--; else if (aberto === i - 1) aberto++; sujo = true; renderCaps(); }
                else if (e.target.closest('[data-down]') && i < caps.length - 1) { x = caps[i + 1]; caps[i + 1] = caps[i]; caps[i] = x; if (aberto === i) aberto++; else if (aberto === i + 1) aberto--; sujo = true; renderCaps(); }
                else if (e.target.closest('[data-edit]')) { aberto = aberto === i ? -1 : i; renderCaps(); var t = lista.querySelector('[data-cap-corpo]'); if (t) t.focus(); }
                else if (e.target.closest('[data-del]')) {
                    if (!confirm('Excluir o capítulo “' + (caps[i].titulo || i + 1) + '”? Grifos e notas privadas dele deixam de aparecer.')) return;
                    caps.splice(i, 1); aberto = -1; sujo = true; renderCaps();
                }
            });
            caixa.querySelector('[data-add-cap]').onclick = function () {
                caps.push({ id: proximoIdCap(caps), titulo: 'Capítulo ' + (caps.length + 1), corpo_md: '' });
                aberto = caps.length - 1; sujo = true; renderCaps();
                var t = lista.querySelector('[data-cap-corpo]'); if (t) t.focus();
            };
            caixa.querySelector('[data-importar-abrir]').onclick = function () { var p = caixa.querySelector('[data-importar]'); p.hidden = !p.hidden; };
            caixa.querySelector('[data-imp-ok]').onclick = function () {
                var partes = dividirPorCabecalhos(caixa.querySelector('[data-imp-texto]').value);
                if (!partes.length) { U.toast('Cole o texto primeiro.', 'erro'); return; }
                var modo = caixa.querySelector('input[name="sp-imp-modo"]:checked').value;
                if (modo === 'substituir') {
                    if (caps.length && !confirm('Substituir os ' + caps.length + ' capítulos atuais? Os ids serão reaproveitados na mesma ordem.')) return;
                    var antigos = caps.map(function (c) { return c.id; });
                    caps = [];
                    partes.forEach(function (p, i) { caps.push({ id: antigos[i] || proximoIdCap(caps.concat(antigos.map(function (id) { return { id: id }; }))), titulo: p.titulo, corpo_md: p.corpo_md }); });
                } else {
                    partes.forEach(function (p) { caps.push({ id: proximoIdCap(caps), titulo: p.titulo, corpo_md: p.corpo_md }); });
                }
                aberto = -1; sujo = true;
                caixa.querySelector('[data-importar]').hidden = true;
                caixa.querySelector('[data-imp-texto]').value = '';
                renderCaps();
                U.toast(partes.length + ' capítulo(s) importado(s)', 'ok');
            };
            caixa.querySelector('[data-f="tipo"]').onchange = function () {
                var metaAtual = coletarMeta(caixa, it.tipo, it.meta);
                it.tipo = this.value;
                caixa.querySelector('[data-sub-wrap]').innerHTML = subtipoHtml(it.tipo, null);
                caixa.querySelector('[data-meta]').innerHTML = metaHtml(it.tipo, metaAtual, true);
                caixa.querySelector('[data-rot-autor]').textContent = SP.nav.rotuloAutor(it.tipo);
            };
            caixa.querySelector('[data-salvar]').onclick = function () {
                var btn = this, c = coletarComuns(caixa);
                if (!c.titulo) { U.toast('Dê um título à obra.', 'erro'); return; }
                if (!caps.length) { U.toast('A obra precisa de pelo menos um capítulo.', 'erro'); return; }
                var tipo = caixa.querySelector('[data-f="tipo"]').value;
                var novo = Object.assign({}, it, c, {
                    formato: 'obra', tipo: tipo, corpo_md: '',
                    subtipo: (tipo === 'literatura' || tipo === 'biblia') ? c.subtipo : null,
                    conexoes: pegarConex(), meta: coletarMeta(caixa, tipo, it.meta)
                });
                var obraJson = { capitulos: caps.map(function (x, i) { return { id: x.id, ordem: i + 1, titulo: x.titulo || 'Capítulo ' + (i + 1), corpo_md: x.corpo_md || '' }; }) };
                btn.disabled = true; btn.textContent = 'Publicando…';
                SP.store.salvarItem(novo, obraJson).then(function (salvo) {
                    sujo = false; SP.ui.fechar();
                    U.toast('Obra publicada (' + obraJson.capitulos.length + ' capítulos)', 'ok');
                    atualizarTudo('#/obra/' + salvo.id);
                }).catch(function (e) {
                    btn.disabled = false; btn.textContent = 'Publicar obra';
                    U.toast('Erro ao publicar: ' + e.message, 'erro');
                });
            };
            renderCaps();
        });
    }

    /* ═════════════ EXCLUIR ═════════════ */
    function excluir(it) {
        if (!exigirDono()) return;
        if (!confirm('Excluir “' + it.titulo + '” do acervo público?' + (it.formato === 'obra' ? '\nO arquivo da obra completa também será apagado.' : ''))) return;
        SP.store.excluirItem(it.id).then(function () {
            U.toast('Excluído.', 'ok');
            atualizarTudo('#/secao/' + it.tipo);
        }).catch(function (e) { U.toast('Erro ao excluir: ' + e.message, 'erro'); });
    }

    /* ═════════════ BACKUP E IMPORTAÇÃO ═════════════ */
    function exportarBackup() {
        if (!exigirDono()) return;
        U.toast('Gerando backup…');
        SP.store.exportarBackup().then(function (b) {
            U.baixarJSON(b, 'acervo-backup-' + U.hoje() + '.json');
            U.toast('Backup exportado.', 'ok');
        }).catch(function (e) { U.toast('Erro no backup: ' + e.message, 'erro'); });
    }
    function importarBackup() {
        if (!exigirDono()) return;
        var inp = document.getElementById('sp-backup-input');
        inp.value = '';
        inp.onchange = function () {
            var f = inp.files && inp.files[0]; if (!f) return;
            var leitor = new FileReader();
            leitor.onload = function () {
                var json;
                try { json = JSON.parse(leitor.result); } catch (e) { U.toast('Arquivo não é um JSON válido.', 'erro'); return; }
                if (!confirm('Importar “' + f.name + '”? Itens com o mesmo id serão atualizados (merge por id); os demais, acrescentados.')) return;
                SP.store.importarLote(json).then(function (c) {
                    U.toast('Importado: ' + c.publicos + ' públicos, ' + c.obras + ' obras, ' + c.diario + ' diário, ' + c.notas + ' notas, ' + c.anotacoes + ' anotações.', 'ok');
                    atualizarTudo();
                }).catch(function (e) { U.toast('Erro na importação: ' + e.message, 'erro'); });
            };
            leitor.readAsText(f);
        };
        inp.click();
    }

    return {
        abrirNovo: abrirNovo, editarCard: editarCard, editarObra: editarObra, excluir: excluir,
        exportarBackup: exportarBackup, importarBackup: importarBackup, dividirPorCabecalhos: dividirPorCabecalhos
    };
})();
