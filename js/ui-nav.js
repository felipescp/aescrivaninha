/* ==========================================================================
   ui-nav.js — Casca da interface:
     • SP.ui    → modal, menu suspenso;
     • SP.tema  → seletor de cor de destaque + modo escuro (padrão d'A Salinha);
     • SP.nav   → menu lateral (4 blocos), topo, folha "Seções" no mobile,
                  busca global, Início, visão de seção (motor de organização:
                  modos, filtro de formato, filtros extras, busca local) e as
                  visões transversais de Explorar (Estante, Autores, Temas).
   ========================================================================== */
window.SP = window.SP || {};

/* ───────────────────────────── SP.ui ───────────────────────────── */
SP.ui = (function () {
    var U = SP.util;
    var aoFechar = null;

    /* Abre o modal único da página. Retorna o elemento .sp-modal-caixa. */
    function modal(titulo, corpoHtml, op) {
        op = op || {};
        var m = document.getElementById('sp-modal');
        m.innerHTML = '<div class="sp-modal-caixa' + (op.largo ? ' largo' : '') + '" role="dialog" aria-modal="true">' +
            '<div class="sp-modal-cab"><h2>' + U.esc(titulo) + '</h2><button class="sp-btn icone fantasma" data-fechar title="Fechar (Esc)">✕</button></div>' +
            '<div class="sp-modal-corpo">' + corpoHtml + '</div>' +
            (op.rodape ? '<div class="sp-modal-rodape">' + op.rodape + '</div>' : '') + '</div>';
        m.hidden = false;
        aoFechar = op.aoFechar || null;
        m.onclick = function (e) {
            if (e.target.closest('[data-fechar]') || (op.fecharFora && e.target === m)) fechar();
        };
        var foco = m.querySelector('[autofocus]');
        if (foco) setTimeout(function () { foco.focus(); }, 30);
        return m.querySelector('.sp-modal-caixa');
    }
    function fechar() {
        var m = document.getElementById('sp-modal');
        if (m.hidden) return;
        if (aoFechar && aoFechar() === false) return; // permite cancelar (ex.: alterações não salvas)
        m.hidden = true; m.innerHTML = ''; aoFechar = null;
    }
    function aberto() { return !document.getElementById('sp-modal').hidden; }

    /* Menu suspenso ancorado num botão. itens: [{ rotulo, acao } | '-' | { info }] */
    function menu(botao, itens) {
        var existente = botao.parentNode.querySelector('.sp-menu-lista');
        document.querySelectorAll('.sp-menu-lista').forEach(function (l) { l.remove(); });
        if (existente) return;
        var lista = document.createElement('div');
        lista.className = 'sp-menu-lista';
        itens.forEach(function (it) {
            if (it === '-') { lista.appendChild(document.createElement('hr')); return; }
            if (it.info) { var d = document.createElement('div'); d.className = 'sp-menu-info'; d.textContent = it.info; lista.appendChild(d); return; }
            var b = document.createElement('button');
            b.type = 'button'; b.textContent = it.rotulo;
            b.onclick = function () { lista.remove(); it.acao(); };
            lista.appendChild(b);
        });
        botao.parentNode.classList.add('sp-menu');
        botao.parentNode.appendChild(lista);
        setTimeout(function () {
            document.addEventListener('click', function f(e) {
                if (!lista.contains(e.target)) { lista.remove(); document.removeEventListener('click', f); }
            });
        }, 0);
    }

    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aberto()) fechar(); });

    return { modal: modal, fechar: fechar, aberto: aberto, menu: menu };
})();

/* ───────────────────────────── SP.tema ───────────────────────────── */
SP.tema = (function () {
    var U = SP.util;
    // Mesma paleta de 4 cores da Salinha (PALETA_TEMA)
    var PALETA = ['#27408B', '#6B8E23', '#B8860B', '#FF00FF'];

    function render() {
        var atual = U.lsGet('cor_tema', PALETA[0]);
        document.querySelectorAll('.color-picker-container').forEach(function (c) {
            c.innerHTML = PALETA.map(function (cor) {
                return '<div class="color-swatch' + (cor.toLowerCase() === String(atual).toLowerCase() ? ' active' : '') +
                    '" style="background-color:' + cor + '" data-cor="' + cor + '" title="Cor de destaque"></div>';
            }).join('');
        });
    }
    function mudarCor(cor) {
        document.documentElement.style.setProperty('--app-primary', cor);
        U.lsSet('cor_tema', cor);
        render();
    }
    function alternarEscuro() {
        var escuro = !document.body.classList.contains('dark');
        document.body.classList.toggle('dark', escuro);
        U.lsSet('escuro', escuro);
        document.querySelectorAll('[data-acao="escuro"]').forEach(function (b) { b.textContent = escuro ? '☀️' : '🌙'; });
    }
    function iniciar() {
        render();
        document.addEventListener('click', function (e) {
            var sw = e.target.closest('.color-swatch');
            if (sw) mudarCor(sw.getAttribute('data-cor'));
        });
        var escuro = document.body.classList.contains('dark');
        document.querySelectorAll('[data-acao="escuro"]').forEach(function (b) { b.textContent = escuro ? '☀️' : '🌙'; });
    }
    return { iniciar: iniciar, alternarEscuro: alternarEscuro, mudarCor: mudarCor };
})();

