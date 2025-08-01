import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Copy, Download, Save, Volume2, VolumeX } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TranscriptionDisplayProps {
  transcription: string;
  isLoading: boolean;
  audioBlob?: Blob | null;
  fileName?: string;
  onSave?: (transcription: string) => void;
  className?: string;
}

export default function TranscriptionDisplay({
  transcription,
  isLoading,
  audioBlob,
  fileName,
  onSave,
  className,
}: TranscriptionDisplayProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  useEffect(() => {
    if (audioBlob) {
      const url = URL.createObjectURL(audioBlob);
      const newAudio = new Audio(url);
      setAudio(newAudio);
      return () => {
        URL.revokeObjectURL(url);
        if (audio) {
          audio.pause();
        }
      };
    }
  }, [audioBlob]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(transcription);
    } catch (error) {
      console.error('Failed to copy text:', error);
    }
  };

  const handleDownload = () => {
    const element = document.createElement('a');
    const file = new Blob([transcription], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${fileName || 'transcription'}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const togglePlay = () => {
    if (audio) {
      if (isPlaying) {
        audio.pause();
      } else {
        audio.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  return (
    <Card className={cn('w-full', className)}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Transcription {fileName && `- ${fileName}`}</span>
          <div className="flex gap-2">
            {audioBlob && (
              <Button
                variant="outline"
                size="icon"
                onClick={togglePlay}
                title={isPlaying ? 'Play' : 'Pause'}
              >
                {isPlaying ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              onClick={handleCopy}
              title="Copy to clipboard"
            >
              <Copy className="h-4 w-4" />
            </Button>
            <div className="relative">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                title="Download options"
              >
                <Download className="h-4 w-4" />
              </Button>
              {showDownloadMenu && (
                <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 rounded shadow-lg z-10">
                <button
                  className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center justify-center"
                  onClick={() => {
                    handleDownload();
                    setShowDownloadMenu(false);
                  }}
                  title="Download Text"
                  aria-label="Download Text"
                >
                  <img src="/text.png" alt="Download Text" className="w-5 h-5" />
                </button>
              {audioBlob && (
                <button
                  className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center justify-center"
                  onClick={() => {
                    const element = document.createElement('a');
                    const url = URL.createObjectURL(audioBlob);
                    element.href = url;
                    const audioFileName = fileName ? fileName.replace(/\.[^/.]+$/, '') + '.wav' : 'audio.wav';
                    element.download = audioFileName;
                    document.body.appendChild(element);
                    element.click();
                    document.body.removeChild(element);
                    URL.revokeObjectURL(url);
                    setShowDownloadMenu(false);
                  }}
                  title="Download Audio"
                  aria-label="Download Audio"
                >
                  <img src="/Audio.png" alt="Download Audio" className="w-5 h-5" />
                </button>
              )}
                </div>
              )}
            </div>
            {onSave && (
              <Button
                variant="outline"
                size="icon"
                onClick={() => onSave(transcription)}
                title="Save transcription"
              >
                <Save className="h-4 w-4" />
              </Button>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center p-4">
            <Badge variant="secondary">Processing...</Badge>
          </div>
        ) : transcription ? (
          <div className="whitespace-pre-wrap">{transcription}</div>
        ) : (
          <div className="text-center text-muted-foreground">
            No transcription available
          </div>
        )}
      </CardContent>
    </Card>
  );
}
