# Acervo: site pessoal híbrido

O site reúne duas partes:

- **Acervo público**, para visitantes logados: Letras & Artes, Pensamento & Escrituras e as obras completas.
- **Espaço privado**, só do proprietário: Diário, Notas/Oficina e os grifos e notas feitos nas obras.

Tecnologia: HTML, CSS e JavaScript puro, com o Firebase (Hosting, Auth, Storage e Firestore) carregado por CDN.

## 1. Testar sem Firebase (`?lab=1`)

```bash
npx serve -l 3000 .        # ou: python -m http.server 3000
```

Depois abra `http://localhost:3000/?lab=1`.

- Você entra como **proprietário simulado**. Os dados de exemplo ficam em `localStorage`, sob o prefixo `sp_v1__`.
- **⚙️ → Ver como visitante logado**: mostra o site do jeito que um visitante o vê. Diário e Notas somem, e as obras aparecem sem grifos.
- **⚙️ → Restaurar dados de exemplo**: apaga o que foi criado no laboratório.
- Para testar os grifos, abra *Estante → A Casa das Janelas Altas*, escolha uma caneta e selecione um trecho do texto.

## 2. Configurar o Firebase

1. Crie um projeto em <https://console.firebase.google.com> e, dentro dele, um **app Web**. Copie o objeto de configuração para `SP.config.FIREBASE`, em `js/config.js`.
2. Em **Authentication → Sign-in method**, ative o **Google**. Em **Authentication → Settings → Authorized domains**, confira se `localhost` e o domínio do Hosting estão na lista.
3. Crie o **Cloud Firestore** (modo produção) e o **Storage**.
4. **Obtenha o seu `OWNER_UID`**:
   - Publique o site ou rode localmente sem `?lab=1`.
   - Entre com Google e abra o menu **⚙️**. Para quem ainda não é o dono, o menu mostra "Seu UID: …".
   - Outra forma: em **Authentication → Users**, copie o *User UID*.
5. Troque `SEU_UID_AQUI` pelo seu UID em **três lugares**: `js/config.js` (`OWNER_UID`), `storage.rules` e `firestore.rules`.
6. Publique as regras e o site (requer `npm i -g firebase-tools` e `firebase login`):
   ```bash
   firebase use --add            # escolha o projeto
   firebase deploy --only firestore:rules,storage
   firebase deploy --only hosting
   ```
7. **CORS do Storage.** A leitura dos JSONs é um `fetch` autenticado direto ao bucket, no mesmo padrão do `lerStorage` d'A Salinha. Edite as origens em `cors.json` e aplique:
   ```bash
   gsutil cors set cors.json gs://SEU-PROJETO.firebasestorage.app
   ```
8. **`publico/manifesto.json` inicial.** Você tem duas opções:
   - Não fazer nada: com o arquivo ausente, o acervo abre vazio, e o primeiro **＋ Novo** publicado pelo dono cria o manifesto e os JSONs das seções.
   - Subir manualmente, em **Storage → publico/**, um `manifesto.json` com este conteúdo:
     ```json
     { "versao": 1, "gerado_em": "2026-12-19T00:00:00.000Z", "total": 0, "itens": [] }
     ```
   - Para começar já com conteúdo, importe um backup em **⚙️ → Importar lote JSON**. Um backup exportado no `?lab=1` serve.

## 3. Onde fica cada coisa

| Camada | Caminho | Quem lê | Quem escreve |
| --- | --- | --- | --- |
| Público | Storage `publico/manifesto.json`, `publico/{tipo}.json`, `publico/obras/{id}.json` | qualquer usuário logado | só o `OWNER_UID` |
| Acessos | Firestore `acessos/{uid}` (status `pendente` / `autorizado` / `revogado`) | o próprio uid e o dono | quem entra cria o seu como `pendente`; só o dono altera |
| Pessoal | Firestore `usuarios/{uid}/privado/diario/entradas/{id}`, `usuarios/{uid}/privado/notas/itens/{id}`, `usuarios/{uid}/privado/anotacoes_obras/obras/{obra_id}` | só o próprio uid, e só se autorizado | o próprio uid, se autorizado |

**Como funciona o acesso (modelo da Salinha):** quem entra com Google fica "Aguardando" até o dono autorizar. Pelo menu ⚙️ → **Acessos**, o dono autoriza ou revoga. Autorizados veem todo o acervo e têm o próprio Diário, Notas e grifos. Só o dono publica no acervo.

Cada obra tem um documento único de anotações no Firestore, com limite de 1 MB. Isso basta para milhares de grifos. Se algum dia não bastar, dá para dividir em `capitulos/{cap_id}`.

## 4. Estrutura

```text
index.html            casca, camadas e ordem dos módulos
css/theme.css         variáveis (padrão Salinha), claro/escuro, tipografia, grifos
css/layout.css        menu lateral 232/64px, 2 colunas, leitor de obras, oficina, mobile
js/config.js          Firebase, OWNER_UID, ?lab=1, catálogo das seções, utilitários
js/biblia-canon.js    73 livros (46 AT + 27 NT) em ordem canônica
js/auth.js            login Google e detecção do dono (uid === OWNER_UID)
js/store.js           Storage/Firestore (ou localStorage no lab), cache IndexedDB, backup
js/markdown.js        marked + DOMPurify (fallback seguro sem CDN)
js/ui-nav.js          menu, topo, organização das seções, Início, Explorar, busca
js/ui-reader.js       leitor de cards, conexões/backlinks, aviso de quarentena
js/ui-obra.js         leitor de obras + canetas + notas privadas + retomada
js/ui-oficina.js      Diário e os 5 exercícios da Oficina + promover nota
js/ui-cms.js          editores de card e obra (importador por # / ##), backup/importação
js/app.js             bootstrap e rotas por hash
dados-exemplo/        dados fictícios do ?lab=1 (não vão para o deploy)
```

## 5. Atalhos

- **Ctrl+Enter**: salva um fragmento (Oficina → Fragmentos) e salva a nota de um grifo.
- **← / →**: capítulo anterior / próximo no leitor de obras.
- **Esc**: fecha o modal.