/* ───────────────────────────── SP.nav ───────────────────────────── */
SP.nav = (function () {
    var U = SP.util, S = SP.SECOES;
    var estadoSecao = {};   // organização por seção: { modo, formato, extra, q }
    var secaoAtual = null;  // tipo renderizado na visão de 2 colunas
    var rotaAtiva = '';     // id do item ativo no menu lateral

    function dono() { return SP.auth.ehDono(); }          // edita o acervo
    function pessoal() { return SP.auth.ehAutorizado(); } // vê o acervo e usa Diário/Notas/grifos
    function rotuloAutor(tipo) { return (S[tipo] && S[tipo].rotuloAutor) || 'Autor'; }
    function irPara(h) { location.hash = h; }

    /* ═════════════ CASCA: topo, topbar mobile, eventos globais ═════════════ */
    function montarCasca() {
        var C = SP.config;
        document.getElementById('sp-topo').innerHTML =
            '<a class="sp-marca" href="#/"><span class="sp-marca-ic">✦</span>' + U.esc(C.NOME_SITE) + '</a>' +
            '<div class="sp-busca-global"><input class="sp-input" id="sp-busca-input" type="search" placeholder="Buscar em todo o acervo… (Enter)" autocomplete="off"></div>' +
            '<div class="sp-espaco"></div>' +
            (C.LAB ? '<span class="sp-lab-faixa" title="Modo laboratório: dados em localStorage, sem Firebase">LAB' + (C.LAB_VISITANTE ? ' · visitante' : '') + '</span>' : '') +
            '<button class="sp-btn prim" data-acao="novo" hidden>＋ Novo</button>' +
            '<div class="color-picker-container"></div>' +
            '<button class="sp-btn icone" data-acao="escuro" title="Modo claro/escuro">🌙</button>' +
            '<div class="sp-menu"><button class="sp-btn icone" data-acao="engrenagem" title="Backup, importação e conta">⚙️</button></div>' +
            '<div class="sp-conta" id="sp-conta"></div>';

        document.getElementById('sp-topo-mob').innerHTML =
            '<button class="sp-btn peq" onclick="location.hash=\'#/\'">‹ Início</button>' +
            '<button class="sp-btn peq prim" data-acao="secoes-mob">📚 Seções</button>' +
            '<div class="sp-espaco"></div>' +
            '<button class="sp-btn peq" data-acao="novo" hidden>＋</button>' +
            '<button class="sp-btn peq icone" data-acao="escuro">🌙</button>' +
            '<div class="sp-menu"><button class="sp-btn peq icone" data-acao="engrenagem">⚙️</button></div>';

        document.getElementById('sp-busca-input').addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && this.value.trim()) irPara('#/busca/' + encodeURIComponent(this.value.trim()));
        });

        // Delegação global de cliques
        document.addEventListener('click', function (e) {
            var a = e.target.closest('[data-acao]');
            if (a) {
                var acao = a.getAttribute('data-acao');
                if (acao === 'escuro') SP.tema.alternarEscuro();
                else if (acao === 'novo') SP.cms.abrirNovo(secaoAtual);
                else if (acao === 'engrenagem') SP.ui.menu(a, itensEngrenagem());
                else if (acao === 'secoes-mob') abrirSecoesMobile();
                else if (acao === 'recolher-lateral') alternarLateral();
                else if (acao === 'entrar') SP.auth.entrar();
                return;
            }
            var h = e.target.closest('[data-href]');
            if (h) { e.preventDefault(); irPara(h.getAttribute('data-href')); }
            var tg = e.target.closest('[data-tag]');
            if (tg) { e.preventDefault(); irPara('#/explorar/temas/' + encodeURIComponent(tg.getAttribute('data-tag'))); }
        });

        if (U.lsGet('lateral_recolhida', false)) document.body.classList.add('sl-recolhido');
        SP.tema.iniciar();
    }

    function alternarLateral() {
        var r = !document.body.classList.contains('sl-recolhido');
        document.body.classList.toggle('sl-recolhido', r);
        U.lsSet('lateral_recolhida', r);
    }

    function itensEngrenagem() {
        var C = SP.config, itens = [];
        var u = SP.auth.usuario();
        if (dono()) {
            itens.push({ rotulo: '👥 Acessos (autorizar visitantes)', acao: abrirAcessos });
            itens.push('-');
            itens.push({ rotulo: '📤 Exportar backup (.json)', acao: SP.cms.exportarBackup });
            itens.push({ rotulo: '📥 Importar lote JSON (merge por id)', acao: SP.cms.importarBackup });
            itens.push('-');
        }
        if (C.LAB) {
            itens.push({ rotulo: C.LAB_VISITANTE ? '👑 Ver como proprietário' : '👤 Ver como visitante logado', acao: function () {
                try { localStorage.setItem('sp_v1__lab_visitante', C.LAB_VISITANTE ? '0' : '1'); } catch (e) {}
                location.reload();
            } });
            itens.push({ rotulo: '♻️ Restaurar dados de exemplo', acao: function () {
                if (!confirm('Apagar tudo o que foi criado no laboratório e voltar aos dados de exemplo?')) return;
                SP.store.restaurarLab().then(function () { location.reload(); });
            } });
            itens.push('-');
        }
        if (u) {
            itens.push({ info: (u.email || '') + (dono() ? ' · proprietário' : ' · visitante') });
            if (!dono() && !C.LAB) itens.push({ info: 'Seu UID: ' + u.uid });
            itens.push({ rotulo: '↩︎ Sair', acao: SP.auth.sair });
        }
        return itens;
    }

    /* Painel do proprietário: lista os pedidos de acesso e autoriza/revoga */
    function abrirAcessos() {
        var rotulos = { pendente: 'Aguardando', autorizado: 'Autorizado', revogado: 'Revogado' };
        var caixa = SP.ui.modal('Acessos', '<p class="sp-mudo">Quem entra com Google pede acesso. Autorize para liberar o acervo e o espaço pessoal (Diário, Notas e grifos).</p><div data-lista>Carregando…</div>');
        function recarregar() {
            SP.auth.listarAcessos().then(function (lista) {
                caixa.querySelector('[data-lista]').innerHTML = lista.length ? lista.map(function (a) {
                    var st = a.status || 'pendente';
                    var acao = st === 'autorizado'
                        ? '<button class="sp-btn peq perigo" data-acesso="revogado" data-uid="' + U.esc(a.uid) + '">Revogar</button>'
                        : '<button class="sp-btn peq prim" data-acesso="autorizado" data-uid="' + U.esc(a.uid) + '">Autorizar</button>';
                    return '<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--linha, #e2e8f0)">' +
                        '<div style="flex:1;min-width:0"><b>' + U.esc(a.nome || a.email || a.uid) + '</b><br>' +
                        '<span class="sp-mudo">' + U.esc(a.email || '') + ' · ' + (rotulos[st] || st) + '</span></div>' + acao + '</div>';
                }).join('') : '<p class="sp-mudo">Nenhum pedido de acesso ainda.</p>';
            }).catch(function (e) {
                caixa.querySelector('[data-lista]').innerHTML = '<p>Erro ao carregar: ' + U.esc(e.message || e.code) + '</p>';
            });
        }
        caixa.addEventListener('click', function (e) {
            var b = e.target.closest('[data-acesso]');
            if (!b) return;
            b.disabled = true;
            SP.auth.definirAcesso(b.getAttribute('data-uid'), b.getAttribute('data-acesso'))
                .then(function () { U.toast('Acesso atualizado', 'ok'); recarregar(); })
                .catch(function (err) { U.toast('Falha: ' + (err.message || err.code), 'erro'); b.disabled = false; });
        });
        recarregar();
    }

    function atualizarConta() {
        var u = SP.auth.usuario(), el = document.getElementById('sp-conta');
        if (!el) return;
        if (!u) {
            el.innerHTML = SP.auth.estado() === 'deslogado' ? '<button class="sp-btn" data-acao="entrar">Entrar com Google</button>' : '';
        } else {
            el.innerHTML = (u.photoURL ? '<img src="' + U.esc(u.photoURL) + '" alt="" referrerpolicy="no-referrer">' : '') +
                '<span>' + U.esc((u.displayName || u.email || '').split(' ')[0]) + '</span>' +
                (dono() ? '<span class="sp-papel">dono</span>' : '');
        }
        document.querySelectorAll('[data-acao="novo"]').forEach(function (b) { b.hidden = !dono(); });
    }

    /* ═════════════ MENU LATERAL ═════════════ */
    function marcarAtivo(id) {
        rotaAtiva = id;
        document.querySelectorAll('#sp-lateral .sl-item').forEach(function (b) { b.classList.toggle('ativo', b.getAttribute('data-sl') === id); });
    }

    function renderLateral() {
        var el = document.getElementById('sp-lateral');
        function item(id, nome, mono, cor, href, extra) {
            return '<button class="sl-item' + (rotaAtiva === id ? ' ativo' : '') + '" data-sl="' + id + '" data-href="' + href + '" style="--sl-cor:' + cor + '" title="' + U.esc(nome) + '">' +
                '<span class="sl-mono">' + mono + '</span><span class="sl-nome">' + U.esc(nome) + '</span>' +
                (extra != null ? '<span class="sl-extra">' + extra + '</span>' : '') + '</button>';
        }
        function montar(contagem, retomar) {
            var h = '<div class="sl-topo"><span class="sl-marca">' + U.esc(SP.config.NOME_SITE) + '</span>' +
                '<button class="sl-alternar" data-acao="recolher-lateral" title="Recolher/expandir o menu">☰</button></div>';
            if (retomar) {
                h += '<button class="sl-retomar" data-href="' + retomar.href + '" title="Continuar lendo: ' + U.esc(retomar.titulo) + '">' +
                    '<span class="sl-retomar-ic">▶</span><span class="sl-retomar-txt"><b>Continuar lendo</b><span>' + U.esc(retomar.titulo) + '</span></span></button>';
            }
            h += item('inicio', 'Início', 'IN', '#334155', '#/', null);
            SP.BLOCOS.forEach(function (b) {
                if (b.privado && !pessoal()) return;
                h += '<div class="sl-grupo-tit" style="--sl-cor:' + b.cor + '">' + U.esc(b.titulo) + '</div>';
                if (b.explorar) {
                    SP.EXPLORAR.forEach(function (x) { h += item('explorar-' + x.id, x.nome, x.mono, b.cor, '#/explorar/' + x.id, null); });
                } else {
                    b.secoes.forEach(function (t) {
                        var href = t === 'diario' ? '#/diario' : t === 'notas' ? '#/notas' : '#/secao/' + t;
                        h += item(t, S[t].nome, S[t].mono, S[t].cor, href, contagem ? (contagem[t] || 0) : null);
                    });
                }
            });
            el.innerHTML = h;
        }
        montar(null, null);
        // Contagens e "Continuar lendo" chegam depois (assíncrono)
        Promise.all([SP.store.manifesto().catch(function () { return []; }), SP.store.privado('diario'), SP.store.privado('notas'), SP.store.todasAnotacoes()])
            .then(function (r) {
                var cont = {};
                r[0].forEach(function (it) { cont[it.tipo] = (cont[it.tipo] || 0) + 1; });
                cont.diario = r[1].length; cont.notas = r[2].length;
                var ult = Object.keys(r[3]).map(function (k) { return r[3][k]; })
                    .filter(function (a) { return a.ultimo_capitulo_id && r[0].some(function (x) { return x.id === a.obra_id; }); })
                    .sort(function (a, b) { return String(b.atualizado_em).localeCompare(String(a.atualizado_em)); })[0];
                var retomar = null;
                if (ult) {
                    var f = r[0].find(function (x) { return x.id === ult.obra_id; });
                    retomar = { titulo: f.titulo, href: '#/obra/' + f.id + '/' + ult.ultimo_capitulo_id };
                }
                montar(cont, retomar);
            });
    }

    /* Folha "Seções" (mobile) — mesmos grupos e cores do menu lateral */
    function abrirSecoesMobile() {
        var el = document.getElementById('sp-mob-secoes');
        var h = '<div class="sp-folha"><div class="sp-folha-cab"><b>Seções</b><button class="sp-btn icone fantasma" data-fechar-folha>✕</button></div>' +
            '<input class="sp-input" id="sp-busca-mob" type="search" placeholder="Buscar em todo o acervo…">';
        function botao(nome, mono, cor, href) {
            return '<button data-href="' + href + '" style="--sl-cor:' + cor + '"><span class="sl-mono">' + mono + '</span>' + U.esc(nome) + '</button>';
        }
        SP.BLOCOS.forEach(function (b) {
            if (b.privado && !pessoal()) return;
            h += '<div class="sp-folha-grupo" style="--sl-cor:' + b.cor + '">' + U.esc(b.titulo) + '</div><div class="sp-folha-grade">';
            if (b.explorar) SP.EXPLORAR.forEach(function (x) { h += botao(x.nome, x.mono, b.cor, '#/explorar/' + x.id); });
            else b.secoes.forEach(function (t) { h += botao(S[t].nome, S[t].mono, S[t].cor, t === 'diario' ? '#/diario' : t === 'notas' ? '#/notas' : '#/secao/' + t); });
            h += '</div>';
        });
        el.innerHTML = h + '</div>';
        el.hidden = false;
        el.onclick = function (e) {
            if (e.target === el || e.target.closest('[data-fechar-folha]') || e.target.closest('[data-href]')) el.hidden = true;
        };
        el.querySelector('#sp-busca-mob').addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && this.value.trim()) { el.hidden = true; irPara('#/busca/' + encodeURIComponent(this.value.trim())); }
        });
    }

    /* ═════════════ COMPONENTES DE LISTA ═════════════ */
    function selosHtml(it) {
        var s = '';
        if (it.formato === 'obra') s += '<span class="sp-selo obra" title="Obra completa">📖 ' + (it.meta.total_capitulos || '?') + ' cap.</span>';
        if ((it.tipo === 'filosofia' || it.tipo === 'sociologia') && it.meta.categoria_pensamento && !(it.formato === 'obra' && it.meta.categoria_pensamento === 'obra')) {
            var cat = SP.CATEGORIAS_PENSAMENTO.find(function (c) { return c[0] === it.meta.categoria_pensamento; });
            if (cat) s += '<span class="sp-selo cat-' + cat[0] + '">' + cat[1] + '</span>';
        }
        if (it.tipo === 'literatura' && it.subtipo) {
            var st = SP.SUBTIPOS.literatura.find(function (x) { return x[0] === it.subtipo; });
            if (st) s += '<span class="sp-selo">' + st[1] + '</span>';
        }
        if (it.tipo === 'critica' && it.meta.objeto_critica) {
            var ob = SP.OBJETOS_CRITICA.find(function (x) { return x[0] === it.meta.objeto_critica; });
            if (ob) s += '<span class="sp-selo">' + ob[1] + '</span>';
        }
        return s;
    }
    function hrefItem(it) { return it.formato === 'obra' ? '#/obra/' + it.id : '#/secao/' + it.tipo + '/' + encodeURIComponent(it.id); }
    function subtitulo(it, semAutor) {
        var p = [];
        if (!semAutor && it.autor) p.push(it.autor);
        if (it.tipo === 'biblia' && it.meta.referencia) p.push(it.meta.referencia);
        if (it.meta.ano_obra) p.push(it.meta.ano_obra);
        if (it.tipo === 'cinema' && it.meta.pais) p.push(it.meta.pais);
        return p.join(' · ');
    }
    function liHtml(it, ativoId, semAutor) {
        var sub = subtitulo(it, semAutor);
        return '<button class="sp-li' + (it.id === ativoId ? ' ativo' : '') + '" data-id="' + U.esc(it.id) + '" data-href="' + hrefItem(it) + '" style="--sec-cor:' + (S[it.tipo] || {}).cor + '">' +
            '<span class="sp-li-tit">' + U.esc(it.titulo || '(sem título)') + selosHtml(it) + '</span>' +
            (sub ? '<span class="sp-li-sub">' + U.esc(sub) + '</span>' : '') +
            (it.resumo ? '<span class="sp-li-res">' + U.esc(it.resumo) + '</span>' : '') + '</button>';
    }
    function cartaoHtml(it) {
        var sec = S[it.tipo] || { nome: it.tipo, cor: '#64748b' };
        var href = it.tipo === 'diario' ? '#/diario/' + it.id : it.tipo === 'notas' ? '#/notas/' + it.id : hrefItem(it);
        var titulo = it.titulo || (it.tipo === 'diario' ? 'Diário · ' + U.fmtData(it.meta.data_diario, true) : (String(it.corpo_md || '').slice(0, 60) || '(sem título)'));
        return '<button class="sp-cartao" data-href="' + href + '" style="--sec-cor:' + sec.cor + '">' +
            '<span class="sp-k">' + U.esc(sec.nome) + (it.formato === 'obra' ? ' · 📖 Obra completa' : '') + (sec.privado ? ' · 🔒' : '') + '</span>' +
            '<b>' + U.esc(titulo) + '</b>' +
            (it.autor ? '<span>' + U.esc(it.autor) + '</span>' : '') + '</button>';
    }

    /* ═════════════ MOTOR DE ORGANIZAÇÃO ═════════════ */
    function filtrosExtras(tipo) {
        if (tipo === 'literatura') return { campo: function (i) { return i.subtipo; }, opcoes: [['romance', 'Romances'], ['conto', 'Contos'], ['cronica', 'Crônicas']] };
        if (tipo === 'critica') return { campo: function (i) { return i.meta.objeto_critica; }, opcoes: SP.OBJETOS_CRITICA };
        if (tipo === 'biblia') return { campo: function (i) { return i.meta.testamento || (SP.bibliaLivro(i.subtipo) || {}).testamento; }, opcoes: [['AT', 'AT'], ['NT', 'NT']] };
        if (tipo === 'filosofia' || tipo === 'sociologia') return {
            campo: function (i) { return i.formato === 'obra' ? 'obra' : i.meta.categoria_pensamento; },
            opcoes: [['obra', 'Obras Completas'], ['fichamento', 'Fichamentos'], ['conceito', 'Conceitos']]
        };
        return null;
    }

    function estadoDe(tipo) {
        if (!estadoSecao[tipo]) estadoSecao[tipo] = { modo: U.lsGet('org_' + tipo, S[tipo].modos[0]), formato: 'todos', extra: 'todos', q: '' };
        return estadoSecao[tipo];
    }

    function filtrar(itens, tipo, st) {
        var ex = filtrosExtras(tipo), q = U.norm(st.q);
        return itens.filter(function (i) {
            if (st.formato !== 'todos' && i.formato !== st.formato) return false;
            if (ex && st.extra !== 'todos' && ex.campo(i) !== st.extra) return false;
            if (q) {
                var alvo = U.norm([i.titulo, i.autor, i.tema, (i.tags || []).join(' ')].join(' '));
                if (q.split(/\s+/).some(function (t) { return alvo.indexOf(t) < 0; })) return false;
            }
            return true;
        });
    }

    function ordenarItens(l) {
        return l.slice().sort(function (a, b) {
            if (a.formato !== b.formato) return a.formato === 'obra' ? -1 : 1; // obras completas primeiro
            return U.comparar(a.titulo, b.titulo);
        });
    }

    /* Retorna [{ rotulo, selo?, itens? , sub?: [{ rotulo, itens }] }] */
    function agrupar(itens, tipo, modo) {
        var grupos = {}, ordem = [];
        function add(chave, rotulo, it, extra) {
            if (!grupos[chave]) { grupos[chave] = Object.assign({ rotulo: rotulo, itens: [] }, extra || {}); ordem.push(chave); }
            grupos[chave].itens.push(it);
        }
        if (modo === 'livro') {
            itens.forEach(function (it) {
                var l = SP.bibliaLivro(it.subtipo);
                if (l) add(String(l.ordem).padStart(3, '0'), l.nome, it, { selo: l.testamento, dica: l.grupo });
                else add('999', 'Sem livro definido', it);
            });
            ordem.sort();
        } else if (modo === 'titulos') {
            itens.forEach(function (it) {
                var c = U.norm(it.titulo).charAt(0).toUpperCase();
                if (!/[A-Z]/.test(c)) c = '#';
                add(c, c, it);
            });
            ordem.sort(function (a, b) { return a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b); });
        } else {
            var campo = modo === 'autor' ? 'autor' : 'tema';
            var vazio = modo === 'autor' ? 'Sem ' + rotuloAutor(tipo).toLowerCase() : 'Sem tema';
            itens.forEach(function (it) {
                var v = String(it[campo] || '').trim();
                add(v ? U.norm(v) : '\uffff', v || vazio, it);
            });
            ordem.sort(function (a, b) { return a === '\uffff' ? 1 : b === '\uffff' ? -1 : U.comparar(grupos[a].rotulo, grupos[b].rotulo); });
        }
        return ordem.map(function (k) {
            var g = grupos[k];
            // Hierarquia Autor → Livro → Texto (Poesia/Literatura) quando houver meta.livro
            if (modo === 'autor' && S[tipo].hierarquiaLivro && g.itens.some(function (i) { return i.meta.livro; })) {
                var sub = {}, so = [];
                g.itens.forEach(function (i) {
                    var lv = String(i.meta.livro || '').trim() || (i.formato === 'obra' ? 'Obras completas' : 'Textos avulsos');
                    if (!sub[lv]) { sub[lv] = []; so.push(lv); }
                    sub[lv].push(i);
                });
                so.sort(function (a, b) { return U.comparar(a, b); });
                g.sub = so.map(function (lv) { return { rotulo: lv, itens: ordenarItens(sub[lv]) }; });
            } else {
                g.itens = ordenarItens(g.itens);
            }
            return g;
        });
    }

    /* ═════════════ VISÃO DE SEÇÃO (2 colunas) ═════════════ */
    function secao(tipo, id) {
        if (!S[tipo] || S[tipo].privado) { irPara('#/'); return; }
        marcarAtivo(tipo);
        var main = document.getElementById('sp-main');
        var wrap = main.querySelector('.sp-secao[data-tipo="' + tipo + '"]');
        // Mesma seção já montada: só troca o leitor (preserva rolagem da lista)
        if (wrap && secaoAtual === tipo) {
            wrap.classList.toggle('mob-leitor', !!id);
            wrap.querySelectorAll('.sp-li').forEach(function (b) { b.classList.toggle('ativo', b.getAttribute('data-id') === id); });
            abrirLeitor(tipo, id);
            return;
        }
        secaoAtual = tipo;
        var sec = S[tipo], st = estadoDe(tipo);
        main.innerHTML = '<div class="sp-secao' + (id ? ' mob-leitor' : '') + '" data-tipo="' + tipo + '" style="--sec-cor:' + sec.cor + '">' +
            '<div class="sp-col-lista"><div class="sp-col-lista-cab">' +
            '<div class="sp-tit-linha"><span class="sp-mono-grande">' + sec.mono + '</span><h1>' + U.esc(sec.nome) + '</h1><span class="sp-cont" id="sp-cont"></span>' +
            (dono() ? '<button class="sp-btn peq prim" data-novo-secao title="Novo item nesta seção">＋</button>' : '') + '</div>' +
            '<div class="sp-seg" id="sp-seg"></div><div class="sp-filtros" id="sp-filtros"></div>' +
            '<input class="sp-input" id="sp-busca-local" type="search" placeholder="Filtrar por título, ' + rotuloAutor(tipo).toLowerCase() + ' ou tema…" value="' + U.esc(st.q) + '">' +
            '</div><div class="sp-col-itens" id="sp-itens"><div class="sp-carregando">Carregando…</div></div></div>' +
            '<div class="sp-col-leitor" id="sp-leitor"></div></div>';

        var w = main.querySelector('.sp-secao');
        var novoBtn = w.querySelector('[data-novo-secao]');
        if (novoBtn) novoBtn.onclick = function () { SP.cms.abrirNovo(tipo); };
        w.querySelector('#sp-busca-local').addEventListener('input', U.debounce(function (e) { st.q = e.target.value; renderLista(tipo); }, 150));
        renderControles(tipo);
        SP.store.manifesto().then(function () { renderLista(tipo); }).catch(function (e) {
            w.querySelector('#sp-itens').innerHTML = '<div class="sp-vazio">Não foi possível carregar o acervo.<br><small>' + U.esc(e.message) + '</small></div>';
        });
        abrirLeitor(tipo, id);
    }

    function renderControles(tipo) {
        var st = estadoDe(tipo), sec = S[tipo];
        var seg = document.getElementById('sp-seg'), fil = document.getElementById('sp-filtros');
        if (!seg) return;
        seg.innerHTML = sec.modos.map(function (m) {
            var r = SP.MODOS_ROTULO[m];
            if (m === 'autor' && tipo === 'cinema') r = 'Por Diretor';
            if (m === 'livro') r = 'Por Livro (Canônico)';
            return '<button data-modo="' + m + '" class="' + (st.modo === m ? 'ativo' : '') + '">' + r + '</button>';
        }).join('');
        var h = [['todos', 'Todos'], ['card', 'Cards'], ['obra', 'Obras Completas']].map(function (f) {
            return '<button class="sp-chip' + (st.formato === f[0] ? ' ativo' : '') + '" data-formato="' + f[0] + '">' + f[1] + '</button>';
        }).join('');
        var ex = filtrosExtras(tipo);
        if (ex) {
            h += '<span class="sp-sep"></span>' + [['todos', 'Todos']].concat(ex.opcoes).map(function (o) {
                return '<button class="sp-chip' + (st.extra === o[0] ? ' ativo' : '') + '" data-extra="' + o[0] + '">' + o[1] + '</button>';
            }).join('');
        }
        fil.innerHTML = h;
        seg.onclick = function (e) {
            var b = e.target.closest('[data-modo]'); if (!b) return;
            st.modo = b.getAttribute('data-modo'); U.lsSet('org_' + tipo, st.modo);
            renderControles(tipo); renderLista(tipo);
        };
        fil.onclick = function (e) {
            var b = e.target.closest('[data-formato],[data-extra]'); if (!b) return;
            if (b.hasAttribute('data-formato')) st.formato = b.getAttribute('data-formato');
            else st.extra = b.getAttribute('data-extra');
            renderControles(tipo); renderLista(tipo);
        };
    }

    function renderLista(tipo) {
        var el = document.getElementById('sp-itens');
        if (!el) return;
        var st = estadoDe(tipo);
        var ativoId = (location.hash.split('/')[3] && decodeURIComponent(location.hash.split('/')[3])) || null;
        SP.store.manifesto().then(function (m) {
            var todos = m.filter(function (i) { return i.tipo === tipo; });
            var itens = filtrar(todos, tipo, st);
            document.getElementById('sp-cont').textContent = itens.length === todos.length ? todos.length + ' itens' : itens.length + ' de ' + todos.length;
            if (!itens.length) {
                el.innerHTML = '<div class="sp-vazio">' + (todos.length ? 'Nada encontrado com esses filtros.' : 'Nenhum item nesta seção ainda.' + (dono() ? '<br>Use “＋” para criar o primeiro.' : '')) + '</div>';
                return;
            }
            var semAutor = st.modo === 'autor';
            el.innerHTML = agrupar(itens, tipo, st.modo).map(function (g) {
                var n = g.sub ? g.sub.reduce(function (s, x) { return s + x.itens.length; }, 0) : g.itens.length;
                var cab = '<summary>' + U.esc(g.rotulo) + (g.selo ? ' <span class="sp-selo">' + g.selo + '</span>' : '') + '<span class="sp-n">' + n + '</span></summary>';
                var corpo = g.sub
                    ? g.sub.map(function (s) {
                        return '<details class="sp-grupo sp-subgrupo" open><summary>' + U.esc(s.rotulo) + '<span class="sp-n">' + s.itens.length + '</span></summary>' +
                            s.itens.map(function (i) { return liHtml(i, ativoId, semAutor); }).join('') + '</details>';
                    }).join('')
                    : g.itens.map(function (i) { return liHtml(i, ativoId, semAutor); }).join('');
                return '<details class="sp-grupo" open' + (g.dica ? ' title="' + U.esc(g.dica) + '"' : '') + '>' + cab + corpo + '</details>';
            }).join('');
        });
    }

    function abrirLeitor(tipo, id) {
        var pane = document.getElementById('sp-leitor');
        if (!pane) return;
        if (!id) {
            var sec = S[tipo];
            pane.innerHTML = '<div class="sp-leitor-vazio"><span class="sp-mono-grande">' + sec.mono + '</span><b>' + U.esc(sec.nome) + '</b><span>Escolha um item na lista para ler.</span></div>';
            return;
        }
        SP.reader.abrir(tipo, id, pane);
    }

    /* ═════════════ INÍCIO ═════════════ */
    function inicio() {
        secaoAtual = null;
        marcarAtivo('inicio');
        var main = document.getElementById('sp-main');
        var u = SP.auth.usuario(), hora = new Date().getHours();
        var saud = hora < 5 ? 'Boa noite' : hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
        var nome = u && u.displayName ? u.displayName.split(' ')[0] : '';
        main.innerHTML = '<div class="sp-pagina">' +
            '<div class="sp-hero"><h1>' + saud + (nome && !SP.config.LAB ? ', ' + U.esc(nome) : '') + '.</h1>' +
            '<p>' + (dono() ? 'Seu acervo, seu diário e sua oficina de escrita num só lugar.' : 'Um acervo de leituras, ensaios e obras completas: Letras & Artes, Pensamento & Escrituras.') + '</p>' +
            '<div class="sp-linha">' +
            (pessoal() ? '<button class="sp-btn prim" data-href="#/diario/hoje">✍️ Escrever hoje</button>' : '') + (dono() ? '<button class="sp-btn" data-acao="novo">＋ Novo</button>' : '') +
            '<button class="sp-btn" data-href="#/explorar/estante">📖 Estante</button><button class="sp-btn" data-href="#/explorar/temas">🏷️ Temas</button></div></div>' +
            '<div id="sp-inicio-continuar"></div>' +
            '<div class="sp-blocos" id="sp-inicio-blocos"></div>' +
            '<h2 class="sp-secao-tit">Atualizados recentemente</h2><div class="sp-cartoes" id="sp-inicio-recentes"><div class="sp-carregando">Carregando…</div></div></div>';
        atualizarConta();

        Promise.all([SP.store.manifesto(), SP.store.privado('diario'), SP.store.privado('notas'), SP.store.todasAnotacoes()]).then(function (r) {
            var m = r[0], cont = {};
            m.forEach(function (i) { cont[i.tipo] = (cont[i.tipo] || 0) + 1; });
            cont.diario = r[1].length; cont.notas = r[2].length;
            document.getElementById('sp-inicio-blocos').innerHTML = SP.BLOCOS.filter(function (b) { return !b.explorar && (!b.privado || pessoal()); }).map(function (b) {
                return '<div class="sp-bloco-card" style="--sl-cor:' + b.cor + '"><h3>' + U.esc(b.titulo) + (b.privado ? ' · 🔒' : '') + '</h3>' +
                    b.secoes.map(function (t) {
                        var href = t === 'diario' ? '#/diario' : t === 'notas' ? '#/notas' : '#/secao/' + t;
                        return '<button data-href="' + href + '" style="--sl-cor:' + S[t].cor + '"><span class="sl-mono">' + S[t].mono + '</span>' + U.esc(S[t].nome) + '<span class="sp-n">' + (cont[t] || 0) + '</span></button>';
                    }).join('') + '</div>';
            }).join('');
            var rec = m.slice().sort(function (a, b) { return String(b.atualizado_em).localeCompare(String(a.atualizado_em)); }).slice(0, 8);
            document.getElementById('sp-inicio-recentes').innerHTML = rec.length ? rec.map(cartaoHtml).join('') : '<div class="sp-vazio">O acervo ainda está vazio.</div>';
            // Continuar lendo (dono)
            var an = Object.keys(r[3]).map(function (k) { return r[3][k]; }).filter(function (a) { return a.ultimo_capitulo_id; })
                .sort(function (a, b) { return String(b.atualizado_em).localeCompare(String(a.atualizado_em)); }).slice(0, 4);
            var cards = an.map(function (a) {
                var f = m.find(function (x) { return x.id === a.obra_id; });
                if (!f) return '';
                return '<button class="sp-cartao" data-href="#/obra/' + f.id + '/' + a.ultimo_capitulo_id + '" style="--sec-cor:' + S[f.tipo].cor + '"><span class="sp-k">▶ Continuar lendo</span><b>' + U.esc(f.titulo) + '</b><span>' + U.esc(f.autor || '') + '</span></button>';
            }).join('');
            if (cards) document.getElementById('sp-inicio-continuar').innerHTML = '<h2 class="sp-secao-tit">Continuar lendo</h2><div class="sp-cartoes" style="margin-bottom:22px">' + cards + '</div>';
        }).catch(function (e) {
            document.getElementById('sp-inicio-recentes').innerHTML = '<div class="sp-vazio">Não foi possível carregar o acervo: ' + U.esc(e.message) + '</div>';
        });
    }

    /* ═════════════ EXPLORAR ═════════════ */
    function explorar(sub, arg) {
        secaoAtual = null;
        sub = sub || 'estante';
        marcarAtivo('explorar-' + sub);
        var main = document.getElementById('sp-main');
        main.innerHTML = '<div class="sp-pagina"><div class="sp-carregando">Carregando…</div></div>';
        var pag = main.firstChild;
        if (sub === 'estante') return estante(pag);
        if (sub === 'autores') return arg ? autor(pag, arg) : autores(pag);
        if (sub === 'temas') return arg ? tema(pag, arg) : temas(pag);
        irPara('#/');
    }

    function estante(pag) {
        var modo = U.lsGet('estante_modo', 'secao');
        Promise.all([SP.store.manifesto(), SP.store.todasAnotacoes()]).then(function (r) {
            var obras = r[0].filter(function (i) { return i.formato === 'obra'; }), an = r[1];
            var h = '<div class="sp-pagina-cab"><span class="sp-mono-grande" style="--sec-cor:#475569">ES</span><h1>Estante</h1>' +
                '<div class="sp-seg" style="width:260px"><button data-em="secao" class="' + (modo === 'secao' ? 'ativo' : '') + '">Por Seção</button><button data-em="autor" class="' + (modo === 'autor' ? 'ativo' : '') + '">Por Autor</button></div></div>' +
                '<p class="sp-mudo" style="margin:-8px 0 18px">' + obras.length + ' obras completas em todas as seções.</p>';
            if (!obras.length) h += '<div class="sp-vazio">Nenhuma obra completa ainda.</div>';
            var grupos = {};
            obras.forEach(function (o) {
                var k = modo === 'secao' ? S[o.tipo].nome : (o.autor || 'Sem autor');
                (grupos[k] = grupos[k] || []).push(o);
            });
            Object.keys(grupos).sort(U.comparar).forEach(function (k) {
                h += '<h2 class="sp-secao-tit">' + U.esc(k) + '</h2><div class="sp-cartoes" style="margin-bottom:18px">' +
                    grupos[k].sort(function (a, b) { return U.comparar(a.titulo, b.titulo); }).map(function (o) {
                        var a = an[o.id], total = o.meta.total_capitulos || 0, prog = '';
                        if (a && a.ultimo_capitulo_id) {
                            var n = parseInt(String(a.ultimo_capitulo_id).replace(/\D/g, ''), 10) || 0;
                            prog = '<span>▶ Último lido: cap. ' + n + (total ? ' de ' + total : '') + '</span><div class="sp-progresso"><div style="width:' + (total ? Math.min(100, Math.round(n / total * 100)) : 0) + '%"></div></div>';
                        }
                        return '<button class="sp-cartao" data-href="#/obra/' + o.id + '" style="--sec-cor:' + S[o.tipo].cor + '">' +
                            '<span class="sp-k">' + U.esc(S[o.tipo].nome) + ' · 📖 ' + total + ' cap.</span><b>' + U.esc(o.titulo) + '</b><span>' + U.esc(o.autor || '') + '</span>' + prog + '</button>';
                    }).join('') + '</div>';
            });
            pag.innerHTML = h;
            pag.querySelector('.sp-seg').onclick = function (e) {
                var b = e.target.closest('[data-em]'); if (!b) return;
                U.lsSet('estante_modo', b.getAttribute('data-em')); estante(pag);
            };
        });
    }

    function autores(pag) {
        SP.store.manifesto().then(function (m) {
            var mapa = {};
            m.forEach(function (i) {
                var a = String(i.autor || '').trim(); if (!a) return;
                var k = U.norm(a);
                if (!mapa[k]) mapa[k] = { nome: a, itens: [] };
                mapa[k].itens.push(i);
            });
            var lista = Object.keys(mapa).map(function (k) { return mapa[k]; }).sort(function (a, b) { return U.comparar(a.nome, b.nome); });
            var letras = {};
            lista.forEach(function (a) { var l = U.norm(a.nome).charAt(0).toUpperCase(); (letras[l] = letras[l] || []).push(a); });
            var chaves = Object.keys(letras).sort();
            var h = '<div class="sp-pagina-cab"><span class="sp-mono-grande" style="--sec-cor:#475569">AU</span><h1>Autores</h1><span class="sp-mudo">' + lista.length + ' escritores, pensadores e diretores</span></div>' +
                '<div class="sp-letras">' + chaves.map(function (l) { return '<a href="javascript:void 0" data-letra="' + l + '">' + l + '</a>'; }).join('') + '</div>';
            chaves.forEach(function (l) {
                h += '<h2 class="sp-indice-letra" id="letra-' + l + '">' + l + '</h2>';
                letras[l].forEach(function (a) {
                    var secs = {};
                    a.itens.forEach(function (i) { secs[i.tipo] = (secs[i.tipo] || 0) + 1; });
                    h += '<div class="sp-autor-linha" data-href="#/explorar/autores/' + encodeURIComponent(a.nome) + '"><b>' + U.esc(a.nome) + '</b>' +
                        Object.keys(secs).map(function (t) { return '<span class="sp-selo" style="color:' + S[t].cor + '">' + U.esc(S[t].nome) + ' ' + secs[t] + '</span>'; }).join('') +
                        '<span class="sp-n">' + a.itens.length + (a.itens.length === 1 ? ' item' : ' itens') + '</span></div>';
                });
            });
            pag.innerHTML = h;
            pag.querySelector('.sp-letras').onclick = function (e) {
                var a = e.target.closest('[data-letra]'); if (!a) return;
                var alvo = document.getElementById('letra-' + a.getAttribute('data-letra'));
                if (alvo) alvo.scrollIntoView({ behavior: 'smooth' });
            };
        });
    }

    function autor(pag, nome) {
        SP.store.manifesto().then(function (m) {
            var n = U.norm(nome);
            var itens = m.filter(function (i) { return U.norm(i.autor) === n; });
            var h = '<div class="sp-pagina-cab"><button class="sp-btn peq" data-href="#/explorar/autores">‹ Autores</button><h1>' + U.esc(nome) + '</h1><span class="sp-mudo">' + itens.length + ' itens</span></div>';
            var por = {};
            itens.forEach(function (i) { (por[i.tipo] = por[i.tipo] || []).push(i); });
            SP.TIPOS_PUBLICOS.forEach(function (t) {
                if (!por[t]) return;
                h += '<h2 class="sp-secao-tit">' + U.esc(S[t].nome) + '</h2><div class="sp-cartoes" style="margin-bottom:18px">' + ordenarItens(por[t]).map(cartaoHtml).join('') + '</div>';
            });
            if (!itens.length) h += '<div class="sp-vazio">Nenhum item deste autor.</div>';
            pag.innerHTML = h;
        });
    }

    /* Índice de temas e tags: cruza todas as seções públicas (+ privadas para o dono) */
    function coletarTemas() {
        return Promise.all([SP.store.manifesto(), SP.store.privado('diario'), SP.store.privado('notas')]).then(function (r) {
            var todos = r[0].concat(r[1], r[2]), mapa = {};
            function add(rot, it, origem) {
                rot = String(rot || '').trim(); if (!rot) return;
                var k = U.norm(rot);
                if (!mapa[k]) mapa[k] = { rotulo: rot, itens: [], temas: 0, tags: 0 };
                if (mapa[k].itens.indexOf(it) < 0) mapa[k].itens.push(it);
                mapa[k][origem]++;
            }
            todos.forEach(function (it) {
                add(it.tema, it, 'temas');
                (it.tags || []).forEach(function (t) { add(t, it, 'tags'); });
            });
            return mapa;
        });
    }
    function temas(pag) {
        coletarTemas().then(function (mapa) {
            var lista = Object.keys(mapa).map(function (k) { return mapa[k]; }).sort(function (a, b) { return b.itens.length - a.itens.length || U.comparar(a.rotulo, b.rotulo); });
            var temasL = lista.filter(function (x) { return x.temas; }), tagsL = lista.filter(function (x) { return !x.temas; });
            function nuvem(l) {
                return '<div class="sp-nuvem">' + l.map(function (x) {
                    return '<button class="sp-chip" data-tag="' + U.esc(x.rotulo) + '">' + U.esc(x.rotulo) + ' <small>' + x.itens.length + '</small></button>';
                }).join('') + '</div>';
            }
            pag.innerHTML = '<div class="sp-pagina-cab"><span class="sp-mono-grande" style="--sec-cor:#475569">TT</span><h1>Temas / Tags</h1>' +
                (pessoal() ? '<span class="sp-mudo">inclui Diário e Notas (só você vê)</span>' : '') + '</div>' +
                '<h2 class="sp-secao-tit">Temas</h2>' + (temasL.length ? nuvem(temasL) : '<div class="sp-vazio">Sem temas.</div>') +
                '<h2 class="sp-secao-tit" style="margin-top:24px">Tags</h2>' + (tagsL.length ? nuvem(tagsL) : '<div class="sp-vazio">Sem tags.</div>');
        });
    }
    function tema(pag, rot) {
        coletarTemas().then(function (mapa) {
            var x = mapa[U.norm(rot)];
            var itens = x ? x.itens : [];
            pag.innerHTML = '<div class="sp-pagina-cab"><button class="sp-btn peq" data-href="#/explorar/temas">‹ Temas</button><h1>#' + U.esc(x ? x.rotulo : rot) + '</h1><span class="sp-mudo">' + itens.length + ' itens</span></div>' +
                (itens.length ? '<div class="sp-cartoes">' + itens.map(cartaoHtml).join('') + '</div>' : '<div class="sp-vazio">Nada com este tema.</div>');
        });
    }

    /* ═════════════ BUSCA GLOBAL ═════════════ */
    function busca(q) {
        secaoAtual = null;
        marcarAtivo('');
        var inp = document.getElementById('sp-busca-input');
        if (inp) inp.value = q;
        var main = document.getElementById('sp-main');
        main.innerHTML = '<div class="sp-pagina"><div class="sp-pagina-cab"><h1>Busca: “' + U.esc(q) + '”</h1></div><div id="sp-res" class="sp-carregando">Buscando…</div></div>';
        SP.store.buscar(q).then(function (r) {
            var el = document.getElementById('sp-res');
            el.className = r.length ? 'sp-cartoes' : '';
            el.innerHTML = r.length ? r.map(cartaoHtml).join('') : '<div class="sp-vazio">Nada encontrado.</div>';
        });
    }

    return {
        montarCasca: montarCasca, atualizarConta: atualizarConta, renderLateral: renderLateral, marcarAtivo: marcarAtivo,
        inicio: inicio, secao: secao, explorar: explorar, busca: busca,
        liHtml: liHtml, cartaoHtml: cartaoHtml, hrefItem: hrefItem, selosHtml: selosHtml, rotuloAutor: rotuloAutor,
        resetarSecao: function () { secaoAtual = null; },
        recarregarLista: function () { if (secaoAtual) renderLista(secaoAtual); }
    };
})();
