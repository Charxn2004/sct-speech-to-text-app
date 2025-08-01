import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Mic, Square, Play, Pause } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AudioRecorderProps {
  onRecordingComplete: (audioBlob: Blob) => void;
  className?: string;
}

export default function AudioRecorder({ onRecordingComplete, className }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const startRecording = async () => {
    if (!navigator.mediaDevices || !window.isSecureContext) {
      console.error('Media Devices API or secure context is not available. Please use HTTPS.');
      alert('Microphone access is only available in a secure (HTTPS) environment.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/wav' });
        setAudioBlob(blob);
        onRecordingComplete(blob);
        
        // Stop all tracks to release microphone
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingDuration(0);

      // Start duration counter
      intervalRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);

    } catch (error) {
      if (error instanceof DOMException) {
        console.error(`Error accessing microphone: ${error.name} - ${error.message}`);
        alert(`Could not access the microphone. Error: ${error.name}. Please ensure you have granted permission and no other application is using it.`);
      } else {
        console.error('An unexpected error occurred while accessing the microphone:', error);
        alert('An unexpected error occurred. Please check the console for details.');
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
      
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current) {
      if (isPaused) {
        mediaRecorderRef.current.resume();
        setIsPaused(false);
      } else {
        mediaRecorderRef.current.pause();
        setIsPaused(true);
      }
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Card className={cn("border-2 border-dashed border-border hover:border-primary/50 transition-colors", className)}>
      <CardContent className="p-8 text-center">
        <div className="flex flex-col items-center space-y-6">
          <div className="relative">
            <div className={cn(
              "w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300",
              isRecording 
                ? "bg-gradient-to-br from-primary to-primary-glow animate-pulse-audio shadow-glow" 
                : "bg-muted hover:bg-muted/80"
            )}>
              <Mic className={cn(
                "w-10 h-10 transition-colors",
                isRecording ? "text-primary-foreground" : "text-muted-foreground"
              )} />
            </div>
            
            {isRecording && (
              <div className="absolute -inset-2">
                {[...Array(3)].map((_, i) => (
                  <div 
                    key={i}
                    className="absolute inset-0 rounded-full border-2 border-primary/30 animate-ping"
                    style={{ animationDelay: `${i * 0.5}s` }}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-foreground">
              {isRecording ? (isPaused ? 'Recording Paused' : 'Recording...') : 'Record Audio'}
            </h3>
            
            {isRecording && (
              <div className="text-sm text-muted-foreground">
                Duration: {formatDuration(recordingDuration)}
              </div>
            )}
            
            {!isRecording && (
              <p className="text-sm text-muted-foreground max-w-sm">
                Click the record button to start capturing audio for transcription
              </p>
            )}
          </div>

          <div className="flex items-center space-x-3">
            {!isRecording ? (
              <Button
                onClick={startRecording}
                variant="record"
                size="lg"
                className="px-8"
              >
                <Mic className="mr-2 w-4 h-4" />
                Start Recording
              </Button>
            ) : (
              <>
                <Button
                  onClick={pauseRecording}
                  variant="outline"
                  size="lg"
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </Button>
                
                <Button
                  onClick={stopRecording}
                  variant="destructive"
                  size="lg"
                >
                  <Square className="mr-2 w-4 h-4" />
                  Stop
                </Button>
              </>
            )}
          </div>

          {/* Visual waveform effect when recording */}
          {isRecording && !isPaused && (
            <div className="flex items-center justify-center space-x-1">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="w-1 bg-primary rounded-full animate-wave"
                  style={{ 
                    height: `${Math.random() * 20 + 10}px`,
                    animationDelay: `${i * 0.1}s` 
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}