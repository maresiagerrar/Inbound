import Dashboard from '@/components/dashboard';

export default function DashboardPage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center bg-background p-4 sm:p-6 md:p-10">
      <div className="w-full max-w-7xl">
        <Dashboard />
      </div>
    </main>
  );
}
