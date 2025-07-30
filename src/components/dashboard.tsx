"use client";

import { useState, useEffect } from "react";
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Clock, Inbox, PackageCheck, PlayCircle, Trash2 } from "lucide-react";
import Link from "next/link";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useToast } from "@/hooks/use-toast";


type Receipt = {
  id: number;
  sku: string;
  description: string;
  quantity: string;
};

type InboundData = {
  receipts: Receipt[];
  accessKey: string;
  nfNumber: string;
  vehiclePlate: string;
  savedAt: string;
  status: "Pendente" | "Recebendo" | "Recebido";
};

export default function Dashboard() {
  const [inbounds, setInbounds] = useState<InboundData[]>([]);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const savedInbounds = localStorage.getItem("inbounds");
    if (savedInbounds) {
      setInbounds(JSON.parse(savedInbounds).sort((a: InboundData, b: InboundData) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()));
    }
  }, []);

  const totalQuantityReceived = inbounds.reduce((total, inbound) => {
    return total + inbound.receipts.reduce((inboundTotal, receipt) => {
      return inboundTotal + parseInt(receipt.quantity, 10);
    }, 0);
  }, 0);

  const pendingInboundsCount = inbounds.filter(inbound => inbound.status === "Pendente").length;

  const lastAllocationTime = inbounds.length > 0 ? new Date(inbounds[0].savedAt).toLocaleString() : "N/A";

  const handleStartReceiving = (accessKey: string) => {
    router.push(`/scan?accessKey=${accessKey}`);
  };

  const handleDelete = (accessKey: string) => {
    const updatedInbounds = inbounds.filter(inbound => inbound.accessKey !== accessKey);
    localStorage.setItem("inbounds", JSON.stringify(updatedInbounds));
    setInbounds(updatedInbounds);
    toast({
      title: "Recebimento Excluído",
      description: "O recebimento foi removido com sucesso.",
    });
  }

  const getStatusVariant = (status: InboundData['status']): {variant: "default" | "secondary" | "destructive" | "outline", className?: string} => {
    switch (status) {
        case 'Pendente':
            return { variant: 'default' };
        case 'Recebendo':
            return { variant: 'secondary' };
        case 'Recebido':
            return { variant: 'destructive', className: 'bg-green-600 text-white' };
        default:
            return { variant: 'outline' };
    }
  }

  return (
    <div className="w-full">
       <div
        className="p-6 shadow-md rounded-lg"
        style={{
          background: 'linear-gradient(90deg, #FC0 -0.13%, #FC0 29.87%, #FFDE59 72.87%, #FFF0B2 99.87%)',
        }}
      >
        <div className="w-full max-w-7xl mx-auto flex justify-between items-start flex-wrap gap-4">
          <header className="text-left">
            <h1 className="font-headline text-4xl font-bold tracking-tight text-primary sm:text-5xl">
              Dashboard de Recebimentos
            </h1>
            <p className="mt-3 text-lg text-muted-foreground">
              Visualize o status dos seus recebimentos.
            </p>
          </header>
          <div className="flex gap-2">
            <Button asChild>
              <Link href="/">
                <ArrowLeft className="mr-2" />
                Voltar para o Gerenciador
              </Link>
            </Button>
          </div>
        </div>
      </div>

    <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 md:p-10 space-y-8">
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recebimentos Pendentes</CardTitle>
            <Inbox className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingInboundsCount}</div>
            <p className="text-xs text-muted-foreground">
              Total de recebimentos aguardando processamento.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Quantidade Total em NFs</CardTitle>
            <PackageCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalQuantityReceived.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Soma das unidades de todas as NFs salvas.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Última Alocação</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{lastAllocationTime}</div>
            <p className="text-xs text-muted-foreground">
              Data e hora do último salvamento de NF.
            </p>
          </CardContent>
        </Card>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Recebimentos</CardTitle>
          <CardDescription>Lista de todos os recebimentos salvos.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Número da NF</TableHead>
                <TableHead>Chave de Acesso</TableHead>
                <TableHead>Placa do Veículo</TableHead>
                <TableHead>Itens</TableHead>
                <TableHead>Data de Salvamento</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {inbounds.map((inbound, index) => (
                <TableRow key={index}>
                  <TableCell>{inbound.nfNumber}</TableCell>
                  <TableCell className="font-mono text-xs">{inbound.accessKey}</TableCell>
                  <TableCell>{inbound.vehiclePlate || 'N/A'}</TableCell>
                  <TableCell>{inbound.receipts.length}</TableCell>
                  <TableCell>{new Date(inbound.savedAt).toLocaleString()}</TableCell>
                  <TableCell>
                     <Badge variant={getStatusVariant(inbound.status).variant} className={getStatusVariant(inbound.status).className}>{inbound.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                        {inbound.status !== 'Recebido' && (
                           <Button size="sm" onClick={() => handleStartReceiving(inbound.accessKey)}>
                              <PlayCircle className="mr-2 h-4 w-4" />
                              {inbound.status === 'Pendente' ? 'Iniciar Recebimento' : 'Continuar'}
                          </Button>
                        )}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <Trash2 className="h-4 w-4 text-destructive/80 transition-colors hover:text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta ação não pode ser desfeita. Isso excluirá permanentemente o recebimento
                                da NF <span className="font-bold">{inbound.nfNumber}</span>.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive hover:bg-destructive/90"
                                onClick={() => handleDelete(inbound.accessKey)}
                              >
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {inbounds.length === 0 && (
                <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                        Nenhum recebimento salvo ainda.
                    </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

    </div>
    </div>
  );
}
