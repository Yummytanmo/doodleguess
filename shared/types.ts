export interface DemoItem {
  id: string;
  name: string;
  value: number;
}
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}
// DoodleGuess Types
export interface Player {
  id: string;
  name:string;
  score: number;
}
export interface Stroke {
  id: string;
  points: {x: number; y: number}[];
  color: string;
  size: number;
  timestamp: number;
  seq: number;
}
export type GameState = 'lobby' | 'in-round' | 'round-ended' | 'ended';
export interface Message {
  id: string;
  playerId: string;
  text: string;
  timestamp: number;
}
export interface Theme {
  id: string;
  name: string;
  words: string[];
}
export interface Room {
  id: string;
  name: string;
  players: Player[];
  ownerId: string;
  state: GameState;
  currentRound: number;
  roundsTotal: number;
  roundDuration: number; // in seconds
  currentWord?: string;
  currentWordMask?: string;
  currentDrawerId?: string;
  roundEndsAt?: number; // timestamp
  sequence: number;
  roundGuessed?: boolean;
  messages?: Message[];
  theme?: Theme | { customWords: string[] };
}
export interface GlobalPlayer {
  id: string;
  name: string;
  score: number;
  rank: number;
}
export type Translations = { [key: string]: { en: string; zh: string; } };