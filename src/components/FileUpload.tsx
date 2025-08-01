import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Upload, File as FileIcon, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  className?: string;
}

export default function FileUpload({ onFileSelect, className }: FileUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (isValidAudioFile(file)) {
        setSelectedFile(file);
        onFileSelect(file);
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (isValidAudioFile(file)) {
        setSelectedFile(file);
        onFileSelect(file);
      }
    }
  };

  const isValidAudioFile = (file: File) => {
    const validTypes = [
      'audio/wav',
      'audio/mp3',
      'audio/m4a',
      'audio/ogg',
      'audio/webm',
      'audio/mpeg',
      'audio/x-wav',
      'audio/x-m4a',
      'audio/x-mp3',
      'audio/x-ogg',
      'audio/x-webm',
    ];
    const isValid = validTypes.includes(file.type);
    if (!isValid) {
      console.warn('Invalid audio file type:', file.type);
    }
    return isValid;
  };

  const clearFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDuration = async (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const audio = new Audio();
      audio.onloadedmetadata = () => {
        const duration = audio.duration;
        const minutes = Math.floor(duration / 60);
        const seconds = Math.floor(duration % 60);
        resolve(`${minutes}:${seconds.toString().padStart(2, '0')}`);
      };
      audio.src = URL.createObjectURL(file);
    });
  };

  return (
    <Card className={cn(
      "border-2 border-dashed transition-all duration-200",
      isDragOver 
        ? "border-primary bg-primary/5" 
        : "border-border hover:border-primary/50",
      className
    )}>
      <CardContent className="p-8">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className="text-center space-y-6"
        >
          {!selectedFile ? (
            <>
              <div className="flex flex-col items-center space-y-4">
                <div className={cn(
                  "w-16 h-16 rounded-full flex items-center justify-center transition-colors",
                  isDragOver 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-muted text-muted-foreground"
                )}>
                  <Upload className="w-8 h-8" />
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold text-foreground">
                    Upload Audio File
                  </h3>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    Drag and drop your audio file here, or click to browse
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Supports: MP3, WAV, M4A, OGG, WebM
                  </p>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                onChange={handleFileSelect}
                className="hidden"
              />

              <Button
                onClick={() => fileInputRef.current?.click()}
                variant="outline"
                size="lg"
                className="px-8"
              >
                <Upload className="mr-2 w-4 h-4" />
                Choose File
              </Button>
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-center space-x-3 p-4 bg-muted/50 rounded-lg">
                <FileIcon className="w-6 h-6 text-primary" />
                <div className="flex-1 text-left">
                  <p className="font-medium text-foreground truncate max-w-48">
                    {selectedFile.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatFileSize(selectedFile.size)}
                  </p>
                </div>
                <Button
                  onClick={clearFile}
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-destructive"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              <Button
                onClick={() => {
                  // Clear previous file before opening file picker
                  clearFile();
                  fileInputRef.current?.click();
                }}
                variant="outline"
              >
                Choose Different File
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
