/* ==========================================================================
   biblia-canon.js — Catálogo canônico dos 73 livros da Bíblia Católica
   (46 do Antigo Testamento + 27 do Novo), na ordem canônica.
   A sigla é o valor de "subtipo" dos itens da seção Bíblia.
   Observação: Jó usa "jo-at" para não colidir com o Evangelho de João ("jo").
   ========================================================================== */
window.SP = window.SP || {};

SP.BIBLIA = (function () {
    // [sigla, nome, grupo]
    var AT = [
        ['gn', 'Gênesis', 'Pentateuco'], ['ex', 'Êxodo', 'Pentateuco'], ['lv', 'Levítico', 'Pentateuco'],
        ['nm', 'Números', 'Pentateuco'], ['dt', 'Deuteronômio', 'Pentateuco'],
        ['js', 'Josué', 'Históricos'], ['jz', 'Juízes', 'Históricos'], ['rt', 'Rute', 'Históricos'],
        ['1sm', '1 Samuel', 'Históricos'], ['2sm', '2 Samuel', 'Históricos'], ['1rs', '1 Reis', 'Históricos'],
        ['2rs', '2 Reis', 'Históricos'], ['1cr', '1 Crônicas', 'Históricos'], ['2cr', '2 Crônicas', 'Históricos'],
        ['esd', 'Esdras', 'Históricos'], ['ne', 'Neemias', 'Históricos'], ['tb', 'Tobias', 'Históricos'],
        ['jt', 'Judite', 'Históricos'], ['est', 'Ester', 'Históricos'], ['1mc', '1 Macabeus', 'Históricos'],
        ['2mc', '2 Macabeus', 'Históricos'],
        ['jo-at', 'Jó', 'Poéticos e Sapienciais'], ['sl', 'Salmos', 'Poéticos e Sapienciais'],
        ['pr', 'Provérbios', 'Poéticos e Sapienciais'], ['ec', 'Eclesiastes', 'Poéticos e Sapienciais'],
        ['ct', 'Cântico dos Cânticos', 'Poéticos e Sapienciais'], ['sb', 'Sabedoria', 'Poéticos e Sapienciais'],
        ['eclo', 'Eclesiástico', 'Poéticos e Sapienciais'],
        ['is', 'Isaías', 'Proféticos'], ['jr', 'Jeremias', 'Proféticos'], ['lm', 'Lamentações', 'Proféticos'],
        ['br', 'Baruc', 'Proféticos'], ['ez', 'Ezequiel', 'Proféticos'], ['dn', 'Daniel', 'Proféticos'],
        ['os', 'Oseias', 'Proféticos'], ['jl', 'Joel', 'Proféticos'], ['am', 'Amós', 'Proféticos'],
        ['ab', 'Abdias', 'Proféticos'], ['jn', 'Jonas', 'Proféticos'], ['mq', 'Miqueias', 'Proféticos'],
        ['na', 'Naum', 'Proféticos'], ['hab', 'Habacuc', 'Proféticos'], ['sf', 'Sofonias', 'Proféticos'],
        ['ag', 'Ageu', 'Proféticos'], ['zc', 'Zacarias', 'Proféticos'], ['ml', 'Malaquias', 'Proféticos']
    ];
    var NT = [
        ['mt', 'Mateus', 'Evangelhos'], ['mc', 'Marcos', 'Evangelhos'], ['lc', 'Lucas', 'Evangelhos'], ['jo', 'João', 'Evangelhos'],
        ['at', 'Atos dos Apóstolos', 'Atos'],
        ['rm', 'Romanos', 'Cartas Paulinas'], ['1cor', '1 Coríntios', 'Cartas Paulinas'], ['2cor', '2 Coríntios', 'Cartas Paulinas'],
        ['gl', 'Gálatas', 'Cartas Paulinas'], ['ef', 'Efésios', 'Cartas Paulinas'], ['fl', 'Filipenses', 'Cartas Paulinas'],
        ['cl', 'Colossenses', 'Cartas Paulinas'], ['1ts', '1 Tessalonicenses', 'Cartas Paulinas'], ['2ts', '2 Tessalonicenses', 'Cartas Paulinas'],
        ['1tm', '1 Timóteo', 'Cartas Paulinas'], ['2tm', '2 Timóteo', 'Cartas Paulinas'], ['tt', 'Tito', 'Cartas Paulinas'],
        ['fm', 'Filêmon', 'Cartas Paulinas'], ['hb', 'Hebreus', 'Cartas Paulinas'],
        ['tg', 'Tiago', 'Cartas Católicas'], ['1pd', '1 Pedro', 'Cartas Católicas'], ['2pd', '2 Pedro', 'Cartas Católicas'],
        ['1jo', '1 João', 'Cartas Católicas'], ['2jo', '2 João', 'Cartas Católicas'], ['3jo', '3 João', 'Cartas Católicas'],
        ['jd', 'Judas', 'Cartas Católicas'],
        ['ap', 'Apocalipse', 'Apocalipse']
    ];
    var lista = [];
    AT.forEach(function (l, i) { lista.push({ sigla: l[0], nome: l[1], grupo: l[2], testamento: 'AT', ordem: i + 1 }); });
    NT.forEach(function (l, i) { lista.push({ sigla: l[0], nome: l[1], grupo: l[2], testamento: 'NT', ordem: AT.length + i + 1 }); });
    return lista;
})();

SP.bibliaLivro = (function () {
    var mapa = {};
    SP.BIBLIA.forEach(function (l) { mapa[l.sigla] = l; });
    return function (sigla) { return mapa[sigla] || null; };
})();

// Conferência de integridade (aparece no console se alguém editar a lista)
(function () {
    var at = SP.BIBLIA.filter(function (l) { return l.testamento === 'AT'; }).length;
    var nt = SP.BIBLIA.length - at;
    if (at !== 46 || nt !== 27) console.warn('[BÍBLIA] Catálogo incompleto: AT=' + at + ' NT=' + nt);
})();
