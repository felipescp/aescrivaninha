/* ==========================================================================
   app.js — Bootstrap e roteamento por hash.
   Rotas:
     #/                         Início
     #/secao/{tipo}[/{id}]      Seção pública (lista | leitor)
     #/obra/{id}[/{cap-id}]     Leitor de Obra Completa
     #/diario[/{id}|hoje|novo]  Diário (dono)
     #/notas[/{id}|novo]        Notas e Oficina (dono)
     #/explorar/estante | autores[/{nome}] | temas[/{tag}]
     #/busca/{termo}
   Todo o acervo exige login (visitante logado); o bloco Pessoal exige OWNER_UID.
   ========================================================================== */
window.SP = window.SP || {};

SP.app = (function () {
    var U = SP.util;

    function telaCentro(html) {
        document.getElementById('sp-main').innerHTML = '<div class="sp-tela-centro"><div class="sp-tela-caixa">' + html + '</div></div>';
    }
    function telaLogin() {
        telaCentro('<span class="sp-mono-grande" style="width:54px;height:54px;font-size:20px">✦</span>' +
            '<h1>' + U.esc(SP.config.NOME_SITE) + '</h1>' +
            '<p>Acervo de Letras & Artes e Pensamento & Escrituras. Entre com sua conta Google para ler.</p>' +
            '<button class="sp-btn prim sp-btn-google" data-acao="entrar">Entrar com Google</button>');
    }
    function telaSemConfig() {
        telaCentro('<h1>Firebase não configurado</h1>' +
            '<p>Preencha <code>js/config.js</code> com as credenciais do seu projeto e o <code>OWNER_UID</code> (veja o README).</p>' +
            '<p>Para testar a interface sem Firebase, rode um servidor local e abra com <b>?lab=1</b>:</p>' +
            '<code>http://localhost:3000/?lab=1</code>');
    }

    function rotear() {
        var est = SP.auth.estado();
        SP.nav.atualizarConta();
        if (est === 'carregando') { document.getElementById('sp-main').innerHTML = '<div class="sp-carregando">Carregando…</div>'; return; }
        if (est === 'sem-config') { telaSemConfig(); return; }
        if (est === 'erro') { telaCentro('<h1>Ops</h1><p>' + U.esc(SP.auth.erro()) + '</p><button class="sp-btn" onclick="location.reload()">Tentar de novo</button>'); return; }
        if (est === 'pendente') {
            document.getElementById('sp-lateral').innerHTML = '';
            telaCentro('<span class="sp-mono-grande" style="width:54px;height:54px;font-size:20px">✦</span>' +
                '<h1>Pedido enviado</h1>' +
                '<p>Sua conta ainda não foi autorizada. Assim que o proprietário liberar o acesso, o acervo aparece aqui.</p>' +
                '<p class="sp-mudo">' + U.esc(SP.auth.usuario() ? (SP.auth.usuario().email || '') : '') + '</p>' +
                '<div class="sp-linha"><button class="sp-btn" onclick="location.reload()">Verificar de novo</button>' +
                '<button class="sp-btn" onclick="SP.auth.sair()">Sair</button></div>');
            return;
        }
        if (est !== 'logado') { document.getElementById('sp-lateral').innerHTML = ''; telaLogin(); return; }

        var partes = location.hash.replace(/^#\/?/, '').split('/').map(function (p) { try { return decodeURIComponent(p); } catch (e) { return p; } });
        var r = partes[0] || '';

        // Saindo do leitor de obra / de um exercício: limpa estado
        if (r !== 'obra') SP.obra.sair();
        if (r !== 'diario' && r !== 'notas') SP.oficina.sair();
        document.getElementById('sp-mob-secoes').hidden = true;

        if (!document.getElementById('sp-lateral').children.length) SP.nav.renderLateral();

        switch (r) {
            case '': case 'inicio': SP.nav.inicio(); break;
            case 'secao': SP.nav.secao(partes[1], partes[2]); break;
            case 'obra': SP.obra.abrir(partes[1], partes[2]); break;
            case 'diario': SP.oficina.diario(partes[1]); break;
            case 'notas': SP.oficina.notas(partes[1]); break;
            case 'explorar': SP.nav.explorar(partes[1], partes.slice(2).join('/')); break;
            case 'busca': SP.nav.busca(partes.slice(1).join('/')); break;
            default: location.replace('#/');
        }
    }

    function iniciar() {
        SP.nav.montarCasca();
        window.addEventListener('hashchange', rotear);
        SP.auth.aoMudar(function () {
            SP.nav.resetarSecao();
            document.getElementById('sp-lateral').innerHTML = '';
            rotear();
        });
        rotear();
        SP.auth.iniciar();
        if (SP.config.LAB) console.info('[SP] Modo laboratório: dados em localStorage (prefixo ' + SP.config.PREFIXO + '). ⚙️ → "Ver como visitante" para testar o isolamento.');
    }

    return { iniciar: iniciar, rotear: rotear };
})();

document.addEventListener('DOMContentLoaded', SP.app.iniciar);
