import BarcodeScanner from '@/components/barcode-scanner';
import { Suspense } from 'react';

export default function ScanPage() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center bg-background p-4 sm:p-6 md:p-10">
      <div className="w-full max-w-4xl">
        <Suspense fallback={<div>Loading...</div>}>
          <BarcodeScanner />
        </Suspense>
      </div>
    </main>
  );
}
