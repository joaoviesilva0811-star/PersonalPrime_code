import React, { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { router } from 'expo-router';

import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Reveal } from '@/components/ui/Motion';
import { BotaoVoltar, InlineAlert, PasswordStrengthMeter, StepIndicator, TagInput, Title } from '@/components/ui/Common';
import { colors, fonts } from '@/theme/colors';
import { useAuth } from '@/store/authStore';
import { useVoltarPasso } from '@/hooks/useVoltarPasso';
import { formatarTelefone, senhaForte, validarCREF, validarEmail, validarTelefoneBR } from '@/lib/rules';
import { ESPECIALIDADES } from '@/lib/modalidades';
import { avisar } from '@/components/ui/Dialogo';

export default function CadastroPersonal() {
  const signUp = useAuth((s) => s.signUp);
  const [passo, setPasso] = useState(0);
  const [f, setF] = useState({ nome: '', email: '', senha: '', telefone: '', cref: '', preco: '', bio: '', ne: '', te: '' });
  const [tags, setTags] = useState<string[]>([]);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const up = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const voltar = useCallback(() => { setErro(''); setPasso((p) => Math.max(0, p - 1)); }, []);
  useVoltarPasso(passo, voltar);

  const avancar = () => {
    setErro('');
    if (passo === 0) {
      if (f.nome.trim().split(' ').length < 2) return setErro('Informe nome e sobrenome.');
      if (!validarEmail(f.email)) return setErro('E-mail inválido.');
      if (!senhaForte(f.senha).ok) return setErro('A senha precisa de 8+ caracteres, maiúscula, número e símbolo.');
      if (!validarTelefoneBR(f.telefone)) return setErro('Telefone inválido.');
    }
    if (passo === 1) {
      if (!validarCREF(f.cref)) return setErro('CREF inválido. Formato: 012345-G/SP');
      if (tags.length === 0) return setErro('Adicione ao menos uma especialidade.');
      const p = Number(f.preco.replace(',', '.'));
      if (!p || p < 30 || p > 1000) return setErro('Informe o preço/hora entre R$ 30 e R$ 1.000.');
      if (f.bio.trim().length < 30) return setErro('Conte um pouco mais na bio (mín. 30 caracteres).');
    }
    setPasso((p) => p + 1);
  };

  const enviar = async () => {
    setErro('');
    if (!f.ne.trim() || !validarTelefoneBR(f.te)) return setErro('Contato de emergência é obrigatório para personals.');
    setBusy(true);
    try {
      const logado = await signUp({ role: 'personal', nome: f.nome.trim(), email: f.email, senha: f.senha, telefone: f.telefone, cref: f.cref.toUpperCase(), especialidades: tags, preco_hora: Number(f.preco.replace(',', '.')), bio: f.bio.trim(), nome_emergencia: f.ne, telefone_emergencia: f.te });
      if (!logado) { setErro(''); avisar('Confirme seu e-mail', 'Enviamos um link de confirmação. Depois de confirmar, entre com sua senha para verificar o telefone.', 'mail'); return router.replace('/(auth)/login'); }
      router.replace('/contrato');
    } catch (e: any) {
      setErro(e.message);
      if (/e-mail|senha/i.test(e.message)) setPasso(0); // o que precisa mudar está na primeira etapa
    } finally { setBusy(false); }
  };

  return (
    <Screen>
      <BotaoVoltar onPress={() => (passo ? voltar() : router.back())} style={{ marginBottom: 16 }} />
      <StepIndicator total={3} atual={passo} labels={['Seus dados', 'Perfil profissional', 'Segurança']} />
      <Reveal key={passo}>
      {passo === 0 && <Title objeto="apito" sub="Em três etapas o seu perfil está pronto para receber alunos.">Venha dar aulas com a gente</Title>}
      {passo === 1 && <Title objeto="selo" sub="Só aparece para os alunos quem tem o CREF conferido pela nossa equipe.">O seu perfil profissional</Title>}
      {passo === 2 && <Title objeto="sino" sub="No SOS, o app abre um SMS para esta pessoa, já com a sua localização.">O seu contato de emergência</Title>}
      {!!erro && <InlineAlert>{erro}</InlineAlert>}

      {passo === 0 && (<>
        <Input label="Nome completo" icon="user" value={f.nome} onChangeText={up('nome')} autoCapitalize="words" autoComplete="name" textContentType="name" />
        <Input label="E-mail" icon="mail" value={f.email} onChangeText={up('email')} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" placeholder="voce@email.com" />
        <Input label="Senha" icon="lock" value={f.senha} onChangeText={up('senha')} secureTextEntry autoComplete="new-password" textContentType="newPassword" placeholder="Crie uma senha" />
        <PasswordStrengthMeter senha={f.senha} />
        <Input label="Telefone" icon="phone" value={f.telefone} onChangeText={(t) => up('telefone')(formatarTelefone(t))} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" placeholder="(11) 98765-4321" />
      </>)}

      {passo === 1 && (<>
        <Input label="CREF" icon="award" value={f.cref} onChangeText={(t) => up('cref')(t.toUpperCase())} autoCapitalize="characters" placeholder="012345-G/SP" />
        <TagInput tags={tags} onChange={setTags} sugestoes={ESPECIALIDADES} />
        <Input label="Preço por hora (R$)" icon="dollar-sign" value={f.preco} onChangeText={up('preco')} keyboardType="decimal-pad" placeholder="120" />
        <Input label="Bio / apresentação" icon="edit-3" value={f.bio} onChangeText={up('bio')} multiline placeholder="Fale da sua experiência e do seu método…" />
      </>)}

      {passo === 2 && (<>
        <Input label="Nome do contato" icon="heart" value={f.ne} onChangeText={up('ne')} />
        <Input label="Telefone do contato" icon="phone-call" value={f.te} onChangeText={(t) => up('te')(formatarTelefone(t))} keyboardType="phone-pad" />
        <InlineAlert kind="info">Seu CREF será conferido pela nossa equipe. Enquanto isso, seu perfil fica em análise.</InlineAlert>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, marginBottom: 14 }}>Na próxima etapa você lê e aceita o Contrato de Parceria do Personal Trainer antes de acessar o app.</Text>
      </>)}
      </Reveal>

      {passo < 2
        ? <Button key="seguir" title="Continuar" icon="arrow-right" onPress={avancar} />
        : <Button key="criar" title="Criar conta" icon="check" onPress={enviar} loading={busy} />}
    </Screen>
  );
}
