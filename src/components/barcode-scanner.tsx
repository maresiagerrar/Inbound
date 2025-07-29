"use client";

import { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ArrowLeft, Box, Plus, ScanLine, Trash2 } from 'lucide-react';
import Link from 'next/link';

// Mock barcode scanning library for demonstration
const mockScan = (videoElement: HTMLVideoElement | null): Promise<string> => {
    return new Promise((resolve) => {
        setTimeout(() => {
            const mockBarcode = `7891000${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`;
            resolve(mockBarcode);
        }, 1500); // Simulate scanning delay
    });
};


export default function BarcodeScanner() {
    const [scannedBoxes, setScannedBoxes] = useState<{ id: number, barcode: string }[]>([]);
    const [lastScanned, setLastScanned] = useState<string>('');
    const [isScanning, setIsScanning] = useState<boolean>(false);
    const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const { toast } = useToast();

    const UNITS_PER_BOX = 10000;
    const totalQuantity = scannedBoxes.length * UNITS_PER_BOX;

    useEffect(() => {
        const getCameraPermission = async () => {
          if (hasCameraPermission !== null) return;
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
            setHasCameraPermission(true);
    
            if (videoRef.current) {
              videoRef.current.srcObject = stream;
            }
          } catch (error) {
            console.error('Error accessing camera:', error);
            setHasCameraPermission(false);
            toast({
              variant: 'destructive',
              title: 'Acesso à Câmera Negado',
              description: 'Por favor, habilite a permissão da câmera nas configurações do seu navegador para usar esta funcionalidade.',
            });
          }
        };
    
        getCameraPermission();
      }, [hasCameraPermission, toast]);

    const handleScan = async () => {
        if (!hasCameraPermission) {
            toast({
                variant: 'destructive',
                title: 'Câmera não disponível',
                description: 'Não é possível escanear sem acesso à câmera.',
            });
            return;
        }

        setIsScanning(true);
        try {
            // In a real application, you would use a library like `jsQR` or `zxing` here
            // For now, we'll use a mock function.
            const barcode = await mockScan(videoRef.current);
            setLastScanned(barcode);
            const newBox = { id: Date.now(), barcode };
            setScannedBoxes(prev => [...prev, newBox]);
            toast({
                title: 'Caixa Escaneada!',
                description: `Código: ${barcode}`,
            });
        } catch (error) {
            toast({
                variant: 'destructive',
                title: 'Falha no Escaneamento',
                description: 'Não foi possível ler o código de barras. Tente novamente.',
            });
        } finally {
            setIsScanning(false);
        }
    };
    
    const handleManualAdd = () => {
        const barcode = `MANUAL-${Date.now()}`;
        setLastScanned(barcode);
        const newBox = { id: Date.now(), barcode };
        setScannedBoxes(prev => [...prev, newBox]);
        toast({
            title: 'Caixa Adicionada Manualmente!',
        });
    }

    const handleClear = () => {
        setScannedBoxes([]);
        setLastScanned('');
        toast({
            title: 'Limpo',
            description: 'A lista de caixas escaneadas foi limpa.',
        });
    }

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <header className="text-left">
                    <h1 className="font-headline text-4xl font-bold tracking-tight text-primary sm:text-5xl">
                        Recebimento por Scan
                    </h1>
                    <p className="mt-3 text-lg text-muted-foreground">
                        Escaneie os códigos de barras das caixas recebidas.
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
                        <ScanLine />
                        Escaner de Código de Barras
                    </CardTitle>
                    <CardDescription>
                        Aponte a câmera para o código de barras ou adicione manualmente. Cada caixa representa {UNITS_PER_BOX.toLocaleString()} unidades.
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                        <div className="relative aspect-video w-full overflow-hidden rounded-md border bg-secondary">
                             <video ref={videoRef} className="h-full w-full object-cover" autoPlay muted playsInline />
                             {isScanning && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                                    <div className="h-1/2 w-full border-y-4 border-dashed border-primary animate-pulse"></div>
                                </div>
                            )}
                        </div>
                        {hasCameraPermission === false && (
                            <Alert variant="destructive">
                                <AlertTitle>Acesso à Câmera Necessário</AlertTitle>
                                <AlertDescription>
                                    Por favor, permita o acesso à câmera para utilizar esta funcionalidade.
                                </AlertDescription>
                            </Alert>
                        )}
                         <div className="flex gap-2">
                            <Button onClick={handleScan} disabled={isScanning || hasCameraPermission === false} className="w-full">
                                <ScanLine className="mr-2"/>
                                {isScanning ? 'Escaneando...' : 'Escanear Caixa'}
                            </Button>
                             <Button onClick={handleManualAdd} variant="secondary">
                                <Plus className="mr-2"/>
                                Adicionar
                            </Button>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <Card>
                             <CardHeader className="pb-2">
                                <CardTitle className="text-lg">Resumo do Recebimento</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <Label className="text-muted-foreground">Caixas Escaneadas</Label>
                                    <span className="font-bold text-2xl text-primary">{scannedBoxes.length}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <Label className="text-muted-foreground">Quantidade Total</Label>
                                    <span className="font-bold text-2xl">{totalQuantity.toLocaleString()}</span>
                                </div>
                                <div>
                                    <Label className="text-muted-foreground">Último Código Escaneado</Label>
                                    <Input value={lastScanned} readOnly className="font-mono mt-1" placeholder="Nenhum código escaneado" />
                                </div>
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-lg flex items-center gap-2"><Box /> Caixas</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="max-h-40 overflow-y-auto space-y-2 pr-2">
                                {scannedBoxes.length === 0 ? (
                                    <p className="text-center text-sm text-muted-foreground py-4">Nenhuma caixa escaneada.</p>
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
