"use client";

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ArrowLeft, Box, Plus, ScanLine, Trash2 } from 'lucide-react';
import Link from 'next/link';

export default function BarcodeScanner() {
    const [scannedBoxes, setScannedBoxes] = useState<{ id: number, barcode: string }[]>([]);
    const [lastScanned, setLastScanned] = useState<string>('');
    const [manualBarcode, setManualBarcode] = useState<string>('');
    const { toast } = useToast();

    const UNITS_PER_BOX = 10000;
    const totalQuantity = scannedBoxes.length * UNITS_PER_BOX;

    const handleManualAdd = () => {
        if (!manualBarcode.trim()) {
            toast({
                variant: 'destructive',
                title: 'Código de Barras Inválido',
                description: 'Por favor, insira um código de barras.',
            });
            return;
        }

        const barcode = manualBarcode.trim();
        setLastScanned(barcode);
        const newBox = { id: Date.now(), barcode };
        setScannedBoxes(prev => [...prev, newBox]);
        setManualBarcode(''); // Clear input after adding
        toast({
            title: 'Caixa Adicionada!',
            description: `Código: ${barcode}`,
        });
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

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <header className="text-left">
                    <h1 className="font-headline text-4xl font-bold tracking-tight text-primary sm:text-5xl">
                        Recebimento Manual
                    </h1>
                    <p className="mt-3 text-lg text-muted-foreground">
                        Adicione o código de barras das caixas recebidas.
                    </p>
                </header>
                 <Button asChild variant="outline">
                    <Link href="/dashboard">
                        <ArrowLeft className="mr-2" />
                        Voltar para o Dashboard
                    </Link>
                </Button>
            </div>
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
                <CardContent className="grid md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                        <Label htmlFor="manual-barcode">Código de Barras</Label>
                        <div className="flex gap-2">
                            <Input 
                                id="manual-barcode"
                                placeholder="Insira o código de barras"
                                value={manualBarcode}
                                onChange={(e) => setManualBarcode(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleManualAdd()}
                            />
                            <Button onClick={handleManualAdd}>
                                <Plus className="mr-2"/>
                                Adicionar
                            </Button>
                        </div>
                         <Alert>
                            <AlertTitle>Recebimento sem Câmera</AlertTitle>
                            <AlertDescription>
                                Esta página está configurada para entrada manual de códigos de barras.
                            </AlertDescription>
                        </Alert>
                    </div>
                    <div className="space-y-4">
                        <Card>
                             <CardHeader className="pb-2">
                                <CardTitle className="text-lg">Resumo do Recebimento</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <Label className="text-muted-foreground">Caixas Adicionadas</Label>
                                    <span className="font-bold text-2xl text-primary">{scannedBoxes.length}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <Label className="text-muted-foreground">Quantidade Total</Label>
                                    <span className="font-bold text-2xl">{totalQuantity.toLocaleString()}</span>
                                </div>
                                <div>
                                    <Label className="text-muted-foreground">Último Código Adicionado</Label>
                                    <Input value={lastScanned} readOnly className="font-mono mt-1" placeholder="Nenhum código adicionado" />
                                </div>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-lg flex items-center gap-2"><Box /> Caixas</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                                {scannedBoxes.length === 0 ? (
                                    <p className="text-center text-sm text-muted-foreground py-4">Nenhuma caixa adicionada.</p>
                                ) : (
                                    scannedBoxes.map((box) => (
                                        <div key={box.id} className="flex items-center justify-between rounded-md bg-secondary/50 p-2 text-sm">
                                            <span className="font-mono truncate">{box.barcode}</span>
                                        </div>
                                    ))
                                )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </CardContent>
                 <CardFooter className="flex justify-end gap-2 border-t pt-6">
                    <Button variant="outline" onClick={handleClear} disabled={scannedBoxes.length === 0}>
                        <Trash2 className="mr-2"/>
                        Limpar
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
