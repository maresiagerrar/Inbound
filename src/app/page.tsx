import InboundReceiptManager from '@/components/inbound-receipt-manager';

export default function Home() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center bg-background p-4 sm:p-6 md:p-10">
      <div className="w-full max-w-7xl">
        <header className="mb-8 text-center">
          <h1 className="font-headline text-4xl font-bold tracking-tight text-primary sm:text-5xl">
            Gerenciador de Recebimentos
          </h1>
          <p className="mt-3 text-lg text-muted-foreground">
            Faça o upload do seu arquivo XML para começar a processar os recebimentos.
          </p>
        </header>
        <InboundReceiptManager />
      </div>
    </main>
  );
}
