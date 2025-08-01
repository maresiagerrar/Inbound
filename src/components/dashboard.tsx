"use client";

import { useState, useEffect } from "react";
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { AlertTriangle, ArrowRight, Clock, Inbox, PackageCheck, PlayCircle, PlusCircle, Trash2, Hash, KeyRound, Truck, SlidersHorizontal, Calendar, Package, FileText } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Progress } from "./ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";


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

type SkuSummary = {
    [sku: string]: {
        count: number;
        description: string;
    };
};

type FinishedPallet = {
    lpn: string;
    startTime: Date;
    endTime: Date;
    boxCount: number;
    skuSummary: SkuSummary;
};

type ItemProgress = {
    sku: string;
    description: string;
    expected: number;
    received: number;
    pending: number;
};

const UNITS_PER_BOX = 10000;

export default function Dashboard() {
  const [inbounds, setInbounds] = useState<InboundData[]>([]);
  const [receptionData, setReceptionData] = useState<{[key: string]: FinishedPallet[]}>({});
  const [selectedInbound, setSelectedInbound] = useState<InboundData | null>(null);
  const [itemProgress, setItemProgress] = useState<ItemProgress[]>([]);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const savedInbounds = localStorage.getItem("inbounds");
    if (savedInbounds) {
      setInbounds(JSON.parse(savedInbounds).sort((a: InboundData, b: InboundData) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()));
    }
    const savedReceptions = localStorage.getItem("receptions");
    if (savedReceptions) {
        setReceptionData(JSON.parse(savedReceptions));
    }
  }, []);

  const totalQuantityReceived = inbounds.reduce((total, inbound) => {
    return total + inbound.receipts.reduce((inboundTotal, receipt) => {
      return inboundTotal + parseInt(receipt.quantity, 10);
    }, 0);
  }, 0);

  const pendingInboundsCount = inbounds.filter(inbound => inbound.status === "Pendente").length;

  const lastAllocationTime = inbounds.length > 0 ? new Date(inbounds[0].toLocaleString()).toLocaleString() : "N/A";

  const handleStartReceiving = (accessKey: string) => {
    const inbound = inbounds.find(ib => ib.accessKey === accessKey);
    if (inbound && inbound.status === 'Recebido') {
      const updatedInbounds = inbounds.map(ib => 
        ib.accessKey === accessKey ? { ...ib, status: 'Recebendo' } : ib
      );
      localStorage.setItem("inbounds", JSON.stringify(updatedInbounds));
      setInbounds(updatedInbounds);
    }
    router.push(`/scan?accessKey=${accessKey}`);
  };

  const handleDelete = (accessKey: string) => {
    const updatedInbounds = inbounds.filter(inbound => inbound.accessKey !== accessKey);
    localStorage.setItem("inbounds", JSON.stringify(updatedInbounds));
    setInbounds(updatedInbounds);

    const updatedReceptions = { ...receptionData };
    delete updatedReceptions[accessKey];
    localStorage.setItem("receptions", JSON.stringify(updatedReceptions));
    setReceptionData(updatedReceptions);

    toast({
      title: "Recebimento Excluído",
      description: "O recebimento foi removido com sucesso.",
    });
  }

 const getStatusStyles = (status: InboundData['status']): { badge: "default" | "secondary" | "destructive" | "outline", card: string, text: string, icon?: React.ElementType } => {
    switch (status) {
        case 'Pendente':
            return { badge: 'default', card: 'bg-muted/60 border-slate-300', text: 'text-slate-500', icon: Clock };
        case 'Recebendo':
            return { badge: 'secondary', card: 'bg-amber-50 border-amber-300', text: 'text-amber-600', icon: PlayCircle };
        case 'Recebido':
            return { badge: 'default', card: 'bg-green-50 border-green-300', text: 'text-green-700', icon: PackageCheck };
        default:
            return { badge: 'outline', card: 'bg-card', text: 'text-card-foreground' };
    }
  }

  const getReceptionProgress = (accessKey: string) => {
      const inbound = inbounds.find(ib => ib.accessKey === accessKey);
      if (!inbound) return { received: 0, expected: 0, progress: 0 };
      
      const expected = inbound.receipts.reduce((sum, item) => sum + parseInt(item.quantity, 10), 0);
      const finishedPallets = receptionData[accessKey] || [];
      const received = finishedPallets.reduce((sum, pallet) => {
          return sum + Object.values(pallet.skuSummary).reduce((skuSum, skuData) => skuSum + (skuData.count * UNITS_PER_BOX), 0);
      }, 0);

      const progress = expected > 0 ? (received / expected) * 100 : 0;
      
      return { received, expected, progress };
  };

   const handleShowDetails = (inbound: InboundData) => {
    const finishedPallets = receptionData[inbound.accessKey] || [];

    const receivedQuantities = finishedPallets.reduce((acc, pallet) => {
      Object.entries(pallet.skuSummary).forEach(([sku, skuData]) => {
        if (!acc[sku]) {
          acc[sku] = 0;
        }
        acc[sku] += skuData.count * UNITS_PER_BOX;
      });
      return acc;
    }, {} as { [sku: string]: number });

    const progressDetails: ItemProgress[] = inbound.receipts.map(item => {
      const expected = parseInt(item.quantity, 10);
      const received = receivedQuantities[item.sku] || 0;
      const pending = Math.max(0, expected - received);
      return {
        sku: item.sku,
        description: item.description,
        expected,
        received,
        pending,
      };
    });
    setItemProgress(progressDetails);
    setSelectedInbound(inbound);
  };

  return (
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
            <Package className="h-4 w-4 text-muted-foreground" />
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

      <div className="flex justify-end gap-2">
          <Button asChild style={{ backgroundColor: '#D40511' }}>
            <Link href="/new-receipt">
              <PlusCircle className="mr-2 h-4 w-4" />
              Novo Recebimento
            </Link>
          </Button>
      </div>
      
      <div>
        <div className="mb-4">
            <h2 className="text-2xl font-bold tracking-tight">Histórico de Recebimentos</h2>
            <p className="text-muted-foreground">Lista de todos os recebimentos salvos.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {inbounds.map((inbound, index) => {
                 const statusStyles = getStatusStyles(inbound.status);
                 const StatusIcon = statusStyles.icon || SlidersHorizontal;
                 const { received, expected, progress } = getReceptionProgress(inbound.accessKey);
                 const hasPendingItemsWhenReceived = inbound.status === 'Recebido' && received < expected;
                 const canContinueReceiving = inbound.status !== 'Recebido' || hasPendingItemsWhenReceived;
                return (
                <Card key={index} className={cn("flex flex-col", hasPendingItemsWhenReceived ? "border-destructive bg-red-50" : statusStyles.card)}>
                    <CardHeader className="pb-4">
                        <CardTitle className={cn("flex items-center justify-between text-lg", hasPendingItemsWhenReceived ? "text-destructive" : statusStyles.text)}>
                            <div className="flex items-center gap-2">
                                <StatusIcon className="h-5 w-5"/>
                                <span>NF {inbound.nfNumber}</span>
                            </div>
                           <div className="flex items-center gap-2">
                                {hasPendingItemsWhenReceived && (
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger>
                                                <AlertTriangle className="h-5 w-5 text-destructive" />
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>Este recebimento foi finalizado com itens pendentes.</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                )}
                                <Badge variant={statusStyles.badge} className={cn(
                                    inbound.status === "Pendente" && "bg-slate-500 text-white hover:bg-slate-600",
                                    inbound.status === "Recebendo" && "bg-amber-500 text-white hover:bg-amber-600",
                                    inbound.status === "Recebido" && !hasPendingItemsWhenReceived && 'bg-green-600 hover:bg-green-700 text-white',
                                    hasPendingItemsWhenReceived && "bg-destructive hover:bg-destructive/90"
                                )}>{inbound.status}</Badge>
                            </div>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex-grow space-y-3 text-sm">
                        <div className="space-y-3">
                            <Progress value={progress} className="h-2" />
                            <div className="flex justify-between text-xs text-muted-foreground">
                                <span>{`Recebido: ${received.toLocaleString()}`}</span>
                                <span>{`Total: ${expected.toLocaleString()}`}</span>
                            </div>
                        </div>

                        <div className="flex items-start gap-3 pt-2">
                            <KeyRound className="h-4 w-4 mt-0.5 text-muted-foreground"/>
                            <div>
                                <p className="text-muted-foreground text-xs">Chave de Acesso</p>
                                <p className="font-mono text-xs break-all">{inbound.accessKey}</p>
                            </div>
                        </div>
                         <div className="flex items-center gap-3">
                            <Truck className="h-4 w-4 text-muted-foreground"/>
                            <div>
                                <p className="text-muted-foreground text-xs">Placa do Veículo</p>
                                <p>{inbound.vehiclePlate || 'N/A'}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <Package className="h-4 w-4 text-muted-foreground"/>
                            <div>
                                <p className="text-muted-foreground text-xs">Itens</p>
                                <p>{inbound.receipts.length}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <Calendar className="h-4 w-4 text-muted-foreground"/>
                            <div>
                                <p className="text-muted-foreground text-xs">Data de Salvamento</p>
                                <p>{new Date(inbound.savedAt).toLocaleString()}</p>
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter className="flex items-center justify-end gap-2 border-t pt-4">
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
                         <Button variant="outline" size="sm" onClick={() => handleShowDetails(inbound)}>
                            <FileText className="mr-2 h-4 w-4"/>
                            Detalhes
                        </Button>

                        {canContinueReceiving && (
                           <Button size="sm" onClick={() => handleStartReceiving(inbound.accessKey)}>
                              <PlayCircle className="mr-2 h-4 w-4" />
                              {inbound.status === 'Pendente' ? 'Iniciar' : 'Continuar'}
                          </Button>
                        )}
                  </CardFooter>
                </Card>
            )})}
            {inbounds.length === 0 && (
                <div className="col-span-1 sm:col-span-2 lg:col-span-3">
                    <Card className="flex flex-col items-center justify-center h-64 border-dashed">
                        <CardContent className="text-center text-muted-foreground">
                            <Inbox className="h-12 w-12 mx-auto mb-4" />
                            <h3 className="text-lg font-semibold">Nenhum recebimento</h3>
                            <p className="text-sm">Clique em "Novo Recebimento" para começar.</p>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
      </div>
       <Dialog open={!!selectedInbound} onOpenChange={(isOpen) => !isOpen && setSelectedInbound(null)}>
        {selectedInbound && (
            <DialogContent className="max-w-4xl">
                <DialogHeader>
                <DialogTitle>Detalhes do Recebimento - NF {selectedInbound.nfNumber}</DialogTitle>
                <DialogDescription>
                    Acompanhe o progresso de cada item individualmente.
                </DialogDescription>
                </DialogHeader>
                <div className="max-h-[60vh] overflow-y-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>SKU</TableHead>
                                <TableHead>Descrição</TableHead>
                                <TableHead className="text-right">Esperado</TableHead>
                                <TableHead className="text-right">Recebido</TableHead>
                                <TableHead className="text-right text-destructive">Pendente</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                        {itemProgress.map(item => (
                            <TableRow key={item.sku}>
                                <TableCell className="font-mono">{item.sku}</TableCell>
                                <TableCell className="font-medium">{item.description}</TableCell>
                                <TableCell className="text-right">{item.expected.toLocaleString()}</TableCell>
                                <TableCell className="text-right text-green-600 font-bold">{item.received.toLocaleString()}</TableCell>
                                <TableCell className={cn("text-right font-bold", item.pending > 0 ? "text-destructive" : "text-muted-foreground")}>
                                    {item.pending.toLocaleString()}
                                </TableCell>
                            </TableRow>
                        ))}
                        </TableBody>
                    </Table>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Fechar</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
