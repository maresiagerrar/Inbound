"use client";

import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ArrowLeft, Box, CheckCircle, Hash, KeyRound, Package, Plus, Trash2, Truck, Archive } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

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

export default function BarcodeScanner() {
    const [scannedBoxes, setScannedBoxes] = useState<ScannedBox[]>([]);
    const [lastScanned, setLastScanned] = useState<string>('');
    const [manualBarcode, setManualBarcode] = useState<string>('');
    const [inbound, setInbound] = useState<InboundData | null>(null);
    const [lpn, setLpn] = useState<string>('');
    const [foundProduct, setFoundProduct] = useState<{description: string, sku: string} | null>(null);
    const { toast } = useToast();
    const searchParams = useSearchParams();
    const accessKey = searchParams.get('accessKey');
    const lpnInputRef = useRef<HTMLInputElement>(null);
    const manualBarcodeInputRef = useRef<HTMLInputElement>(null);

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
                lpnInputRef.current?.focus();
            }
        }
    }, [accessKey]);

    useEffect(() => {
      if (manualBarcode.trim() && inbound?.receipts) {
          const barcodeValue = manualBarcode.trim();
          if (barcodeValue.startsWith("240")) {
              const skuToSearch = barcodeValue.substring(3);
              const foundProduct = inbound.receipts.find(r => r.sku === skuToSearch);
              if (foundProduct) {
                  setFoundProduct({description: foundProduct.description, sku: foundProduct.sku});
              } else {
                  setFoundProduct(null);
              }
          } else {
            setFoundProduct(null);
          }
      } else {
          setFoundProduct(null);
      }
    }, [manualBarcode, inbound]);

    const UNITS_PER_BOX = 10000;
    const totalQuantity = scannedBoxes.length * UNITS_PER_BOX;

    const handleManualAdd = () => {
        if (!manualBarcode.trim() || !foundProduct) {
            toast({
                variant: 'destructive',
                title: 'Produto não encontrado',
                description: 'O código de barras inserido não corresponde a nenhum produto na NF.',
            });
            return;
        }

        const barcode = manualBarcode.trim();
        setLastScanned(barcode);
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

    const handleClear = () => {
        setScannedBoxes([]);
        setLastScanned('');
        setManualBarcode('');
        toast({
            title: 'Limpo',
            description: 'A lista de caixas foi limpa.',
        });
    }

    const handleFinishPallet = () => {
        toast({
            title: 'Pallet Finalizado!',
            description: `O pallet com LPN ${lpn} foi concluído.`,
        });
        setScannedBoxes([]);
        setLastScanned('');
        setManualBarcode('');
        setFoundProduct(null);
        setLpn('');
        lpnInputRef.current?.focus();
    }


    const handleFinishReceiving = () => {
        if(accessKey) {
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
    
    const handleLpnKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            manualBarcodeInputRef.current?.focus();
        }
    };

    if (!accessKey || !inbound) {
        return (
             <div className="text-center py-10">
                <Alert variant="destructive">
                    <AlertTitle>Nenhuma NF Selecionada</AlertTitle>
                    <AlertDescription>
                        Por favor, volte ao dashboard e selecione uma NF para iniciar o recebimento.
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

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <header className="text-left">
                    <h1 className="font-headline text-3xl sm:text-4xl font-bold tracking-tight text-primary md:text-5xl">
                        Recebimento Manual
                    </h1>
                    <p className="mt-2 text-base sm:text-lg text-muted-foreground">
                        Adicione as caixas para a NF: <span className="font-bold">{inbound.nfNumber}</span>
                    </p>
                </header>
                 <Button asChild variant="outline">
                    <Link href="/dashboard">
                        <ArrowLeft className="mr-2" />
                        Voltar
                    </Link>
                </Button>
            </div>

            <Card className="bg-secondary/30">
                <CardHeader className="pb-4">
                    <CardTitle className="text-lg">Detalhes da Nota Fiscal</CardTitle>
                </CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <div className="flex items-center gap-2">
                        <Hash className="text-muted-foreground h-4 w-4" />
                        <strong>NF:</strong><span>{inbound.nfNumber}</span>
                    </div>
                     <div className="flex items-center gap-2 truncate">
                        <KeyRound className="text-muted-foreground h-4 w-4" />
                        <strong>Chave:</strong><span className="font-mono text-xs truncate">{inbound.accessKey}</span>
                    </div>
                </CardContent>
            </Card>

            <Card>
                 <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Truck className="h-5 w-5" />
                        Informar LPN (Placa)
                    </CardTitle>
                    <CardDescription>
                        Informe o LPN do veículo ou pallet antes de adicionar as caixas.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                     <div className="max-w-md space-y-2">
                        <Label htmlFor="lpn">LPN do Veículo/Pallet</Label>
                        <Input 
                            ref={lpnInputRef}
                            id="lpn"
                            placeholder="Insira o LPN"
                            value={lpn}
                            onChange={(e) => setLpn(e.target.value)}
                            onKeyDown={handleLpnKeyDown}
                            disabled={inbound.status === 'Recebido'}
                        />
                    </div>
                </CardContent>
            </Card>

            <fieldset disabled={!lpn || inbound.status === 'Recebido'} className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Plus />
                            Adicionar Caixa
                        </CardTitle>
                        <CardDescription>
                            Insira o código de barras e clique em adicionar. Cada caixa representa {UNITS_PER_BOX.toLocaleString()} unidades.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid lg:grid-cols-2 gap-8">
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
                            <Alert>
                                <AlertTitle>Entrada Manual</AlertTitle>
                                <AlertDescription>
                                    Esta página está configurada para entrada manual de códigos de barras.
                                </AlertDescription>
                            </Alert>
                        </div>
                        <div className="space-y-4">
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-lg">Resumo</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4 pt-4">
                                    <div className="flex items-center justify-between">
                                        <Label className="text-muted-foreground">Caixas</Label>
                                        <span className="font-bold text-2xl text-primary">{scannedBoxes.length}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <Label className="text-muted-foreground">Unidades</Label>
                                        <span className="font-bold text-2xl">{totalQuantity.toLocaleString()}</span>
                                    </div>
                                    <div>
                                        <Label className="text-muted-foreground">Último EAN</Label>
                                        <Input value={lastScanned} readOnly className="font-mono mt-1 text-xs" placeholder="Nenhum código adicionado" />
                                    </div>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-lg flex items-center gap-2"><Box /> Caixas Adicionadas</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                                    {scannedBoxes.length === 0 ? (
                                        <p className="text-center text-sm text-muted-foreground py-4">Nenhuma caixa adicionada.</p>
                                    ) : (
                                        scannedBoxes.map((box) => (
                                            <div key={box.id} className="flex items-center justify-between rounded-md bg-secondary/50 p-2 text-sm">
                                                <div className="flex flex-col flex-1 truncate">
                                                  <span className="font-mono text-xs text-muted-foreground">{box.sku}</span>
                                                  <span className="truncate">{box.description}</span>
                                                </div>
                                                <span className="font-mono text-xs text-muted-foreground truncate ml-2">{box.timestamp.toLocaleTimeString()}</span>
                                            </div>
                                        ))
                                    )}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </CardContent>
                    <CardFooter className="flex flex-col sm:flex-row justify-between items-center gap-2 border-t pt-6">
                         <div className="flex flex-col sm:flex-row gap-2 w-full">
                            <Button variant="outline" onClick={handleClear} disabled={scannedBoxes.length === 0} className="w-full sm:w-auto">
                                <Trash2 className="mr-2"/>
                                Limpar Caixas
                            </Button>
                            <Button variant="secondary" onClick={handleFinishPallet} disabled={scannedBoxes.length === 0} className="w-full sm:w-auto">
                                <Archive className="mr-2"/>
                                Finalizar Pallet
                            </Button>
                         </div>
                        <Button onClick={handleFinishReceiving} disabled={scannedBoxes.length === 0 || inbound.status === 'Recebido'} className="bg-green-600 hover:bg-green-700 text-white w-full sm:w-auto">
                            <CheckCircle className="mr-2"/>
                            {inbound.status === 'Recebido' ? 'Concluído' : 'Finalizar Recebimento'}
                        </Button>
                    </CardFooter>
                </Card>
            </fieldset>
        </div>
    );
}
