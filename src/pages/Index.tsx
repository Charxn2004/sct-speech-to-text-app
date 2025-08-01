import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AudioRecorder from '@/components/AudioRecorder';
import FileUpload from '@/components/FileUpload';
import TranscriptionDisplay from '@/components/TranscriptionDisplay';
import TranscriptionHistory from '@/components/TranscriptionHistory';
import { Mic, Upload, History, Sparkles, Zap, Shield } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import heroImage from '@/assets/hero-audio.jpg';

import { supabase } from '@/lib/supabase';

// Utility function to convert audio file to WAV using Web Audio API and WAV encoder
async function convertToWav(audioFile: Blob | File): Promise<Blob> {
  const arrayBuffer = await audioFile.arrayBuffer();
  const audioContext = new AudioContext();
  const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

  // Convert AudioBuffer to WAV
  function encodeWAV(audioBuffer: AudioBuffer) {
    const numChannels = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16;

    let samples;
    if (numChannels === 2) {
      const left = audioBuffer.getChannelData(0);
      const right = audioBuffer.getChannelData(1);
      samples = interleave(left, right);
    } else {
      samples = audioBuffer.getChannelData(0);
    }

    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);

    /* RIFF identifier */
    writeString(view, 0, 'RIFF');
    /* file length */
    view.setUint32(4, 36 + samples.length * 2, true);
    /* RIFF type */
    writeString(view, 8, 'WAVE');
    /* format chunk identifier */
    writeString(view, 12, 'fmt ');
    /* format chunk length */
    view.setUint32(16, 16, true);
    /* sample format (raw) */
    view.setUint16(20, format, true);
    /* channel count */
    view.setUint16(22, numChannels, true);
    /* sample rate */
    view.setUint32(24, sampleRate, true);
    /* byte rate (sample rate * block align) */
    view.setUint32(28, sampleRate * numChannels * bitDepth / 8, true);
    /* block align (channel count * bytes per sample) */
    view.setUint16(32, numChannels * bitDepth / 8, true);
    /* bits per sample */
    view.setUint16(34, bitDepth, true);
    /* data chunk identifier */
    writeString(view, 36, 'data');
    /* data chunk length */
    view.setUint32(40, samples.length * 2, true);

    // Write the PCM samples
    floatTo16BitPCM(view, 44, samples);

    return new Blob([view], { type: 'audio/wav' });
  }

  function writeString(view: DataView, offset: number, str: string) {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  }

  function floatTo16BitPCM(output: DataView, offset: number, input: Float32Array) {
    for (let i = 0; i < input.length; i++, offset += 2) {
      let s = Math.max(-1, Math.min(1, input[i]));
      s = s < 0 ? s * 0x8000 : s * 0x7FFF;
      output.setInt16(offset, s, true);
    }
  }

  function interleave(left: Float32Array, right: Float32Array) {
    const length = left.length + right.length;
    const result = new Float32Array(length);

    let inputIndex = 0;

    for (let index = 0; index < length;) {
      result[index++] = left[inputIndex];
      result[index++] = right[inputIndex];
      inputIndex++;
    }
    return result;
  }

  return encodeWAV(audioBuffer);
}

interface Transcription {
  id: string;
  text: string;
  fileName?: string;
  timestamp: Date;
  duration?: number;
  wordCount: number;
  audioUrl?: string;
}

