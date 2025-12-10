import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Play, Pause, Rewind, FastForward } from 'lucide-react';
import type { Stroke } from '@shared/types';
interface ReplayModalProps {
  isOpen: boolean;
  onClose: () => void;
  strokes: Stroke[];
  word?: string;
}
export function ReplayModal({ isOpen, onClose, strokes, word }: ReplayModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState(1);
  const animationFrameRef = useRef<number>();
  const sortedStrokes = React.useMemo(() => [...strokes].sort((a, b) => a.timestamp - b.timestamp), [strokes]);
  const totalDuration = React.useMemo(() => {
    if (sortedStrokes.length === 0) return 1;
    return sortedStrokes[sortedStrokes.length - 1].timestamp - sortedStrokes[0].timestamp;
  }, [sortedStrokes]);
  const draw = useCallback(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#FFF8ED';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const currentTime = (sortedStrokes[0]?.timestamp || 0) + progress * totalDuration;
    sortedStrokes.forEach((stroke) => {
      if (stroke.timestamp <= currentTime) {
        ctx.beginPath();
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = stroke.size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (stroke.points.length > 0) {
          ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
          for (let i = 1; i < stroke.points.length; i++) {
            ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
          }
        }
        ctx.stroke();
      }
    });
  }, [progress, sortedStrokes, totalDuration]);
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const resizeObserver = new ResizeObserver(() => {
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
      draw();
    });
    resizeObserver.observe(parent);
    setProgress(0);
    setIsPlaying(true);
    return () => resizeObserver.disconnect();
  }, [isOpen, draw]);
  useEffect(() => {
    if (isPlaying && progress < 1) {
      let lastTime = performance.now();
      const animate = (time: number) => {
        const deltaTime = time - lastTime;
        lastTime = time;
        setProgress(p => Math.min(1, p + (deltaTime / totalDuration) * speed));
        animationFrameRef.current = requestAnimationFrame(animate);
      };
      animationFrameRef.current = requestAnimationFrame(animate);
    } else if (progress >= 1) {
      setIsPlaying(false);
    }
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, progress, totalDuration, speed]);
  useEffect(() => {
    draw();
  }, [progress, draw]);
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Round Replay</DialogTitle>
          <DialogDescription>The word was: <span className="font-bold text-primary">{word}</span></DialogDescription>
        </DialogHeader>
        <div className="aspect-video w-full bg-[#FFF8ED] rounded-lg overflow-hidden">
          <canvas ref={canvasRef} />
        </div>
        <div className="space-y-4">
          <Slider value={[progress * 100]} onValueChange={(v) => setProgress(v[0] / 100)} />
          <div className="flex justify-center items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setSpeed(s => Math.max(0.5, s / 2))}><Rewind /></Button>
            <Button variant="outline" size="icon" onClick={() => setIsPlaying(!isPlaying)}>
              {isPlaying ? <Pause /> : <Play />}
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setSpeed(s => Math.min(4, s * 2))}><FastForward /></Button>
            <span className="text-sm text-muted-foreground">{speed}x</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}