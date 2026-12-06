import { useLocalSearchParams } from 'expo-router';
import { AgendamentoDetalhe } from '@/components/agendamento/AgendamentoDetalhe';

export default function PersonalAgendamento() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AgendamentoDetalhe id={id} />;
}
