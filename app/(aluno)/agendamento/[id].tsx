import { useLocalSearchParams } from 'expo-router';
import { AgendamentoDetalhe } from '@/components/agendamento/AgendamentoDetalhe';

export default function AlunoAgendamento() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AgendamentoDetalhe id={id} />;
}
