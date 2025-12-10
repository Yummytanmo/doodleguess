import { create } from 'zustand';
interface BrushState {
  brushColor: string;
  brushSize: number;
  setBrushColor: (color: string) => void;
  setBrushSize: (size: number) => void;
  resetBrush: () => void;
}
export const useBrushStore = create<BrushState>((set) => ({
  brushColor: '#000000',
  brushSize: 5,
  setBrushColor: (color) => set({ brushColor: color }),
  setBrushSize: (size) => set({ brushSize: size }),
  resetBrush: () => set({ brushColor: '#000000', brushSize: 5 }),
}));