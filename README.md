# Personal Prime

Marketplace mobile (Android + iOS) de personal trainers: busca, agendamento, Pix guardado até o treino,
código de início no local, turmas com convite (cada um paga a sua parte), contestação, carteira do personal,
questionário de saúde (PAR-Q), SOS, Sinal Verde, favoritos, chat protegido e avaliação.
Expo SDK 58 · React Native · TypeScript · Supabase · Zustand.

## Rodar
```bash
npm install
npx expo start        # abra no Expo Go (Android/iOS)
```
O app usa o backend de produção (projeto Supabase `PersonalPrime`, sa-east-1) por padrão: não precisa
de `.env` para funcionar. Para apontar para outro projeto, preencha `EXPO_PUBLIC_SUPABASE_URL` e
`EXPO_PUBLIC_SUPABASE_ANON_KEY` (veja `.env.example`).

Na primeira abertura aparece a apresentação (`app/boas-vindas.tsx`); depois, cadastro em três passos
com escolha de perfil (aluno ou personal) e o contrato do perfil, que precisa ser aceito antes de usar
o app. Aceito o contrato, começa o tutorial, que pode ser pulado a qualquer momento.

### Pré-visualização sem backend
`EXPO_PUBLIC_PREVIEW=1 npx expo start` roda tudo em memória (`store/demoStore.ts`), com botões
"Entrar como aluno/personal" no login e código SMS `123456`. Serve só para revisar telas; nunca
publique um build com essa variável.

## Supabase (produção)
Já aplicado no projeto: todas as migrations de `supabase/migrations/` e as Edge Functions abaixo.

| Edge Function | O que faz | JWT |
|---|---|---|
| `criar-cobranca` | Gera o Pix de quem paga (reserva, a própria parte, vagas abertas ou ajuste da turma). O valor vem de `preparar_pagamento`, com os créditos já descontados; chamar de novo devolve o mesmo Pix | sim |
| `webhook-pagamento` | Aviso do Mercado Pago: consulta o pagamento na API, confere o valor e chama `confirmar_pagamento`. Pix pago fora do prazo volta inteiro | não |
| `processar-reembolsos` | Estorna os Pix da fila `reembolsos` (cada estorno com chave de idempotência própria). Chamada a cada minuto pelo banco com um nonce de uso único, ou pelo app depois de um cancelamento | não (autentica sozinha) |
| `cancelar-agendamento` | Compatibilidade: repassa para a função `cancelar_agendamento` do banco e adianta o estorno | sim |
| `acompanhar` | Link público da sessão compartilhada | não |

| Migration | O que faz |
|---|---|
| `20261206000000_init.sql` | Tabelas, RLS, RPCs, storage e realtime |
| `20261206010000_privacidade.sql` | Exportação e exclusão de dados (LGPD) |
| `20261206020000_consentimentos_documentos.sql` | Versões dos documentos aceitos |
| `20261206030000_contrato_aceite.sql` | Contrato obrigatório por perfil |
| `20261206040000_endurecer_permissoes.sql` | Menor privilégio: `anon` sem acesso, escrita só por RPC |
| `20261206050000_views_privadas.sql` | Views no schema `interno`, expostas só por funções (`personais_publicos`, `meus_agendamentos`, `avaliacoes_do_personal`) |
| `20261208000000_favoritos.sql` | Personais favoritos do aluno (`meus_favoritos`, `alternar_favorito`), incluídos na exportação e na exclusão de dados |
| `20261208120000_pagamento_protegido.sql` | Pagamento guardado, partes da turma e convite, código de início, confirmação e contestação, créditos, ocorrências do personal, carteira e saque, PAR-Q, bloqueio e denúncia, reembolsos pela fila (`reivindicar_reembolsos` → `concluir_reembolso`) e a rotina `interno.rotina_pagamentos` |
| `20261208130000_desempenho_rls.sql` | Índices nas chaves estrangeiras, `auth.uid()` avaliado uma vez por consulta e denúncia só por `denunciar()` |
| `20261208140000_contestacao_outro_motivo.sql` | Depois da recusa automática de "não aconteceu", a contestação por outro motivo continua possível |

