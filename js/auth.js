/* ==========================================================================
   auth.js — Login Google, estado de autenticação e detecção do proprietário.
   Modelo binário (substitui acessos/{email} e papel==='admin' d'A Salinha):
     • Visitante logado → request.auth != null
     • Proprietário     → user.uid === OWNER_UID
   Carregamento do SDK compat 10.14.1 em ordem (app primeiro), como em
   SALINHA_FB.carregarSDK. No modo ?lab=1 nada do Firebase é carregado:
   o login é simulado (proprietário por padrão; visitante via ⚙️ ou &visitante=1).
   Estados publicados: carregando → deslogado | logado | sem-config | erro.
   ========================================================================== */
window.SP = window.SP || {};

SP.auth = (function () {
    var C = SP.config, U = SP.util;
    var usuario = null, estado = 'carregando', erro = '';
    var ouvintes = [];

    function mudar(novo, msg) {
        estado = novo; erro = msg || '';
        ouvintes.forEach(function (f) { try { f(estado, usuario); } catch (e) { console.error(e); } });
        document.dispatchEvent(new CustomEvent('sp-auth', { detail: { estado: estado, usuario: usuario } }));
    }

    /* ── SDK do Firebase: carregado sob demanda, uma vez, em ordem ── */
    var sdkPromessa = {};
    function carregarSDK(modulos) {
        return ['app'].concat(modulos || []).reduce(function (p, m) {
            return p.then(function () { return U.carregarScript(C.SDK + 'firebase-' + m + '-compat.js'); });
        }, Promise.resolve()).then(function () {
            if (!firebase.apps.length) firebase.initializeApp(C.FIREBASE);
            return firebase;
        });
    }

    function iniciar() {
        // ── Modo laboratório: sem Firebase ──
        if (C.LAB) {
            if (U.lsGet('lab_logado', true)) {
                usuario = C.LAB_VISITANTE
                    ? { uid: 'visitante-lab', displayName: 'Visitante (lab)', email: 'visitante@lab.local', photoURL: '' }
                    : { uid: C.OWNER_UID, displayName: 'Proprietário (lab)', email: 'dono@lab.local', photoURL: '' };
                mudar('logado');
            } else {
                mudar('deslogado');
            }
            return Promise.resolve();
        }
        // ── Produção ──
        if (!C.firebaseConfigurado()) { mudar('sem-config'); return Promise.resolve(); }
        return carregarSDK(['auth']).then(function () {
            firebase.auth().onAuthStateChanged(function (u) {
                usuario = u || null;
                mudar(u ? 'logado' : 'deslogado');
            });
            // Retorno de signInWithRedirect (quando o popup foi bloqueado)
            firebase.auth().getRedirectResult().catch(function (e) { U.toast('Login: ' + (e.message || e.code), 'erro'); });
        }).catch(function () {
            mudar('erro', 'Não foi possível carregar o login. Verifique a conexão.');
        });
    }

    function entrar() {
        if (C.LAB) { U.lsSet('lab_logado', true); location.reload(); return Promise.resolve(); }
        var p = new firebase.auth.GoogleAuthProvider();
        p.setCustomParameters({ prompt: 'select_account' });
        return firebase.auth().signInWithPopup(p).catch(function (e) {
            if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) {
                return firebase.auth().signInWithRedirect(p);
            }
            if (e && e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') {
                U.toast('Não foi possível entrar: ' + (e.message || e.code), 'erro');
            }
        });
    }

    function sair() {
        if (C.LAB) { U.lsSet('lab_logado', false); location.reload(); return Promise.resolve(); }
        return firebase.auth().signOut().then(function () { location.hash = '#/'; });
    }

    return {
        iniciar: iniciar,
        entrar: entrar,
        sair: sair,
        carregarSDK: carregarSDK,
        usuario: function () { return usuario; },
        estado: function () { return estado; },
        erro: function () { return erro; },
        logado: function () { return !!usuario; },
        /* Único critério de propriedade em todo o app */
        ehDono: function () { return !!usuario && usuario.uid === C.OWNER_UID; },
        token: function () { return usuario && usuario.getIdToken ? usuario.getIdToken() : Promise.resolve('lab'); },
        aoMudar: function (f) { ouvintes.push(f); }
    };
})();