function Index() {
  const [currentTranscription, setCurrentTranscription] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcriptionHistory, setTranscriptionHistory] = useState<Transcription[]>([]);
  const [currentAudio, setCurrentAudio] = useState<Blob | null>(null);
  const [currentFileName, setCurrentFileName] = useState<string>('');
  const { toast } = useToast();

  const processAudioTranscription = async (audio: Blob | File, fileName: string) => {
    setIsProcessing(true);
    setCurrentAudio(audio);
    setCurrentFileName(fileName);
    setCurrentTranscription(''); // Clear previous transcription

    try {
      console.log('Uploading audio directly to Deepgram API for transcription...');

      const deepgramApiKey = import.meta.env.VITE_DEEPGRAM_API_KEY;
      if (!deepgramApiKey) {
        throw new Error('Deepgram API key is not set in environment variables.');
      }

      const arrayBuffer = await audio.arrayBuffer();

      const response = await fetch('https://api.deepgram.com/v1/listen?punctuate=true&model=general&tier=enhanced', {
        method: 'POST',
        headers: {
          'Authorization': `Token ${deepgramApiKey}`,
          'Content-Type': audio.type,
        },
        body: arrayBuffer,
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error('Deepgram API error:', errorData);
        throw new Error(`API Error: ${response.status} ${response.statusText} - ${errorData}`);
      }

      const data = await response.json();
      const transcription = data.results?.channels?.[0]?.alternatives?.[0]?.transcript || '';

      if (transcription) {
        setCurrentTranscription(transcription);
        toast({ title: 'Transcription Successful', description: 'Your audio has been transcribed.' });

        // Save to Supabase
        if (import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY) {
          await supabase.from('transcriptions').insert([{
            text: transcription,
            file_name: fileName,
            created_at: new Date().toISOString(),
            word_count: transcription.split(/\s+/).length,
          }]);
        }
      } else {
        toast({ title: 'No Speech Detected', description: 'Could not detect any speech in the audio.', variant: 'default' });
      }

    } catch (error) {
      console.error('Transcription failed:', error);
      let message = 'An unknown error occurred.';
      if (error instanceof Error) {
        message = error.message;
      } else if (typeof error === 'string') {
        message = error;
      }
      toast({ title: 'Transcription Failed', description: message, variant: 'destructive' });
    } finally {
      setIsProcessing(false);
    }
  };

  const validateAudioFile = (file: File): boolean => {
    // Deepgram accepted audio formats
    const validTypes = [
      'audio/wav',
      'audio/mp3',
      'audio/mpeg',
      'audio/webm',
      'audio/ogg',
      'audio/m4a',
      'audio/mp4',
      'audio/x-m4a',
      'audio/x-wav',
      'audio/x-mp3',
      'audio/x-ogg',
      'audio/x-webm',
      'audio/flac',
      'audio/aac',
      'audio/x-aac',
      'audio/x-flac'
    ];
    if (!validTypes.includes(file.type)) {
      toast({ title: 'Invalid File Type', description: 'Please upload a valid audio file supported by Deepgram.', variant: 'destructive' });
      return false;
    }
    // Deepgram max file size limit (100MB)
    const maxSize = 100 * 1024 * 1024; // 100MB
    if (file.size > maxSize) {
      toast({ title: 'File Too Large', description: 'Please upload a file smaller than 100MB.', variant: 'destructive' });
      return false;
    }
    return true;
  };

  const handleFileUpload = async (file: File) => {
    if (validateAudioFile(file)) {
      await processAudioTranscription(file, file.name);
    }
  };

  const handleRecordingComplete = async (audioBlob: Blob) => {
    await processAudioTranscription(audioBlob, `Recording-${new Date().toISOString()}.wav`);
  };

  const handleSaveTranscription = async (transcription: string) => {
    console.log('Supabase URL:', import.meta.env.VITE_SUPABASE_URL);
    console.log('Supabase Anon Key:', import.meta.env.VITE_SUPABASE_ANON_KEY);
    console.log('Supabase client:', supabase);

    const newTranscription: Transcription = {
      id: Date.now().toString(),
      text: transcription,
      fileName: currentFileName,
      timestamp: new Date(),
      wordCount: transcription.split(/\s+/).filter(word => word.length > 0).length,
      audioUrl: currentAudio ? URL.createObjectURL(currentAudio) : undefined,
    };

    setTranscriptionHistory(prev => [newTranscription, ...prev]);

    try {
      if (import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY) {
        const { error } = await supabase.from('transcriptions').insert([{
          text: transcription,
          file_name: currentFileName,
          created_at: new Date().toISOString(),
          word_count: transcription.split(/\s+/).filter(word => word.length > 0).length,
        }]);
        if (error) {
          console.error('Error saving transcription to Supabase:', error);
          toast({
            title: 'Save Failed',
            description: 'Failed to save transcription to database.',
            variant: 'destructive',
          });
          return;
        }
      }
      toast({
        title: "Transcription Saved",
        description: "Your transcription has been added to the history and saved to the database.",
      });
    } catch (err) {
      console.error('Unexpected error saving transcription:', err);
      toast({
        title: 'Save Failed',
        description: 'An unexpected error occurred while saving transcription.',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteTranscription = (id: string) => {
    setTranscriptionHistory(prev => prev.filter(t => t.id !== id));
    toast({
      title: "Transcription Deleted",
      description: "The transcription has been removed from your history.",
    });
  };

  const connectToSupabase = () => {
    toast({
      title: "Connect to Supabase",
      description: "Click the green Supabase button in the top-right corner to enable backend features like database storage and Speech-to-Text API integration.",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/30">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-10"
          style={{ backgroundImage: `url(${heroImage})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-background" />
        <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:50px_50px]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center space-y-6">
            <div className="inline-flex items-center px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium">
              <Sparkles className="w-4 h-4 mr-2" />
              Powered by AI Speech Recognition
            </div>
            
            <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-foreground via-foreground to-foreground/70 bg-clip-text text-transparent">
              Speech-to-Text
              <span className="block text-primary">Transcription</span>
            </h1>
            
            <p className="max-w-2xl mx-auto text-lg text-muted-foreground leading-relaxed">
              Convert your audio recordings and files into accurate text transcriptions. 
              Record directly or upload audio files to get started instantly.
            </p>

            <div className="flex items-center justify-center space-x-8 pt-8">
              <div className="flex items-center space-x-2 text-muted-foreground">
                <Zap className="w-5 h-5 text-primary" />
                <span className="text-sm">Fast Processing</span>
              </div>
              <div className="flex items-center space-x-2 text-muted-foreground">
                <Shield className="w-5 h-5 text-primary" />
                <span className="text-sm">Secure & Private</span>
              </div>
              <div className="flex items-center space-x-2 text-muted-foreground">
                <Sparkles className="w-5 h-5 text-primary" />
                <span className="text-sm">AI Powered</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Column - Input Methods */}
          <div className="lg:col-span-2 space-y-8">
            <Tabs defaultValue="record" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-8">
                <TabsTrigger value="record" className="flex items-center space-x-2">
                  <Mic className="w-4 h-4" />
                  <span>Record Audio</span>
                </TabsTrigger>
                <TabsTrigger value="upload" className="flex items-center space-x-2">
                  <Upload className="w-4 h-4" />
                  <span>Upload File</span>
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="record">
                <AudioRecorder onRecordingComplete={handleRecordingComplete} />
              </TabsContent>
              
              <TabsContent value="upload">
                <FileUpload onFileSelect={handleFileUpload} />
              </TabsContent>
            </Tabs>


            {/* Transcription Display */}
            <TranscriptionDisplay
              transcription={currentTranscription}
              isLoading={isProcessing}
              audioBlob={currentAudio}
              fileName={currentFileName}
              onSave={handleSaveTranscription}
            />
          </div>

          {/* Right Column - History */}
          <div className="lg:col-span-1">
            <TranscriptionHistory
              transcriptions={transcriptionHistory}
              onDelete={handleDeleteTranscription}
            />
          </div>
        </div>
      </div>

      
    </div>
  );
}

export default Index;
