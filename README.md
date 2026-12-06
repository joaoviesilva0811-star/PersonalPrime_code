# Personal Prime 💚

Marketplace mobile (Android + iOS) de personal trainers: busca, agendamento, Pix, check-in por GPS,
SOS, Sinal Verde, chat e avaliação. Expo SDK 58 · React Native · TypeScript · Supabase · Zustand.

## Rodar (modo demo — sem backend)
```bash
npm install
npx expo start        # abra no Expo Go (Android/iOS)
```
Na tela de login toque em **Entrar como Aluno (Demo)** ou **Entrar como Personal (Demo)**.
Todo o fluxo funciona em memória: busca → agendar → Pix (botão "Simular pagamento") → check-in
("Simular que estou no local") → central de segurança/SOS → finalizar → avaliar → chat.
Código OTP no demo: `123456`.

## Conectar ao Supabase
> O projeto `PersonalPrime` (sa-east-1) já está com migration aplicada e as 3 Edge Functions implantadas; o `.env` local aponta para ele.
> Falta no painel: provedor de SMS (Auth → Phone), `MP_ACCESS_TOKEN` (secrets) e ativar "Leaked password protection".

1. Crie/restaure o projeto e aplique `supabase/migrations/20261206000000_init.sql`
   (`supabase db push`).
2. `cp .env.example .env` e preencha `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
3. Auth → Providers: ative e-mail e **Phone (SMS)** (RN01 exige telefone verificado).
4. Edge Functions + segredos do gateway (Mercado Pago):
```bash
supabase secrets set MP_ACCESS_TOKEN=...
supabase functions deploy criar-cobranca cancelar-agendamento
supabase functions deploy webhook-pagamento --no-verify-jwt   # chamado pelo gateway
```
5. Aprovação de CREF (RN02): `update personal_trainers set cref_validado = true where id = '...'`.
6. (Opcional) agende `select expirar_reservas()` com pg_cron a cada minuto.
7. Android em build próprio: configure a chave do Google Maps em `app.json` → `android.config.googleMaps.apiKey`.

## Arquitetura
| Pasta | Conteúdo |
|---|---|
| `app/` | Rotas expo-router: `(auth)`, `(aluno)`, `(personal)`, `chat`, `treino` |
| `lib/rules.ts` | Regras de negócio puras RN01–RN15 (testadas) |
| `lib/api.ts` | Camada de dados única: Supabase **ou** demo em memória |
| `store/` | `authStore`, `demoStore` (Zustand) |
| `components/` | UI base, cartões, agendamento, mapa, segurança |
| `supabase/` | Migration (tabelas, RLS, RPCs, views, storage, realtime) e Edge Functions |

Segurança: o cliente não escreve em `agendamentos`/`pagamentos`; criação, check-in (raio 50 m),
finalização e cancelamento passam por RPC/Edge Function. Comissão 85/15 é coluna gerada no banco.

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
- Paleta: esmeralda `#3ECF6E` sobre preto `#000`, superfícies `#0B0F0D`, bordas `#222B26`.
- Assinatura: feixe de luz diagonal a 45° (da logo) em `GlowBackdrop`, `BrandCover` e nos cards; avatares em quadrado arredondado, como o ícone.
- Ícones próprios em SVG: `components/ui/Icon.tsx` (sem emojis nem pacotes de ícones).
