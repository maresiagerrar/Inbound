"use client";

import { useState, useRef, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileText, Trash2, Save, CircleX, Loader2 } from "lucide-react";

type Receipt = {
  id: number;
  accessKey: string;
  nfNumber: string;
  vehiclePlate: string;
};

// This is mock data to simulate what would be extracted from an Excel file.
const DUMMY_DATA: Omit<Receipt, 'id'>[] = [
  { accessKey: "1234 5678 9012 3456 7890 1234 5678 9012 3456 7890 1234", nfNumber: "NF-001", vehiclePlate: "ABC-1234" },
  { accessKey: "9876 5432 1098 7654 3210 9876 5432 1098 7654 3210 9876", nfNumber: "NF-002", vehiclePlate: "XYZ-5678" },
  { accessKey: "1122 3344 5566 7788 9900 1122 3344 5566 7788 9900 1122", nfNumber: "NF-003", vehiclePlate: "QWE-9101" },
  { accessKey: "5555 4444 3333 2222 1111 5555 4444 3333 2222 1111 5555", nfNumber: "NF-004", vehiclePlate: "RTY-5555" },
];

export default function InboundReceiptManager() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setFileName(file.name);
      // Simulate reading excel file and extracting data
      setReceipts(DUMMY_DATA.map(r => ({ ...r, id: Math.random() })));
      toast({
        title: "File Processed",
        description: `Extracted ${DUMMY_DATA.length} records from ${file.name}. Please review the data.`,
      });
    }
  };

  const handleTriggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleClear = () => {
    setReceipts([]);
    setFileName(null);
    if (fileInputRef.current) {
        fileInputRef.current.value = "";
    }
    toast({
        title: "Cleared",
        description: "All data has been cleared from the table.",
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
    setIsSaving(false);
    console.log("Saved Data:", receipts);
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
            : "Upload an Excel file to see the receipt data here."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {receipts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border p-12 text-center transition-colors hover:border-primary">
            <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold text-foreground">Upload your file</h3>
            <p className="mt-2 text-sm text-muted-foreground">Click the button to select an Excel file.</p>
            <Input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept=".xlsx, .xls, .csv"
              aria-hidden="true"
            />
            <Button onClick={handleTriggerUpload} className="mt-4">
              <Upload className="mr-2 h-4 w-4" />
              Select File
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-headline text-muted-foreground">Access Key</TableHead>
                  <TableHead className="font-headline text-muted-foreground w-[180px]">NF Number</TableHead>
                  <TableHead className="font-headline text-muted-foreground w-[180px]">Vehicle Plate</TableHead>
                  <TableHead className="w-[50px] text-right font-headline text-muted-foreground">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {receipts.map(receipt => (
                  <TableRow key={receipt.id}>
                    <TableCell>
                      <Input
                        value={receipt.accessKey}
                        onChange={e => handleInputChange(receipt.id, 'accessKey', e.target.value)}
                        className="font-mono text-sm"
                        aria-label={`Access key for row ${receipt.id}`}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={receipt.nfNumber}
                        onChange={e => handleInputChange(receipt.id, 'nfNumber', e.target.value)}
                        className="text-sm"
                        aria-label={`NF number for row ${receipt.id}`}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={receipt.vehiclePlate}
                        onChange={e => handleInputChange(receipt.id, 'vehiclePlate', e.target.value)}
                        className="text-sm"
                        aria-label={`Vehicle plate for row ${receipt.id}`}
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
