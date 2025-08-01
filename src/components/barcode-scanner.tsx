"use client";

import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ArrowLeft, Box, CheckCircle, Hash, Package, Plus, Trash2, Truck, Archive, User, Fingerprint, FileText } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Progress } from './ui/progress';
import { 
    AlertDialog,
    AlertDialogAction,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogHeader,
    AlertDialogTitle,
} from './ui/alert-dialog';
import AppHeader from './app-header';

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

type ScannedBox = {
    id: number;
    barcode: string;
    description: string;
    sku: string;
    timestamp: Date;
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

const UNITS_PER_BOX = 10000;


function SKUProgressCard({ 
    sku, 
    description, 
    inbound, 
    finishedPallets, 
    scannedBoxes 
}: { 
    sku: string, 
    description: string, 
    inbound: InboundData, 
    finishedPallets: FinishedPallet[], 
    scannedBoxes: ScannedBox[] 
}) {
    const nfItem = inbound.receipts.find(r => r.sku === sku);
    const expectedQuantity = nfItem ? parseInt(nfItem.quantity, 10) : 0;
    const totalExpectedBoxes = Math.ceil(expectedQuantity / UNITS_PER_BOX);

    const receivedInPallets = finishedPallets.reduce((total, pallet) => {
        const skuData = pallet.skuSummary[sku];
        return total + (skuData ? skuData.count : 0);
    }, 0);
    const receivedInCurrentBox = scannedBoxes.filter(b => b.sku === sku).length;
    const totalReceivedBoxes = receivedInPallets + receivedInCurrentBox;
    const remainingBoxes = totalExpectedBoxes - totalReceivedBoxes;
    const progressPercentage = totalExpectedBoxes > 0 ? (totalReceivedBoxes / totalExpectedBoxes) * 100 : 0;

    return (
        <Card>
            <CardHeader className="pb-4">
                <CardTitle className="text-base">Progresso do Item</CardTitle>
                <CardDescription className="truncate">{sku} - {description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <Progress value={progressPercentage} className="h-4" />
                <div className="grid grid-cols-3 gap-2 text-center text-sm">
                    <div>
                        <p className="font-bold text-lg text-green-600">{totalReceivedBoxes}</p>
                        <p className="text-muted-foreground">Recebidas</p>
                    </div>
                    <div>
                        <p className="font-bold text-lg text-destructive">{remainingBoxes > 0 ? remainingBoxes : 0}</p>
                        <p className="text-muted-foreground">Restantes</p>
                    </div>
                    <div>
                        <p className="font-bold text-lg">{totalExpectedBoxes}</p>
                        <p className="text-muted-foreground">Total</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

export default function BarcodeScanner() {
    const [scannedBoxes, setScannedBoxes] = useState<ScannedBox[]>([]);
    const [manualBarcode, setManualBarcode] = useState<string>('');
    const [inbound, setInbound] = useState<InboundData | null>(null);
    const [checkerName, setCheckerName] = useState<string>('');
    const [checkerRe, setCheckerRe] = useState<string>('');
    const [lpn, setLpn] = useState<string>('');
    const [foundProduct, setFoundProduct] = useState<{description: string, sku: string} | null>(null);
    const [finishedPallets, setFinishedPallets] = useState<FinishedPallet[]>([]);
    const [initialPalletCount, setInitialPalletCount] = useState(0);
    const [palletStartTime, setPalletStartTime] = useState<Date | null>(null);
    const [skuMismatchError, setSkuMismatchError] = useState<string | null>(null);
    const [quantityExceededError, setQuantityExceededError] = useState<string | null>(null);
    const [palletFullError, setPalletFullError] = useState<boolean>(false);
    const [lpnDuplicateError, setLpnDuplicateError] = useState<string | null>(null);
    const { toast } = useToast();
    const searchParams = useSearchParams();
    const accessKey = searchParams.get('accessKey');
    const checkerNameInputRef = useRef<HTMLInputElement>(null);
    const checkerReInputRef = useRef<HTMLInputElement>(null);
    const lpnInputRef = useRef<HTMLInputElement>(null);
    const manualBarcodeInputRef = useRef<HTMLInputElement>(null);
    const isBlindReceipt = !accessKey;


    useEffect(() => {
        if (accessKey) {
            const savedInbounds: InboundData[] = JSON.parse(localStorage.getItem("inbounds") || "[]");
            const currentInbound = savedInbounds.find(ib => ib.accessKey === accessKey);
            if (currentInbound) {
                setInbound(currentInbound);
                if (currentInbound.status === "Pendente") {
                    const updatedInbounds = savedInbounds.map(ib => 
                        ib.accessKey === accessKey ? { ...ib, status: "Recebendo" } : ib
                    );
                    localStorage.setItem("inbounds", JSON.stringify(updatedInbounds));
                    setInbound(prev => prev ? {...prev, status: "Recebendo"} : null);
                }
            }
            const savedReceptions = JSON.parse(localStorage.getItem("receptions") || "{}");
            const currentReception = savedReceptions[accessKey] || [];
            setFinishedPallets(currentReception);
            setInitialPalletCount(currentReception.length);
        }
        checkerNameInputRef.current?.focus();
    }, [accessKey]);

    useEffect(() => {
        const barcodeValue = manualBarcode.trim();
        if (!barcodeValue) {
            setFoundProduct(null);
            return;
        }

        if (isBlindReceipt) {
            if (barcodeValue.startsWith("240")) {
                 setFoundProduct({
                    sku: barcodeValue.substring(3),
                    description: "Produto Avulso"
                });
            } else {
                 setFoundProduct(null);
            }
        } else if (inbound?.receipts) {
            if (barcodeValue.startsWith("240")) {
                const skuToSearch = barcodeValue.substring(3);
                const found = inbound.receipts.find(r => r.sku === skuToSearch);
                if (found) {
                    setFoundProduct({description: found.description, sku: found.sku});
                } else {
                    setFoundProduct(null);
                }
            } else {
              setFoundProduct(null);
            }
        } else {
            setFoundProduct(null);
        }
    }, [manualBarcode, inbound, isBlindReceipt]);

    
    const totalQuantity = scannedBoxes.length * UNITS_PER_BOX;
    const hasNewPallets = finishedPallets.length > initialPalletCount;

    const handleManualAdd = () => {
        if (!manualBarcode.trim() || !foundProduct) {
            toast({
                variant: 'destructive',
                title: 'Produto não encontrado',
                description: 'O código de barras inserido é inválido ou não foi encontrado.',
            });
            return;
        }

        if (scannedBoxes.length >= 40) {
            setPalletFullError(true);
            return;
        }
        
        if (scannedBoxes.length > 0 && scannedBoxes[0].sku !== foundProduct.sku) {
            setSkuMismatchError(scannedBoxes[0].sku);
            return;
        }

        if (inbound) {
            const nfItem = inbound.receipts.find(r => r.sku === foundProduct.sku);
            const expectedQuantity = nfItem ? parseInt(nfItem.quantity, 10) : 0;

            const receivedInPallets = finishedPallets.reduce((total, pallet) => {
                const skuData = pallet.skuSummary[foundProduct.sku];
                return total + (skuData ? skuData.count : 0);
            }, 0);
            
            const receivedInCurrentBox = scannedBoxes.filter(b => b.sku === foundProduct.sku).length;
            const totalReceivedBoxes = receivedInPallets + receivedInCurrentBox;
            
            if ((totalReceivedBoxes + 1) * UNITS_PER_BOX > expectedQuantity) {
                setQuantityExceededError(`O recebimento para o SKU ${foundProduct.sku} excederá a quantidade da NF (${expectedQuantity.toLocaleString()} un).`);
                return;
            }
        }

        if (scannedBoxes.length === 0) {
            setPalletStartTime(new Date());
        }

        const barcode = manualBarcode.trim();
        const newBox: ScannedBox = { 
            id: Date.now(), 
            barcode, 
            description: foundProduct.description, 
            sku: foundProduct.sku,
            timestamp: new Date() 
        };
        setScannedBoxes(prev => [newBox, ...prev]);
        setManualBarcode('');
        toast({
            title: 'Caixa Adicionada!',
            description: `${foundProduct.description} (Código: ${barcode})`,
        });
        manualBarcodeInputRef.current?.focus();
    }

    const handleDeleteBox = (boxId: number) => {
        setScannedBoxes(prev => prev.filter(box => box.id !== boxId));
        toast({
            variant: 'destructive',
            title: 'Caixa Removida',
            description: 'A caixa foi removida do palete atual.',
        });
    };

    const handleFinishPallet = () => {
        if (scannedBoxes.length === 0 || !palletStartTime) return;

        const trimmedLpn = lpn.trim();
        if (!trimmedLpn) {
             toast({
                variant: 'destructive',
                title: 'LPN Obrigatório',
                description: 'Por favor, insira um LPN antes de finalizar o pallet.',
            });
            return;
        }

        const isDuplicate = finishedPallets.some(p => p.lpn.toLowerCase() === trimmedLpn.toLowerCase());
        if (isDuplicate) {
            setLpnDuplicateError(trimmedLpn);
            return;
        }
        
        const skuSummary = scannedBoxes.reduce((acc, box) => {
            if (!acc[box.sku]) {
                acc[box.sku] = { count: 0, description: box.description };
            }
            acc[box.sku].count += 1;
            return acc;
        }, {} as SkuSummary);

        const newFinishedPallet: FinishedPallet = {
            lpn: trimmedLpn,
            startTime: palletStartTime,
            endTime: new Date(),
            boxCount: scannedBoxes.length,
            skuSummary,
        };

        const updatedPallets = [newFinishedPallet, ...finishedPallets];
        setFinishedPallets(updatedPallets);

        if (accessKey) {
            const savedReceptions = JSON.parse(localStorage.getItem("receptions") || "{}");
            savedReceptions[accessKey] = updatedPallets;
            localStorage.setItem("receptions", JSON.stringify(savedReceptions));
        }

        toast({
            title: 'Pallet Finalizado!',
            description: `O pallet com LPN ${trimmedLpn} foi concluído.`,
        });

        setScannedBoxes([]);
        setManualBarcode('');
        setFoundProduct(null);
        setLpn('');
        setPalletStartTime(null);
        lpnInputRef.current?.focus();
    }


    const handleFinishReceiving = () => {
        if(inbound && accessKey) {
            const savedInbounds: InboundData[] = JSON.parse(localStorage.getItem("inbounds") || "[]");
            const updatedInbounds = savedInbounds.map(ib => 
                ib.accessKey === accessKey ? { ...ib, status: "Recebido" } : ib
            );
            localStorage.setItem("inbounds", JSON.stringify(updatedInbounds));
            setInbound(prev => prev ? {...prev, status: "Recebido"} : null);
            toast({
                title: 'Recebimento Finalizado',
                description: `O recebimento da NF ${inbound?.nfNumber} foi concluído.`,
            });
        }
    }

    const handleCheckerNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            checkerReInputRef.current?.focus();
        }
    };
    
    const handleCheckerReKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            lpnInputRef.current?.focus();
        }
    };
    
    const handleLpnKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            manualBarcodeInputRef.current?.focus();
        }
    };

    if (accessKey && !inbound) {
        return (
            <div className="w-full max-w-4xl mx-auto p-4 sm:p-6 md:p-10 text-center">
                <Alert variant="destructive">
                    <AlertTitle>Nota Fiscal não encontrada</AlertTitle>
                    <AlertDescription>
                        A chave de acesso fornecida não corresponde a nenhum recebimento salvo.
                    </AlertDescription>
                </Alert>
                <Button asChild variant="outline" className="mt-4">
                    <Link href="/dashboard">
                        <ArrowLeft className="mr-2" />
                        Voltar para o Dashboard
                    </Link>
                </Button>
            </div>
        )
    }

    const canStartReceiving = checkerName.trim() !== '' && checkerRe.trim() !== '';

    return (
        <div>
            <AppHeader 
                title={isBlindReceipt ? "Recebimento Avulso" : "Recebimento Inbound"}
                backUrl="/dashboard"
            />
            <div className="w-full max-w-4xl mx-auto space-y-6 p-4 sm:p-6 md:p-10">
             <AlertDialog open={!!skuMismatchError} onOpenChange={(open) => !open && setSkuMismatchError(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-destructive">Divergência de SKU</AlertDialogTitle>
                        <AlertDialogDescription>
                           Este pallet só pode conter caixas do SKU <span className="font-bold">{skuMismatchError}</span>. Por favor, inicie um novo pallet para SKUs diferentes.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogAction onClick={() => setSkuMismatchError(null)}>
                        Entendi
                    </AlertDialogAction>
                </AlertDialogContent>
            </AlertDialog>
            <AlertDialog open={!!quantityExceededError} onOpenChange={(open) => !open && setQuantityExceededError(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-destructive">Quantidade Excedida</AlertDialogTitle>
                        <AlertDialogDescription>
                           {quantityExceededError}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogAction onClick={() => setQuantityExceededError(null)}>
                        Entendi
                    </AlertDialogAction>
                </AlertDialogContent>
            </AlertDialog>
            <AlertDialog open={palletFullError} onOpenChange={(open) => !open && setPalletFullError(false)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-destructive">Pallet Cheio</AlertDialogTitle>
                        <AlertDialogDescription>
                            Este pallet atingiu o limite de 40 caixas. Por favor, finalize este pallet para começar um novo.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogAction onClick={() => setPalletFullError(false)}>
                        Entendi
                    </AlertDialogAction>
                </AlertDialogContent>
            </AlertDialog>
             <AlertDialog open={!!lpnDuplicateError} onOpenChange={(open) => !open && setLpnDuplicateError(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-destructive">LPN Duplicado</AlertDialogTitle>
                        <AlertDialogDescription>
                           O LPN <span className="font-bold">{lpnDuplicateError}</span> já foi utilizado em um pallet finalizado. Por favor, utilize um LPN diferente.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogAction onClick={() => setLpnDuplicateError(null)}>
                        Entendi
                    </AlertDialogAction>
                </AlertDialogContent>
            </AlertDialog>

                {inbound && (
                    <Card className="bg-secondary/50">
                       <CardHeader className="flex flex-row items-center gap-4 space-y-0 pb-4">
                            <FileText className="h-6 w-6 text-muted-foreground" />
                            <CardTitle className="text-base font-medium">Detalhes da Nota Fiscal</CardTitle>
                        </CardHeader>
                        <CardContent className="grid sm:grid-cols-2 gap-x-6 gap-y-3 text-sm pl-8">
                             <div className="flex items-center gap-3">
                                <Hash className="text-muted-foreground h-4 w-4 shrink-0" />
                                <div className="flex flex-col">
                                    <span className="text-xs text-muted-foreground">Número da NF</span>
                                    <span className="font-semibold">{inbound.nfNumber}</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <Truck className="text-muted-foreground h-4 w-4 shrink-0" />
                                <div className="flex flex-col">
                                    <span className="text-xs text-muted-foreground">Placa do Veículo</span>
                                    <span className="font-semibold">{inbound.vehiclePlate || 'N/A'}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}


                 <Card>
                     <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <User className="h-5 w-5" />
                            Identificação do Conferente
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="grid sm:grid-cols-2 gap-4">
                         <div className="space-y-2">
                            <Label htmlFor="checker-name" className="flex items-center gap-2">
                                <User className="h-4 w-4" />
                                Nome do Conferente
                            </Label>
                            <Input 
                                ref={checkerNameInputRef}
                                id="checker-name"
                                placeholder="Insira o nome do conferente"
                                value={checkerName}
                                onChange={(e) => setCheckerName(e.target.value)}
                                onKeyDown={handleCheckerNameKeyDown}
                                disabled={inbound?.status === 'Recebido'}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="checker-re" className="flex items-center gap-2">
                                <Fingerprint className="h-4 w-4" />
                                RE
                            </Label>
                            <Input 
                                ref={checkerReInputRef}
                                id="checker-re"
                                placeholder="Insira o RE"
                                value={checkerRe}
                                onChange={(e) => setCheckerRe(e.target.value)}
                                onKeyDown={handleCheckerReKeyDown}
                                disabled={inbound?.status === 'Recebido'}
                            />
                        </div>
                    </CardContent>
                </Card>

                {canStartReceiving && (
                    <>
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Truck className="h-5 w-5" />
                                    INFORMAR LPN
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="max-w-md space-y-2">
                                    <Input 
                                        ref={lpnInputRef}
                                        id="lpn"
                                        placeholder="Insira o LPN"
                                        value={lpn}
                                        onChange={(e) => setLpn(e.target.value)}
                                        onKeyDown={handleLpnKeyDown}
                                        disabled={inbound?.status === 'Recebido'}
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        {lpn && inbound?.status !== 'Recebido' && (
                            <div className="space-y-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Plus />
                                            Recebimento
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-6">
                                    <div className="space-y-4">
                                            <div>
                                                <Label htmlFor="manual-barcode">Código de Barras da Caixa (EAN)</Label>
                                                <div className="flex flex-col sm:flex-row gap-2 mt-1">
                                                    <Input 
                                                        ref={manualBarcodeInputRef}
                                                        id="manual-barcode"
                                                        placeholder="Insira o código de barras da caixa"
                                                        value={manualBarcode}
                                                        onChange={(e) => setManualBarcode(e.target.value)}
                                                        onKeyDown={(e) => e.key === 'Enter' && handleManualAdd()}
                                                    />
                                                    <Button onClick={handleManualAdd} disabled={!foundProduct} className="w-full sm:w-auto">
                                                        <Plus className="mr-2"/>
                                                        Adicionar
                                                    </Button>
                                                </div>
                                            </div>
                                            {foundProduct && inbound && (
                                                <SKUProgressCard 
                                                    sku={foundProduct.sku}
                                                    description={foundProduct.description}
                                                    inbound={inbound}
                                                    finishedPallets={finishedPallets}
                                                    scannedBoxes={scannedBoxes}
                                                />
                                            )}
                                            {!isBlindReceipt && (
                                                <div>
                                                    <Label htmlFor="found-product" className="flex items-center gap-2">
                                                        <Package />
                                                        Produto Encontrado
                                                    </Label>
                                                    <Input 
                                                        id="found-product"
                                                        readOnly 
                                                        value={foundProduct?.description || 'Digite um EAN válido para encontrar o produto.'}
                                                        className={cn(
                                                            "mt-1", 
                                                            !foundProduct && "text-muted-foreground italic"
                                                        )}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    
                                        <Card>
                                            <CardHeader className="flex flex-row items-center justify-between pb-4">
                                                <CardTitle className="text-lg flex items-center gap-2"><Box /> Caixas Adicionadas</CardTitle>
                                                <div className="flex items-center gap-6 text-sm">
                                                    <div className="flex items-baseline gap-2">
                                                        <span className="text-muted-foreground">Caixas:</span>
                                                        <span className="font-bold text-xl text-primary">{scannedBoxes.length}</span>
                                                    </div>
                                                    <div className="flex items-baseline gap-2">
                                                        <span className="text-muted-foreground">Unidades:</span>
                                                        <span className="font-bold text-xl">{totalQuantity.toLocaleString()}</span>
                                                    </div>
                                                </div>
                                            </CardHeader>
                                            <CardContent>
                                                <div className="max-h-64 overflow-y-auto space-y-2 pr-2 border-t pt-4">
                                                {scannedBoxes.length === 0 ? (
                                                    <p className="text-center text-sm text-muted-foreground py-4">Nenhuma caixa adicionada.</p>
                                                ) : (
                                                    scannedBoxes.map((box, index) => (
                                                        <div key={box.id} className="flex items-center justify-between rounded-md bg-secondary/50 p-2 text-sm gap-2">
                                                            <div className="flex items-center gap-3">
                                                            <span className="font-bold text-muted-foreground text-base">{scannedBoxes.length - index}</span>
                                                            <div className="flex flex-col flex-1 truncate">
                                                                <span className="font-mono text-xs text-muted-foreground">{box.sku}</span>
                                                                <span className="truncate font-medium">{box.description}</span>
                                                            </div>
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                            <span className="font-mono text-xs text-muted-foreground truncate">{box.timestamp.toLocaleTimeString()}</span>
                                                            <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => handleDeleteBox(box.id)}>
                                                                <Trash2 className="h-4 w-4 text-destructive/80 transition-colors hover:text-destructive" />
                                                                <span className="sr-only">Remover</span>
                                                            </Button>
                                                            </div>
                                                        </div>
                                                    ))
                                                )}
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </CardContent>
                                    <CardFooter className="flex flex-col sm:flex-row justify-end items-center gap-2 border-t pt-6">
                                        <Button variant="secondary" onClick={handleFinishPallet} disabled={scannedBoxes.length === 0} className="w-full sm:w-auto">
                                            <Archive className="mr-2"/>
                                            Finalizar Pallet
                                        </Button>
                                    </CardFooter>
                                </Card>
                            </div>
                        )}
                    </>
                )}
               
                {finishedPallets.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Archive /> Histórico de Pallets Finalizados ({finishedPallets.length})</CardTitle>
                        </CardHeader>
                        <CardContent className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>LPN</TableHead>
                                        <TableHead>Caixas</TableHead>
                                        <TableHead>SKUs (Caixas)</TableHead>
                                        <TableHead>Início</TableHead>
                                        <TableHead>Fim</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {finishedPallets.map((pallet, index) => (
                                        <TableRow key={index}>
                                            <TableCell className="font-bold">{pallet.lpn}</TableCell>
                                            <TableCell>{pallet.boxCount}</TableCell>
                                            <TableCell>
                                                <div className="flex flex-col gap-2">
                                                {Object.entries(pallet.skuSummary).map(([sku, data]) => (
                                                    <div key={sku} className="text-xs grid grid-cols-1">
                                                        <div>
                                                            <span className="font-mono bg-muted p-1 rounded">{sku}</span>
                                                            <span className="ml-2 font-bold">({data.count} cx)</span>
                                                        </div>
                                                        <div className="text-muted-foreground truncate">{data.description}</div>
                                                    </div>
                                                ))}
                                                </div>
                                            </TableCell>
                                            <TableCell>{new Date(pallet.startTime).toLocaleTimeString()}</TableCell>
                                            <TableCell>{new Date(pallet.endTime).toLocaleTimeString()}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                )}

                {(hasNewPallets || isBlindReceipt) && (
                     <Card>
                        <CardHeader>
                            <CardTitle>Concluir Recebimento</CardTitle>
                        </CardHeader>
                        <CardFooter>
                            <Button onClick={handleFinishReceiving} disabled={inbound?.status === 'Recebido'} className="bg-green-600 hover:bg-green-700 text-white w-full sm:w-auto">
                                <CheckCircle className="mr-2"/>
                                {inbound?.status === 'Recebido' ? 'Concluído' : 'Finalizar Recebimento'}
                            </Button>
                        </CardFooter>
                     </Card>
                )}
            </div>
        </div>
    );
}
