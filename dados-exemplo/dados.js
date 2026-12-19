/* ==========================================================================
   dados-exemplo/dados.js — Dados fictícios para o modo ?lab=1.
   Carregado só no laboratório (store.js) e ignorado no deploy (firebase.json).
   Autores de Poesia, Literatura, Cinema e Escrita são inventados; os textos
   são originais. Os cards de Filosofia/Sociologia resumem ideias conhecidas
   com palavras próprias. Os cards de Bíblia são comentários, não o texto
   bíblico.
   Inclui: as 8 seções públicas, 4 obras completas (Literatura, Filosofia,
   Poesia, Bíblia), entradas de Diário, notas da Oficina (todos os
   exercícios, uma em quarentena) e grifos/notas privadas de exemplo.
   ========================================================================== */
(function () {
    function d(dias) { var x = new Date(); x.setDate(x.getDate() + dias); return x.toISOString(); }
    function dia(dias) { var x = new Date(); x.setDate(x.getDate() + dias); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
    function item(o) {
        return Object.assign({ formato: 'card', subtipo: null, autor: '', tema: '', resumo: '', corpo_md: '', tags: [], conexoes: [], meta: {}, criado_em: d(-40), atualizado_em: d(-40) }, o);
    }

    var publico = [
        /* ───────────── POESIA ───────────── */
        item({ id: 'poe-20261102-k4m1', tipo: 'poesia', titulo: 'Maré baixa', autor: 'Helena Valadares', tema: 'Mar', resumo: 'O que a água deixa quando recua.',
            tags: ['mar', 'memória'], conexoes: ['cri-20261205-hv01'], meta: { ano_obra: 2019, livro: 'Caderno de Marés' }, atualizado_em: d(-3),
            corpo_md: 'Quando a maré desce\na praia confessa:\n  conchas partidas,\n  uma sandália sem par,\n  o nome que alguém escreveu\n  e o mar não quis levar.\n\nFico de cócoras\ndiante do que sobra —\na água também esquece\nde propósito.' }),
        item({ id: 'poe-20261103-k4m2', tipo: 'poesia', titulo: 'Inventário da cozinha', autor: 'Helena Valadares', tema: 'Casa', resumo: 'Objetos que guardam uma mãe.',
            tags: ['casa', 'família'], meta: { ano_obra: 2019, livro: 'Caderno de Marés' },
            corpo_md: 'A colher de pau queimada na ponta.\nO pote de vidro que já foi de doce,\ndepois de botões,\ndepois de nada.\n\nO pano de prato com a barra desfeita\nque ninguém tem coragem\nde jogar fora.' }),
        item({ id: 'poe-20261104-ja01', tipo: 'poesia', titulo: 'Sertão às seis', autor: 'Joaquim Arruda Neto', tema: 'Sertão', resumo: 'O dia começando antes do sol.',
            tags: ['sertão', 'manhã'], conexoes: ['cin-20261110-ot01'], meta: { ano_obra: 2008, livro: 'Pedra e Sereno' },
            corpo_md: 'O galo erra a hora\ne ninguém reclama.\n\nNo terreiro, a cabra\nlambe o sereno da pedra\ncomo quem reza\nsem saber a reza.\n\nO céu ainda é cinza\nmas já promete\no azul que vai doer.' }),
        item({ id: 'poe-20261104-ja02', tipo: 'poesia', titulo: 'Cisterna', autor: 'Joaquim Arruda Neto', tema: 'Sertão', resumo: 'A água guardada como fé.',
            tags: ['sertão', 'água'], meta: { ano_obra: 2008, livro: 'Pedra e Sereno' },
            corpo_md: 'Meu pai media a chuva\ncom uma vara marcada a canivete.\n\nCada risco, um mês.\nCada mês, uma conta.\n\nQuando a água chegava ao terceiro risco\nele tirava o chapéu\ne não dizia nada.' }),
        item({ id: 'poe-20261106-mi01', tipo: 'poesia', titulo: 'Pequena ode ao ônibus das seis', autor: 'Marta Ilíria', tema: 'Cidade', resumo: 'Poema avulso, sem livro: testa o agrupamento “Textos avulsos”.',
            tags: ['cidade', 'trabalho'],
            corpo_md: 'Ó lata amarela de sono,\ntu que carregas o mundo\nantes do mundo acordar —\n\na enfermeira, o pedreiro,\na menina com o caderno no colo\nrevisando a prova de história.\n\nNinguém te agradece.\nEu agradeço.' }),

        /* ───────────── LITERATURA ───────────── */
        item({ id: 'lit-20261110-co01', tipo: 'literatura', subtipo: 'conto', titulo: 'O relojoeiro de Afogados', autor: 'Severino Amaro', tema: 'Tempo', resumo: 'Um homem que conserta relógios e não usa nenhum.',
            tags: ['tempo', 'Recife'], meta: { ano_obra: 1997, livro: 'Contos do Capibaribe' },
            corpo_md: 'Seu Anísio consertava relógios havia quarenta anos numa porta estreita da Estrada dos Remédios, e nunca ninguém o viu de relógio no pulso.\n\n— Pra quê? — dizia. — Eu sei que horas são. São sempre as horas dos outros.\n\nNa vitrine, uma dúzia de mostradores marcava horas diferentes. Os fregueses achavam desleixo. Seu Anísio achava justiça: cada relógio contava o tempo de quem o tinha deixado ali, e ele não se sentia no direito de corrigir a vida alheia.\n\nQuando morreu, a filha encontrou na gaveta um relógio de bolso parado às 3h12. No verso, gravado a ponta fina: *a hora em que ela chegou*. Ninguém soube quem era ela. A filha preferiu não perguntar.' }),
        item({ id: 'lit-20261112-co02', tipo: 'literatura', subtipo: 'conto', titulo: 'Água de quartinha', autor: 'Rosa Teixeira Lins', tema: 'Infância', resumo: 'A avó, o barro e o frio impossível da água.',
            tags: ['infância', 'avó'], conexoes: ['lit-20261219-obra1'], meta: { ano_obra: 2015, livro: 'Miudezas' },
            corpo_md: 'A quartinha ficava na janela da cozinha, suando. Minha avó dizia que o barro respirava e que era por isso que a água ficava fria sem geladeira.\n\nEu acreditava que a quartinha tinha pulmões. Encostava o ouvido nela, esperando o fôlego.\n\nHoje sei da evaporação, da física, do calor latente. Sei também que nunca mais bebi uma água tão fria quanto aquela, e que a explicação certa não esfriou nada.' }),
        item({ id: 'lit-20261114-cr01', tipo: 'literatura', subtipo: 'cronica', titulo: 'A fila do pão', autor: 'Severino Amaro', tema: 'Cidade', resumo: 'Crônica sobre a única assembleia democrática do bairro.',
            tags: ['cidade', 'cotidiano'], meta: { ano_obra: 2001, livro: 'Crônicas da semana' },
            corpo_md: 'A fila do pão das seis e meia é a única assembleia verdadeiramente democrática do bairro. Ali o juiz aposentado espera atrás do menino de recado, e a dona do salão discute futebol com o vigia noturno, que está indo dormir.\n\nNinguém fura a fila. Não por virtude, mas porque todos se conhecem e a padaria tem memória longa.\n\nO pão sai quente às seis e quarenta. Por dez minutos, a cidade inteira concorda sobre alguma coisa.' }),
        item({ id: 'lit-20261116-cr02', tipo: 'literatura', subtipo: 'cronica', titulo: 'Sobre guarda-chuvas esquecidos', autor: 'Beatriz Sales', tema: 'Cotidiano', resumo: 'Para onde vão os guarda-chuvas que ninguém busca.',
            tags: ['cotidiano', 'humor'],
            corpo_md: 'Existe, tenho certeza, um lugar para onde vão os guarda-chuvas esquecidos. Uma espécie de cemitério dos elefantes, só que molhado e com mais cores.\n\nPerdi onze. Lembro de cada um com uma culpa desproporcional, sobretudo do vermelho de bolinhas que deixei num táxi em 2012 e que, imagino, ainda roda pela cidade em dias de chuva, abrindo-se sozinho sobre desconhecidos.' }),
        item({ id: 'lit-20261219-obra1', tipo: 'literatura', subtipo: 'romance', formato: 'obra', titulo: 'A Casa das Janelas Altas', autor: 'Rosa Teixeira Lins', tema: 'Memória',
            resumo: 'Romance curto sobre uma casa de família que precisa ser vendida.', tags: ['memória', 'família', 'casa'], conexoes: ['poe-20261103-k4m2'],
            meta: { ano_obra: 2021, livro: 'A Casa das Janelas Altas', total_capitulos: 4, notas_contexto_md: 'Obra fictícia criada para os dados de exemplo. Teste os grifos: escolha uma caneta e selecione um trecho.' }, atualizado_em: d(-1) }),

        /* ───────────── CINEMA ───────────── */
        item({ id: 'cin-20261110-ot01', tipo: 'cinema', titulo: 'O Último Trem para Garanhuns', autor: 'Paulo Aragão', tema: 'Memória', resumo: 'Um maquinista refaz, sozinho, a linha desativada.',
            tags: ['memória', 'Nordeste', 'trem'], meta: { ano_obra: 1978, pais: 'Brasil', notas_contexto_md: 'Filme fictício.' },
            corpo_md: 'Aragão filma a linha férrea como quem filma um corpo: os trilhos enferrujados são cicatrizes, as estações vazias, órgãos que perderam a função.\n\nO maquinista, interpretado com uma contenção quase muda, não quer salvar o trem; quer apenas terminá-lo. A última sequência, em plano fixo de quase quatro minutos, mostra a locomotiva parada no fim da linha enquanto a noite chega. Nada acontece, e tudo já aconteceu.' }),
        item({ id: 'cin-20261111-li01', tipo: 'cinema', titulo: 'Luz de Inverno sobre o Porto', autor: 'Inês Carvalhal', tema: 'Solidão', resumo: 'Uma tradutora, um apartamento e o rio Douro.',
            tags: ['solidão', 'tempo morto'], conexoes: ['cri-20261206-ic01'], meta: { ano_obra: 2011, pais: 'Portugal' },
            corpo_md: 'Carvalhal confia no tempo morto: a câmera fica no apartamento depois que a protagonista sai, observa a luz mudar na parede, espera. Não é contemplação decorativa; é a forma do filme dizer que a solidão tem duração, não só intensidade.' }),
        item({ id: 'cin-20261112-pl01', tipo: 'cinema', titulo: 'Os Pescadores do Lago Seco', autor: 'Tomás Echeverría', tema: 'Memória', resumo: 'Uma vila que continua pescando onde não há mais água.',
            tags: ['memória', 'realismo mágico'], meta: { ano_obra: 1994, pais: 'Chile' },
            corpo_md: 'A premissa é absurda e o tratamento, seco como o título: os homens saem de barco sobre a terra rachada, lançam redes sobre o pó e voltam ao fim da tarde com as mãos vazias e as histórias cheias. Echeverría nunca explica. A vila não está louca; está lembrando.' }),

        /* ───────────── CRÍTICA ───────────── */
        item({ id: 'cri-20261205-hv01', tipo: 'critica', titulo: 'A economia do verso em Helena Valadares', autor: 'Autoral', tema: 'Poética', resumo: 'Como a poeta faz o objeto trabalhar no lugar do adjetivo.',
            tags: ['poética', 'concisão'], conexoes: ['poe-20261102-k4m1', 'poe-20261103-k4m2', 'esc-20261210-ad01'], meta: { objeto_critica: 'poesia' },
            corpo_md: 'Em *Caderno de Marés*, quase não há adjetivos. O que há são coisas: conchas, sandálias, potes, panos. A emoção não é nomeada; é delegada aos objetos, que a carregam melhor do que qualquer qualificativo.\n\n> O pano de prato com a barra desfeita que ninguém tem coragem de jogar fora.\n\nO verso não diz *saudade*, *luto*, *mãe*. Diz *barra desfeita* e *coragem*, e é suficiente.' }),
        item({ id: 'cri-20261206-ic01', tipo: 'critica', titulo: 'O tempo morto no cinema de Inês Carvalhal', autor: 'Autoral', tema: 'Tempo', resumo: 'Quando a câmera fica depois que todos saem.',
            tags: ['cinema', 'tempo morto'], conexoes: ['cin-20261111-li01'], meta: { objeto_critica: 'cinema' },
            corpo_md: 'O plano que continua depois da saída da personagem é a assinatura de Carvalhal. Ele obriga o espectador a habitar o espaço vazio e, por um momento, a ocupar o lugar de quem ficou.' }),
        item({ id: 'cri-20261207-rm01', tipo: 'critica', titulo: 'O romance de casa e a memória familiar', autor: 'Autoral', tema: 'Memória', resumo: 'A casa como personagem no romance brasileiro recente.',
            tags: ['memória', 'romance'], conexoes: ['lit-20261219-obra1'], meta: { objeto_critica: 'literatura' },
            corpo_md: 'Há uma linhagem de romances em que a casa não é cenário, é personagem: envelhece, guarda segredos, resiste à venda. *A Casa das Janelas Altas* pertence a ela, e o faz com uma economia rara.' }),
        item({ id: 'cri-20261208-fe01', tipo: 'critica', titulo: 'Notas sobre o feed como forma', autor: 'Autoral', tema: 'Cultura digital', resumo: 'A rolagem infinita como gênero, não só como suporte.',
            tags: ['cultura', 'internet'], meta: { objeto_critica: 'cultura' },
            corpo_md: 'O feed não é um meio neutro onde gêneros antigos são publicados; é ele próprio uma forma, com ritmo, montagem e expectativas. Ler um poema no feed é ler um poema *entre* outras coisas, e esse entre altera o poema.' }),

        /* ───────────── ESCRITA E CRIAÇÃO ───────────── */
        item({ id: 'esc-20261210-ad01', tipo: 'escrita', titulo: 'Sobre cortar adjetivos', autor: 'Autoral', tema: 'Estilo', resumo: 'O adjetivo como dívida que o substantivo não pagou.',
            tags: ['estilo', 'revisão', 'poética'], conexoes: ['cri-20261205-hv01'],
            corpo_md: 'Regra de oficina, não de tribunal: quando um adjetivo aparece, pergunte se o substantivo poderia ser mais preciso. *Casa velha* talvez seja *tapera*; *cachorro grande*, *mastim*.\n\nNem sempre o corte melhora. Mas a pergunta sempre melhora o escritor.' }),
        item({ id: 'esc-20261211-ca01', tipo: 'escrita', titulo: 'Carta a uma aluna sobre a rotina', autor: 'Helena Valadares', tema: 'Processo criativo', resumo: 'Carta fictícia sobre escrever todos os dias sem esperar inspiração.',
            tags: ['processo-criativo', 'rotina'], meta: { ano_obra: 2020, livro: 'Cartas de oficina (fictício)', notas_contexto_md: 'Texto fictício para os dados de exemplo.' },
            corpo_md: 'Querida M.,\n\nVocê me pergunta como encontro tempo. Não encontro: roubo. Quinze minutos antes de todos acordarem, com o café ainda forte demais.\n\nNão espere estar pronta. A página não pede prontidão, pede presença. Escreva mal, mas escreva amanhã também.\n\nCom carinho,\nH.' }),
        item({ id: 'esc-20261212-pv01', tipo: 'escrita', titulo: 'Ponto de vista e distância narrativa', autor: 'Autoral', tema: 'Técnica narrativa', resumo: 'Quão perto da cabeça da personagem o narrador está.',
            tags: ['técnica', 'narrador'],
            corpo_md: 'Distância narrativa é o quanto o narrador se aproxima da consciência da personagem. Compare:\n\n| Distância | Exemplo |\n| --- | --- |\n| Longe | Era inverno de 1950. Uma mulher entrou na estação. |\n| Média | Clara entrou na estação, com frio. |\n| Perto | Frio. Essa estação de novo. |\n\nMudar de distância no meio da cena é possível, mas precisa ser escolha, não descuido.' }),

        /* ───────────── FILOSOFIA ───────────── */
        item({ id: 'fil-20261219-obra2', tipo: 'filosofia', formato: 'obra', titulo: 'Pequeno Tratado da Atenção', autor: 'Teodoro Viana', tema: 'Atenção',
            resumo: 'Ensaio fictício em três capítulos sobre atenção, distração e cuidado.', tags: ['atenção', 'ética'], conexoes: ['fil-20261201-sw01'],
            meta: { categoria_pensamento: 'obra', ano_obra: 2018, total_capitulos: 3 } }),
        item({ id: 'fil-20261201-mo01', tipo: 'filosofia', titulo: 'Montaigne — o eu como matéria do livro', autor: 'Michel de Montaigne', tema: 'Subjetividade', resumo: 'Fichamento: o ensaio como forma de pensar a si mesmo.',
            tags: ['ensaio', 'subjetividade'], conexoes: ['esc-20261210-ad01'], meta: { categoria_pensamento: 'fichamento', ano_obra: 1580, obra_referencia: 'Ensaios' },
            corpo_md: '- Montaigne declara que ele próprio é o assunto do livro: não por vaidade, mas porque é o objeto que tem mais à mão.\n- O *ensaio* é tentativa: o pensamento se mostra em movimento, com contradições, digressões e mudanças de opinião.\n- Ceticismo prático: desconfiar das certezas, sobretudo das próprias.\n\n**Para a oficina:** a forma ensaio autoriza a dúvida como método de escrita.' }),
        item({ id: 'fil-20261201-sw01', tipo: 'filosofia', titulo: 'Atenção (Simone Weil)', autor: 'Simone Weil', tema: 'Atenção', resumo: 'Conceito: a atenção como forma de generosidade.',
            tags: ['atenção', 'ética', 'espiritualidade'], meta: { categoria_pensamento: 'conceito', obra_referencia: 'A gravidade e a graça' },
            corpo_md: 'Para Weil, a atenção não é esforço muscular de concentração, mas uma espécie de espera disponível, em que o eu se suspende para acolher o objeto, ou o outro.\n\nDaí a ideia de que prestar atenção a quem sofre é uma das formas mais raras e difíceis de generosidade.' }),
        item({ id: 'fil-20261202-eu01', tipo: 'filosofia', titulo: 'Eudaimonia', autor: 'Aristóteles', tema: 'Ética', resumo: 'Conceito: a vida boa como atividade, não como estado.',
            tags: ['ética', 'virtude'], meta: { categoria_pensamento: 'conceito', obra_referencia: 'Ética a Nicômaco' },
            corpo_md: 'Costuma-se traduzir por *felicidade*, mas a palavra engana. Em Aristóteles, eudaimonia é o florescimento humano: uma vida inteira de atividade conforme a virtude, e não um sentimento passageiro de bem-estar.' }),
        item({ id: 'fil-20261203-ar01', tipo: 'filosofia', titulo: 'Arendt — trabalho, fabricação e ação', autor: 'Hannah Arendt', tema: 'Ação', resumo: 'Fichamento: as três atividades da vida ativa.',
            tags: ['política', 'ação'], meta: { categoria_pensamento: 'fichamento', ano_obra: 1958, obra_referencia: 'A condição humana' },
            corpo_md: 'Arendt distingue três atividades fundamentais (os nomes variam conforme a tradução):\n\n1. a que responde às necessidades do corpo e se consome no próprio ciclo da vida;\n2. a que fabrica objetos duráveis e constrói um mundo comum de coisas;\n3. a **ação**, que acontece entre as pessoas, sem mediação de coisas, e é a atividade política por excelência.\n\nA ação é imprevisível e irreversível — daí a importância, para ela, da promessa e do perdão.' }),

        /* ───────────── SOCIOLOGIA ───────────── */
        item({ id: 'soc-20261204-du01', tipo: 'sociologia', titulo: 'Fato social (Durkheim)', autor: 'Émile Durkheim', tema: 'Método', resumo: 'Conceito: maneiras de agir exteriores e coercitivas.',
            tags: ['método', 'clássicos'], meta: { categoria_pensamento: 'conceito', ano_obra: 1895, obra_referencia: 'As regras do método sociológico' },
            corpo_md: 'Fatos sociais são maneiras de agir, pensar e sentir que existem fora das consciências individuais e se impõem a elas. A regra metodológica famosa: tratá-los *como coisas*, isto é, estudá-los de fora, com distanciamento.' }),
        item({ id: 'soc-20261204-we01', tipo: 'sociologia', titulo: 'Tipo ideal (Weber)', autor: 'Max Weber', tema: 'Método', resumo: 'Conceito: modelos que acentuam traços para comparar a realidade.',
            tags: ['método', 'clássicos'], conexoes: ['soc-20261204-du01'], meta: { categoria_pensamento: 'conceito', obra_referencia: 'Economia e sociedade' },
            corpo_md: 'O tipo ideal não é um ideal moral nem uma média estatística: é uma construção do pesquisador que exagera certos traços de um fenômeno para servir de régua. A realidade nunca coincide com ele, e é justamente essa distância que se estuda.' }),
        item({ id: 'soc-20261205-si01', tipo: 'sociologia', titulo: 'Simmel — a metrópole e a vida mental', autor: 'Georg Simmel', tema: 'Cidade', resumo: 'Fichamento: a atitude blasé como defesa.',
            tags: ['cidade', 'modernidade'], conexoes: ['lit-20261114-cr01', 'poe-20261106-mi01'], meta: { categoria_pensamento: 'fichamento', ano_obra: 1903 },
            corpo_md: '- A grande cidade bombardeia o indivíduo com estímulos.\n- Em resposta, desenvolve-se uma atitude intelectualizada e reservada: o **blasé**, que deixa de reagir à diferença entre as coisas.\n- A economia monetária reforça essa indiferença, ao reduzir qualidades a quantidades.\n\nContraponto possível: a crônica da fila do pão mostra pequenas ilhas de reconhecimento mútuo dentro da metrópole.' }),

        /* ───────────── BÍBLIA ───────────── */
        item({ id: 'bib-20261201-gn01', tipo: 'biblia', subtipo: 'gn', titulo: 'Criação e ordem', autor: 'Comentário autoral', tema: 'Criação', resumo: 'Gn 1 como poema de separações.',
            tags: ['criação', 'Pentateuco'], meta: { testamento: 'AT', referencia: 'Gn 1,1–2,4a', traducao: 'Bíblia de Jerusalém' },
            corpo_md: 'O primeiro relato da criação se organiza por separações: luz e trevas, águas de cima e de baixo, terra e mar. O caos não é destruído, é ordenado. A repetição ritmada ("houve tarde, houve manhã") dá ao texto um caráter quase litúrgico.' }),
        item({ id: 'bib-20261202-sl01', tipo: 'biblia', subtipo: 'sl', titulo: 'O pastor e a mesa', autor: 'Comentário autoral', tema: 'Confiança', resumo: 'Sl 23: das imagens pastoris à hospitalidade.',
            tags: ['salmos', 'confiança'], meta: { testamento: 'AT', referencia: 'Sl 23', traducao: 'Bíblia de Jerusalém' },
            corpo_md: 'O salmo muda de imagem no meio do caminho: começa com o pastor que conduz o rebanho e termina com o anfitrião que prepara a mesa e unge a cabeça do hóspede. A confiança passa da proteção à hospitalidade.' }),
        item({ id: 'bib-20261219-rt00', tipo: 'biblia', subtipo: 'rt', formato: 'obra', titulo: 'Rute — leitura comentada', autor: 'Comentário autoral', tema: 'Fidelidade',
            resumo: 'Estudo em quatro capítulos que acompanha a narrativa (paráfrase e comentário).', tags: ['fidelidade', 'estrangeiro'],
            meta: { testamento: 'AT', referencia: 'Rt 1–4', traducao: 'Paráfrase própria', total_capitulos: 4, notas_contexto_md: 'Obra de exemplo: comentário por capítulo, sem reproduzir o texto bíblico.' } }),
        item({ id: 'bib-20261203-mt01', tipo: 'biblia', subtipo: 'mt', titulo: 'As bem-aventuranças como inversão', autor: 'Comentário autoral', tema: 'Reino', resumo: 'Mt 5,1-12: quem é chamado feliz.',
            tags: ['evangelhos', 'sermão da montanha'], meta: { testamento: 'NT', referencia: 'Mt 5,1-12', traducao: 'Bíblia de Jerusalém' },
            corpo_md: 'A lista declara felizes justamente os que a sociedade considera perdedores: os pobres em espírito, os que choram, os mansos. A forma é de bênção, mas o efeito é de inversão de valores.' }),
        item({ id: 'bib-20261204-jo01', tipo: 'biblia', subtipo: 'jo', titulo: 'Caminho, verdade e vida', autor: 'Comentário autoral', tema: 'Confiança', resumo: 'Jo 14,1-14 no contexto do discurso de despedida.',
            tags: ['evangelhos', 'despedida'], conexoes: ['bib-20261202-sl01'], meta: { testamento: 'NT', referencia: 'Jo 14,1-14', traducao: 'Bíblia de Jerusalém' },
            corpo_md: 'O trecho faz parte do longo discurso da última ceia. A pergunta de Tomé ("como saberemos o caminho?") dá ocasião à resposta central, que desloca o caminho de um lugar para uma pessoa.' }),
        item({ id: 'bib-20261205-1co1', tipo: 'biblia', subtipo: '1cor', titulo: 'O hino ao amor', autor: 'Comentário autoral', tema: 'Amor', resumo: '1Cor 13 no meio de uma discussão sobre dons.',
            tags: ['cartas paulinas', 'amor'], meta: { testamento: 'NT', referencia: '1Cor 13', traducao: 'Bíblia de Jerusalém' },
            corpo_md: 'Lido em casamentos, o capítulo nasceu numa polêmica: a comunidade de Corinto disputava quais dons espirituais eram superiores. Paulo responde que, sem amor, todos os dons valem nada.' }),

        /* ───────────── POESIA: obra completa ───────────── */
        item({ id: 'poe-20261219-obra3', tipo: 'poesia', formato: 'obra', titulo: 'Caderno de Marés (seleção)', autor: 'Helena Valadares', tema: 'Mar',
            resumo: 'Seleção do livro em três partes — teste de versos preservados no leitor de obras.', tags: ['mar'], meta: { ano_obra: 2019, livro: 'Caderno de Marés', total_capitulos: 3 } })
    ];

    var obras = {
        'lit-20261219-obra1': { id: 'lit-20261219-obra1', titulo: 'A Casa das Janelas Altas', autor: 'Rosa Teixeira Lins', capitulos: [
            { id: 'cap-01', ordem: 1, titulo: 'Capítulo I — A chave', corpo_md: 'A chave ainda estava debaixo do vaso de antúrio, onde minha mãe a deixava desde que eu me entendo por gente. Achei aquilo comovente e irresponsável na mesma medida.\n\nA casa tinha janelas altas, mais altas do que qualquer pessoa precisava, como se tivesse sido construída para gigantes ou para um calor que já não existe. Meu avô dizia que janela alta era para o vento entrar sem pedir licença.\n\nEntrei. O cheiro era o mesmo: cera, poeira e alguma coisa doce que nunca consegui identificar. Fiquei parada no corredor tempo demais, como quem espera ser chamada.\n\nNinguém chamou. Era para isso que eu tinha vindo: para ter certeza de que ninguém mais chamaria.' },
            { id: 'cap-02', ordem: 2, titulo: 'Capítulo II — O corretor', corpo_md: 'O corretor chegou às dez, pontual e perfumado, e chamou a casa de *imóvel* sete vezes em vinte minutos. Eu contei.\n\nEle bateu nas paredes com os nós dos dedos, abriu e fechou torneiras, olhou o forro com a cara de quem lê um exame ruim.\n\n— Tem potencial — disse, que é o que se diz de uma coisa que vai ser demolida.\n\nQuando ele foi embora, abri todas as janelas altas de uma vez. O vento entrou sem pedir licença, como meu avô prometia, e derrubou da estante um porta-retratos que eu nem lembrava que existia.' },
            { id: 'cap-03', ordem: 3, titulo: 'Capítulo III — O porta-retratos', corpo_md: 'Na foto, minha mãe tinha uns vinte anos e ria de alguma coisa fora do quadro. Atrás dela, a mesma janela alta, a mesma cortina de renda, só que inteira.\n\nVirei o porta-retratos. No verso, a letra miúda do meu avô: *Lúcia, no dia em que disse não*. Não à quê, não dizia.\n\nPassei a tarde inventando hipóteses. Um pedido de casamento. Uma viagem. Uma ordem do pai. Cada hipótese era uma mãe diferente, e eu não sabia qual delas queria ter tido.' },
            { id: 'cap-04', ordem: 4, titulo: 'Capítulo IV — As janelas', corpo_md: 'Assinei os papéis numa quinta-feira. O corretor me deu os parabéns, como se eu tivesse ganhado alguma coisa.\n\nAntes de entregar a chave, voltei sozinha. Fechei as janelas uma por uma, devagar, e a casa foi escurecendo em etapas, como um teatro depois do espetáculo.\n\nNa última, parei. Deixei aberta. Que o vento continue entrando sem pedir licença, pelo menos até a demolição.\n\nLevei o porta-retratos. A resposta à pergunta do verso, decidi, era minha agora. E eu também ia dizer não, algum dia, a alguma coisa que valesse a pena.' }
        ] },
        'fil-20261219-obra2': { id: 'fil-20261219-obra2', titulo: 'Pequeno Tratado da Atenção', autor: 'Teodoro Viana', capitulos: [
            { id: 'cap-01', ordem: 1, titulo: 'I. A atenção como escassez', corpo_md: 'Dizemos *prestar* atenção como quem paga uma conta. A expressão denuncia o que já sabemos: a atenção é recurso finito, e tudo à nossa volta disputa por ela.\n\nMas tratar a atenção apenas como moeda é aceitar o vocabulário de quem quer comprá-la. Este tratado propõe outra imagem: a atenção como *lugar*, um espaço onde as coisas podem aparecer.' },
            { id: 'cap-02', ordem: 2, titulo: 'II. Distração não é o contrário', corpo_md: 'O contrário da atenção não é a distração, que é apenas atenção mudando de objeto. O contrário da atenção é a indiferença: o olhar que passa sem que nada lhe aconteça.\n\nPor isso a distração pode ser fértil. O devaneio, a caminhada sem rumo, o olhar pela janela do ônibus são formas de atenção difusa, à espera de que algo a convoque.' },
            { id: 'cap-03', ordem: 3, titulo: 'III. Atenção e cuidado', corpo_md: 'Cuidar de alguém começa por notá-lo. Antes de qualquer gesto, há o reconhecimento de que o outro está ali e precisa de algo.\n\nTalvez por isso a atenção seja uma virtude moral antes de ser uma competência cognitiva. Não se aprende apenas com técnica, mas com o hábito de se deixar afetar.' }
        ] },
        'poe-20261219-obra3': { id: 'poe-20261219-obra3', titulo: 'Caderno de Marés (seleção)', autor: 'Helena Valadares', capitulos: [
            { id: 'cap-01', ordem: 1, titulo: 'Parte I — Preamar', corpo_md: 'Quando o mar sobe\na casa encolhe.\n\nGuardamos os sapatos\nnas prateleiras altas\ne as fotografias\nnos sacos de arroz.\n\nMinha avó dizia:\n  *o mar não invade,\n  o mar visita.*' },
            { id: 'cap-02', ordem: 2, titulo: 'Parte II — Vazante', corpo_md: 'Tudo que o mar devolve\nvem lavado de propósito:\n\n  a garrafa sem bilhete,\n  o chinelo de criança,\n  o pedaço de rede\n  com um nó que alguém deu\n  pensando em voltar.' },
            { id: 'cap-03', ordem: 3, titulo: 'Parte III — Estofo', corpo_md: 'Há um minuto, entre a subida e a descida,\nem que a maré não decide.\n\nOs pescadores chamam de estofo.\nEu chamo de agora.\n\nÉ nele que eu escrevo.' }
        ] },
        'bib-20261219-rt00': { id: 'bib-20261219-rt00', titulo: 'Rute — leitura comentada', autor: 'Comentário autoral', capitulos: [
            { id: 'cap-01', ordem: 1, titulo: 'Rt 1 — A escolha de ficar', corpo_md: 'Uma família de Belém emigra para Moab por causa da fome. Os homens morrem, e restam três viúvas: Noemi e as noras moabitas.\n\nNoemi decide voltar e libera as noras. Orfa, com razão, fica. Rute recusa-se a partir e se vincula à sogra, ao povo e ao Deus dela. O capítulo gira em torno dessa escolha gratuita.' },
            { id: 'cap-02', ordem: 2, titulo: 'Rt 2 — O campo de Booz', corpo_md: 'Em Belém, Rute vai respigar nos campos, recolhendo o que os ceifeiros deixam para trás, como a lei previa para pobres e estrangeiros. Por acaso (o texto insiste no acaso) chega ao campo de Booz, parente de Noemi, que a trata com uma generosidade além da obrigação.' },
            { id: 'cap-03', ordem: 3, titulo: 'Rt 3 — A eira', corpo_md: 'Noemi arma um plano ousado: Rute deve ir à eira, à noite, e se deitar aos pés de Booz. A cena é delicada e ambígua. Booz reconhece a lealdade de Rute e promete agir como resgatador, desde que um parente mais próximo abra mão do direito.' },
            { id: 'cap-04', ordem: 4, titulo: 'Rt 4 — O resgate', corpo_md: 'Na porta da cidade, diante dos anciãos, o outro parente renuncia. Booz assume a terra e se casa com Rute. Nasce Obed, e o livro termina com uma genealogia que leva a Davi: a estrangeira moabita entra na linhagem do rei.' }
        ] }
    };

    var diario = [
        { id: 'dia-20251122-a1b2', formato: 'card', tipo: 'diario', subtipo: null, titulo: 'Primeira chuva', autor: '', tema: '', resumo: '', tags: ['chuva'], conexoes: [],
            corpo_md: 'Choveu pela primeira vez no ano. O cheiro de terra molhada entrou pela janela antes do barulho da água.', meta: { data_diario: '2025-11-22' }, criado_em: '2025-11-22T22:10:00.000Z', atualizado_em: '2025-11-22T22:10:00.000Z' },
        { id: 'dia-20261128-c3d4', formato: 'card', tipo: 'diario', subtipo: null, titulo: '', autor: '', tema: '', resumo: '', tags: ['leitura'], conexoes: ['lit-20261219-obra1'],
            corpo_md: 'Terminei o capítulo II d\'*A Casa das Janelas Altas*. O corretor que chama a casa de imóvel sete vezes é de uma crueldade cômica perfeita.', meta: { data_diario: '2026-11-28' }, criado_em: '2026-11-28T23:00:00.000Z', atualizado_em: '2026-11-28T23:00:00.000Z' },
        { id: 'dia-20261210-e5f6', formato: 'card', tipo: 'diario', subtipo: null, titulo: 'Sobre começar', autor: '', tema: 'Processo criativo', resumo: '', tags: ['escrita'], conexoes: [],
            corpo_md: 'Escrevi quinze minutos antes do café, como a carta da Helena sugere. Saiu pouco, mas saiu.\n\n- três frases aproveitáveis\n- uma imagem: a colher de pau queimada', meta: { data_diario: '2026-12-10' }, criado_em: '2026-12-10T09:30:00.000Z', atualizado_em: '2026-12-10T09:30:00.000Z' },
        { id: 'dia-20261215-g7h8', formato: 'card', tipo: 'diario', subtipo: null, titulo: '', autor: '', tema: '', resumo: '', tags: [], conexoes: [],
            corpo_md: 'Dia cheio. Pouca leitura. Amanhã retomo o tratado da atenção.', meta: { data_diario: '2026-12-15' }, criado_em: '2026-12-15T23:40:00.000Z', atualizado_em: '2026-12-15T23:40:00.000Z' }
    ];

    function nota(o) { return Object.assign({ formato: 'card', tipo: 'notas', autor: '', tema: '', resumo: '', tags: [], conexoes: [], criado_em: d(-5), atualizado_em: d(-5) }, o); }
    var notas = [
        nota({ id: 'not-20261201-av01', subtipo: 'avulsa', titulo: 'Ideia: conto do relojoeiro, versão 2', corpo_md: 'E se a filha **não** encontrasse o relógio? E se ela encontrasse só a caixa vazia, com a marca do relógio no veludo?', tags: ['conto', 'ideia'], conexoes: ['lit-20261110-co01'], meta: { status_nota: 'bruto' }, criado_em: d(-18) }),
        nota({ id: 'not-20261203-re01', subtipo: 'restricao', titulo: 'A sala às três', corpo_md: 'A luz entra pela fresta.\nO chão guarda o calor.\nUma cadeira, um copo, a poeira.\nNinguém fala.\nO relógio da cozinha marca as três.', tags: ['exercício'], meta: { status_nota: 'em_revisao', regra: '15 linhas sem adjetivos' }, criado_em: d(-15) }),
        nota({ id: 'not-20261205-in01', subtipo: 'inventario', titulo: 'Parede da sala', corpo_md: 'Faixa de luz em diagonal.\nPrego sem quadro.\nMancha de umidade em forma de mapa.\nSombra da grade da janela, tremendo quando passa um carro.', tags: ['exercício', 'luz'], meta: { status_nota: 'bruto', cena: 'Luz batendo na parede da sala', duracao_min: 10 }, criado_em: d(-12) }),
        nota({ id: 'not-20261218-sb01', subtipo: 'sem_backspace', titulo: 'Sessão de ontem', corpo_md: 'Escrevi sem parar sobre a casa da minha avó e a quartinha suando na janela e o barulho do rádio e o cheiro de café e a mão dela no meu cabelo e', tags: ['exercício'], meta: { status_nota: 'bruto', duracao_min: 10, sessao_concluida: true, quarentena_ate: dia(1) }, criado_em: d(-1) }),
        nota({ id: 'not-20261207-es01', subtipo: 'esqueleto', titulo: 'Esqueleto de “Maré baixa”', corpo_md: 'Quando o trem para\na estação confessa:\n  bilhetes rasgados,\n  um guarda-chuva sozinho,\n  o banco onde alguém esperou.\n\nE o trilho também esquece\nde propósito.', tags: ['exercício', 'poesia'],
            meta: { status_nota: 'bruto', obra_base_id: 'poe-20261102-k4m1', original_md: 'Quando a maré desce\na praia confessa:\n  conchas partidas,\n  uma sandália sem par,\n  o nome que alguém escreveu\n  e o mar não quis levar.\n\nFico de cócoras\ndiante do que sobra —\na água também esquece\nde propósito.', esqueleto_md: '- Evento de recuo (algo que se retira)\n- O lugar "confessa": inventário de restos (3 itens concretos)\n- Personificação final: quem recua também esquece, de propósito' }, criado_em: d(-10) }),
        nota({ id: 'not-20261210-fr01', subtipo: 'fragmento', titulo: '', corpo_md: 'A saudade é uma janela alta: deixa entrar o vento, mas não dá para ver a rua.', tags: ['imagem'], meta: { status_nota: 'bruto' }, criado_em: d(-8) }),
        nota({ id: 'not-20261212-fr02', subtipo: 'fragmento', titulo: '', corpo_md: 'Ouvido na fila do pão: "ele não morreu, ele só parou de vir".', tags: ['diálogo', 'cidade'], meta: { status_nota: 'bruto' }, criado_em: d(-6) }),
        nota({ id: 'not-20261216-fr03', subtipo: 'fragmento', titulo: '', corpo_md: 'Personagem que coleciona chaves de casas onde já morou.', tags: ['personagem'], meta: { status_nota: 'bruto' }, criado_em: d(-2) })
    ];

    // Grifos e notas privadas de exemplo (os trechos existem no texto do capítulo)
    var anotacoes = {
        'lit-20261219-obra1': {
            obra_id: 'lit-20261219-obra1', ultimo_capitulo_id: 'cap-02', atualizado_em: d(-1),
            capitulos: {
                'cap-01': {
                    grifos: [
                        { id: 'grf-ex1', cor: 'amarelo', trecho: 'Achei aquilo comovente e irresponsável na mesma medida.', ocorrencia: 0, nota: 'Abertura excelente: o tom inteiro do livro numa frase.' },
                        { id: 'grf-ex2', cor: 'verde', trecho: 'janela alta era para o vento entrar sem pedir licença', ocorrencia: 0, nota: '' },
                        { id: 'grf-ex3', cor: 'rosa', trecho: 'Era para isso que eu tinha vindo', ocorrencia: 0, nota: 'Comparar com o final do cap. IV.' }
                    ],
                    nota_capitulo_md: 'O capítulo funciona como **inventário afetivo**: chave, janelas, cheiro.\n\n- O motivo do vento volta no cap. II e no IV.'
                },
                'cap-02': {
                    grifos: [{ id: 'grf-ex4', cor: 'azul', trecho: 'Tem potencial', ocorrencia: 0, nota: 'Ironia: "potencial" = vai ser demolida.' }],
                    nota_capitulo_md: ''
                }
            }
        }
    };

    window.SP_DADOS_EXEMPLO = { publico: publico, obras: obras, diario: diario, notas: notas, anotacoes: anotacoes };
})();
