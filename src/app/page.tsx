import InboundReceiptManager from '@/components/inbound-receipt-manager';

export default function Home() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center bg-background p-4 sm:p-6 md:p-10">
      <div className="w-full max-w-7xl">
        <header className="mb-8 text-center">
          <h1 className="font-headline text-4xl font-bold tracking-tight text-primary sm:text-5xl">
            Inbound Receipt Manager
          </h1>
          <p className="mt-3 text-lg text-muted-foreground">
            Upload your Excel file to begin processing inbound receipts.
          </p>
        </header>
        <InboundReceiptManager />
      </div>
    </main>
  );
}
