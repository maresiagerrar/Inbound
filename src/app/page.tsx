import InboundReceiptManager from '@/components/inbound-receipt-manager';

export default function Home() {
  return (
    <main>
      <div
        className="py-3 px-4 shadow-md"
        style={{
          background: 'linear-gradient(90deg, #FC0 -0.13%, #FC0 29.87%, #FFDE59 72.87%, #FFF0B2 99.87%)',
        }}
      >
        <div className="w-full max-w-7xl mx-auto">
          <header className="text-center">
            <h1 className="font-headline text-2xl font-bold tracking-tight text-primary">
              Gerenciador de Recebimentos
            </h1>
            <p className="text-sm text-muted-foreground">
              Faça o upload do seu arquivo XML para começar a processar os recebimentos.
            </p>
          </header>
        </div>
      </div>
      <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 md:p-10">
        <InboundReceiptManager />
      </div>
    </main>
  );
}
