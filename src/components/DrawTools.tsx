import { motion } from 'framer-motion';
import { Eraser, Palette, Undo, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useBrushStore } from '@/hooks/useBrushStore';
import { cn } from '@/lib/utils';
interface DrawToolsProps {
  onUndo: () => void;
  onClear: () => void;
  className?: string;
}
const colors = ['#000000', '#FF6B35', '#FFD44D', '#4AC1FF', '#FFFFFF'];
export function DrawTools({ onUndo, onClear, className }: DrawToolsProps) {
  const brushColor = useBrushStore((s) => s.brushColor);
  const brushSize = useBrushStore((s) => s.brushSize);
  const setBrushColor = useBrushStore((s) => s.setBrushColor);
  const setBrushSize = useBrushStore((s) => s.setBrushSize);
  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.2 }}
      className={cn(
        'flex items-center justify-between gap-4 rounded-2xl bg-white/50 dark:bg-gray-800/50 backdrop-blur-lg p-2 shadow-soft border border-white/20',
        className
      )}
    >
      <div className="flex items-center gap-2">
        <Palette className="h-5 w-5 text-muted-foreground ml-2" />
        <ToggleGroup
          type="single"
          value={brushColor}
          onValueChange={(value) => {
            if (value) setBrushColor(value);
          }}
          className="gap-1"
        >
          {colors.map((color) => (
            <ToggleGroupItem
              key={color}
              value={color}
              aria-label={`Color ${color}`}
              className="w-7 h-7 rounded-full p-0 border-2 data-[state=on]:border-primary"
              style={{ backgroundColor: color }}
            />
          ))}
        </ToggleGroup>
      </div>
      <div className="flex items-center gap-2 w-32">
        <Eraser className="h-5 w-5 text-muted-foreground" />
        <Slider
          min={1}
          max={20}
          step={1}
          value={[brushSize]}
          onValueChange={(value) => setBrushSize(value[0])}
        />
      </div>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" onClick={onUndo} aria-label="Undo">
          <Undo className="h-5 w-5" />
        </Button>
        <Button variant="ghost" size="icon" onClick={onClear} aria-label="Clear Canvas">
          <Trash2 className="h-5 w-5" />
        </Button>
      </div>
    </motion.div>
  );
}