import { create } from 'zustand';
import type { Player, Room, Stroke, Message } from '@shared/types';
interface GameState {
  room: Room | null;
  player: Player | null;
  strokes: Stroke[];
  messages: Message[];
  setRoom: (room: Room) => void;
  setPlayer: (player: Player) => void;
  setStrokes: (strokes: Stroke[]) => void;
  addStrokes: (newStrokes: Stroke[]) => void; // Kept for local drawing updates
  setMessages: (messages: Message[]) => void;
  undoStroke: () => void;
  clearCanvas: () => void;
  updatePlayer: (playerId: string, updates: Partial<Player>) => void;
}
export const useGameStore = create<GameState>((set) => ({
  room: null,
  player: null,
  strokes: [],
  messages: [],
  setRoom: (room) => set({ room }),
  setPlayer: (player) => set({ player }),
  setStrokes: (strokes) => set({ strokes }),
  addStrokes: (newStrokes) => set((state) => ({ strokes: [...state.strokes, ...newStrokes] })),
  setMessages: (messages) => set({ messages }),
  undoStroke: () => set((state) => ({ strokes: state.strokes.slice(0, -1) })),
  clearCanvas: () => set({ strokes: [] }),
  updatePlayer: (playerId, updates) => set((state) => {
    if (!state.room) return {};
    const newPlayers = state.room.players.map(p =>
      p.id === playerId ? { ...p, ...updates } : p
    );
    return { room: { ...state.room, players: newPlayers } };
  }),
}));