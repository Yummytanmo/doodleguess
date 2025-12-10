import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Send } from 'lucide-react';
interface GuessInputProps {
  onSubmit: (guess: string) => Promise<boolean>;
  disabled?: boolean;
}
export function GuessInput({ onSubmit, disabled }: GuessInputProps) {
  const [guess, setGuess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guess.trim() || isSubmitting || disabled) return;
    setIsSubmitting(true);
    const isCorrect = await onSubmit(guess.trim());
    if (isCorrect) {
      setGuess('');
    }
    setIsSubmitting(false);
  };
  return (
    <form onSubmit={handleSubmit} className="flex w-full items-center space-x-2">
      <Input
        type="text"
        placeholder="Type your guess here..."
        value={guess}
        onChange={(e) => setGuess(e.target.value)}
        disabled={isSubmitting || disabled}
        className="bg-white/80 backdrop-blur-sm"
      />
      <Button type="submit" disabled={isSubmitting || disabled} className="btn-gradient active:scale-95 transition-transform">
        <Send className="h-4 w-4" />
        <span className="sr-only">Submit Guess</span>
      </Button>
    </form>
  );
}