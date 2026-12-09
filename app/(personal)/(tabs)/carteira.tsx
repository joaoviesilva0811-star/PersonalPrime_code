import React, { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Chip, Empty, InlineAlert, Sheet } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Icon, type IconName } from '@/components/ui/Icon';
import { CountUp, Reveal, Tap } from '@/components/ui/Motion';
import { AccentIcon, Tile } from '@/components/brand/Tile';
import { accents, alpha, colors, fonts, glass, radius, sobreSolido, vidro } from '@/theme/colors';
import { Sheen } from '@/components/ui/Glass';
import { api } from '@/lib/api';
import { brl, dataCurta, hhmm, quando } from '@/lib/format';
import { formatarCPF, validarChavePix, validarCPF, SAQUE_MINIMO } from '@/lib/rules';
import type { Carteira, ChavePixTipo, TipoLancamento } from '@/types';

const LANC: Record<TipoLancamento, { icon: IconName; titulo: string }> = {
  treino: { icon: 'check-circle', titulo: 'Treino liberado' },
  cancelamento: { icon: 'x-circle', titulo: 'Cancelamento tardio do aluno' },
  ausencia_aluno: { icon: 'user-x', titulo: 'Falta do aluno' },
  saque: { icon: 'send', titulo: 'Saque via Pix' },
  saque_devolvido: { icon: 'rotate-ccw', titulo: 'Saque devolvido' },
  ajuste: { icon: 'sliders', titulo: 'Ajuste' },
};

const TIPOS_CHAVE: { id: ChavePixTipo; label: string }[] = [
  { id: 'cpf', label: 'CPF' }, { id: 'email', label: 'E-mail' }, { id: 'telefone', label: 'Celular' }, { id: 'aleatoria', label: 'Aleatória' },
];

