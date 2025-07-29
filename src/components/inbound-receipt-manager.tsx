"use client";

import { useState, useRef, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileText, Trash2, Save, CircleX, Loader2, KeyRound, Truck, Hash } from "lucide-react";
import { Progress } from "./ui/progress";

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

export default function InboundReceiptManager() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [accessKey, setAccessKey] = useState("");
  const [nfNumber, setNfNumber] = useState("");
  const [vehiclePlate, setVehiclePlate] = useState("");
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const router = useRouter();

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          if (file.type === "text/xml" || file.name.endsWith(".xml")) {
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(content, "text/xml");
            
            const nfNumberNode = xmlDoc.getElementsByTagName("nNF")[0];
            if(nfNumberNode) {
              setNfNumber(nfNumberNode.textContent || "");
            }

            const accessKeyNode = xmlDoc.getElementsByTagName("chNFe")[0];
            if(accessKeyNode) {
              setAccessKey(accessKeyNode.textContent || "");
            }

            const detElements = xmlDoc.getElementsByTagName("det");
            if (detElements.length === 0) {
              // Fallback for namespaced XML
              const nfeProc = xmlDoc.getElementsByTagName('nfeProc')[0] || xmlDoc.documentElement;
              const products = Array.from(nfeProc.getElementsByTagName('prod'));
              if (products.length > 0) {
                 const extractedReceipts = products.map((prod, index) => {
                  const cProdNode = prod.getElementsByTagName('cProd')[0];
                  const xProdNode = prod.getElementsByTagName('xProd')[0];
                  const qComNode = prod.getElementsByTagName('qCom')[0];
                  const uComNode = prod.getElementsByTagName('uCom')[0];
                  
                  let quantity = parseFloat(qComNode?.textContent || "0");
                  if (uComNode?.textContent?.toUpperCase() === "MIL") {
                    quantity *= 1000;
                  }

                  return {
                    id: Math.random(),
                    sku: cProdNode ? `240${cProdNode.textContent || ""}` : "",
                    description: xProdNode ? xProdNode.textContent || "" : "",
                    quantity: quantity.toString(),
                  };
                });
                setReceipts(extractedReceipts);
                toast({
                  title: "Arquivo Processado",
                  description: `Foram extraídos ${extractedReceipts.length} registros do arquivo ${file.name}. Por favor, revise os dados.`,
                });
                return;
              }
            }

            const extractedReceipts: Receipt[] = Array.from(detElements).map(det => {
              const prod = det.getElementsByTagName("prod")[0];
              const cProd = prod.getElementsByTagName("cProd")[0]?.textContent ?? "";
              const xProd = prod.getElementsByTagName("xProd")[0]?.textContent ?? "";
              const qCom = prod.getElementsByTagName("qCom")[0]?.textContent ?? "0";
              const uCom = prod.getElementsByTagName("uCom")[0]?.textContent ?? "";

              let quantity = parseFloat(qCom);
              if (uCom.toUpperCase() === "MIL") {
                quantity *= 1000;
              }
              
              return {
                id: Math.random(),
                sku: `240${cProd}`,
                description: xProd,
                quantity: quantity.toString(),
              };
            });
            setReceipts(extractedReceipts);
            toast({
              title: "Arquivo Processado",
              description: `Foram extraídos ${extractedReceipts.length} registros do arquivo ${file.name}. Por favor, revise os dados.`,
            });
          } else {
            toast({
              variant: "destructive",
              title: "Tipo de Arquivo Não Suportado",
              description: "Por favor, faça o upload de um arquivo XML.",
            });
          }
        } catch (error) {
          console.error("Erro ao processar o arquivo:", error);
          toast({
            variant: "destructive",
            title: "Erro",
            description: "Não foi possível processar o arquivo enviado.",
          });
        }
      };
      reader.readAsText(file);
    }
  };

  const handleTriggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleClear = () => {
    setReceipts([]);
    setFileName(null);
    setAccessKey("");
    setNfNumber("");
    setVehiclePlate("");
    setProgress(0);
    if (fileInputRef.current) {
        fileInputRef.current.value = "";
    }
    toast({
        title: "Limpo",
        description: "Todos os dados foram limpos.",
    });
  }

  const handleInputChange = (id: number, field: keyof Omit<Receipt, 'id'>, value: string) => {
    setReceipts(prevReceipts =>
      prevReceipts.map(receipt =>
        receipt.id === id ? { ...receipt, [field]: value } : receipt
      )
    );
  };

  const handleDeleteRow = (id: number) => {
    setReceipts(prevReceipts => prevReceipts.filter(receipt => receipt.id !== id));
    toast({
        title: "Linha Apagada",
        description: "A linha selecionada foi removida.",
    });
  };

  const handleSave = async () => {
    if (!accessKey || !nfNumber) {
        toast({
            variant: "destructive",
            title: "Dados Incompletos",
            description: "A Chave de Acesso e o Número da NF são obrigatórios.",
        });
        return;
    }
    
    setIsSaving(true);
    setProgress(0);

    const progressInterval = setInterval(() => {
        setProgress(prev => (prev >= 95 ? prev : prev + 5));
    }, 80);

    const newInbound = {
        receipts,
        accessKey,
        nfNumber,
        vehiclePlate,
        status: "Pendente" as const
    };

    // Simulate API call to save data
    await new Promise(resolve => setTimeout(resolve, 1500));

    clearInterval(progressInterval);
    setProgress(100);

    try {
        const existingInbounds: InboundData[] = JSON.parse(localStorage.getItem("inbounds") || "[]");
        
        const isDuplicate = existingInbounds.some(inbound => inbound.accessKey === accessKey);
        if (isDuplicate) {
            toast({
                variant: "destructive",
                title: "NF Duplicada",
                description: "Uma NF com esta Chave de Acesso já foi salva.",
            });
            setIsSaving(false);
            setProgress(0);
            return;
        }

        const updatedInbounds = [...existingInbounds, { ...newInbound, savedAt: new Date().toISOString() }];
        localStorage.setItem("inbounds", JSON.stringify(updatedInbounds));
        
        toast({
          title: "Sucesso!",
          description: `Todos os ${receipts.length} recebimento(s) foram salvos com segurança.`,
        });
        
        // Wait a bit for the user to see the progress bar complete
        setTimeout(() => {
            router.push('/dashboard');
        }, 500);

    } catch (error) {
        console.error("Erro ao salvar no localStorage:", error);
        toast({
            variant: "destructive",
            title: "Erro ao Salvar",
            description: "Não foi possível salvar os dados no seu navegador.",
        });
        setIsSaving(false);
        setProgress(0);
    }
  };

  return (
    <Card className="w-full shadow-lg border-border/70">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2 text-primary">
            <FileText className="h-6 w-6" />
            Dados do Recebimento
        </CardTitle>
        <CardDescription>
          {receipts.length > 0
            ? `Revise e edite os dados extraídos de "${fileName}". Clique em salvar quando terminar.`
            : "Faça o upload de um arquivo XML para ver os dados do recebimento aqui."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {receipts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border p-12 text-center transition-colors hover:border-primary">
            <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold text-foreground">Faça o upload do seu arquivo</h3>
            <p className="mt-2 text-sm text-muted-foreground">Clique no botão para selecionar um arquivo XML.</p>
            <Input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept=".xml"
              aria-hidden="true"
            />
            <Button onClick={handleTriggerUpload} className="mt-4">
              <Upload className="mr-2 h-4 w-4" />
              Selecionar Arquivo
            </Button>
          </div>
        ) : (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-4 border border-border/70 rounded-lg bg-secondary/30">
                <div className="space-y-2">
                    <Label htmlFor="nfNumber" className="flex items-center gap-2 text-muted-foreground">
                        <Hash className="h-4 w-4" />
                        Número da NF
                    </Label>
                    <Input id="nfNumber" value={nfNumber} onChange={(e) => setNfNumber(e.target.value)} placeholder="Número da NF" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="accessKey" className="flex items-center gap-2 text-muted-foreground">
                        <KeyRound className="h-4 w-4" />
                        Chave de Acesso
                    </Label>
                    <Input id="accessKey" value={accessKey} onChange={(e) => setAccessKey(e.target.value)} placeholder="Chave de Acesso" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="vehiclePlate" className="flex items-center gap-2 text-muted-foreground">
                        <Truck className="h-4 w-4" />
                        Placa do Veículo
                    </Label>
                    <Input id="vehiclePlate" value={vehiclePlate} onChange={(e) => setVehiclePlate(e.target.value)} placeholder="Placa do Veículo" />
                </div>
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-headline text-muted-foreground w-[180px]">SKU</TableHead>
                    <TableHead className="font-headline text-muted-foreground">Descrição</TableHead>
                    <TableHead className="font-headline text-muted-foreground w-[150px]">Quantidade</TableHead>
                    <TableHead className="w-[50px] text-right font-headline text-muted-foreground">Ação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {receipts.map(receipt => (
                    <TableRow key={receipt.id}>
                      <TableCell>
                        <Input
                          value={receipt.sku}
                          onChange={e => handleInputChange(receipt.id, 'sku', e.target.value)}
                          className="font-mono text-sm"
                          aria-label={`SKU para a linha ${receipt.id}`}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          value={receipt.description}
                          onChange={e => handleInputChange(receipt.id, 'description', e.target.value)}
                          className="text-sm"
                          aria-label={`Descrição para a linha ${receipt.id}`}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          value={receipt.quantity}
                          onChange={e => handleInputChange(receipt.id, 'quantity', e.target.value)}
                          className="text-sm"
                          aria-label={`Quantidade para a linha ${receipt.id}`}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteRow(receipt.id)} aria-label={`Apagar linha ${receipt.id}`}>
                          <Trash2 className="h-4 w-4 text-destructive/80 transition-colors hover:text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
             {isSaving && (
              <div className="mt-4 space-y-2">
                  <Label>Salvando...</Label>
                  <Progress value={progress} className="w-full" />
              </div>
            )}
          </div>
        )}
      </CardContent>
      {receipts.length > 0 && (
        <CardFooter className="flex justify-end gap-2 border-t border-border pt-6">
            <Button variant="outline" onClick={handleClear} disabled={isSaving}>
                <CircleX className="mr-2 h-4 w-4" />
                Limpar Tudo
            </Button>
            <Button onClick={handleSave} disabled={isSaving} style={{ backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--accent-foreground))' }} className="hover:opacity-90">
                {isSaving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <Save className="mr-2 h-4 w-4" />
                )}
                {isSaving ? "Salvando..." : "Salvar Todos os Recebimentos"}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
