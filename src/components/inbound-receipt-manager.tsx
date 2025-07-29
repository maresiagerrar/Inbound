"use client";

import { useState, useRef, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileText, Trash2, Save, CircleX, Loader2, KeyRound, Truck, Hash } from "lucide-react";

type Receipt = {
  id: number;
  sku: string;
  description: string;
  quantity: string;
};

export default function InboundReceiptManager() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [accessKey, setAccessKey] = useState("");
  const [nfNumber, setNfNumber] = useState("");
  const [vehiclePlate, setVehiclePlate] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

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
                    sku: cProdNode ? cProdNode.textContent || "" : "",
                    description: xProdNode ? xProdNode.textContent || "" : "",
                    quantity: quantity.toString(),
                  };
                });
                setReceipts(extractedReceipts);
                toast({
                  title: "File Processed",
                  description: `Extracted ${extractedReceipts.length} records from ${file.name}. Please review the data.`,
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
                sku: cProd,
                description: xProd,
                quantity: quantity.toString(),
              };
            });
            setReceipts(extractedReceipts);
            toast({
              title: "File Processed",
              description: `Extracted ${extractedReceipts.length} records from ${file.name}. Please review the data.`,
            });
          } else {
             // Handle other file types or show error
            toast({
              variant: "destructive",
              title: "Unsupported File Type",
              description: "Please upload an XML file.",
            });
          }
        } catch (error) {
          console.error("Error parsing file:", error);
          toast({
            variant: "destructive",
            title: "Error",
            description: "Could not process the uploaded file.",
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
    if (fileInputRef.current) {
        fileInputRef.current.value = "";
    }
    toast({
        title: "Cleared",
        description: "All data has been cleared.",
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
        title: "Row Deleted",
        description: "The selected row has been removed.",
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    // Simulate API call to save data
    await new Promise(resolve => setTimeout(resolve, 1500));
    console.log("Saved Data:", {receipts, accessKey, nfNumber, vehiclePlate});
    setIsSaving(false);
    toast({
      title: "Success!",
      description: `All ${receipts.length} receipt(s) have been saved securely.`,
    });
  };

  return (
    <Card className="w-full shadow-lg border-border/70">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2 text-primary">
            <FileText className="h-6 w-6" />
            Receipt Data
        </CardTitle>
        <CardDescription>
          {receipts.length > 0
            ? `Review and edit the data extracted from "${fileName}". Click save when you're done.`
            : "Upload an XML file to see the receipt data here."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {receipts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border p-12 text-center transition-colors hover:border-primary">
            <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold text-foreground">Upload your file</h3>
            <p className="mt-2 text-sm text-muted-foreground">Click the button to select an XML file.</p>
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
              Select File
            </Button>
          </div>
        ) : (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-4 border border-border/70 rounded-lg bg-secondary/30">
                <div className="space-y-2">
                    <Label htmlFor="nfNumber" className="flex items-center gap-2 text-muted-foreground">
                        <Hash className="h-4 w-4" />
                        NF Number
                    </Label>
                    <Input id="nfNumber" value={nfNumber} onChange={(e) => setNfNumber(e.target.value)} placeholder="NF Number" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="accessKey" className="flex items-center gap-2 text-muted-foreground">
                        <KeyRound className="h-4 w-4" />
                        Access Key
                    </Label>
                    <Input id="accessKey" value={accessKey} onChange={(e) => setAccessKey(e.target.value)} placeholder="Access Key" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="vehiclePlate" className="flex items-center gap-2 text-muted-foreground">
                        <Truck className="h-4 w-4" />
                        Vehicle Plate
                    </Label>
                    <Input id="vehiclePlate" value={vehiclePlate} onChange={(e) => setVehiclePlate(e.target.value)} placeholder="Vehicle Plate" />
                </div>
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-headline text-muted-foreground w-[180px]">SKU</TableHead>
                    <TableHead className="font-headline text-muted-foreground">Description</TableHead>
                    <TableHead className="font-headline text-muted-foreground w-[150px]">Quantity</TableHead>
                    <TableHead className="w-[50px] text-right font-headline text-muted-foreground">Action</TableHead>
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
                          aria-label={`SKU for row ${receipt.id}`}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          value={receipt.description}
                          onChange={e => handleInputChange(receipt.id, 'description', e.target.value)}
                          className="text-sm"
                          aria-label={`Description for row ${receipt.id}`}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          value={receipt.quantity}
                          onChange={e => handleInputChange(receipt.id, 'quantity', e.target.value)}
                          className="text-sm"
                          aria-label={`Quantity for row ${receipt.id}`}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteRow(receipt.id)} aria-label={`Delete row ${receipt.id}`}>
                          <Trash2 className="h-4 w-4 text-destructive/80 transition-colors hover:text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
      {receipts.length > 0 && (
        <CardFooter className="flex justify-end gap-2 border-t border-border pt-6">
            <Button variant="outline" onClick={handleClear}>
                <CircleX className="mr-2 h-4 w-4" />
                Clear All
            </Button>
            <Button onClick={handleSave} disabled={isSaving} style={{ backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--accent-foreground))' }} className="hover:opacity-90">
                {isSaving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <Save className="mr-2 h-4 w-4" />
                )}
                {isSaving ? "Saving..." : "Save All Receipts"}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