export default function CarteiraTela() {
  const [c, setC] = useState<Carteira | null>(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [sheet, setSheet] = useState<'sacar' | 'dados' | null>(null);
  const [aba, setAba] = useState<'extrato' | 'saques'>('extrato');

  const carregar = useCallback(async () => {
    try { setErro(''); setC(await api.carteira()); } catch (e: any) { setErro(e.message); }
  }, []);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.primary} onRefresh={async () => { setRefreshing(true); await carregar(); setRefreshing(false); }} />}>
      <Text style={s.titulo}>Carteira</Text>
      <Text style={s.sub}>O valor de cada treino fica guardado até ele acontecer e cai aqui depois da liberação.</Text>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      {!!aviso && <InlineAlert kind="success">{aviso}</InlineAlert>}
      {!c ? <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} /> : (<>
        <Reveal i={0}>
          <Tile cor="branco" solido style={{ padding: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={s.overS}>DISPONÍVEL PARA SAQUE</Text>
              <View style={s.icPreto}><Icon name="wallet" size={17} color={colors.mint} /></View>
            </View>
            <CountUp value={c.disponivel} format={brl} style={s.saldo} />
            <Text style={s.overS2}>{c.treinos_mes} {c.treinos_mes === 1 ? 'treino' : 'treinos'} e {brl(c.recebido_mes)} recebidos neste mês</Text>
            <Tap onPress={() => (c.recebimento ? setSheet('sacar') : setSheet('dados'))} style={[s.sacar, c.disponivel < SAQUE_MINIMO && { opacity: 0.5 }]} disabled={c.disponivel < SAQUE_MINIMO && !!c.recebimento} accessibilityRole="button" accessibilityLabel="Sacar via Pix">
              <Icon name="send" size={17} color={colors.mint} />
              <Text style={s.sacarT}>{c.recebimento ? 'Sacar via Pix' : 'Cadastrar chave Pix para sacar'}</Text>
            </Tap>
          </Tile>
        </Reveal>

        <Reveal i={1}>
          <View style={s.trio}>
            <Bloco icon="shield" cor="verde" titulo="Em garantia" valor={c.em_garantia} sub="treinos que ainda vão acontecer" />
            <Bloco icon="clock" cor="branco" titulo="A liberar" valor={c.a_liberar} sub={c.proxima_liberacao ? `próxima ${quando(c.proxima_liberacao)}` : `em até ${c.liberacao_horas} h após o treino`} />
          </View>
          {c.em_analise > 0 && (
            <View style={[s.trio, { marginTop: 10 }]}>
              <Bloco icon="alert-triangle" cor="perigo" titulo="Em análise" valor={c.em_analise} sub="com contestação aberta do aluno" />
            </View>
          )}
          <View style={s.regra}>
            <Icon name="info" size={14} color={colors.textSecondary} style={{ marginTop: 1 }} />
            <Text style={s.regraT}>
              Você recebe 85% de cada treino. A liberação acontece quando o aluno confirma ou {c.liberacao_horas > 24 ? '48 h depois do fim nos seus 5 primeiros treinos (depois, 24 h)' : '24 h depois do fim'}. Saque mínimo de {brl(SAQUE_MINIMO)}.
            </Text>
          </View>
        </Reveal>

        {c.a_receber.length > 0 && (
          <Reveal i={2}>
            <Text style={s.secao}>A receber</Text>
            <View style={s.lista}>
              <Sheen radius={radius.lg - 1} />
              {c.a_receber.map((r, i) => (
                <Tap key={r.agendamento_id} onPress={() => router.push(`/(personal)/agendamento/${r.agendamento_id}`)} scaleTo={0.99} style={[s.item, i > 0 && s.itemB]}>
                  <AccentIcon name={r.em_analise ? 'alert-triangle' : r.status === 'concluido' || r.status === 'nao_compareceu' ? 'clock' : 'calendar'} cor={r.em_analise ? 'perigo' : r.status === 'concluido' || r.status === 'nao_compareceu' ? 'branco' : 'verde'} size={36} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={s.itemT} numberOfLines={1}>{r.aluno_nome}</Text>
                    <Text style={s.itemS}>{r.em_analise ? 'Em análise' : r.liberar_em ? `Libera ${quando(r.liberar_em)}` : `Treino ${dataCurta(r.inicio)} às ${hhmm(r.inicio)}`}</Text>
                  </View>
                  <Text style={s.itemV}>{brl(r.valor)}</Text>
                </Tap>
              ))}
            </View>
          </Reveal>
        )}

        <Reveal i={3}>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 24, marginBottom: 12 }}>
            <Chip label="Extrato" active={aba === 'extrato'} onPress={() => setAba('extrato')} />
            <Chip label={`Saques${c.saques.length ? ` (${c.saques.length})` : ''}`} active={aba === 'saques'} onPress={() => setAba('saques')} />
          </View>
          {aba === 'extrato' ? (
            c.lancamentos.length === 0 ? <Empty icon="file-text" title="Nenhuma movimentação ainda" text="Quando um treino for liberado, ele aparece aqui." /> : (
              <View style={s.lista}>
                <Sheen radius={radius.lg - 1} />
                {c.lancamentos.map((l, i) => {
                  const info = LANC[l.tipo] ?? LANC.ajuste;
                  const entrada = l.valor >= 0;
                  return (
                    <View key={l.id} style={[s.item, i > 0 && s.itemB]}>
                      <View style={[s.lancIc, { backgroundColor: alpha(entrada ? accents.verde : accents.branco, 0.08), borderColor: alpha(entrada ? accents.verde : accents.branco, 0.2) }]}><Icon name={info.icon} size={16} color={entrada ? colors.mint : accents.branco} /></View>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={s.itemT} numberOfLines={1}>{l.descricao || info.titulo}</Text>
                        <Text style={s.itemS}>{dataCurta(l.criado_em)} · {hhmm(l.criado_em)}{l.bruto != null && l.taxa != null ? ` · ${brl(l.bruto)} − taxa ${brl(l.taxa)}` : ''}</Text>
                      </View>
                      <Text style={[s.itemV, { color: entrada ? accents.verde : colors.textPrimary }]}>{entrada ? '+' : '−'} {brl(Math.abs(l.valor))}</Text>
                    </View>
                  );
                })}
              </View>
            )
          ) : c.saques.length === 0 ? <Empty icon="send" title="Nenhum saque ainda" text={`A partir de ${brl(SAQUE_MINIMO)} disponíveis você já pode sacar.`} /> : (
            <View style={s.lista}>
              <Sheen radius={radius.lg - 1} />
              {c.saques.map((q, i) => {
                const st = q.status === 'pago' ? { t: 'Pago', cor: accents.verde } : q.status === 'recusado' ? { t: 'Devolvido ao saldo', cor: accents.perigo } : { t: 'Em processamento', cor: accents.branco };
                return (
                  <View key={q.id} style={[s.item, i > 0 && s.itemB]}>
                    <View style={[s.lancIc, { backgroundColor: alpha(st.cor, 0.08), borderColor: alpha(st.cor, 0.2) }]}><Icon name="send" size={16} color={st.cor} /></View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={s.itemT}>{brl(q.valor)}</Text>
                      <Text style={s.itemS}>{dataCurta(q.solicitado_em)}{q.chave_pix_mascarada ? ` · ${q.chave_pix_mascarada}` : ''}</Text>
                    </View>
                    <Text style={[s.itemS, { color: st.cor, fontFamily: fonts.semi }]}>{st.t}</Text>
                  </View>
                );
              })}
            </View>
          )}
        </Reveal>

        <Reveal i={4}>
          <Text style={s.secao}>Dados de recebimento</Text>
          <Tap onPress={() => setSheet('dados')} scaleTo={0.99} style={[s.lista, s.item]} accessibilityRole="button" accessibilityLabel="Editar dados de recebimento">
            <AccentIcon name="credit-card" cor={c.recebimento ? 'verde' : 'branco'} size={40} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              {c.recebimento ? (<>
                <Text style={s.itemT}>{c.recebimento.titular}</Text>
                <Text style={s.itemS}>CPF {c.recebimento.cpf} · chave {TIPOS_CHAVE.find((t) => t.id === c.recebimento!.chave_tipo)?.label.toLowerCase()} {c.recebimento.chave}</Text>
              </>) : (<>
                <Text style={s.itemT}>Cadastre sua chave Pix</Text>
                <Text style={s.itemS}>A conta precisa estar no seu CPF.</Text>
              </>)}
            </View>
            <Icon name="edit-3" size={17} color={colors.textSecondary} />
          </Tap>
        </Reveal>

        <SacarSheet visible={sheet === 'sacar'} onClose={() => setSheet(null)} c={c} onOk={async (v) => { setSheet(null); setAviso(`Saque de ${brl(v)} solicitado. O Pix cai na sua chave em até 2 dias úteis.`); await carregar(); }} />
        <DadosSheet visible={sheet === 'dados'} onClose={() => setSheet(null)} onOk={async () => { setSheet(null); setAviso('Dados de recebimento salvos.'); await carregar(); }} />
      </>)}
    </Screen>
  );
}

