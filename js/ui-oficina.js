/* ==========================================================================
   ui-oficina.js — Bloco Pessoal (somente OWNER_UID):
     • Diário Pessoal: lista Ano > Mês, busca, "Escrever hoje", editor com
       salvamento automático.
     • Notas e Oficina de Escrita: filtros Todas | Avulsas | Restrição |
       Inventário | Sem Backspace | Esqueleto | Fragmentos, e os 5 exercícios:
         1. restricao     — regra ativa, sortear regra, contador de linhas/palavras;
         2. inventario    — cena/objeto, cronômetro discreto (10 min, configurável),
                            editor limpo;
         3. sem_backspace — 7 ou 10 min a partir da 1ª tecla, bloqueio físico de
                            Backspace/Delete/retorno do cursor, quarentena opcional;
         4. esqueleto     — tela dividida: original (do acervo ou colado) →
                            esqueleto_md | texto autoral;
         5. fragmento     — captura rápida sem título (Ctrl+Enter) e lista limpa.
     • Promover nota para qualquer seção pública.
   Tudo vive em privado/** no Firestore (ou localStorage no ?lab=1).
   ========================================================================== */
window.SP = window.SP || {};

SP.oficina = (function () {
    var U = SP.util, S = SP.SECOES;
    var timers = [];          // cronômetros ativos (limpos ao sair do editor)
    var rascunho = null;      // item novo ainda não salvo (#/diario/novo, #/notas/novo)
    var filtroNotas = U.lsGet('notas_filtro', 'todas');
    var buscaDiario = '', buscaNotas = '';
    var quarentenaLiberada = {}; // ids abertos "mesmo assim" nesta sessão

    var ROTULO_SUB = {}; SP.SUBTIPOS.notas.forEach(function (s) { ROTULO_SUB[s[0]] = s[1]; });
    var ESTADOS = [['bruto', 'Bruto'], ['em_revisao', 'Em revisão'], ['pronto', 'Pronto'], ['promovida', 'Promovida']];

    /* Banco inicial de restrições (exercício 1) */
    var REGRAS = [
        '15 linhas sem adjetivos',
        'Nenhuma frase com mais de 8 palavras',
        'Sem advérbios terminados em -mente',
        'Tudo no presente do indicativo',
        'Escreva em segunda pessoa (você/tu)',
        'Sem a palavra "eu" e sem verbos na 1ª pessoa',
        'Um único parágrafo, sem nenhum ponto final até a última linha',
        'Exatamente 100 palavras',
        'Cada frase começa com a letra seguinte do alfabeto',
        'Três cores presentes, nenhuma nomeada',
        'Só substantivos concretos no primeiro parágrafo',
        'Diálogo sem nenhum verbo de elocução (disse, falou, respondeu…)',
        'Cada linha com no máximo 5 palavras',
        'Narre de trás para a frente: comece pelo fim',
        'Todas as frases em forma de pergunta',
        'Descreva um cheiro sem compará-lo a outro cheiro',
        '12 linhas, cada uma começando com "Lembro"',
        'Lipograma: nenhuma palavra com a letra "a"',
        'Sem nenhuma vírgula',
        'Uma cena inteira só com sons'
    ];

    function dono() { return SP.auth.ehAutorizado(); } // espaço pessoal: qualquer autorizado
    function negar() { SP.nav.marcarAtivo(''); document.getElementById('sp-main').innerHTML = '<div class="sp-pagina"><div class="sp-vazio">🔒 Espaço pessoal: disponível para contas autorizadas.</div></div>'; }

    /* Encerra cronômetros e travas ao trocar de editor/rota */
    function sair() { timers.forEach(function (t) { t.parar(); }); timers = []; }

    function cronometro(el, segundos, aoFim) {
        var rest = segundos, id = null, fim = false;
        function render() { var m = Math.floor(Math.max(rest, 0) / 60), s = Math.max(rest, 0) % 60; el.textContent = '⏱ ' + m + ':' + String(s).padStart(2, '0'); }
        render();
        var t = {
            iniciar: function () {
                if (id || fim) return;
                el.classList.add('correndo');
                id = setInterval(function () {
                    rest--; render();
                    if (rest <= 0) { t.parar(); fim = true; el.classList.remove('correndo'); el.classList.add('fim'); if (aoFim) aoFim(); }
                }, 1000);
            },
            parar: function () { clearInterval(id); id = null; },
            definir: function (s) { if (!id) { rest = s; fim = false; el.classList.remove('fim'); render(); } },
            correndo: function () { return !!id; },
            terminou: function () { return fim; }
        };
        timers.push(t);
        return t;
    }

    /* Casca de 2 colunas (reaproveitada se já montada) */
    function casca(tipo, cabHtml) {
        var main = document.getElementById('sp-main');
        var w = main.querySelector('.sp-secao[data-tipo="' + tipo + '"]');
        if (w) return { novo: false, w: w };
        SP.nav.resetarSecao();
        main.innerHTML = '<div class="sp-secao" data-tipo="' + tipo + '" style="--sec-cor:' + S[tipo].cor + '">' +
            '<div class="sp-col-lista"><div class="sp-col-lista-cab">' + cabHtml + '</div><div id="sp-captura"></div><div class="sp-col-itens" id="sp-itens"></div></div>' +
            '<div class="sp-col-leitor" id="sp-leitor"></div></div>';
        return { novo: true, w: main.querySelector('.sp-secao') };
    }

    function abasHtml() { return '<div class="sp-abas"><button class="ativa" data-aba="esc">Escrever</button><button data-aba="pre">Prévia</button></div>'; }
    /* Liga abas Escrever/Prévia a um textarea */
    function ligarAbas(raiz, ta, pre) {
        var abas = raiz.querySelector('.sp-abas'); if (!abas) return;
        abas.onclick = function (e) {
            var b = e.target.closest('[data-aba]'); if (!b) return;
            var prev = b.getAttribute('data-aba') === 'pre';
            abas.querySelectorAll('button').forEach(function (x) { x.classList.toggle('ativa', x === b); });
            ta.hidden = prev; pre.hidden = !prev;
            if (prev) pre.innerHTML = SP.md.render(ta.value, { quebras: true }) || '<p class="sp-mudo">(vazio)</p>';
        };
    }
    function tagsDe(v) { return String(v || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean); }

    /* ═══════════════════════════ DIÁRIO ═══════════════════════════ */
    function diario(id) {
        if (!dono()) return negar();
        SP.nav.marcarAtivo('diario');
        sair();
        if (id === 'hoje') {
            SP.store.privado('diario').then(function (l) {
                var h = l.find(function (d) { return d.meta && d.meta.data_diario === U.hoje(); });
                if (h) location.replace('#/diario/' + h.id);
                else { rascunho = novoItem('diario'); location.replace('#/diario/novo'); }
            }).catch(function (e) {
                console.error('[SP] Diário (hoje):', e);
                U.toast('Não foi possível abrir o diário: ' + (e.message || e.code || e), 'erro');
                location.replace('#/diario');
            });
            return;
        }
        var c = casca('diario',
            '<div class="sp-tit-linha"><span class="sp-mono-grande">DI</span><h1>Diário Pessoal</h1><span class="sp-cont" id="sp-cont"></span></div>' +
            '<button class="sp-btn prim" data-href="#/diario/hoje">✍️ Escrever hoje</button>' +
            '<input class="sp-input" id="sp-busca-priv" type="search" placeholder="Buscar no diário…">');
        if (c.novo) {
            c.w.querySelector('#sp-busca-priv').value = buscaDiario;
            c.w.querySelector('#sp-busca-priv').addEventListener('input', U.debounce(function (e) { buscaDiario = e.target.value; listarDiario(); }, 150));
        }
        c.w.classList.toggle('mob-leitor', !!id);
        listarDiario();
        var pane = document.getElementById('sp-leitor');
        if (!id) { pane.innerHTML = '<div class="sp-leitor-vazio"><span class="sp-mono-grande">DI</span><b>Diário</b><span>Escolha uma entrada ou comece a de hoje.</span></div>'; return; }
        if (id === 'novo') {
            if (!rascunho || rascunho.tipo !== 'diario') rascunho = novoItem('diario');
            return editorDiario(rascunho, pane, true);
        }
        SP.store.privado('diario').then(function (l) {
            var d = l.find(function (x) { return x.id === id; });
            if (!d) { pane.innerHTML = '<div class="sp-vazio">Entrada não encontrada.</div>'; return; }
            editorDiario(U.clonar(d), pane, false);
        });
    }

    function novoItem(tipo, subtipo) {
        var it = { id: U.gerarId(tipo), formato: 'card', tipo: tipo, subtipo: subtipo || null, titulo: '', autor: '', tema: '', resumo: '', corpo_md: '', tags: [], conexoes: [], meta: {} };
        if (tipo === 'diario') it.meta.data_diario = U.hoje();
        if (tipo === 'notas') {
            it.meta.status_nota = 'bruto';
            if (subtipo === 'restricao') it.meta.regra = REGRAS[Math.floor(Math.random() * REGRAS.length)];
            if (subtipo === 'inventario') it.meta.duracao_min = 10;
            if (subtipo === 'sem_backspace') it.meta.duracao_min = 10;
        }
        return it;
    }

    function listarDiario() {
        var el = document.getElementById('sp-itens'); if (!el) return;
        var atual = decodeURIComponent((location.hash.split('/')[2] || ''));
        var topo = el.scrollTop;
        SP.store.privado('diario').then(function (l) {
            var q = U.norm(buscaDiario);
            var itens = l.filter(function (d) { return !q || U.norm([d.titulo, d.corpo_md, (d.tags || []).join(' ')].join(' ')).indexOf(q) >= 0; })
                .sort(function (a, b) { return String(b.meta.data_diario + b.criado_em).localeCompare(String(a.meta.data_diario + a.criado_em)); });
            document.getElementById('sp-cont').textContent = l.length + ' entradas';
            if (!itens.length) { el.innerHTML = '<div class="sp-vazio">' + (l.length ? 'Nada encontrado.' : 'Nenhuma entrada ainda.') + '</div>'; return; }
            var anos = {}, ordemAnos = [];
            itens.forEach(function (d) {
                var dt = String(d.meta.data_diario || d.criado_em || '').slice(0, 10);
                var ano = dt.slice(0, 4) || '—', mes = +dt.slice(5, 7) || 0;
                if (!anos[ano]) { anos[ano] = { meses: {}, ordem: [] }; ordemAnos.push(ano); }
                if (!anos[ano].meses[mes]) { anos[ano].meses[mes] = []; anos[ano].ordem.push(mes); }
                anos[ano].meses[mes].push(d);
            });
            el.innerHTML = ordemAnos.map(function (a) {
                return '<details class="sp-grupo" open><summary>' + a + '</summary>' + anos[a].ordem.map(function (m) {
                    var lista = anos[a].meses[m];
                    return '<details class="sp-grupo sp-subgrupo" open><summary>' + (U.MESES[m - 1] || '—') + '<span class="sp-n">' + lista.length + '</span></summary>' +
                        lista.map(function (d) {
                            var prim = (d.titulo || SP.md.texto(d.corpo_md).split('\n')[0] || '(vazia)').slice(0, 80);
                            return '<button class="sp-li' + (d.id === atual ? ' ativo' : '') + '" data-id="' + d.id + '" data-href="#/diario/' + d.id + '">' +
                                '<span class="sp-li-sub">' + U.esc(U.fmtData(d.meta.data_diario, true)) + '</span><span class="sp-li-tit">' + U.esc(prim) + '</span></button>';
                        }).join('') + '</details>';
                }).join('') + '</details>';
            }).join('');
            el.scrollTop = topo;
        });
    }

    function editorDiario(d, pane, novo) {
        pane.innerHTML = '<div class="sp-editor-priv" style="--sec-cor:' + S.diario.cor + '">' +
            '<div class="sp-artigo-acoes"><button class="sp-btn peq sp-voltar-mob" data-href="#/diario">‹ Diário</button>' +
            '<input class="sp-input" type="date" data-campo="data" style="width:auto" value="' + U.esc(d.meta.data_diario || U.hoje()) + '">' +
            '<span class="sp-espaco"></span><span class="sp-salvo" data-salvo>' + (novo ? 'novo' : 'salvo') + '</span>' +
            '<button class="sp-btn peq perigo" data-excluir' + (novo ? ' hidden' : '') + '>🗑️</button></div>' +
            '<input class="sp-titulo-input" data-campo="titulo" placeholder="Título (opcional)" value="' + U.esc(d.titulo) + '">' +
            '<div class="sp-linha">' + abasHtml() + '<span class="sp-mudo sp-peq">Markdown aceito · salva sozinho</span></div>' +
            '<textarea class="sp-editor-limpo" data-campo="corpo" placeholder="Como foi o dia?">' + U.esc(d.corpo_md) + '</textarea>' +
            '<div class="sp-previa sp-texto" data-pre hidden></div>' +
            '<div class="sp-campo"><label>Tags (separadas por vírgula)</label><input class="sp-input" data-campo="tags" value="' + U.esc((d.tags || []).join(', ')) + '"></div></div>';
        var raiz = pane.firstChild, ta = raiz.querySelector('[data-campo="corpo"]');
        ligarAbas(raiz, ta, raiz.querySelector('[data-pre]'));
        var salvoEl = raiz.querySelector('[data-salvo]');
        var salvar = U.debounce(function () {
            d.titulo = raiz.querySelector('[data-campo="titulo"]').value.trim();
            d.corpo_md = ta.value;
            d.meta.data_diario = raiz.querySelector('[data-campo="data"]').value || U.hoje();
            d.tags = tagsDe(raiz.querySelector('[data-campo="tags"]').value);
            if (!d.titulo && !d.corpo_md.trim()) { salvoEl.textContent = 'vazio (não salvo)'; return; }
            SP.store.salvarPrivado('diario', d).then(function (s) {
                d.criado_em = s.criado_em;
                salvoEl.textContent = 'salvo às ' + U.fmtHora(s.atualizado_em);
                if (novo) { novo = false; rascunho = null; history.replaceState(null, '', '#/diario/' + d.id); raiz.querySelector('[data-excluir]').hidden = false; }
                listarDiario();
            });
        }, 900);
        raiz.addEventListener('input', function () { salvoEl.textContent = 'editando…'; salvar(); });
        raiz.querySelector('[data-excluir]').onclick = function () {
            if (!confirm('Excluir esta entrada do diário?')) return;
            SP.store.excluirPrivado('diario', d.id).then(function () { location.hash = '#/diario'; listarDiario(); });
        };
        if (novo) setTimeout(function () { ta.focus(); }, 50);
    }

    /* ═══════════════════════════ NOTAS E OFICINA ═══════════════════════════ */
    function notas(id) {
        if (!dono()) return negar();
        SP.nav.marcarAtivo('notas');
        sair();
        var c = casca('notas',
            '<div class="sp-tit-linha"><span class="sp-mono-grande">NO</span><h1>Notas e Oficina</h1><span class="sp-cont" id="sp-cont"></span>' +
            '<div class="sp-menu"><button class="sp-btn peq prim" data-nova-nota>＋ Nova ▾</button></div></div>' +
            '<div class="sp-filtros" id="sp-filtros-notas"></div>' +
            '<input class="sp-input" id="sp-busca-priv" type="search" placeholder="Buscar nas notas (texto e tags)…">');
        if (c.novo) {
            c.w.querySelector('[data-nova-nota]').onclick = function (e) {
                SP.ui.menu(e.currentTarget, SP.SUBTIPOS.notas.map(function (s) {
                    return { rotulo: ROTULO_SUB[s[0]], acao: function () { rascunho = novoItem('notas', s[0]); if (location.hash === '#/notas/novo') notas('novo'); else location.hash = '#/notas/novo'; } };
                }));
            };
            c.w.querySelector('#sp-busca-priv').value = buscaNotas;
            c.w.querySelector('#sp-busca-priv').addEventListener('input', U.debounce(function (e) { buscaNotas = e.target.value; listarNotas(); }, 150));
            c.w.querySelector('#sp-filtros-notas').onclick = function (e) {
                var b = e.target.closest('[data-filtro]'); if (!b) return;
                filtroNotas = b.getAttribute('data-filtro'); U.lsSet('notas_filtro', filtroNotas);
                renderFiltros(); listarNotas();
            };
        }
        renderFiltros();
        c.w.classList.toggle('mob-leitor', !!id);
        listarNotas();
        var pane = document.getElementById('sp-leitor');
        if (!id) { pane.innerHTML = '<div class="sp-leitor-vazio"><span class="sp-mono-grande">NO</span><b>Oficina de Escrita</b><span>Escolha uma nota ou use “＋ Nova” para começar um exercício.</span></div>'; return; }
        if (id === 'novo') {
            if (!rascunho || rascunho.tipo !== 'notas') rascunho = novoItem('notas', filtroNotas !== 'todas' ? filtroNotas : 'avulsa');
            return editorNota(rascunho, pane, true);
        }
        SP.store.privado('notas').then(function (l) {
            var n = l.find(function (x) { return x.id === id; });
            if (!n) { pane.innerHTML = '<div class="sp-vazio">Nota não encontrada.</div>'; return; }
            n = U.clonar(n);
            if (SP.reader.emQuarentena(n) && !quarentenaLiberada[n.id]) {
                SP.reader.avisoQuarentena(pane, n, function () { quarentenaLiberada[n.id] = true; editorNota(n, pane, false); });
                return;
            }
            editorNota(n, pane, false);
        });
    }

    function renderFiltros() {
        var el = document.getElementById('sp-filtros-notas'); if (!el) return;
        var ops = [['todas', 'Todas'], ['avulsa', 'Avulsas'], ['restricao', 'Restrição'], ['inventario', 'Inventário'], ['sem_backspace', 'Sem Backspace'], ['esqueleto', 'Esqueleto'], ['fragmento', 'Fragmentos']];
        el.innerHTML = ops.map(function (o) { return '<button class="sp-chip' + (filtroNotas === o[0] ? ' ativo' : '') + '" data-filtro="' + o[0] + '">' + o[1] + '</button>'; }).join('');
        // Captura rápida de fragmentos (sem título, Ctrl+Enter)
        var cap = document.getElementById('sp-captura');
        if (filtroNotas === 'fragmento') {
            if (!cap.querySelector('textarea')) {
                cap.className = 'sp-captura';
                cap.innerHTML = '<textarea class="sp-textarea" placeholder="Um fragmento, uma frase, uma imagem… (Ctrl+Enter salva)"></textarea>' +
                    '<div class="sp-linha"><span class="sp-mudo sp-peq">Sem título, direto para a coleção.</span><span style="flex:1"></span><button class="sp-btn peq prim">Guardar</button></div>';
                var ta = cap.querySelector('textarea');
                var guardar = function () {
                    var t = ta.value.trim(); if (!t) return;
                    var n = novoItem('notas', 'fragmento'); n.corpo_md = t;
                    SP.store.salvarPrivado('notas', n).then(function () { ta.value = ''; ta.focus(); listarNotas(); U.toast('Fragmento guardado', 'ok'); });
                };
                ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); guardar(); } });
                cap.querySelector('button').onclick = guardar;
            }
        } else { cap.className = ''; cap.innerHTML = ''; }
    }

    function listarNotas() {
        var el = document.getElementById('sp-itens'); if (!el) return;
        var atual = decodeURIComponent((location.hash.split('/')[2] || ''));
        var topo = el.scrollTop;
        SP.store.privado('notas').then(function (l) {
            var q = U.norm(buscaNotas);
            var itens = l.filter(function (n) {
                if (filtroNotas !== 'todas' && n.subtipo !== filtroNotas) return false;
                return !q || U.norm([n.titulo, n.corpo_md, n.meta.regra, n.meta.cena, (n.tags || []).join(' ')].join(' ')).indexOf(q) >= 0;
            }).sort(function (a, b) { return String(b.criado_em).localeCompare(String(a.criado_em)); });
            document.getElementById('sp-cont').textContent = itens.length + (itens.length === l.length ? ' notas' : ' de ' + l.length);
            if (!itens.length) { el.innerHTML = '<div class="sp-vazio">Nenhuma nota aqui.</div>'; return; }
            el.innerHTML = itens.map(function (n) {
                var quar = SP.reader.emQuarentena(n) ? ' <span class="sp-selo">⏳ quarentena</span>' : '';
                if (n.subtipo === 'fragmento') {
                    return '<div class="sp-fragmento' + (n.id === atual ? ' ativo' : '') + '" data-href="#/notas/' + n.id + '"><p>' + U.esc(n.corpo_md) + '</p><small>' + U.esc(U.fmtData(n.criado_em, true)) +
                        ((n.tags || []).length ? ' · ' + n.tags.map(function (t) { return '#' + U.esc(t); }).join(' ') : '') + '</small></div>';
                }
                var tit = n.titulo || SP.md.texto(n.corpo_md).split('\n')[0].slice(0, 70) || '(sem título)';
                var st = n.meta.status_nota || 'bruto';
                return '<button class="sp-li' + (n.id === atual ? ' ativo' : '') + '" data-id="' + n.id + '" data-href="#/notas/' + n.id + '">' +
                    '<span class="sp-li-tit">' + U.esc(tit) + ' <span class="sp-selo">' + U.esc(ROTULO_SUB[n.subtipo] || 'Nota') + '</span>' + quar + '</span>' +
                    '<span class="sp-li-sub">' + U.esc(U.fmtData(n.criado_em, true)) + ' · <span class="sp-estado-nota ' + st + '">' + U.esc((ESTADOS.find(function (e) { return e[0] === st; }) || [, st])[1]) + '</span>' +
                    (n.meta.regra ? ' · ' + U.esc(n.meta.regra) : '') + (n.meta.cena ? ' · ' + U.esc(n.meta.cena) : '') + '</span></button>';
            }).join('');
            el.scrollTop = topo;
        });
    }

    /* ── Editor de nota (um corpo por exercício) ── */
    function editorNota(n, pane, novo) {
        sair();
        var sub = n.subtipo || 'avulsa', m = n.meta;
        var h = '<div class="sp-editor-priv" style="--sec-cor:' + S.notas.cor + '">' +
            '<div class="sp-artigo-acoes"><button class="sp-btn peq sp-voltar-mob" data-href="#/notas">‹ Notas</button>' +
            '<span class="sp-selo">' + U.esc(ROTULO_SUB[sub]) + '</span>' +
            '<select class="sp-select" data-campo="estado" style="width:auto;height:28px;padding:2px 8px;font-size:12px">' +
            ESTADOS.map(function (e) { return '<option value="' + e[0] + '"' + ((m.status_nota || 'bruto') === e[0] ? ' selected' : '') + '>' + e[1] + '</option>'; }).join('') + '</select>' +
            '<span class="sp-espaco"></span><span class="sp-salvo" data-salvo>' + (novo ? 'novo' : 'salvo') + '</span>' +
            '<button class="sp-btn peq" data-promover' + (novo ? ' hidden' : '') + ' title="Publicar numa seção do acervo">↗ Promover</button>' +
            '<button class="sp-btn peq perigo" data-excluir' + (novo ? ' hidden' : '') + '>🗑️</button></div>';
        if (m.status_nota === 'promovida' && m.promovida_para) h += '<div class="sp-aviso" style="padding:8px 12px">✅ Promovida para o acervo. <a href="javascript:void 0" data-ver-promovida>Ver item publicado</a></div>';
        if (sub !== 'fragmento') h += '<input class="sp-titulo-input" data-campo="titulo" placeholder="Título (opcional)" value="' + U.esc(n.titulo) + '">';

        if (sub === 'restricao') {
            h += '<div class="sp-oficina-painel"><span class="sp-rotulo">Regra ativa</span><input class="sp-input" data-campo="regra" value="' + U.esc(m.regra || '') + '" placeholder="Ex.: 15 linhas sem adjetivos">' +
                '<button class="sp-btn peq" data-sortear>🎲 Sortear regra</button><span class="sp-contador" data-contador></span></div>' +
                '<textarea class="sp-editor-limpo" data-campo="corpo" placeholder="Escreva obedecendo à regra…">' + U.esc(n.corpo_md) + '</textarea>';
        } else if (sub === 'inventario') {
            h += '<div class="sp-oficina-painel"><span class="sp-rotulo">Cena / Objeto</span><input class="sp-input" data-campo="cena" value="' + U.esc(m.cena || '') + '" placeholder="Ex.: Luz batendo na parede da sala">' +
                '<input class="sp-input" type="number" min="1" max="120" data-campo="duracao" value="' + (m.duracao_min || 10) + '" style="width:70px;min-width:70px;flex:0" title="Minutos">' +
                '<span class="sp-cronometro" data-crono></span><button class="sp-btn peq" data-iniciar>▶ Iniciar</button></div>' +
                '<p class="sp-mudo sp-peq">Inventário seco: só o que se vê, ouve, toca. Sem interpretação. O cronômetro também começa na primeira tecla.</p>' +
                '<textarea class="sp-editor-limpo" data-campo="corpo" placeholder="Liste, descreva, registre…">' + U.esc(n.corpo_md) + '</textarea>';
        } else if (sub === 'sem_backspace') {
            var concluida = !!m.sessao_concluida || (!novo && !!String(n.corpo_md || '').trim());
            h += '<div class="sp-oficina-painel">' +
                '<select class="sp-select" data-campo="duracao" style="width:auto"' + (concluida ? ' disabled' : '') + '><option value="7"' + (m.duracao_min == 7 ? ' selected' : '') + '>7 minutos</option><option value="10"' + (m.duracao_min != 7 ? ' selected' : '') + '>10 minutos</option></select>' +
                '<span class="sp-cronometro" data-crono></span><span class="sp-mudo sp-peq" data-status>' + (concluida ? 'Sessão concluída: edição livre.' : 'O tempo começa na primeira tecla. Sem apagar, sem voltar.') + '</span>' +
                '<label class="sp-linha sp-peq" style="gap:6px;margin-left:auto"><input type="checkbox" data-campo="quarentena"' + (m.quarentena_ate || m.quarentena_pedida ? ' checked' : '') + '> Quarentena até amanhã</label></div>' +
                '<textarea class="sp-editor-limpo" data-campo="corpo" spellcheck="false" placeholder="Comece a digitar. Não pare.">' + U.esc(n.corpo_md) + '</textarea>';
        } else if (sub === 'esqueleto') {
            h += '<div class="sp-oficina-painel"><span class="sp-rotulo">Texto base</span><select class="sp-select" data-base style="flex:1;min-width:180px"><option value="">— colar trecho manualmente —</option></select>' +
                '<button class="sp-btn peq" data-carregar>Puxar do acervo</button><button class="sp-btn peq" data-ocultar>🙈 Ocultar original</button></div>' +
                '<div class="sp-dividido' + (m.ocultar_original ? ' sem-original' : '') + '" data-div>' +
                '<div><div class="sp-original-bloco sp-campo"><label>Original</label><textarea class="sp-textarea serif" data-campo="original" style="min-height:200px" placeholder="Cole aqui o trecho a reduzir…">' + U.esc(m.original_md || '') + '</textarea></div>' +
                '<div class="sp-campo"><label>Esqueleto (só a mecânica)</label><textarea class="sp-textarea" data-campo="esqueleto" style="min-height:180px" placeholder="- Observação física&#10;- Quebra para memória&#10;- Pergunta final">' + U.esc(m.esqueleto_md || '') + '</textarea></div></div>' +
                '<div class="sp-campo"><label>Texto autoral (seguindo apenas o esqueleto)</label><textarea class="sp-textarea serif" data-campo="corpo" style="min-height:420px">' + U.esc(n.corpo_md) + '</textarea></div></div>';
        } else if (sub === 'fragmento') {
            h += '<textarea class="sp-editor-limpo" data-campo="corpo" style="min-height:30vh" placeholder="Fragmento…">' + U.esc(n.corpo_md) + '</textarea>';
        } else { // avulsa
            h += '<div class="sp-linha">' + abasHtml() + '<span class="sp-mudo sp-peq">Captura rápida · Markdown aceito</span></div>' +
                '<textarea class="sp-editor-limpo" data-campo="corpo" placeholder="Ideia solta, rascunho…">' + U.esc(n.corpo_md) + '</textarea><div class="sp-previa sp-texto" data-pre hidden></div>';
        }
        h += '<div class="sp-campo"><label>Tags (separadas por vírgula)</label><input class="sp-input" data-campo="tags" value="' + U.esc((n.tags || []).join(', ')) + '"></div></div>';
        pane.innerHTML = h;

        var raiz = pane.firstChild;
        var ta = raiz.querySelector('[data-campo="corpo"]');
        var salvoEl = raiz.querySelector('[data-salvo]');
        function campo(c) { var e = raiz.querySelector('[data-campo="' + c + '"]'); return e ? e.value : undefined; }

        function coletar() {
            if (campo('titulo') !== undefined) n.titulo = campo('titulo').trim();
            n.corpo_md = ta.value;
            n.tags = tagsDe(campo('tags'));
            m.status_nota = campo('estado') || m.status_nota;
            if (sub === 'restricao') m.regra = campo('regra');
            if (sub === 'inventario') { m.cena = campo('cena'); m.duracao_min = +campo('duracao') || 10; }
            if (sub === 'sem_backspace') m.duracao_min = +campo('duracao') || 10;
            if (sub === 'esqueleto') { m.original_md = campo('original'); m.esqueleto_md = campo('esqueleto'); }
        }
        var salvar = U.debounce(function () {
            coletar();
            var temConteudo = n.titulo || n.corpo_md.trim() || m.esqueleto_md || m.original_md;
            if (!temConteudo) { salvoEl.textContent = 'vazio (não salvo)'; return; }
            SP.store.salvarPrivado('notas', n).then(function (s) {
                n.criado_em = s.criado_em;
                salvoEl.textContent = 'salvo às ' + U.fmtHora(s.atualizado_em);
                if (novo) {
                    novo = false; rascunho = null;
                    history.replaceState(null, '', '#/notas/' + n.id);
                    raiz.querySelector('[data-excluir]').hidden = false;
                    raiz.querySelector('[data-promover]').hidden = false;
                }
                listarNotas();
            });
        }, 900);
        raiz.addEventListener('input', function () { salvoEl.textContent = 'editando…'; salvar(); });
        raiz.addEventListener('change', function (e) { if (e.target.matches('select,input[type=checkbox],input[type=number]')) salvar(); });

        raiz.querySelector('[data-excluir]').onclick = function () {
            if (!confirm('Excluir esta nota?')) return;
            SP.store.excluirPrivado('notas', n.id).then(function () { location.hash = '#/notas'; listarNotas(); });
        };
        raiz.querySelector('[data-promover]').onclick = function () { salvar.agora(); promover(n); };
        var verProm = raiz.querySelector('[data-ver-promovida]');
        if (verProm) verProm.onclick = function () {
            SP.store.ficha(m.promovida_para).then(function (f) { if (f) location.hash = SP.nav.hrefItem(f); else U.toast('O item publicado não existe mais.', 'erro'); });
        };

        /* ── Comportamentos específicos ── */
        if (sub === 'avulsa') ligarAbas(raiz, ta, raiz.querySelector('[data-pre]'));

        if (sub === 'restricao') {
            var cont = raiz.querySelector('[data-contador]');
            var contar = function () { cont.textContent = U.contarLinhas(ta.value) + ' linhas · ' + U.contarPalavras(ta.value) + ' palavras'; };
            contar();
            ta.addEventListener('input', contar);
            raiz.querySelector('[data-sortear]').onclick = function () {
                var atual = campo('regra'), nova = atual;
                while (nova === atual) nova = REGRAS[Math.floor(Math.random() * REGRAS.length)];
                raiz.querySelector('[data-campo="regra"]').value = nova;
                salvar();
            };
        }

        if (sub === 'inventario') {
            var dur = raiz.querySelector('[data-campo="duracao"]');
            var crono = cronometro(raiz.querySelector('[data-crono]'), (+dur.value || 10) * 60, function () {
                U.toast('⏱ Tempo encerrado. Pode continuar, se quiser.', 'ok');
                raiz.querySelector('[data-iniciar]').disabled = true;
            });
            dur.addEventListener('change', function () { crono.definir((+dur.value || 10) * 60); });
            var btn = raiz.querySelector('[data-iniciar]');
            btn.onclick = function () {
                if (crono.correndo()) { crono.parar(); btn.textContent = '▶ Retomar'; }
                else { crono.iniciar(); btn.textContent = '⏸ Pausar'; dur.disabled = true; }
            };
            ta.addEventListener('keydown', function primeira(e) {
                if (e.key.length === 1 || e.key === 'Enter') { if (!crono.correndo() && !crono.terminou()) { crono.iniciar(); btn.textContent = '⏸ Pausar'; dur.disabled = true; } ta.removeEventListener('keydown', primeira); }
            });
        }

        if (sub === 'sem_backspace') instalarSemBackspace(raiz, ta, n, salvar);

        if (sub === 'esqueleto') {
            var sel = raiz.querySelector('[data-base]');
            SP.store.manifesto().then(function (man) {
                var cards = man.filter(function (i) { return i.formato === 'card'; }).sort(function (a, b) { return U.comparar(a.titulo, b.titulo); });
                sel.innerHTML += cards.map(function (i) {
                    return '<option value="' + U.esc(i.id) + '"' + (m.obra_base_id === i.id ? ' selected' : '') + '>' + U.esc(S[i.tipo].nome + ' · ' + i.titulo + (i.autor ? ' — ' + i.autor : '')) + '</option>';
                }).join('');
            });
            raiz.querySelector('[data-carregar]').onclick = function () {
                var id = sel.value;
                if (!id) { U.toast('Escolha um texto do acervo na lista.'); return; }
                SP.store.item(id).then(function (it) {
                    var o = raiz.querySelector('[data-campo="original"]');
                    if (o.value.trim() && !confirm('Substituir o texto original atual?')) return;
                    o.value = it.corpo_md || '';
                    m.obra_base_id = id;
                    salvar();
                });
            };
            raiz.querySelector('[data-ocultar]').onclick = function () {
                var d = raiz.querySelector('[data-div]');
                m.ocultar_original = !d.classList.contains('sem-original');
                d.classList.toggle('sem-original', m.ocultar_original);
                this.textContent = m.ocultar_original ? '👁 Mostrar original' : '🙈 Ocultar original';
                salvar();
            };
            if (m.ocultar_original) raiz.querySelector('[data-ocultar]').textContent = '👁 Mostrar original';
        }

        if (novo) setTimeout(function () { (raiz.querySelector('[data-campo="titulo"]') && sub !== 'sem_backspace' && sub !== 'fragmento' ? raiz.querySelector('[data-campo="titulo"]') : ta).focus(); }, 50);
    }

    /* Exercício 3: bloqueio físico de apagar/voltar enquanto o tempo corre */
    function instalarSemBackspace(raiz, ta, n, salvar) {
        var m = n.meta;
        var status = raiz.querySelector('[data-status]'), dur = raiz.querySelector('[data-campo="duracao"]');
        var quar = raiz.querySelector('[data-campo="quarentena"]');
        var concluida = dur.disabled;
        var crono = cronometro(raiz.querySelector('[data-crono]'), (+dur.value || 10) * 60, function () {
            ta.classList.remove('sp-trava-ativa');
            m.sessao_concluida = true;
            if (quar.checked) { m.quarentena_ate = U.amanha(); delete m.quarentena_pedida; }
            status.textContent = quar.checked ? 'Fim! Texto em quarentena até amanhã.' : 'Fim! Agora você pode revisar livremente.';
            U.toast('⏱ Tempo! Apagar volta a funcionar.', 'ok');
            salvar.agora();
        });
        if (concluida) { crono.parar(); raiz.querySelector('[data-crono]').textContent = '✓ concluída'; }
        dur.addEventListener('change', function () { crono.definir((+dur.value || 10) * 60); });
        quar.addEventListener('change', function () {
            if (quar.checked) {
                if (m.sessao_concluida || concluida) m.quarentena_ate = U.amanha(); else m.quarentena_pedida = true;
            } else { delete m.quarentena_ate; delete m.quarentena_pedida; }
            salvar();
        });
        function travado() { return crono.correndo(); }
        function cursorNoFim() { var l = ta.value.length; ta.setSelectionRange(l, l); }
        var BLOQ = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowUp', 'Home', 'PageUp'];
        ta.addEventListener('keydown', function (e) {
            if (!concluida && !crono.correndo() && !crono.terminou() && (e.key.length === 1 || e.key === 'Enter')) {
                crono.iniciar(); dur.disabled = true; ta.classList.add('sp-trava-ativa');
                status.textContent = 'Valendo! Backspace, Delete e o retorno do cursor estão bloqueados.';
                cursorNoFim();
            }
            if (!travado()) return;
            var k = e.key, ctrl = e.ctrlKey || e.metaKey;
            if (BLOQ.indexOf(k) >= 0 || (ctrl && /^[zxya]$/i.test(k)) || (e.shiftKey && /^Arrow/.test(k))) {
                e.preventDefault();
                ta.style.transition = 'background .1s'; ta.style.background = 'rgba(220,38,38,.06)';
                setTimeout(function () { ta.style.background = ''; }, 120);
            }
        });
        // Mobile / IME: bloqueia qualquer tipo de apagamento ou desfazer
        ta.addEventListener('beforeinput', function (e) {
            if (travado() && /^(delete|history)/.test(e.inputType || '')) e.preventDefault();
        });
        ta.addEventListener('cut', function (e) { if (travado()) e.preventDefault(); });
        ['mousedown', 'mouseup', 'click', 'focus', 'select', 'touchend'].forEach(function (ev) {
            ta.addEventListener(ev, function () { if (travado()) requestAnimationFrame(cursorNoFim); });
        });
        ta.addEventListener('input', function () { if (travado() && ta.selectionStart !== ta.value.length) cursorNoFim(); });
    }

    /* ── Promover nota para uma seção pública ── */
    function promover(n) {
        var opcoesSecao = SP.TIPOS_PUBLICOS.map(function (t) { return '<option value="' + t + '">' + U.esc(S[t].nome) + '</option>'; }).join('');
        var caixa = SP.ui.modal('Promover nota para o acervo',
            '<p class="sp-mudo">A nota vira um card público (visível a visitantes logados). Você revisa os campos antes de publicar.</p>' +
            '<div class="sp-campo"><label>Seção de destino</label><select class="sp-select" data-dest>' + opcoesSecao + '</select></div>' +
            '<div class="sp-campo" data-sub-wrap hidden><label>Subtipo</label><select class="sp-select" data-sub></select></div>' +
            '<label class="sp-linha sp-peq" style="gap:6px"><input type="checkbox" data-excluir-orig> Excluir a nota original depois de publicar (senão ela fica marcada como “promovida”)</label>',
            { rodape: '<button class="sp-btn" data-fechar>Cancelar</button><button class="sp-btn prim" data-seguir>Revisar e publicar →</button>', fecharFora: true });
        var dest = caixa.querySelector('[data-dest]'), subWrap = caixa.querySelector('[data-sub-wrap]'), subSel = caixa.querySelector('[data-sub]');
        function atualizarSub() {
            var t = dest.value;
            if (t === 'literatura') { subSel.innerHTML = SP.SUBTIPOS.literatura.map(function (s) { return '<option value="' + s[0] + '">' + s[1] + '</option>'; }).join(''); subWrap.hidden = false; }
            else if (t === 'biblia') { subSel.innerHTML = SP.BIBLIA.map(function (l) { return '<option value="' + l.sigla + '">' + U.esc(l.nome) + ' (' + l.testamento + ')</option>'; }).join(''); subWrap.hidden = false; }
            else subWrap.hidden = true;
        }
        dest.onchange = atualizarSub; atualizarSub();
        caixa.querySelector('[data-seguir]').onclick = function () {
            var tipo = dest.value, excluirOrig = caixa.querySelector('[data-excluir-orig]').checked;
            var meta = {};
            if (tipo === 'biblia') { var l = SP.bibliaLivro(subSel.value); meta.testamento = l ? l.testamento : null; }
            var pref = {
                formato: 'card', tipo: tipo, subtipo: subWrap.hidden ? null : subSel.value,
                titulo: n.titulo || '', autor: '', tema: '', resumo: '', corpo_md: n.corpo_md || '',
                tags: (n.tags || []).slice(), conexoes: (n.conexoes || []).slice(), meta: meta
            };
            SP.ui.fechar();
            SP.cms.editarCard(pref, {
                titulo: 'Publicar nota em ' + S[tipo].nome,
                aoSalvar: function (pub) {
                    if (excluirOrig) return SP.store.excluirPrivado('notas', n.id);
                    n.meta.status_nota = 'promovida';
                    n.meta.promovida_para = pub.id;
                    return SP.store.salvarPrivado('notas', n);
                }
            });
        };
    }

    return { diario: diario, notas: notas, sair: sair, REGRAS: REGRAS };
})();