Falta configurar no painel do Supabase:
1. **Auth → Phone (SMS)**: provedor de SMS (Twilio, MessageBird...). O telefone verificado é exigido para agendar (RN01).
2. **Mercado Pago**: `supabase secrets set MP_ACCESS_TOKEN=...` e, no painel do Mercado Pago, o webhook de pagamentos apontando para `/functions/v1/webhook-pagamento`. Para conferir a assinatura dos avisos, defina também `MP_WEBHOOK_SECRET` (a chave secreta do webhook). Sem o token, o app mostra "O Pix está indisponível agora" e os reembolsos esperam na fila.
3. **Auth → Leaked password protection**: ativar.
4. **CREF (RN02)**: personal só aparece no catálogo depois de validado:
   `update personal_trainers set cref_validado = true where id = '...';`
   Enquanto isso o painel do personal mostra "CREF em análise".

Para reimplantar as funções:
```bash
supabase functions deploy criar-cobranca cancelar-agendamento
supabase functions deploy webhook-pagamento --no-verify-jwt     # chamado pelo gateway
supabase functions deploy processar-reembolsos --no-verify-jwt  # chamado pelo banco (nonce) e pelo app
supabase functions deploy acompanhar --no-verify-jwt            # link de sessão compartilhada
```
O banco chama `processar-reembolsos` pelo endereço guardado em `interno.config` (`functions_url`), pela
rotina `pp-processar-reembolsos` do pg_cron; `pp-rotina-pagamentos` expira reservas, fecha turmas,
resolve treinos não iniciados e libera os valores para a carteira. As duas já rodam a cada minuto neste
projeto. Num projeto novo, depois das migrations, registre o endereço uma vez:
```sql
insert into interno.config values ('functions_url', 'https://<ref>.supabase.co/functions/v1')
on conflict (chave) do update set valor = excluded.valor;
```

## Regras do pagamento e do treino
As regras valem no banco (funções da migration `20261208120000_pagamento_protegido.sql`) e aparecem iguais
no app (`lib/rules.ts`) e nos documentos (`lib/legal.ts`, versão `VERSAO_DOCS`).

| Tema | Regra |
|---|---|
| Reserva | O Pix vale 30 min. Sem pagamento, a reserva expira sem cobrança; um Pix que chega depois volta inteiro. |
| Pagamento guardado | O dinheiro fica com o Personal Prime. Vai para a carteira do personal quando o aluno confirma, ou sozinho 24 h depois do fim (48 h nos 5 primeiros treinos do personal). O personal recebe 85%. |
| Código de início | Abre 30 min antes e fecha no fim do horário. O aluno só vê o código a até 50 m do ponto combinado; o personal digita. 5 erros bloqueiam por 10 min. |
| Endereço de casa | Só aparece para o personal depois do pagamento. |
| Cancelamento do aluno | 2 h ou mais antes: 100%. De 2 h a 30 min: 50%. Menos de 30 min ou falta: 0%. |
| Falha do personal | Cancelou: 100% de volta. Com menos de 24 h ou ausência: também R$ 10 de crédito por pagante e uma ocorrência. 3 ocorrências em 30 dias suspendem novas reservas por 7 dias. |
| Ausência | Depois de 15 min de tolerância e até 2 h depois do fim, quem está no local registra a ausência do outro. Personal ausente: 100% de volta, R$ 10 de crédito e uma ocorrência. Aluno ausente: o valor vai para o personal. |
| Treino não iniciado | 2 h depois do fim, pelas chegadas registradas: os dois chegaram, concluído; só o personal, falta do aluno; nos outros casos, 100% de volta. |
| Turma | Até 4 pessoas. O organizador paga tudo ou cada um paga a sua parte pelo convite. Se não fechar no prazo, o organizador cobre as vagas, reduz a turma ou tudo volta 100%. |
| Contestação | O valor fica em análise. "Não aconteceu" é recusada sozinha quando o código foi usado e o treino durou 45 min ou mais. 3 contestações sem fundamento em 90 dias: as novas deixam de segurar o pagamento. |
| Créditos | Usados sozinhos no próximo Pix e válidos por 90 dias. Crédito devolvido volta como crédito. |
| Reembolso | Sempre para o mesmo Pix do pagamento. |
| Saque | Mínimo de R$ 20, cai em até 2 dias úteis. Chave do tipo CPF precisa ser do titular. |
| PAR-Q | Válido por 12 meses; apagado junto com a conta. |

