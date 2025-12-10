import React, { useRef, useEffect, useState, useCallback } from 'react';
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
  const isDrawingRef = useRef(false);
  const currentPointsRef = useRef<Point[]>([]);
  const throttleTimeoutRef = useRef<NodeJS.Timeout | null>(null);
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
  useEffect(() => {
    return () => {
      if (throttleTimeoutRef.current) {
        clearTimeout(throttleTimeoutRef.current);
      }
    };
  }, []);
  const handleStartDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawer) return;
    e.preventDefault();
    const point = getPointInCanvas('touches' in e ? e.touches[0].clientX : e.clientX, 'touches' in e ? e.touches[0].clientY : e.clientY);
    if (!point) return;
    isDrawingRef.current = true;
    currentPointsRef.current = [point];
  };
  const handleDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawingRef.current || !isDrawer) return;
    e.preventDefault();
    const point = getPointInCanvas('touches' in e ? e.touches[0].clientX : e.clientX, 'touches' in e ? e.touches[0].clientY : e.clientY);
    if (!point) return;
    currentPointsRef.current = [...currentPointsRef.current, point];
    const ctx = getCanvasContext();
    if (ctx) {
      // Draw locally for immediate feedback
      drawStroke(ctx, { points: currentPointsRef.current, color: brushColor, size: brushSize, timestamp: Date.now() });
    }
  };
  const handleEndDrawing = () => {
    if (!isDrawer || !isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (throttleTimeoutRef.current) {
      clearTimeout(throttleTimeoutRef.current);
    }
    const pointsToSend = [...currentPointsRef.current];
    currentPointsRef.current = [];
    if (pointsToSend.length > 1) {
        throttleTimeoutRef.current = setTimeout(() => {
            onDraw({
                points: pointsToSend,
                color: brushColor,
                size: brushSize,
                timestamp: Date.now(),
            });
        }, 200);
    }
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