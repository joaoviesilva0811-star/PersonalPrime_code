import React, { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { router } from 'expo-router';

import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Reveal } from '@/components/ui/Motion';
import { BotaoVoltar, InlineAlert, PasswordStrengthMeter, StepIndicator, Title } from '@/components/ui/Common';
import { colors, fonts } from '@/theme/colors';
import { useAuth } from '@/store/authStore';
import { useVoltarPasso } from '@/hooks/useVoltarPasso';
import { formatarTelefone, senhaForte, validarEmail, validarTelefoneBR } from '@/lib/rules';
import { avisar } from '@/components/ui/Dialogo';

function formatarData(t: string) {
  const d = t.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}
export function dataParaISO(br: string): string | null {
  const m = br.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  const idade = (Date.now() - dt.getTime()) / (365.25 * 86_400_000);
  if (idade < 16 || idade > 100) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Cadastro em três telas curtas: quem é, como entra e quem avisar numa emergência. */
export default function CadastroAluno() {
  const signUp = useAuth((s) => s.signUp);
  const [passo, setPasso] = useState(0);
  const [f, setF] = useState({ nome: '', email: '', senha: '', telefone: '', nasc: '', ne: '', te: '' });
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const up = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const voltar = useCallback(() => { setErro(''); setPasso((p) => Math.max(0, p - 1)); }, []);
  useVoltarPasso(passo, voltar);

  /** O que falta corrigir em cada etapa; null quando está tudo certo. */
  const problema = (n: number): string | null => {
    if (n === 0) {
      if (f.nome.trim().split(' ').length < 2) return 'Informe nome e sobrenome.';
      if (!dataParaISO(f.nasc)) return 'Data de nascimento inválida (DD/MM/AAAA).';
    }
    if (n === 1) {
      if (!validarEmail(f.email)) return 'E-mail inválido.';
      if (!validarTelefoneBR(f.telefone)) return 'Telefone inválido. Use DDD + 9 dígitos.';
      if (!senhaForte(f.senha).ok) return 'A senha precisa de 8+ caracteres, maiúscula, número e símbolo.';
    }
    if (n === 2 && f.te && !validarTelefoneBR(f.te)) return 'Telefone do contato de emergência inválido.';
    return null;
  };

  const avancar = () => {
    const p = problema(passo);
    setErro(p ?? '');
    if (!p) setPasso(passo + 1);
  };

  const enviar = async () => {
    for (const n of [0, 1, 2]) {
      const p = problema(n);
      if (p) { setPasso(n); return setErro(p); }
    }
    setErro(''); setBusy(true);
    try {
      const logado = await signUp({ role: 'aluno', nome: f.nome.trim(), email: f.email, senha: f.senha, telefone: f.telefone, data_nascimento: dataParaISO(f.nasc)!, nome_emergencia: f.ne, telefone_emergencia: f.te });
      if (!logado) { setErro(''); avisar('Confirme seu e-mail', 'Enviamos um link de confirmação. Depois de confirmar, entre com sua senha para verificar o telefone.', 'mail'); return router.replace('/(auth)/login'); }
      router.replace('/contrato');
    } catch (e: any) {
      setErro(e.message);
      if (/e-mail|senha/i.test(e.message)) setPasso(1); // o que precisa mudar está na etapa de acesso
    } finally { setBusy(false); }
  };

  return (
    <Screen>
      <BotaoVoltar onPress={() => (passo ? voltar() : router.back())} style={{ marginBottom: 16 }} />
      <StepIndicator total={3} atual={passo} labels={['Sobre você', 'Seu acesso', 'Segurança']} />
      <Reveal key={passo}>
        {passo === 0 && <Title objeto="halter" sub="Leva menos de um minuto.">Vamos nos conhecer</Title>}
        {passo === 1 && <Title objeto="escudo" sub="É com estes dados que você entra e recebe os avisos do treino.">Crie o seu acesso</Title>}
        {passo === 2 && <Title objeto="sino" sub="No SOS, o app abre um SMS para esta pessoa, já com a sua localização.">Um contato de emergência</Title>}
        {!!erro && <InlineAlert>{erro}</InlineAlert>}

        {passo === 0 && (<>
          <Input label="Nome completo" icon="user" value={f.nome} onChangeText={up('nome')} autoCapitalize="words" autoComplete="name" textContentType="name" />
          <Input label="Data de nascimento" icon="calendar" value={f.nasc} onChangeText={(t) => up('nasc')(formatarData(t))} keyboardType="number-pad" placeholder="DD/MM/AAAA" />
        </>)}

        {passo === 1 && (<>
          <Input label="E-mail" icon="mail" value={f.email} onChangeText={up('email')} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" placeholder="voce@email.com" />
          <Input label="Telefone (WhatsApp)" icon="phone" value={f.telefone} onChangeText={(t) => up('telefone')(formatarTelefone(t))} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" placeholder="(11) 98765-4321" />
          <Input label="Senha" icon="lock" value={f.senha} onChangeText={up('senha')} secureTextEntry autoComplete="new-password" textContentType="newPassword" placeholder="Crie uma senha" />
          <PasswordStrengthMeter senha={f.senha} />
        </>)}

        {passo === 2 && (<>
          <Input label="Nome do contato (opcional)" icon="heart" value={f.ne} onChangeText={up('ne')} autoCapitalize="words" />
          <Input label="Telefone do contato (opcional)" icon="phone-call" value={f.te} onChangeText={(t) => up('te')(formatarTelefone(t))} keyboardType="phone-pad" placeholder="(11) 98765-4321" />
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18, marginBottom: 14 }}>Se preferir, cadastre depois no Perfil. Agora falta só ler e aceitar o Contrato de Uso do Aluno.</Text>
        </>)}
      </Reveal>

      {passo < 2
        ? <Button key="seguir" title="Continuar" icon="arrow-right" onPress={avancar} />
        : <Button key="criar" title="Criar conta" icon="check" onPress={enviar} loading={busy} />}
    </Screen>
  );
}