function Bloco({ icon, cor, titulo, valor, sub }: { icon: IconName; cor: 'verde' | 'branco' | 'perigo'; titulo: string; valor: number; sub: string }) {
  return (
    <Tile cor={cor} style={{ flex: 1, padding: 14 }}>
      <AccentIcon name={icon} cor={cor} size={30} />
      <Text style={s.blocoT}>{titulo}</Text>
      <CountUp value={valor} format={brl} style={s.blocoV} />
      <Text style={s.blocoS}>{sub}</Text>
    </Tile>
  );
}

function SacarSheet({ visible, onClose, c, onOk }: { visible: boolean; onClose: () => void; c: Carteira; onOk: (v: number) => void }) {
  const [txt, setTxt] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const valor = Number(txt.replace(/\./g, '').replace(',', '.')) || 0;
  const sugestoes = [50, 100, 200].filter((v) => v < c.disponivel);
  const sacar = async () => {
    if (valor < SAQUE_MINIMO) return setErro(`O saque mínimo é de ${brl(SAQUE_MINIMO)}.`);
    if (valor > c.disponivel) return setErro('O valor passa do seu saldo disponível.');
    setErro(''); setBusy(true);
    try { await api.solicitarSaque(valor); setTxt(''); onOk(valor); } catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Sacar via Pix">
      <Text style={s.sub}>Disponível: <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi }}>{brl(c.disponivel)}</Text></Text>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Input label="Valor do saque" icon="dollar-sign" value={txt} onChangeText={(t) => setTxt(t.replace(/[^\d,]/g, ''))} keyboardType="decimal-pad" placeholder="0,00" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {sugestoes.map((v) => <Chip key={v} label={brl(v).replace(',00', '')} active={valor === v} onPress={() => setTxt(String(v))} />)}
        <Chip label="Tudo" active={valor === c.disponivel} onPress={() => setTxt(c.disponivel.toFixed(2).replace('.', ','))} />
      </View>
      {c.recebimento && (
        <View style={[s.regra, { marginTop: 0, marginBottom: 16 }]}>
          <Icon name="send" size={14} color={colors.textSecondary} style={{ marginTop: 1 }} />
          <Text style={s.regraT}>Vai para {c.recebimento.titular}, chave {c.recebimento.chave}. Cai em até 2 dias úteis.</Text>
        </View>
      )}
      <Button title={valor ? `Sacar ${brl(valor)}` : 'Sacar'} icon="send" onPress={sacar} loading={busy} />
    </Sheet>
  );
}

