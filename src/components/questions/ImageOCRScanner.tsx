"use client";

import { useState, useRef } from "react";
import { Camera, Loader2, Sparkles, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { extractTextFromImage } from "@/ai/flows/extract-text-from-image-flow";

interface ImageOCRScannerProps {
  onExtraction: (text: string) => void;
  className?: string;
}

export function ImageOCRScanner({ onExtraction, className }: ImageOCRScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({ variant: "destructive", title: "Invalid File", description: "Please upload an image file." });
      return;
    }

    setIsScanning(true);
    try {
      // Convert to Data URI
      const reader = new FileReader();
      const dataUri = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      // Call AI Flow
      const result = await extractTextFromImage({ imageDataUri: dataUri });
      
      if (result.text) {
        onExtraction(result.text);
        toast({
          title: "Scan Complete",
          description: "Text extracted and added to your description.",
        });
      } else {
        throw new Error("No text found");
      }
    } catch (error) {
      console.error("OCR Error", error);
      toast({
        variant: "destructive",
        title: "Scanning Failed",
        description: "Could not extract text from this image. Please try a clearer photo.",
      });
    } finally {
      setIsScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className={className}>
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept="image/*" 
        className="hidden" 
      />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={isScanning}
        onClick={() => fileInputRef.current?.click()}
        className={`rounded-full h-8 px-3 gap-2 transition-all border border-transparent ${
          isScanning 
            ? 'bg-primary/10 text-primary border-primary/20' 
            : 'bg-primary/5 hover:bg-primary/10 text-primary border-primary/10'
        }`}
      >
        {isScanning ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span className="text-[10px] font-bold uppercase tracking-tight">Scanning Photo...</span>
          </>
        ) : (
          <>
            <Camera className="h-3.5 w-3.5" />
            <span className="text-[10px] font-bold uppercase tracking-tight">Scan from Photo</span>
          </>
        )}
      </Button>
    </div>
  );
}
