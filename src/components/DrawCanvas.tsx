import React, { useRef, useEffect, useState, useCallback } from 'react';
import type { Stroke } from '@shared/types';
import { cn } from '@/lib/utils';
interface DrawCanvasProps {
  isDrawer: boolean;
  onDraw: (stroke: Omit<Stroke, 'id' | 'seq'>) => void;
  strokes: Stroke[];
  brushColor: string;
  brushSize: number;
  className?: string;
}
type Point = { x: number; y: number };
export function DrawCanvas({ isDrawer, onDraw, strokes, brushColor, brushSize, className }: DrawCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const currentPointsRef = useRef<Point[]>([]);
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
    currentPointsRef.current.push(point);
    const ctx = getCanvasContext();
    if (ctx) {
      const tempStroke = {
        points: currentPointsRef.current,
        color: brushColor,
        size: brushSize,
        timestamp: Date.now(),
      };
      redrawCanvas(); // Redraw all previous strokes
      drawStroke(ctx, tempStroke); // Draw the current stroke on top
    }
  };
  const handleEndDrawing = () => {
    if (!isDrawer || !isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (currentPointsRef.current.length > 1) {
      onDraw({
        points: [...currentPointsRef.current],
        color: brushColor,
        size: brushSize,
        timestamp: Date.now(),
      });
    }
    currentPointsRef.current = [];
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
      className={cn(
        "touch-none bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-gray-800 dark:to-gray-800/80 rounded-2xl border-2 border-yellow-200 dark:border-gray-700 shadow-inner",
        className,
        isDrawer ? 'cursor-crosshair' : 'cursor-not-allowed'
      )}
    />
  );
}