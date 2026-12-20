/* ==========================================================================
   ui-obra.js — Leitor de Obras Completas.
   • Sumário de capítulos recolhível + área central de leitura (720px, serifa)
     + navegação ‹ anterior / próximo › (também pelas setas do teclado).
   • Exclusivo do OWNER_UID (nada disto é sequer montado para visitantes):
       – canetas de grifo (Amarelo, Verde, Rosa, Azul, Borracha);
       – nota vinculada a cada grifo (popover ao clicar no trecho);
       – nota geral do capítulo (nota_capitulo_md);
       – retomada automática (ultimo_capitulo_id).
     Tudo salvo em privado/anotacoes_obras/obras/{obra_id}, desacoplado do
     JSON público da obra.
   Motor de grifo adaptado de LEISECA_RUNTIME._grifar/_pintarGrifosNotas
   d'A Salinha: a seleção é completada até as bordas das palavras, a borracha
   recorta as faixas existentes e os grifos nunca se sobrepõem. Cada grifo
   guarda trecho + ocorrência (schema da spec) e ini/fim como atalho; se o
   texto do capítulo mudar, ele é reencontrado pelo trecho.
   ========================================================================== */
window.SP = window.SP || {};

SP.obra = (function () {
    var U = SP.util, S = SP.SECOES;
    var CANETAS = ['amarelo', 'verde', 'rosa', 'azul'];
    var st = null;      // { item, obra, caps, idx, anot, dono, caneta }
    var corpoEl = null; // <article> do capítulo atual

    var salvarAnot = U.debounce(function () {
        if (st && st.dono) SP.store.salvarAnotacoes(st.item.id, st.anot);
    }, 600);

    /* ══════════════ ABERTURA ══════════════ */
    function abrir(obraId, capId) {
        var main = document.getElementById('sp-main');
        // Mesma obra já montada: só troca de capítulo
        if (st && st.item.id === obraId && main.querySelector('.sp-obra')) { irCap(capId); return; }
        sair();
        main.innerHTML = '<div class="sp-carregando">Abrindo a obra…</div>';
        Promise.all([SP.store.item(obraId), SP.store.obra(obraId), SP.store.anotacoes(obraId)]).then(function (r) {
            var item = r[0], obra = r[1];
            if (!item || !obra || !obra.capitulos || !obra.capitulos.length) {
                main.innerHTML = '<div class="sp-pagina"><div class="sp-vazio">Obra não encontrada ou sem capítulos.<br><br><button class="sp-btn" data-href="#/explorar/estante">Ir para a Estante</button></div></div>';
                return;
            }
            st = { item: item, obra: obra, caps: obra.capitulos, idx: 0, anot: r[2], dono: SP.auth.ehAutorizado() && !!r[2], caneta: null };
            SP.nav.marcarAtivo(item.tipo);
            montar();
            var inicial = capId || (st.anot && st.anot.ultimo_capitulo_id) || st.caps[0].id;
            irCap(inicial);
        }).catch(function (e) {
            main.innerHTML = '<div class="sp-pagina"><div class="sp-vazio">Erro ao abrir a obra: ' + U.esc(e.message) + '</div></div>';
        });
    }

    /* Limpa estado global ao sair do leitor */
    function sair() {
        document.body.classList.remove('sp-caneta-amarelo', 'sp-caneta-verde', 'sp-caneta-rosa', 'sp-caneta-azul', 'sp-caneta-borracha');
        fecharPop();
        st = null; corpoEl = null;
    }

    /* ══════════════ ESTRUTURA ══════════════ */
    function montar() {
        var it = st.item, sec = S[it.tipo];
        var recolhido = U.lsGet('obra_sumario_recolhido', false);
        var main = document.getElementById('sp-main');
        main.innerHTML = '<div class="sp-obra' + (recolhido ? ' sumario-recolhido' : '') + '" style="--sec-cor:' + sec.cor + '">' +
            '<aside class="sp-obra-sumario">' +
            '<div class="sp-obra-sumario-cab"><div class="sp-kicker">' + U.esc(sec.nome) + ' · 📖 Obra completa</div>' +
            '<h2>' + U.esc(it.titulo) + '</h2><p>' + U.esc(it.autor || '') + (it.meta.ano_obra ? ' · ' + U.esc(it.meta.ano_obra) : '') + '</p>' +
            '<div class="sp-progresso"><div id="sp-obra-prog"></div></div></div>' +
            '<ol id="sp-obra-caps"></ol>' +
            '<div class="sp-obra-sumario-rodape">' +
            ((it.resumo || it.meta.notas_contexto_md) ? '<details class="sp-contexto" style="margin:0 0 10px"><summary>Sobre a obra</summary><div class="sp-texto" style="font-size:14px">' +
                (it.resumo ? '<p><i>' + U.esc(it.resumo) + '</i></p>' : '') + SP.md.render(it.meta.notas_contexto_md || '') + '</div></details>' : '') +
            '<div class="sp-linha"><button class="sp-btn peq" data-href="#/secao/' + it.tipo + '">‹ ' + U.esc(sec.nome) + '</button>' +
            (st.dono ? '<button class="sp-btn peq" data-editar-obra>✏️ Editar obra</button>' : '') + '</div></div>' +
            '</aside>' +
            '<section class="sp-obra-centro" id="sp-obra-centro">' +
            '<div class="sp-obra-barra"><button class="sp-btn peq icone" data-sumario title="Mostrar/ocultar sumário">☰</button>' +
            '<span class="sp-cap-atual" id="sp-cap-atual"></span>' +
            (st.dono ? canetasHtml() : '') + '</div>' +
            '<div class="sp-obra-folha"><h2 class="sp-cap-tit" id="sp-cap-tit"></h2>' +
            '<article class="sp-obra-texto sp-texto' + (it.tipo === 'poesia' ? ' sp-poesia' : '') + '" id="sp-obra-corpo"></article></div>' +
            '<nav class="sp-obra-nav"><button class="sp-btn" data-ant>‹ Capítulo anterior</button><span class="sp-espaco" id="sp-obra-pos"></span><button class="sp-btn" data-prox>Próximo capítulo ›</button></nav>' +
            (st.dono ? notaCapHtml() : '') +
            '</section></div>';

        var raiz = main.querySelector('.sp-obra');
        corpoEl = document.getElementById('sp-obra-corpo');

        raiz.querySelector('[data-sumario]').onclick = function () {
            if (window.matchMedia('(max-width:700px)').matches) { raiz.classList.toggle('mob-sumario'); return; }
            var r = !raiz.classList.contains('sumario-recolhido');
            raiz.classList.toggle('sumario-recolhido', r);
            U.lsSet('obra_sumario_recolhido', r);
        };
        raiz.querySelector('[data-ant]').onclick = function () { if (st.idx > 0) irPara(st.caps[st.idx - 1].id); };
        raiz.querySelector('[data-prox]').onclick = function () { if (st.idx < st.caps.length - 1) irPara(st.caps[st.idx + 1].id); };
        document.getElementById('sp-obra-caps').onclick = function (e) {
            var b = e.target.closest('[data-cap]'); if (b) irPara(b.getAttribute('data-cap'));
        };

        if (st.dono) {
            raiz.querySelector('[data-editar-obra]').onclick = function () { SP.cms.editarObra(st.item); };
            instalarCanetas(raiz);
            instalarNotaCap(raiz);
            corpoEl.addEventListener('mouseup', function () { setTimeout(aoSelecionar, 0); });
            corpoEl.addEventListener('touchend', function () { setTimeout(aoSelecionar, 350); });
            corpoEl.addEventListener('click', aoClicarGrifo);
        }
    }

    function irPara(capId) { location.hash = '#/obra/' + st.item.id + '/' + capId; }

    /* Renderiza o capítulo indicado (sem recarregar a obra) */
    function irCap(capId) {
        if (!st) return;
        var idx = st.caps.findIndex(function (c) { return c.id === capId; });
        if (idx < 0) idx = 0;
        st.idx = idx;
        var cap = st.caps[idx];
        fecharPop();
        // URL sempre com o capítulo (sem disparar o roteador)
        var alvo = '#/obra/' + st.item.id + '/' + cap.id;
        if (location.hash !== alvo) history.replaceState(null, '', alvo);

        document.getElementById('sp-cap-tit').textContent = cap.titulo || ('Capítulo ' + (idx + 1));
        document.getElementById('sp-cap-atual').textContent = st.item.titulo + ' — ' + (cap.titulo || 'Capítulo ' + (idx + 1));
        document.getElementById('sp-obra-pos').textContent = (idx + 1) + ' / ' + st.caps.length;
        document.getElementById('sp-obra-prog').style.width = Math.round((idx + 1) / st.caps.length * 100) + '%';
        var raiz = document.querySelector('.sp-obra');
        raiz.classList.remove('mob-sumario');
        raiz.querySelector('[data-ant]').disabled = idx === 0;
        raiz.querySelector('[data-prox]').disabled = idx === st.caps.length - 1;
        renderCorpo();
        renderSumario();
        if (st.dono) {
            atualizarNotaCap();
            // Retomada automática
            if (st.anot.ultimo_capitulo_id !== cap.id) { st.anot.ultimo_capitulo_id = cap.id; salvarAnot(); }
        }
        var centro = document.getElementById('sp-obra-centro');
        if (centro) centro.scrollTop = 0;
        window.scrollTo(0, 0);
    }

    function renderSumario() {
        var ol = document.getElementById('sp-obra-caps');
        ol.innerHTML = st.caps.map(function (c, i) {
            var ind = '';
            if (st.dono) {
                var a = st.anot.capitulos[c.id];
                if (a && a.grifos && a.grifos.length) ind += '🖍';
                if (a && a.nota_capitulo_md && a.nota_capitulo_md.trim()) ind += '📝';
                if (st.anot.ultimo_capitulo_id === c.id && i !== st.idx) ind += '▶';
            }
            return '<li><button data-cap="' + U.esc(c.id) + '" class="' + (i === st.idx ? 'ativo' : '') + '"><span class="sp-ord">' + (i + 1) + '</span><span>' + U.esc(c.titulo || 'Capítulo ' + (i + 1)) + '</span>' +
                (ind ? '<span class="sp-ind">' + ind + '</span>' : '') + '</button></li>';
        }).join('');
    }

    function renderCorpo() {
        var cap = st.caps[st.idx];
        corpoEl.innerHTML = SP.md.render(cap.corpo_md, { poesia: st.item.tipo === 'poesia' }) || '<p class="sp-mudo">(capítulo vazio)</p>';
        if (st.dono) pintar();
    }

    /* ══════════════ CANETAS ══════════════ */
    function canetasHtml() {
        return '<div class="esq-grifo-canetas" id="sp-canetas"><span class="esq-grifo-canetas-rotulo">Canetas</span>' +
            CANETAS.map(function (c) { return '<button class="esq-grifo-caneta esq-grifo-' + c + '" data-caneta="' + c + '" title="Caneta ' + c + ' (selecione o texto)"></button>'; }).join('') +
            '<button class="esq-grifo-caneta borracha" data-caneta="borracha" title="Borracha: selecione ou clique num grifo para apagar">Borracha</button></div>';
    }
    function instalarCanetas(raiz) {
        raiz.querySelector('#sp-canetas').onclick = function (e) {
            var b = e.target.closest('[data-caneta]'); if (!b) return;
            var c = b.getAttribute('data-caneta');
            st.caneta = st.caneta === c ? null : c;
            raiz.querySelectorAll('[data-caneta]').forEach(function (x) { x.classList.toggle('ativa', x.getAttribute('data-caneta') === st.caneta); });
            document.body.classList.remove('sp-caneta-amarelo', 'sp-caneta-verde', 'sp-caneta-rosa', 'sp-caneta-azul', 'sp-caneta-borracha');
            if (st.caneta) document.body.classList.add('sp-caneta-' + st.caneta);
        };
    }

    /* ══════════════ MOTOR DE GRIFO ══════════════ */
    function capAnot(criar) {
        var id = st.caps[st.idx].id;
        var a = st.anot.capitulos[id];
        if (!a && criar) a = st.anot.capitulos[id] = { grifos: [], nota_capitulo_md: '' };
        if (a && !Array.isArray(a.grifos)) a.grifos = [];
        return a || null;
    }
    function limparCapVazio() {
        var id = st.caps[st.idx].id, a = st.anot.capitulos[id];
        if (a && !a.grifos.length && !(a.nota_capitulo_md || '').trim()) delete st.anot.capitulos[id];
    }
    function novoIdGrifo() { return 'grf-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

    /* Quantas vezes o trecho aparece antes da posição ini */
    function ocorrenciaDe(texto, trecho, ini) {
        var n = 0, pos = -1;
        while ((pos = texto.indexOf(trecho, pos + 1)) >= 0 && pos < ini) n++;
        return n;
    }
    /* Faixa [ini, fim) do grifo no texto atual (ou null se o trecho sumiu) */
    function resolver(g, texto) {
        if (!g || !g.trecho) return null;
        if (typeof g.ini === 'number' && texto.slice(g.ini, g.fim) === g.trecho) return { ini: g.ini, fim: g.fim };
        var pos = -1, n = 0, alvo = g.ocorrencia || 0, primeiro = -1;
        while ((pos = texto.indexOf(g.trecho, pos + 1)) >= 0) {
            if (primeiro < 0) primeiro = pos;
            if (n === alvo) return { ini: pos, fim: pos + g.trecho.length };
            n++;
        }
        return primeiro >= 0 ? { ini: primeiro, fim: primeiro + g.trecho.length } : null;
    }
    /* Embrulha cada faixa em <mark> dividindo os nós de texto nos limites */
    function pintar() {
        var a = capAnot(false);
        if (!a || !a.grifos.length) return;
        var texto = corpoEl.textContent, perdidos = 0;
        var faixas = a.grifos.map(function (g) { return { g: g, r: resolver(g, texto) }; })
            .filter(function (f) { if (!f.r) perdidos++; return !!f.r; })
            .sort(function (x, y) { return y.r.ini - x.r.ini; });
        faixas.forEach(function (f) {
            var w = document.createTreeWalker(corpoEl, NodeFilter.SHOW_TEXT), no, pos = 0, alvo = [];
            while ((no = w.nextNode())) {
                var l = no.nodeValue.length;
                if (pos + l > f.r.ini && pos < f.r.fim) alvo.push({ no: no, ini: Math.max(0, f.r.ini - pos), fim: Math.min(l, f.r.fim - pos) });
                pos += l;
            }
            alvo.forEach(function (x) {
                var n = x.no;
                if (x.fim < n.nodeValue.length) n.splitText(x.fim);
                if (x.ini > 0) n = n.splitText(x.ini);
                var mk = document.createElement('mark');
                mk.className = 'esq-grifo esq-grifo-' + (CANETAS.indexOf(f.g.cor) >= 0 ? f.g.cor : 'amarelo') + (f.g.nota ? ' com-nota' : '');
                mk.setAttribute('data-grf', f.g.id);
                if (f.g.nota) mk.title = f.g.nota;
                n.parentNode.insertBefore(mk, n);
                mk.appendChild(n);
            });
        });
        if (perdidos) console.warn('[GRIFOS] ' + perdidos + ' grifo(s) não localizado(s) no texto atual do capítulo (mantidos no Firestore).');
    }

    function offsetEm(el, no, off) {
        var r = document.createRange();
        r.selectNodeContents(el);
        try { r.setEnd(no, off); } catch (e) { return null; }
        return r.toString().length;
    }

    function aoSelecionar() {
        if (!st || !st.dono || !st.caneta) return;
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount || sel.isCollapsed) return;
        var r = sel.getRangeAt(0);
        if (!corpoEl.contains(r.commonAncestorContainer)) return;
        var ini = offsetEm(corpoEl, r.startContainer, r.startOffset);
        var fim = offsetEm(corpoEl, r.endContainer, r.endOffset);
        if (ini == null || fim == null) return;
        sel.removeAllRanges();
        aplicar(ini, fim, st.caneta);
    }

    function aparar(texto, ini, fim) {
        while (ini < fim && /\s/.test(texto.charAt(ini))) ini++;
        while (fim > ini && /\s/.test(texto.charAt(fim - 1))) fim--;
        return [ini, fim];
    }

    /* Aplica caneta ou borracha em [ini, fim): o novo trecho substitui o que
       houver por baixo; grifos cortados ao meio viram pedaços. */
    function aplicar(ini, fim, cor) {
        var texto = corpoEl.textContent;
        var p = aparar(texto, ini, fim); ini = p[0]; fim = p[1];
        if (fim <= ini) return;
        // Palavra cortada ao meio na seleção: completa até as bordas dela
        var letra = /[0-9A-Za-zÀ-ÖØ-öø-ÿ]/;
        while (ini > 0 && letra.test(texto.charAt(ini - 1)) && letra.test(texto.charAt(ini))) ini--;
        while (fim < texto.length && letra.test(texto.charAt(fim)) && letra.test(texto.charAt(fim - 1))) fim++;

        var a = capAnot(true), nova = [];
        a.grifos.forEach(function (g) {
            var r = resolver(g, texto);
            if (!r) { nova.push(g); return; } // perdido: preserva
            if (r.fim <= ini || r.ini >= fim) { g.ini = r.ini; g.fim = r.fim; nova.push(g); return; }
            var notaPendente = g.nota || '', primeiro = true;
            [[r.ini, Math.min(r.fim, ini)], [Math.max(r.ini, fim), r.fim]].forEach(function (x) {
                var q = aparar(texto, x[0], x[1]);
                if (q[1] <= q[0]) return;
                var tr = texto.slice(q[0], q[1]);
                nova.push({ id: primeiro ? g.id : novoIdGrifo(), cor: g.cor, trecho: tr, ocorrencia: ocorrenciaDe(texto, tr, q[0]), ini: q[0], fim: q[1], nota: primeiro ? notaPendente : '' });
                primeiro = false;
            });
        });
        if (cor !== 'borracha') {
            var tr = texto.slice(ini, fim);
            nova.push({ id: novoIdGrifo(), cor: cor, trecho: tr, ocorrencia: ocorrenciaDe(texto, tr, ini), ini: ini, fim: fim, nota: '' });
        }
        a.grifos = nova.sort(function (x, y) { return (x.ini || 0) - (y.ini || 0); });
        limparCapVazio();
        salvarAnot();
        renderCorpo();
        renderSumario();
    }

    function acharGrifo(id) {
        var a = capAnot(false);
        return a ? a.grifos.find(function (g) { return g.id === id; }) : null;
    }
    function removerGrifo(id) {
        var a = capAnot(false); if (!a) return;
        a.grifos = a.grifos.filter(function (g) { return g.id !== id; });
        limparCapVazio(); salvarAnot(); fecharPop(); renderCorpo(); renderSumario();
    }

    /* ══════════════ POPOVER: NOTA NO GRIFO ══════════════ */
    function aoClicarGrifo(e) {
        var mk = e.target.closest('mark.esq-grifo');
        if (!mk || !st || !st.dono) return;
        var sel = window.getSelection();
        if (sel && !sel.isCollapsed) return;
        var id = mk.getAttribute('data-grf');
        if (st.caneta === 'borracha') { removerGrifo(id); return; }
        abrirPop(mk, id);
    }
    function fecharPop() { var p = document.getElementById('sp-grifo-pop'); if (p) p.remove(); }
    function abrirPop(mk, id) {
        fecharPop();
        var g = acharGrifo(id); if (!g) return;
        var centro = document.getElementById('sp-obra-centro');
        var rc = centro.getBoundingClientRect(), rm = mk.getBoundingClientRect();
        var pop = document.createElement('div');
        pop.className = 'sp-grifo-pop'; pop.id = 'sp-grifo-pop';
        pop.innerHTML = '<div class="sp-trecho">“' + U.esc(g.trecho) + '”</div>' +
            '<textarea class="sp-textarea" placeholder="Nota privada sobre este trecho…">' + U.esc(g.nota || '') + '</textarea>' +
            '<div class="sp-linha"><div class="sp-linha" style="gap:5px">' + CANETAS.map(function (c) {
                return '<button class="esq-grifo-caneta esq-grifo-' + c + (g.cor === c ? ' ativa' : '') + '" data-cor="' + c + '" title="Trocar cor"></button>';
            }).join('') + '</div><span class="sp-salvo" data-ok></span></div>' +
            '<div class="sp-linha"><button class="sp-btn peq perigo" data-rem>🗑 Remover grifo</button><span style="flex:1"></span>' +
            '<button class="sp-btn peq" data-fechar-pop>Fechar</button><button class="sp-btn peq prim" data-salvar>Salvar</button></div>';
        var left = Math.max(8, Math.min(rm.left - rc.left, rc.width - 316));
        pop.style.left = left + 'px';
        pop.style.top = (rm.bottom - rc.top + centro.scrollTop + 8) + 'px';
        centro.appendChild(pop);
        var ta = pop.querySelector('textarea');
        ta.focus();
        function salvar() { g.nota = ta.value.trim(); salvarAnot(); fecharPop(); renderCorpo(); renderSumario(); }
        pop.querySelector('[data-salvar]').onclick = salvar;
        pop.querySelector('[data-fechar-pop]').onclick = fecharPop;
        pop.querySelector('[data-rem]').onclick = function () { removerGrifo(id); };
        ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) salvar(); if (e.key === 'Escape') fecharPop(); });
        pop.querySelectorAll('[data-cor]').forEach(function (b) {
            b.onclick = function () { g.cor = b.getAttribute('data-cor'); g.nota = ta.value.trim(); salvarAnot(); fecharPop(); renderCorpo(); };
        });
    }

    /* ══════════════ NOTA DO CAPÍTULO ══════════════ */
    function notaCapHtml() {
        return '<div class="sp-nota-cap"><details id="sp-nota-cap-det"><summary>📝 Nota privada do capítulo <span class="sp-salvo" id="sp-nota-cap-salvo"></span></summary>' +
            '<div class="sp-nota-cap-corpo"><div class="sp-linha"><div class="sp-abas"><button class="ativa" data-aba="esc">Escrever</button><button data-aba="pre">Prévia</button></div>' +
            '<span class="sp-mudo sp-peq">Só você vê. Markdown aceito.</span></div>' +
            '<textarea class="sp-textarea" id="sp-nota-cap-txt" placeholder="Comentários gerais sobre este capítulo…"></textarea>' +
            '<div class="sp-previa sp-texto" id="sp-nota-cap-pre" hidden></div></div></details></div>';
    }
    function instalarNotaCap(raiz) {
        var ta = raiz.querySelector('#sp-nota-cap-txt'), pre = raiz.querySelector('#sp-nota-cap-pre');
        var salvoEl = raiz.querySelector('#sp-nota-cap-salvo');
        var salvar = U.debounce(function () {
            var a = capAnot(true);
            a.nota_capitulo_md = ta.value;
            limparCapVazio();
            salvarAnot();
            renderSumario();
            salvoEl.textContent = '· salvo';
        }, 800);
        ta.addEventListener('input', function () { salvoEl.textContent = '· editando…'; salvar(); });
        raiz.querySelector('.sp-nota-cap .sp-abas').onclick = function (e) {
            var b = e.target.closest('[data-aba]'); if (!b) return;
            var prev = b.getAttribute('data-aba') === 'pre';
            this.querySelectorAll('button').forEach(function (x) { x.classList.toggle('ativa', x === b); });
            ta.hidden = prev; pre.hidden = !prev;
            if (prev) pre.innerHTML = SP.md.render(ta.value) || '<p class="sp-mudo">(vazio)</p>';
        };
    }
    function atualizarNotaCap() {
        var ta = document.getElementById('sp-nota-cap-txt'); if (!ta) return;
        var a = capAnot(false);
        ta.value = (a && a.nota_capitulo_md) || '';
        document.getElementById('sp-nota-cap-salvo').textContent = ta.value.trim() ? '· com anotação' : '';
        document.getElementById('sp-nota-cap-det').open = !!ta.value.trim();
        var pre = document.getElementById('sp-nota-cap-pre');
        if (!pre.hidden) pre.innerHTML = SP.md.render(ta.value);
    }

    /* Setas do teclado: capítulo anterior/próximo */
    document.addEventListener('keydown', function (e) {
        if (!st || !document.querySelector('.sp-obra') || SP.ui.aberto()) return;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName)) return;
        if (e.key === 'ArrowRight' && st.idx < st.caps.length - 1) irPara(st.caps[st.idx + 1].id);
        if (e.key === 'ArrowLeft' && st.idx > 0) irPara(st.caps[st.idx - 1].id);
    });

    return { abrir: abrir, sair: sair, ativo: function () { return !!st; } };
})();
