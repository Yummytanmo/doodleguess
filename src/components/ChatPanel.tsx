import React, { useState, useEffect, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useGameStore } from '@/hooks/useGameStore';
import type { Message, Player } from '@shared/types';
import { cn } from '@/lib/utils';
interface ChatPanelProps {
  roomId: string;
  playerId: string;
}
export function ChatPanel({ roomId, playerId }: ChatPanelProps) {
  const [message, setMessage] = useState('');
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const room = useGameStore((s) => s.room);
  const players = room?.players || [];
  const messages = room?.messages || [];
  const sendMessageMutation = useMutation({
    mutationFn: (text: string) =>
      fetch(`/api/room/${roomId}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, text }),
      }),
  });
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    sendMessageMutation.mutate(message);
    setMessage('');
  };
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('div');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages.length]);
  const getPlayerName = (pId: string) => players.find((p) => p.id === pId)?.name || '...';
  return (
    <div className="flex flex-col h-full">
      <ScrollArea className="flex-grow pr-4" ref={scrollAreaRef}>
        <div className="space-y-3">
          <AnimatePresence>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className={cn(
                  'flex flex-col items-start p-2 rounded-lg text-sm',
                  msg.playerId === playerId
                    ? 'bg-blue-100 dark:bg-blue-900/50 items-end'
                    : 'bg-gray-100 dark:bg-gray-800/50'
                )}
              >
                <span className="font-bold text-xs text-muted-foreground">
                  {getPlayerName(msg.playerId)}
                </span>
                <p className="text-foreground">{msg.text}</p>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </ScrollArea>
      <form onSubmit={handleSubmit} className="flex w-full items-center space-x-2 pt-2">
        <Input
          type="text"
          placeholder="Say something..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={sendMessageMutation.isPending}
        />
        <Button type="submit" size="icon" disabled={sendMessageMutation.isPending}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}