import { AppTabs } from '@/components/ui/TabBar';

export default function Tabs() {
  return (
    <AppTabs
      tabs={[
        { name: 'busca', title: 'Buscar', icon: 'search' },
        { name: 'mapa', title: 'Mapa', icon: 'map' },
        { name: 'meus-treinos', title: 'Treinos', icon: 'activity' },
        { name: 'perfil', title: 'Perfil', icon: 'user' },
      ]}
    />
  );
}
