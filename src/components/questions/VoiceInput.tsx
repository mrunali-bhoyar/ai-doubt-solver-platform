"use client";

import { useState, useEffect } from "react";
import { Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface VoiceInputProps {
  onTranscription: (text: string) => void;
  className?: string;
}

/**
 * A reusable voice input button that uses the Web Speech API
 * to transcribe audio into text for textareas.
 */
export function VoiceInput({ onTranscription, className }: VoiceInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [supported, setSupported] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Check browser support for SpeechRecognition
    if (typeof window !== "undefined") {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        setSupported(true);
      }
    }
  }, []);

  const toggleListening = () => {
    if (!supported) {
      toast({
        variant: "destructive",
        title: "Feature Not Supported",
        description: "Your browser does not support voice-to-text recognition.",
      });
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    if (isListening) {
      // Logic handled by the 'onend' or 'onresult' if stop is called
      recognition.stop();
      setIsListening(false);
    } else {
      setIsListening(true);
      try {
        recognition.start();

        recognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          if (transcript) {
            onTranscription(transcript);
            toast({
              title: "Voice Captured",
              description: "Transcription added to your description.",
            });
          }
          setIsListening(false);
        };

        recognition.onerror = (event: any) => {
          console.error("Speech recognition error", event.error);
          setIsListening(false);
          if (event.error === 'not-allowed') {
            toast({
              variant: "destructive",
              title: "Mic Access Denied",
              description: "Please enable microphone permissions in your browser settings.",
            });
          } else {
            toast({
              variant: "destructive",
              title: "Transcription Failed",
              description: "Sorry, we couldn't hear you clearly. Please try again.",
            });
          }
        };

        recognition.onend = () => {
          setIsListening(false);
        };
      } catch (err) {
        setIsListening(false);
      }
    }
  };

  if (!supported) return null;

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={toggleListening}
      className={`rounded-full h-8 px-3 gap-2 transition-all border border-transparent ${
        isListening 
          ? 'bg-red-50 text-red-600 border-red-200 animate-pulse hover:bg-red-100' 
          : 'bg-primary/5 hover:bg-primary/10 text-primary border-primary/10'
      } ${className}`}
    >
      {isListening ? (
        <>
          <MicOff className="h-3.5 w-3.5" />
          <span className="text-[10px] font-bold uppercase tracking-tight">Stop Listening</span>
        </>
      ) : (
        <>
          <Mic className="h-3.5 w-3.5" />
          <span className="text-[10px] font-bold uppercase tracking-tight">Dictate Doubt</span>
        </>
      )}
    </Button>
  );
}