function DadosSheet({ visible, onClose, onOk }: { visible: boolean; onClose: () => void; onOk: () => void }) {
  const [titular, setTitular] = useState('');
  const [cpf, setCpf] = useState('');
  const [tipo, setTipo] = useState<ChavePixTipo>('cpf');
  const [chave, setChave] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const salvar = async () => {
    const nome = titular.trim().replace(/\s+/g, ' ');
    if (nome.length < 5 || !nome.includes(' ')) return setErro('Informe o nome completo do titular da conta.');
    if (!validarCPF(cpf)) return setErro('CPF inválido.');
    const k = tipo === 'cpf' ? cpf : chave;
    const e = validarChavePix(tipo, k, cpf);
    if (e) return setErro(e);
    setErro(''); setBusy(true);
    try { await api.salvarRecebimento(nome, cpf.replace(/\D/g, ''), tipo, k.trim()); onOk(); } catch (x: any) { setErro(x.message); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Dados de recebimento">
      <Text style={[s.sub, { marginBottom: 12 }]}>A conta precisa estar no seu CPF. Por segurança, não aceitamos contas de terceiros.</Text>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Input label="Nome completo do titular" icon="user" value={titular} onChangeText={setTitular} autoComplete="name" />
      <Input label="CPF" icon="file-text" value={cpf} onChangeText={(t) => setCpf(formatarCPF(t))} keyboardType="number-pad" placeholder="000.000.000-00" />
      <Text style={s.rotulo}>Tipo de chave Pix</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {TIPOS_CHAVE.map((t) => <Chip key={t.id} label={t.label} active={tipo === t.id} onPress={() => setTipo(t.id)} />)}
      </View>
      {tipo !== 'cpf' && (
        <Input label="Chave Pix" icon="tag" value={chave} onChangeText={setChave} autoCapitalize="none"
          keyboardType={tipo === 'email' ? 'email-address' : tipo === 'telefone' ? 'phone-pad' : 'default'}
          placeholder={tipo === 'email' ? 'voce@exemplo.com' : tipo === 'telefone' ? '(11) 98888-7777' : '00000000-0000-0000-0000-000000000000'} />
      )}
      <Button title="Salvar" icon="check" onPress={salvar} loading={busy} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  titulo: { color: colors.textPrimary, fontFamily: fonts.display, fontSize: 28, letterSpacing: -0.9 },
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20, marginTop: 4, marginBottom: 16 },
  overS: { color: sobreSolido.suave, fontFamily: fonts.semi, fontSize: 11, letterSpacing: 1.8 },
  overS2: { color: sobreSolido.suave, fontFamily: fonts.regular, fontSize: 12, marginTop: 2 },
  icPreto: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: sobreSolido.forte },
  saldo: { color: sobreSolido.forte, fontFamily: fonts.display, fontSize: 40, letterSpacing: -1.5, marginTop: 6 },
  sacar: { marginTop: 16, height: 50, borderRadius: radius.md, backgroundColor: sobreSolido.forte, borderWidth: 1, borderColor: 'rgba(4,20,13,0.4)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  sacarT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 },
  trio: { flexDirection: 'row', gap: 10, marginTop: 12 },
  blocoT: { color: colors.textSecondary, fontFamily: fonts.semi, fontSize: 12, marginTop: 10 },
  blocoV: { color: colors.textPrimary, fontFamily: fonts.display, fontSize: 20, letterSpacing: -0.6, marginTop: 2 },
  blocoS: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 11, marginTop: 4, lineHeight: 15 },
  regra: { flexDirection: 'row', gap: 8, marginTop: 14, padding: 12, borderRadius: radius.md, ...vidro },
  regraT: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, flex: 1 },
  secao: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 17, letterSpacing: -0.3, marginTop: 24, marginBottom: 12 },
  lista: { ...vidro, borderRadius: radius.lg, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  itemB: { borderTopWidth: 1, borderTopColor: colors.border },
  itemT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 },
  itemS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 2 },
  itemV: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14, marginLeft: 8 },
  lancIc: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: glass.border },
  rotulo: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12, marginBottom: 8, marginLeft: 4 },
});
