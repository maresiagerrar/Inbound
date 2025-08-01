import AppHeader from '@/components/app-header';
import FileUpload from '@/components/file-upload';

export default function NewReceiptPage() {
  return (
    <main>
      <AppHeader
        title="Novo Recebimento"
        description="Faça o upload do seu arquivo XML para começar a processar os recebimentos."
        backUrl="/dashboard"
      />
      <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 md:p-10 space-y-8">
        <FileUpload />
      </div>
    </main>
  );
}