## Arquitetura
| Pasta | Conteúdo |
|---|---|
| `app/` | Rotas expo-router: `(auth)`, `(aluno)`, `(personal)`, `chat`, `treino`, `convite`, `guia` |
| `lib/rules.ts` | Regras de negócio puras RN01–RN15 (testadas) |
| `lib/api.ts` | Camada de dados única: Supabase (produção) ou memória (pré-visualização) |
| `lib/backend.ts` | Cliente Supabase, modo de pré-visualização e link de acompanhamento |
| `lib/modalidades.ts` | Modalidades com ícone e objeto 3D próprios |
| `lib/tutorial.ts` | Passos do tutorial de cada perfil e quando ele aparece |
| `lib/jornada.ts` | Em que ponto a pessoa está (nenhuma aula, aula marcada, já treinou), semana e sequência |
| `store/` | `authStore`, `favoritosStore`, `jornadaStore`, `sinalStore`, `tourStore`, `demoStore` (pré-visualização) |
| `components/` | UI base, marca e objetos 3D (`brand/`), início (`home/`), tutorial, agendamento, mapa, segurança |
| `supabase/` | Migration (tabelas, RLS, RPCs, views, storage, realtime) e Edge Functions |

Segurança: o cliente não escreve em `agendamentos`/`pagamentos`; criação, check-in (raio 50 m),
finalização e cancelamento passam por RPC/Edge Function. Comissão 85/15 é coluna gerada no banco.
O link de sessão compartilhada (`/functions/v1/acompanhar?t=...`) usa um token aleatório de 32
caracteres, expira com o treino e só revela o ponto de encontro.

## Primeiro uso
- **Tutorial** (`components/tutorial/TutorialHost.tsx`): fica pendente quando a conta nova aceita o contrato e só some quando a pessoa termina ou pula. Fechou o app no meio, ele volta na próxima abertura. Para destacar uma parte da tela, a View se registra com `ref={alvo('id')}` (`lib/alvos.ts`) e o passo cita o id. O texto dos passos está em `lib/tutorial.ts`.
- **Ver de novo**: Perfil (aluno) ou Conta (personal) → *Como usar o app*, com o tutorial e o **Guia do app** (`app/guia.tsx`: passo a passo, cada parte do app e dúvidas comuns). Os prazos e valores do guia vêm de `lib/rules.ts`.
- **Primeira aula**: enquanto o aluno não marcou nada, o Início, a aba Treinar e Treinos convidam para a primeira aula (`components/home/Jornada.tsx`, `components/personal/SugestaoCard.tsx`). A sugestão mostra o primeiro horário livre de verdade na agenda do personal.
- **Personal novo**: o painel mostra o que falta no perfil, um passo de cada vez (`components/personal/PrimeirosPassos.tsx`).

## Testes
```bash
npm test && npm run typecheck
```

