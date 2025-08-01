import AppHeader from '@/components/app-header';
import FileUpload from '@/components/file-upload';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function Home() {
  return (
    <main>
      <AppHeader
        title="Gerenciador de Recebimentos"
      />
      <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 md:p-10 space-y-8">
        <Card className="text-center">
          <CardHeader>
            <CardTitle>Iniciar um Novo Recebimento</CardTitle>
            <CardDescription>
              Você pode começar fazendo o upload de um arquivo XML de uma nota fiscal ou, se preferir, pode iniciar um recebimento avulso sem um documento fiscal.
            </CardDescription>
          </CardHeader>
          <CardContent>
             <Button asChild>
                <Link href="/scan">
                  Ir para Recebimento <ArrowRight className="ml-2" />
                </Link>
             </Button>
          </CardContent>
        </Card>

        <FileUpload />
      </div>
    </main>
  );
}
