import Dashboard from '@/components/dashboard';
import AppHeader from '@/components/app-header';

export default function DashboardPage() {
  return (
    <main className="w-full">
      <AppHeader
        title="Dashboard de Recebimentos"
        description="Visualize o status dos seus recebimentos."
      />
      <Dashboard />
    </main>
  );
}
