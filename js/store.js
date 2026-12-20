/* ==========================================================================
   store.js — Leitura/escrita de dados com cache.
   ┌───────────────┬───────────────────────────────────────────────────────┐
   │ Público       │ Firebase Storage  publico/manifesto.json              │
   │ (logados)     │                   publico/{tipo}.json  (8 seções)     │
   │               │                   publico/obras/{id}.json             │
   │ Pessoal       │ Cloud Firestore   usuarios/{uid}/privado/diario/entradas/{id}      │
   │ (autorizados) │                   usuarios/{uid}/privado/notas/itens/{id}          │
   │               │                   usuarios/{uid}/privado/anotacoes_obras/obras/{id}│
   └───────────────┴───────────────────────────────────────────────────────┘
   Dois "backends" com a mesma interface:
     • fb  — produção: leitura do Storage por fetch autenticado (padrão
             lerStorage d'A Salinha), gravação pelo SDK (só o dono);
             Firestore com enablePersistence({ synchronizeTabs: true }).
     • lab — ?lab=1: tudo em localStorage, semeado com dados-exemplo/.
   Cache: memória (sessão) + IndexedDB para os JSONs públicos (abre offline).
   ========================================================================== */
window.SP = window.SP || {};

SP.store = (function () {
    var C = SP.config, U = SP.util;
    var mem = { manifesto: null, secoes: {}, obras: {}, privado: {}, anotacoes: {} };

    /* ───────────────────────── IndexedDB (cache dos JSONs públicos) ───────────────────────── */
    var idb = (function () {
        var dbp = null;
        function abrir() {
            if (!dbp) dbp = new Promise(function (ok) {
                if (!window.indexedDB) return ok(null);
                try {
                    var r = indexedDB.open('sp_cache_publico', 1);
                    r.onupgradeneeded = function () { r.result.createObjectStore('json'); };
                    r.onsuccess = function () { ok(r.result); };
                    r.onerror = function () { ok(null); };
                } catch (e) { ok(null); }
            });
            return dbp;
        }
        return {
            get: function (k) {
                return abrir().then(function (db) {
                    if (!db) return null;
                    return new Promise(function (ok) {
                        var q = db.transaction('json').objectStore('json').get(k);
                        q.onsuccess = function () { ok(q.result || null); };
                        q.onerror = function () { ok(null); };
                    });
                });
            },
            set: function (k, v) {
                return abrir().then(function (db) {
                    if (db) db.transaction('json', 'readwrite').objectStore('json').put(v, k);
                }).catch(function () {});
            },
            limpar: function () {
                return abrir().then(function (db) {
                    if (db) db.transaction('json', 'readwrite').objectStore('json').clear();
                }).catch(function () {});
            }
        };
    })();

    /* ───────────────────────── Backend: laboratório (localStorage) ───────────────────────── */
    var lab = {
        arquivos: function () { return U.lsGet('lab_arquivos', null); },
        privadoBruto: function () { return U.lsGet('lab_privado', { diario: {}, notas: {}, anotacoes: {} }); },
        pronto: null,
        /* Carrega dados-exemplo/dados.js e semeia na primeira vez */
        preparar: function () {
            if (lab.pronto) return lab.pronto;
            if (lab.arquivos()) return (lab.pronto = Promise.resolve());
            lab.pronto = U.carregarScript('dados-exemplo/dados.js').then(function () {
                var ex = window.SP_DADOS_EXEMPLO || { publico: [], obras: {}, diario: [], notas: [], anotacoes: {} };
                var arq = {};
                SP.TIPOS_PUBLICOS.forEach(function (t) {
                    arq['publico/' + t + '.json'] = { tipo: t, atualizado_em: U.agoraISO(), itens: ex.publico.filter(function (i) { return i.tipo === t; }) };
                });
                Object.keys(ex.obras).forEach(function (id) { arq['publico/obras/' + id + '.json'] = ex.obras[id]; });
                arq['publico/manifesto.json'] = gerarManifesto(ex.publico);
                U.lsSet('lab_arquivos', arq);
                var priv = { diario: {}, notas: {}, anotacoes: {} };
                ex.diario.forEach(function (d) { priv.diario[d.id] = d; });
                ex.notas.forEach(function (n) { priv.notas[n.id] = n; });
                Object.keys(ex.anotacoes || {}).forEach(function (k) { priv.anotacoes[k] = ex.anotacoes[k]; });
                U.lsSet('lab_privado', priv);
            });
            return lab.pronto;
        },
        ler: function (caminho) {
            return lab.preparar().then(function () {
                var a = lab.arquivos() || {};
                return a[caminho] ? U.clonar(a[caminho]) : null;
            });
        },
        gravar: function (caminho, obj) {
            return lab.preparar().then(function () { var a = lab.arquivos() || {}; a[caminho] = U.clonar(obj); U.lsSet('lab_arquivos', a); });
        },
        excluir: function (caminho) {
            return lab.preparar().then(function () { var a = lab.arquivos() || {}; delete a[caminho]; U.lsSet('lab_arquivos', a); });
        },
        privListar: function (col) {
            return lab.preparar().then(function () {
                var p = lab.privadoBruto()[col] || {};
                return Object.keys(p).map(function (k) { return p[k]; });
            });
        },
        privSalvar: function (col, item) {
            return lab.preparar().then(function () { var p = lab.privadoBruto(); (p[col] = p[col] || {})[item.id || item.obra_id] = U.clonar(item); U.lsSet('lab_privado', p); });
        },
        privExcluir: function (col, id) {
            return lab.preparar().then(function () { var p = lab.privadoBruto(); if (p[col]) delete p[col][id]; U.lsSet('lab_privado', p); });
        }
    };

    /* ───────────────────────── Backend: Firebase (produção) ───────────────────────── */
    var fb = {
        base: function () { return 'https://firebasestorage.googleapis.com/v0/b/' + C.FIREBASE.storageBucket + '/o/'; },
        /* Leitura autenticada direta (padrão lerStorage d'A Salinha). 404 → null. */
        ler: function (caminho) {
            return SP.auth.token().then(function (t) {
                return fetch(fb.base() + encodeURIComponent(caminho) + '?alt=media', {
                    headers: { 'Authorization': 'Firebase ' + t }, cache: 'no-cache'
                });
            }).then(function (r) {
                if (r.status === 404) return null;
                if (!r.ok) throw new Error('Storage respondeu ' + r.status + ' para ' + caminho);
                return r.json();
            });
        },
        gravar: function (caminho, obj) {
            return SP.auth.carregarSDK(['storage']).then(function (f) {
                return f.storage().ref(caminho).putString(JSON.stringify(obj), 'raw', {
                    contentType: 'application/json; charset=utf-8', cacheControl: 'no-cache'
                });
            });
        },
        excluir: function (caminho) {
            return SP.auth.carregarSDK(['storage']).then(function (f) {
                return f.storage().ref(caminho).delete().catch(function (e) { if (e.code !== 'storage/object-not-found') throw e; });
            });
        },
        dbp: null,
        /* enablePersistence antes de qualquer outro uso (por isso todo acesso passa aqui) */
        db: function () {
            if (!fb.dbp) fb.dbp = SP.auth.carregarSDK(['auth', 'firestore']).then(function (f) {
                var db = f.firestore();
                // Não aguardamos a persistência: se ela demorar ou travar, as leituras não podem ficar presas.
                db.enablePersistence({ synchronizeTabs: true })
                    .catch(function (e) { console.warn('[SP] Persistência offline do Firestore indisponível (' + (e && e.code) + ').'); });
                return db;
            });
            return fb.dbp;
        },
        COL: { diario: ['diario', 'entradas'], notas: ['notas', 'itens'], anotacoes: ['anotacoes_obras', 'obras'] },
        col: function (db, nome) {
            var c = fb.COL[nome];
            return db.collection('usuarios').doc(SP.auth.usuario().uid).collection('privado').doc(c[0]).collection(c[1]);
        },
        privListar: function (nome) {
            return fb.db().then(function (db) { return fb.col(db, nome).get(); })
                .then(function (s) { return s.docs.map(function (d) { return d.data(); }); });
        },
        /* Escrita resiliente: o SDK grava primeiro no cache local e sincroniza
           depois; não esperamos a confirmação do servidor (que, offline, só
           chegaria ao reconectar) — erros aparecem num toast. */
        privSalvar: function (nome, item) {
            return fb.db().then(function (db) {
                fb.col(db, nome).doc(item.id || item.obra_id).set(U.clonar(item))
                    .catch(function (e) { U.toast('Falha ao sincronizar: ' + (e.message || e.code), 'erro'); });
            });
        },
        privExcluir: function (nome, id) {
            return fb.db().then(function (db) {
                fb.col(db, nome).doc(id).delete().catch(function (e) { U.toast('Falha ao excluir: ' + (e.message || e.code), 'erro'); });
            });
        }
    };

    var be = C.LAB ? lab : fb;

    /* Leitura pública com cache IndexedDB: rede primeiro; sem rede, cópia local */
    function lerPublico(caminho) {
        return be.ler(caminho).then(function (json) {
            if (json && !C.LAB) idb.set(caminho, json);
            return json;
        }).catch(function (e) {
            return idb.get(caminho).then(function (c) {
                if (c) { console.warn('[SP] Usando cópia local de ' + caminho); return c; }
                throw e;
            });
        });
    }

    /* ───────────────────────── Normalização ───────────────────────── */
    function itensDe(json) { if (!json) return []; if (Array.isArray(json)) return json; return Array.isArray(json.itens) ? json.itens : []; }
    function normalizarItem(it) {
        it = it || {};
        it.formato = it.formato === 'obra' ? 'obra' : 'card';
        it.meta = it.meta || {};
        it.tags = Array.isArray(it.tags) ? it.tags : [];
        it.conexoes = Array.isArray(it.conexoes) ? it.conexoes : [];
        if (it.subtipo === undefined) it.subtipo = null;
        return it;
    }
    /* Entrada leve do manifesto: sem corpo_md nem campos longos de meta */
    function paraManifesto(it) {
        var m = U.clonar(it);
        delete m.corpo_md;
        if (m.meta) { delete m.meta.notas_contexto_md; delete m.meta.esqueleto_md; delete m.meta.original_md; }
        return m;
    }
    function gerarManifesto(itens) {
        return { versao: 1, gerado_em: U.agoraISO(), total: itens.length, itens: itens.map(paraManifesto) };
    }

    /* ───────────────────────── API pública: acervo ───────────────────────── */
    function manifesto(forcar) {
        if (mem.manifesto && !forcar) return Promise.resolve(mem.manifesto);
        return lerPublico('publico/manifesto.json').then(function (j) {
            mem.manifesto = itensDe(j).map(normalizarItem);
            return mem.manifesto;
        });
    }
    function secao(tipo, forcar) {
        if (mem.secoes[tipo] && !forcar) return Promise.resolve(mem.secoes[tipo]);
        return lerPublico('publico/' + tipo + '.json').then(function (j) {
            mem.secoes[tipo] = itensDe(j).map(normalizarItem);
            return mem.secoes[tipo];
        });
    }
    function fichaManifesto(id) {
        return manifesto().then(function (m) { return m.find(function (x) { return x.id === id; }) || null; });
    }
    /* Item completo (com corpo_md) */
    function item(id) {
        return fichaManifesto(id).then(function (f) {
            if (!f) return null;
            return secao(f.tipo).then(function (l) { return l.find(function (x) { return x.id === id; }) || f; });
        });
    }
    function obra(id, forcar) {
        if (mem.obras[id] && !forcar) return Promise.resolve(mem.obras[id]);
        return lerPublico('publico/obras/' + id + '.json').then(function (o) {
            if (!o) return null;
            o.capitulos = (o.capitulos || []).slice().sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0); });
            mem.obras[id] = o;
            return o;
        });
    }

    /* Regera publico/manifesto.json a partir das 8 seções */
    function regerarManifesto() {
        return Promise.all(SP.TIPOS_PUBLICOS.map(function (t) { return secao(t); })).then(function (listas) {
            var todos = [].concat.apply([], listas);
            var m = gerarManifesto(todos);
            return be.gravar('publico/manifesto.json', m).then(function () {
                mem.manifesto = m.itens.map(normalizarItem);
                return mem.manifesto;
            });
        });
    }
    function gravarSecao(tipo) {
        return be.gravar('publico/' + tipo + '.json', { tipo: tipo, atualizado_em: U.agoraISO(), itens: mem.secoes[tipo] || [] });
    }

    /* Pipeline de salvamento público:
       1) atualiza publico/{tipo}.json (e remove da seção antiga se o tipo mudou);
       2) grava publico/obras/{id}.json quando formato === 'obra';
       3) regera publico/manifesto.json.                                       */
    function salvarItem(it, obraJson) {
        if (!SP.auth.ehDono()) return Promise.reject(new Error('Somente o proprietário pode publicar.'));
        it = normalizarItem(U.clonar(it));
        var agora = U.agoraISO();
        it.id = it.id || U.gerarId(it.tipo);
        it.criado_em = it.criado_em || agora;
        it.atualizado_em = agora;
        var antigo = null;
        return manifesto().then(function (m) {
            antigo = m.find(function (x) { return x.id === it.id; }) || null;
            var passos = [];
            // Tipo mudou: tira da seção anterior
            if (antigo && antigo.tipo !== it.tipo) {
                passos.push(secao(antigo.tipo, true).then(function (l) {
                    mem.secoes[antigo.tipo] = l.filter(function (x) { return x.id !== it.id; });
                    return gravarSecao(antigo.tipo);
                }));
            }
            // Obra completa: arquivo próprio
            if (it.formato === 'obra' && obraJson) {
                var o = U.clonar(obraJson);
                o.id = it.id; o.titulo = it.titulo; o.autor = it.autor || '';
                o.capitulos = (o.capitulos || []).map(function (c, i) { c.ordem = i + 1; return c; });
                it.corpo_md = '';
                it.meta.total_capitulos = o.capitulos.length;
                passos.push(be.gravar('publico/obras/' + it.id + '.json', o).then(function () { mem.obras[it.id] = o; }));
            }
            if (antigo && antigo.formato === 'obra' && it.formato !== 'obra') {
                passos.push(be.excluir('publico/obras/' + it.id + '.json').then(function () { delete mem.obras[it.id]; }));
                delete it.meta.total_capitulos;
            }
            return Promise.all(passos);
        }).then(function () {
            return secao(it.tipo, true);
        }).then(function (l) {
            var lista = l.filter(function (x) { return x.id !== it.id; });
            lista.push(it);
            mem.secoes[it.tipo] = lista;
            return gravarSecao(it.tipo);
        }).then(regerarManifesto).then(function () { return it; });
    }

    function excluirItem(id) {
        if (!SP.auth.ehDono()) return Promise.reject(new Error('Somente o proprietário pode excluir.'));
        return fichaManifesto(id).then(function (f) {
            if (!f) return;
            return secao(f.tipo, true).then(function (l) {
                mem.secoes[f.tipo] = l.filter(function (x) { return x.id !== id; });
                return gravarSecao(f.tipo);
            }).then(function () {
                if (f.formato === 'obra') return be.excluir('publico/obras/' + id + '.json').then(function () { delete mem.obras[id]; });
            }).then(regerarManifesto);
        });
    }

    /* ───────────────────────── API pública: privado (só o dono) ───────────────────────── */
    function privado(col, forcar) {
        if (!SP.auth.ehAutorizado()) return Promise.resolve([]);
        if (mem.privado[col] && !forcar) return Promise.resolve(mem.privado[col]);
        return be.privListar(col).then(function (l) { mem.privado[col] = l.map(normalizarItem); return mem.privado[col]; });
    }
    function salvarPrivado(col, it) {
        if (!SP.auth.ehAutorizado()) return Promise.reject(new Error('Área pessoal.'));
        it = normalizarItem(U.clonar(it));
        var agora = U.agoraISO();
        it.criado_em = it.criado_em || agora;
        it.atualizado_em = agora;
        return privado(col).then(function (l) {
            var i = l.findIndex(function (x) { return x.id === it.id; });
            if (i >= 0) l[i] = it; else l.push(it);
            return be.privSalvar(col, it);
        }).then(function () { return it; });
    }
    function excluirPrivado(col, id) {
        if (!SP.auth.ehAutorizado()) return Promise.reject(new Error('Área pessoal.'));
        if (mem.privado[col]) mem.privado[col] = mem.privado[col].filter(function (x) { return x.id !== id; });
        return be.privExcluir(col, id);
    }

    /* Grifos/notas/progresso do dono numa obra (nunca trafegam para visitantes) */
    function anotacaoVazia(obraId) { return { obra_id: obraId, ultimo_capitulo_id: null, atualizado_em: null, capitulos: {} }; }
    function todasAnotacoes() {
        if (!SP.auth.ehAutorizado()) return Promise.resolve({});
        if (mem.anotacoesCarregadas) return Promise.resolve(mem.anotacoes);
        return be.privListar('anotacoes').then(function (l) {
            l.forEach(function (a) { if (a && a.obra_id) mem.anotacoes[a.obra_id] = a; });
            mem.anotacoesCarregadas = true;
            return mem.anotacoes;
        });
    }
    function anotacoes(obraId) {
        if (!SP.auth.ehAutorizado()) return Promise.resolve(null);
        return todasAnotacoes().then(function (t) {
            var a = t[obraId] || anotacaoVazia(obraId);
            a.capitulos = a.capitulos || {};
            mem.anotacoes[obraId] = a;
            return a;
        });
    }
    function salvarAnotacoes(obraId, doc) {
        if (!SP.auth.ehAutorizado()) return Promise.resolve();
        doc.obra_id = obraId;
        doc.atualizado_em = U.agoraISO();
        mem.anotacoes[obraId] = doc;
        return be.privSalvar('anotacoes', doc);
    }

    /* ───────────────────────── Backup e importação (merge por id) ───────────────────────── */
    function exportarBackup() {
        return manifesto(true).then(function (m) {
            return Promise.all(SP.TIPOS_PUBLICOS.map(function (t) { return secao(t, true); })).then(function (listas) {
                var secoes = {};
                SP.TIPOS_PUBLICOS.forEach(function (t, i) { secoes[t] = listas[i]; });
                var ids = m.filter(function (x) { return x.formato === 'obra'; }).map(function (x) { return x.id; });
                return Promise.all(ids.map(function (id) { return obra(id, true); })).then(function (obras) {
                    var mapa = {};
                    obras.forEach(function (o) { if (o) mapa[o.id] = o; });
                    return Promise.all([privado('diario', true), privado('notas', true), todasAnotacoes()]).then(function (p) {
                        return {
                            versao: 'SP_BACKUP_V1',
                            gerado_em: U.agoraISO(),
                            publico: { secoes: secoes, obras: mapa },
                            privado: { diario: p[0], notas: p[1], anotacoes: Object.keys(p[2]).map(function (k) { return p[2][k]; }) }
                        };
                    });
                });
            });
        });
    }

    /* Aceita: backup completo (SP_BACKUP_V1), lista de itens, { itens: [...] }
       ou uma obra solta ({ id, capitulos }). Itens "diario"/"notas" vão para
       o Firestore privado; os demais para o acervo público. */
    function importarLote(json) {
        if (!SP.auth.ehDono()) return Promise.reject(new Error('Somente o proprietário pode importar.'));
        var publicos = [], obras = {}, diario = [], notas = [], anots = [];
        function classificar(it) {
            if (!it || !it.id || !it.tipo) return;
            if (it.tipo === 'diario') diario.push(it);
            else if (it.tipo === 'notas') notas.push(it);
            else if (SP.SECOES[it.tipo]) publicos.push(it);
        }
        if (json && json.versao === 'SP_BACKUP_V1') {
            var s = (json.publico && json.publico.secoes) || {};
            Object.keys(s).forEach(function (t) { (s[t] || []).forEach(classificar); });
            obras = (json.publico && json.publico.obras) || {};
            ((json.privado && json.privado.diario) || []).forEach(classificar);
            ((json.privado && json.privado.notas) || []).forEach(classificar);
            anots = (json.privado && json.privado.anotacoes) || [];
        } else if (Array.isArray(json)) {
            json.forEach(classificar);
        } else if (json && Array.isArray(json.itens)) {
            json.itens.forEach(classificar);
            if (json.obras) obras = json.obras;
        } else if (json && json.id && Array.isArray(json.capitulos)) {
            obras[json.id] = json;
        } else {
            return Promise.reject(new Error('Formato de JSON não reconhecido.'));
        }

        var cont = { publicos: publicos.length, obras: Object.keys(obras).length, diario: diario.length, notas: notas.length, anotacoes: anots.length };
        var tiposTocados = {};
        return Promise.all(SP.TIPOS_PUBLICOS.map(function (t) { return secao(t, true); })).then(function () {
            publicos.forEach(function (it) {
                it = normalizarItem(U.clonar(it));
                var l = mem.secoes[it.tipo] || [];
                var i = l.findIndex(function (x) { return x.id === it.id; });
                if (i >= 0) l[i] = Object.assign({}, l[i], it); else l.push(it);
                mem.secoes[it.tipo] = l;
                tiposTocados[it.tipo] = true;
            });
            return Promise.all(Object.keys(tiposTocados).map(gravarSecao));
        }).then(function () {
            return Promise.all(Object.keys(obras).map(function (id) {
                var o = obras[id];
                return be.gravar('publico/obras/' + id + '.json', o).then(function () { mem.obras[id] = o; });
            }));
        }).then(function () {
            return Promise.all([].concat(
                diario.map(function (d) { return salvarPrivado('diario', d); }),
                notas.map(function (n) { return salvarPrivado('notas', n); }),
                anots.map(function (a) { return a && a.obra_id ? salvarAnotacoes(a.obra_id, a) : null; })
            ));
        }).then(regerarManifesto).then(function () { return cont; });
    }

    /* Busca textual simples sobre o manifesto (+ privados para o dono) */
    function buscar(q) {
        var n = U.norm(q);
        if (!n) return Promise.resolve([]);
        var termos = n.split(/\s+/);
        function casa(it, extra) {
            var alvo = U.norm([it.titulo, it.autor, it.tema, it.resumo, (it.tags || []).join(' '), it.meta && it.meta.referencia, it.meta && it.meta.livro, extra || ''].join(' '));
            return termos.every(function (t) { return alvo.indexOf(t) >= 0; });
        }
        return Promise.all([manifesto(), privado('diario'), privado('notas')]).then(function (r) {
            var pub = r[0].filter(function (it) { return casa(it); });
            var priv = r[1].concat(r[2]).filter(function (it) { return casa(it, it.corpo_md); });
            return pub.concat(priv);
        });
    }

    /* Apaga os dados do laboratório (volta aos dados de exemplo no próximo load) */
    function restaurarLab() {
        U.lsDel('lab_arquivos'); U.lsDel('lab_privado');
        return idb.limpar();
    }

    return {
        manifesto: manifesto, secao: secao, item: item, ficha: fichaManifesto, obra: obra,
        salvarItem: salvarItem, excluirItem: excluirItem, regerarManifesto: regerarManifesto,
        privado: privado, salvarPrivado: salvarPrivado, excluirPrivado: excluirPrivado,
        anotacoes: anotacoes, todasAnotacoes: todasAnotacoes, salvarAnotacoes: salvarAnotacoes,
        exportarBackup: exportarBackup, importarLote: importarLote,
        buscar: buscar, restaurarLab: restaurarLab, normalizarItem: normalizarItem
    };
})();
