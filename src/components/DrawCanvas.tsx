import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useThrottleCallback } from 'react-use';
import type { Stroke } from '@shared/types';
import { cn } from '@/lib/utils';
interface DrawCanvasProps {
  isDrawer: boolean;
  onDraw: (stroke: Omit<Stroke, 'id' | 'seq'>) => void;
  strokes: Stroke[];
  className?: string;
}
type Point = { x: number; y: number };
export function DrawCanvas({ isDrawer, onDraw, strokes, className }: DrawCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [brushColor] = useState('#000000');
  const [brushSize] = useState(5);
  const getCanvasContext = () => canvasRef.current?.getContext('2d');
  const getPointInCanvas = (clientX: number, clientY: number): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };
  const drawStroke = useCallback((ctx: CanvasRenderingContext2D, stroke: Omit<Stroke, 'id' | 'seq'>) => {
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
  }, []);
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = getCanvasContext();
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokes.forEach(stroke => drawStroke(ctx, stroke));
  }, [strokes, drawStroke]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const resizeObserver = new ResizeObserver(() => {
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
      redrawCanvas();
    });
    resizeObserver.observe(parent);
    return () => resizeObserver.disconnect();
  }, [redrawCanvas]);
  useEffect(() => {
    redrawCanvas();
  }, [strokes, redrawCanvas]);
  const throttledOnDraw = useThrottleCallback(onDraw, 200);
  const handleStartDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawer) return;
    e.preventDefault();
    const point = getPointInCanvas('touches' in e ? e.touches[0].clientX : e.clientX, 'touches' in e ? e.touches[0].clientY : e.clientY);
    if (!point) return;
    setIsDrawing(true);
    setCurrentPoints([point]);
  };
  const handleDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !isDrawer) return;
    e.preventDefault();
    const point = getPointInCanvas('touches' in e ? e.touches[0].clientX : e.clientX, 'touches' in e ? e.touches[0].clientY : e.clientY);
    if (!point) return;
    const newPoints = [...currentPoints, point];
    setCurrentPoints(newPoints);
    const ctx = getCanvasContext();
    if (ctx) {
      drawStroke(ctx, { points: newPoints, color: brushColor, size: brushSize, timestamp: Date.now() });
    }
  };
  const handleEndDrawing = () => {
    if (!isDrawer || !isDrawing) return;
    setIsDrawing(false);
    if (currentPoints.length > 1) {
      throttledOnDraw({
        points: currentPoints,
        color: brushColor,
        size: brushSize,
        timestamp: Date.now(),
      });
    }
    setCurrentPoints([]);
  };
  return (
    <canvas
      ref={canvasRef}
      onMouseDown={handleStartDrawing}
      onMouseMove={handleDrawing}
      onMouseUp={handleEndDrawing}
      onMouseLeave={handleEndDrawing}
      onTouchStart={handleStartDrawing}
      onTouchMove={handleDrawing}
      onTouchEnd={handleEndDrawing}
      className={cn("touch-none bg-[#FFF8ED] rounded-2xl border-2 border-yellow-200 shadow-inner", className)}
    />
  );
}