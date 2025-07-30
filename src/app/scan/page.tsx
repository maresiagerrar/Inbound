import BarcodeScanner from '@/components/barcode-scanner';
import { Suspense } from 'react';

export default function ScanPage() {
  return (
    <main className="w-full">
      <Suspense fallback={<div>Loading...</div>}>
        <BarcodeScanner />
      </Suspense>
    </main>
  );
}
