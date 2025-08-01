import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Clock, 
  Search, 
  Trash2, 
  Copy, 
  Download,
  Volume2,
  Filter
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Transcription {
  id: string;
  text: string;
  fileName?: string;
  timestamp: Date;
  duration?: number;
  wordCount: number;
  audioUrl?: string;
}

interface TranscriptionHistoryProps {
  transcriptions: Transcription[];
  onDelete: (id: string) => void;
  className?: string;
}

export default function TranscriptionHistory({ 
  transcriptions, 
  onDelete, 
  className 
}: TranscriptionHistoryProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'longest' | 'shortest'>('newest');

  const filteredAndSortedTranscriptions = transcriptions
    .filter(t => 
      t.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.fileName?.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
        case 'oldest':
          return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
        case 'longest':
          return b.wordCount - a.wordCount;
        case 'shortest':
          return a.wordCount - b.wordCount;
        default:
          return 0;
      }
    });

  const formatDate = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 60) {
      return minutes <= 1 ? 'Just now' : `${minutes} min ago`;
    } else if (hours < 24) {
      return `${hours} hr ago`;
    } else if (days < 7) {
      return `${days} day${days > 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      console.error('Failed to copy text:', error);
    }
  };

  const downloadTranscription = (transcription: Transcription) => {
    const element = document.createElement('a');
    const file = new Blob([transcription.text], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${transcription.fileName || 'transcription'}-${transcription.id}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <Card className={cn("h-full", className)}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">
            Transcription History
          </CardTitle>
          <Badge variant="secondary">
            {transcriptions.length} transcription{transcriptions.length !== 1 ? 's' : ''}
          </Badge>
        </div>

        <div className="flex items-center space-x-2 mt-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search transcriptions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3 py-2 border border-input bg-background rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="longest">Most Words</option>
            <option value="shortest">Fewest Words</option>
          </select>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {filteredAndSortedTranscriptions.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-muted rounded-full flex items-center justify-center">
              <Clock className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">
              {searchTerm ? 'No matching transcriptions' : 'No transcriptions yet'}
            </h3>
            <p className="text-muted-foreground">
              {searchTerm 
                ? 'Try adjusting your search terms'
                : 'Your transcription history will appear here after you process audio files'
              }
            </p>
          </div>
        ) : (
          <ScrollArea className="h-[400px]">
            <div className="p-4 space-y-3">
              {filteredAndSortedTranscriptions.map((transcription) => (
                <Card key={transcription.id} className="p-4 hover:shadow-md transition-shadow">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <h4 className="font-medium text-sm text-foreground truncate">
                            {transcription.fileName || 'Recording'}
                          </h4>
                          <Badge variant="outline" className="text-xs">
                            {transcription.wordCount} words
                          </Badge>
                          {transcription.duration && (
                            <Badge variant="outline" className="text-xs">
                              {formatDuration(transcription.duration)}
                            </Badge>
                          )}
                        </div>
                        
                        <p className="text-sm text-muted-foreground mb-2">
                          {formatDate(transcription.timestamp)}
                        </p>
                        
                        <p className="text-sm text-foreground line-clamp-2 leading-relaxed">
                          {transcription.text}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border">
                    <div className="flex items-center space-x-1">
                      {/* Play button removed as per request */}
                    </div>

                    <div className="flex items-center space-x-1">
                      <Button
                        onClick={() => copyToClipboard(transcription.text)}
                        size="sm"
                        variant="ghost"
                        className="h-8 px-2 text-xs"
                      >
                        <Copy className="w-3 h-3 mr-1" />
                        Copy
                      </Button>
                      
                      {/* Download button removed as per request */}
                      
                      <Button
                        onClick={() => onDelete(transcription.id)}
                        size="sm"
                        variant="ghost"
                        className="h-8 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}