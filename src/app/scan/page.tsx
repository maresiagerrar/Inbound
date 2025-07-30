import BarcodeScanner from '@/components/barcode-scanner';
import AppHeader from '@/components/app-header';
import { Suspense } from 'react';

export default function ScanPage() {
  return (
    <main className="w-full">
      <Suspense fallback={<div>Loading...</div>}>
        <AppHeader 
          title="Recebimento Inbound"
          backUrl="/dashboard"
        />
        <BarcodeScanner />
      </Suspense>
    </main>
  );
}
