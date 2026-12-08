# Personal Prime

Marketplace mobile (Android + iOS) de personal trainers: busca, agendamento, Pix, check-in por GPS,
SOS, Sinal Verde, favoritos, chat e avaliação. Expo SDK 58 · React Native · TypeScript · Supabase · Zustand.

## Rodar
```bash
npm install
npx expo start        # abra no Expo Go (Android/iOS)
```
O app usa o backend de produção (projeto Supabase `PersonalPrime`, sa-east-1) por padrão: não precisa
de `.env` para funcionar. Para apontar para outro projeto, preencha `EXPO_PUBLIC_SUPABASE_URL` e
`EXPO_PUBLIC_SUPABASE_ANON_KEY` (veja `.env.example`).

Na primeira abertura aparece a apresentação (`app/boas-vindas.tsx`); depois, cadastro com escolha
de perfil (aluno ou personal) e o contrato do perfil, que precisa ser aceito antes de usar o app.

### Pré-visualização sem backend
`EXPO_PUBLIC_PREVIEW=1 npx expo start` roda tudo em memória (`store/demoStore.ts`), com botões
"Entrar como aluno/personal" no login e código SMS `123456`. Serve só para revisar telas; nunca
publique um build com essa variável.

## Supabase (produção)
Já aplicado no projeto: todas as migrations de `supabase/migrations/` e as Edge Functions
`criar-cobranca`, `webhook-pagamento`, `cancelar-agendamento` e `acompanhar`.

| Migration | O que faz |
|---|---|
| `20261206000000_init.sql` | Tabelas, RLS, RPCs, storage e realtime |
| `20261206010000_privacidade.sql` | Exportação e exclusão de dados (LGPD) |
| `20261206020000_consentimentos_documentos.sql` | Versões dos documentos aceitos |
| `20261206030000_contrato_aceite.sql` | Contrato obrigatório por perfil |
| `20261206040000_endurecer_permissoes.sql` | Menor privilégio: `anon` sem acesso, escrita só por RPC |
| `20261206050000_views_privadas.sql` | Views no schema `interno`, expostas só por funções (`personais_publicos`, `meus_agendamentos`, `avaliacoes_do_personal`) |
| `20261208000000_favoritos.sql` | Personais favoritos do aluno (`meus_favoritos`, `alternar_favorito`), incluídos na exportação e na exclusão de dados |

Falta configurar no painel do Supabase:
1. **Auth → Phone (SMS)**: provedor de SMS (Twilio, MessageBird...). O telefone verificado é exigido para agendar (RN01).
2. **Secrets**: `supabase secrets set MP_ACCESS_TOKEN=...` e o webhook do Mercado Pago apontando para `/functions/v1/webhook-pagamento`.
3. **Auth → Leaked password protection**: ativar.
4. **CREF (RN02)**: personal só aparece no catálogo depois de validado:
   `update personal_trainers set cref_validado = true where id = '...';`
   Enquanto isso o painel do personal mostra "CREF em análise".
5. (Opcional) `select expirar_reservas()` com pg_cron a cada minuto.

Para reimplantar as funções:
```bash
supabase functions deploy criar-cobranca cancelar-agendamento
supabase functions deploy webhook-pagamento --no-verify-jwt   # chamado pelo gateway
supabase functions deploy acompanhar --no-verify-jwt          # link de sessão compartilhada
```

## Arquitetura
| Pasta | Conteúdo |
|---|---|
| `app/` | Rotas expo-router: `(auth)`, `(aluno)`, `(personal)`, `chat`, `treino` |
| `lib/rules.ts` | Regras de negócio puras RN01–RN15 (testadas) |
| `lib/api.ts` | Camada de dados única: Supabase (produção) ou memória (pré-visualização) |
| `lib/backend.ts` | Cliente Supabase, modo de pré-visualização e link de acompanhamento |
| `lib/modalidades.ts` | Modalidades com ícone e cor próprios |
| `store/` | `authStore`, `favoritosStore`, `demoStore` (pré-visualização) |
| `components/` | UI base, marca (`brand/`), início, agendamento, mapa, segurança |
| `supabase/` | Migration (tabelas, RLS, RPCs, views, storage, realtime) e Edge Functions |

Segurança: o cliente não escreve em `agendamentos`/`pagamentos`; criação, check-in (raio 50 m),
finalização e cancelamento passam por RPC/Edge Function. Comissão 85/15 é coluna gerada no banco.
O link de sessão compartilhada (`/functions/v1/acompanhar?t=...`) usa um token aleatório de 32
caracteres, expira com o treino e só revela o ponto de encontro.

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
- Tipografia: Montserrat ExtraBold (`fonts.marca`), a mesma do nome na logo, nos títulos; Sora no restante.
- Três cores principais (`theme/colors.ts`): **verde** `#3AB46C`, o mesmo da logo, para ação, Sinal Verde e estado ativo; **preto** `#000000` como base; **branco** `#FFFFFF` para texto, preços, selos e contraste.
- Tom de apoio (`accents`): prata `#A3ADA6` (branco atenuado) para estados neutros. Vermelho `#FF4D4F` só para SOS, cancelamento e erro.
- Blocos de destaque em três versões: escuro, verde sólido e branco sólido (`Tile` com `solido`); sobre os sólidos o texto é sempre preto (`sobreSolido`).
- Assinatura: o pino com o anel de chegada e um brilho verde redondo atrás (`Brilho`); avatares em quadrado arredondado, como o ícone.
- Ícones próprios em SVG: `components/ui/Icon.tsx` (sem emojis nem pacotes de ícones). Confirmações e avisos usam a janela do próprio app (`components/ui/Dialogo.tsx`), que também funciona na web.
- Fluxo inspirado em apps de entrega e mobilidade: início em vitrines (Sinal Verde, favoritos, mais bem avaliados), mapa com tempo de chegada e linha do tempo do treino (Reserva → Pix → Check-in → Treino → Feito).
- Agendamento em três passos: **Quando** (dia e horários de manhã, tarde e noite), **Treino** (participantes e local: academia, parque ou casa/condomínio, com endereço digitado ou tirado da localização atual) e **Resumo** antes do Pix.
- Perfil do personal com favoritar (coração) e compartilhar (link `personalprime://personal/<id>`).