## Higgsfield (assets visuais)
O conector Higgsfield disponível aqui é somente leitura. Para gerar fotos de personals, galeria e
banners, use o conector completo (https://higgsfield.ai/mcp?tab=claude) e coloque as URLs em
`lib/mockPersonals.ts` ou nos buckets `avatars`/`galeria`.

## Versão web (pré-visualização)
`npx expo start --web` roda o app no navegador (mapas esquemáticos via `lib/maps.web.tsx`).
O alvo oficial continua sendo Android e iOS.

## Privacidade e segurança (LGPD)
- Documentos in-app (Termos, Privacidade, Segurança, Cancelamento): `lib/legal.ts` → telas `app/legal/[doc].tsx`. **Edite `CONTROLADOR` (razão social/CNPJ/e-mails) e peça revisão jurídica antes de publicar.**
- Aceite registrado em `consentimentos`; exportação (`exportar_meus_dados`) e exclusão/anonimização (`excluir_minha_conta`) em Perfil → Privacidade e dados. Migration: `supabase/migrations/20261206010000_privacidade.sql`.

## Builds Android e iOS (EAS)
1. `npm i -g eas-cli` e `eas login`.
2. Cadastre as variáveis no painel da Expo (Environment variables): `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` e `GOOGLE_MAPS_API_KEY` (Android).
3. APK de teste: `eas build -p android --profile preview` · iOS: `eas build -p ios --profile production` (requer conta Apple Developer).
4. No iOS o mapa usa Apple Maps (sem chave); no Android, Google Maps com a chave acima (lida por `app.config.js`).

## Identidade visual
- Logo: pino de localização verde com a pessoa de braços erguidos, o halter branco no peito e o anel de chegada no chão; abaixo, **Personal** em branco e ***Prime*** em verde itálico.
  - Matrizes em vetor: `assets/brand/personal-prime-logo.svg` (completa) e `assets/brand/personal-prime-marca.svg` (só o símbolo). Ícone, ícone adaptativo, splash e favicon em `assets/` saem dessas matrizes.
  - No app: `components/brand/Marca.tsx` tem `Marca` (símbolo), `Logo` (vertical ou horizontal) e `NomeMarca` (só o nome). `components/brand/LogoAnimada.tsx` faz o pino descer e pousar enquanto o anel solta ondas; aparece na introdução e no login.
- Direção: escuro premium, vidro moderado e fintech moderna. Fundo preto-esverdeado, superfícies grafite translúcidas com borda fina e luz no alto, gradientes discretos. Sem neon, sem desfoque pesado, sem sombras fortes.
- Hierarquia de cor (`theme/colors.ts`), para o verde não tomar a tela:
  1. **Esmeralda sólido** (`gradients.botao` nos botões, `gradients.primary` no resto): só a ação principal da tela, o estado ligado e o dado atual de um gráfico.
  2. **Esmeralda tingido** (`selecao`): item escolhido (dia, horário, opção, filtro) e status positivo.
  3. **Menta** `#97EFC5` (`mint`): detalhes pequenos, como valores positivos, links e ícones ativos.
  4. **Grafite e branco**: todo o resto, incluindo superfícies, ícones, rótulos e botões secundários.
  5. **Vermelho** `#FF5A5F`: só SOS, ações destrutivas e erros.
- Cores de base: esmeralda `#3DD68C` (`primary`), verde-água `#3CC8B4`, fundo `#050807`, superfícies `surfaceSolid` `#0F1312` e `surfaceRaised` `#161B19`. Texto em quatro níveis (`textPrimary`, `textSecondary`, `textMuted`, `textDisabled`). O verde da logo `#3AB46C` (`marca`) fica só na marca.
- Tipografia: Sora em todo o app, numa escala única (`tipo`: `display`, `h1`, `h2`, `h3`, `corpo`, `corpoP`, `legenda`, `rotulo`). Valores em dinheiro usam `tipo.numero`, com algarismos de largura fixa. Corpo a partir de 12 px; 11 px só em sobretítulos em maiúsculas espaçadas (`kicker`). Montserrat ExtraBold (`fonts.marca`) só no nome da logo.
- Escalas: raios (`radius`: 8, 12, 16, 20, 24, 28 nas folhas e pílula), espaçamentos (`space`), sombras (`sombra.cartao`, `flutuante` e `acao`; no Android só elevação em superfícies opacas) e tempos de animação (`tempo`).
- Vidro (`components/ui/Glass.tsx`): `vidro` e `Sheen` nos cartões; `CartaoDestaque` para o bloco principal de uma tela (saldo, Pix, resumo do treino); "poço" (`poco`) para campos, códigos e valores copiáveis. Desfoque real (`expo-blur`) só no que fica por cima do conteúdo: `Veu` atrás de folhas e janelas, `Fosco` na barra do mapa e na folha de resultados, `BotaoFosco` nos botões sobre fotos. No Android, onde o desfoque custa caro, essas peças usam grafite quase opaco.
- Botões com volume (`components/ui/Button.tsx`): uma face com luz no alto apoiada numa base mais escura, que afunda no toque. Níveis: `primary` (esmeralda, um por tela), `secondary` (grafite), `ghost` (só texto), `danger` (entrada para algo destrutivo) e `destructive` (a confirmação final, vermelho sólido). Desligado fica grafite com texto apagado, sem verde desbotado.
- Pulso (`pulsar` no botão, `Pulso` em qualquer peça): ondas saindo do botão, como o anel da logo. Marca a ação que a pessoa deveria fazer agora: no máximo uma por tela, some quando a ação foi feita e nunca aparece em pagamento. Com "reduzir movimento" ligado no aparelho, vira um anel parado.
- Objetos 3D (`components/brand/Objeto3D.tsx`, imagens em `assets/3d/`): cada um tem sempre o mesmo significado. Semáforo = Sinal Verde, cadeado = código de início, escudo = pagamento guardado, selo = CREF, moedas = dinheiro, prancheta = saúde, sino = emergência, balão = conversa e SMS, calendário = agenda, cronômetro = tempo, estrela = nota, troféu = conquista, turma = grupo, apito = personal, pino = região e tutorial, lupa = busca e análise. Vão ao lado de texto ou acima dele, sem legenda, e são ignorados pelo leitor de tela.
- Avisos curtos (`toast` em `components/ui/Dialogo.tsx`): confirmam uma ação que já terminou (código copiado, telefone confirmado) e somem sozinhos.
- Peças comuns (`components/ui/Common.tsx`): `TopoTela` e `BotaoVoltar` (voltar em círculo de vidro em toda tela interna), `Segmentos` (controle segmentado com indicador que desliza), `Chave` (interruptor visual animado) e `coresDaChave` (cores dos interruptores nativos), `Carregando` e `Empty` (estado vazio com a ação dentro). Esqueletos (`Skeleton`, `CardSkeleton`, `TimeGridCarregando`) no formato do conteúdo que vai chegar.
- Perfil do aluno e do personal com o mesmo cabeçalho (`components/ui/Perfil.tsx`: `CabecalhoPerfil` e `SelosConta`).
- Microinterações: toque com leve escala (`Tap`) e vibração curta; entradas em fade e subida (`Reveal`); valores que contam até o número (`CountUp`). Tudo curto (120 a 320 ms).
- Blocos de destaque: `CartaoEsmeralda` (o convite mais forte da tela, um só), `CartaoDestaque` e `Tile` (vidro tingido pela cor do bloco).
- Assinatura: o pino com o anel de chegada e um brilho verde redondo atrás (`Brilho`). O fundo das telas tem uma luz esmeralda suave no topo (`GlowBackdrop`). Avatares em quadrado arredondado, como o ícone.
- Ícones próprios em SVG: `components/ui/Icon.tsx` (sem emojis nem pacotes de ícones). Confirmações e avisos usam a janela do próprio app (`components/ui/Dialogo.tsx`), que também funciona na web.
- Fluxo inspirado em apps de entrega e mobilidade: o treino do dia fica no topo do Início, como um pedido a caminho (ao vivo, código liberado, Pix a pagar ou turma se formando); vitrines com Sinal Verde, favoritos e mais bem avaliados; mapa com tempo de chegada e linha do tempo do treino (Reserva → Pix → Código → Treino → Feito).
- Agendamento em três passos: **Quando** (dia e horários de manhã, tarde e noite), **Treino** (quantas pessoas, quem paga e onde: academia, parque ou casa/condomínio, com endereço digitado ou tirado da localização atual) e **Resumo** com o que volta em cada prazo de cancelamento. Cada passo começa do topo da tela.
- Perfil do personal com favoritar (coração) e compartilhar (link `personalprime://personal/<id>`).
