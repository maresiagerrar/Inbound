import AppHeader from '@/components/app-header';
import FileUpload from '@/components/file-upload';

export default function Home() {
  return (
    <main>
      <AppHeader
        title="Gerenciador de Recebimentos"
      />
      <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 md:p-10">
        <FileUpload />
      </div>
    </main>
  );
}
