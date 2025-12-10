import { create } from 'zustand';
import type { Player, Room, Stroke } from '@shared/types';
interface GameState {
  room: Room | null;
  player: Player | null;
  strokes: Stroke[];
  setRoom: (room: Room) => void;
  setPlayer: (player: Player) => void;
  addStrokes: (newStrokes: Stroke[]) => void;
  clearCanvas: () => void;
  updatePlayer: (playerId: string, updates: Partial<Player>) => void;
}
export const useGameStore = create<GameState>((set) => ({
  room: null,
  player: null,
  strokes: [],
  setRoom: (room) => set({ room }),
  setPlayer: (player) => set({ player }),
  addStrokes: (newStrokes) => set((state) => ({ strokes: [...state.strokes, ...newStrokes] })),
  clearCanvas: () => set({ strokes: [] }),
  updatePlayer: (playerId, updates) => set((state) => {
    if (!state.room) return {};
    const newPlayers = state.room.players.map(p => 
      p.id === playerId ? { ...p, ...updates } : p
    );
    return { room: { ...state.room, players: newPlayers } };
  }),
}));