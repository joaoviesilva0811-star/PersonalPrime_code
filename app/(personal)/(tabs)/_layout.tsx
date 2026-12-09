import { AppTabs } from '@/components/ui/TabBar';

export default function Tabs() {
  return (
    <AppTabs
      tabs={[
        { name: 'dashboard', title: 'Painel', icon: 'bar-chart-2' },
        { name: 'agenda', title: 'Agenda', icon: 'calendar' },
        { name: 'carteira', title: 'Carteira', icon: 'wallet' },
        { name: 'minha-conta', title: 'Minha conta', icon: 'user' },
      ]}
    />
  );
}
