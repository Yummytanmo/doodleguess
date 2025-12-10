import type { DemoItem, GlobalPlayer } from './types';
export const MOCK_ITEMS: DemoItem[] = [
  { id: '1', name: 'Demo Item A', value: 42 },
  { id: '2', name: 'Demo Item B', value: 73 }
];
export const CATEGORIZED_WORDS = [
    { category: 'Animal', words: ['cat', 'dog', 'fish', 'bird', 'duck', 'lion', 'tiger', 'bear', 'elephant', 'monkey'] },
    { category: 'Object', words: ['house', 'car', 'book', 'chair', 'key', 'door', 'bed', 'cup', 'ball', 'hat', 'shoe', 'boat'] },
    { category: 'Food', words: ['apple', 'cake', 'pizza', 'banana', 'bread', 'cheese', 'sushi', 'taco'] },
    { category: 'Nature', words: ['sun', 'tree', 'flower', 'moon', 'star', 'bridge', 'river', 'mountain'] },
    { category: 'Action', words: ['jump', 'run', 'swim', 'fly', 'dance', 'sing'] },
    { category: 'Place', words: ['castle', 'school', 'beach', 'city', 'forest'] },
    { category: 'Technology', words: ['plane', 'ship', 'bicycle', 'computer', 'phone', 'robot'] }
];
export const WORD_BANK = CATEGORIZED_WORDS.flatMap(c => c.words);
export const MOCK_GLOBAL_PLAYERS: GlobalPlayer[] = [
  { id: '1', name: 'ArtistPro', score: 15230, rank: 1 },
  { id: '2', name: 'DoodleMaster', score: 14880, rank: 2 },
  { id: '3', name: 'Sketchy', score: 14510, rank: 3 },
  { id: '4', name: 'GuesserGod', score: 13990, rank: 4 },
  { id: '5', name: 'CanvasClown', score: 13500, rank: 5 },
  { id: '6', name: 'LineKing', score: 12800, rank: 6 },
  { id: '7', name: 'PixelPioneer', score: 12250, rank: 7 },
  { id: '8', name: 'QuickDraw', score: 11780, rank: 8 },
  { id: '9', name: 'ArtfulDodger', score: 11200, rank: 9 },
  { id: '10', name: 'ColorCrusader', score: 10950, rank: 10 },
  { id: '11', name: 'InkWizard', score: 10500, rank: 11 },
  { id: '12', name: 'BrushNinja', score: 9800, rank: 12 },
  { id: '13', name: 'ShadyArtist', score: 9230, rank: 13 },
  { id: '14', name: 'ScribbleScout', score: 8800, rank: 14 },
  { id: '15', name: 'VanDoodle', score: 8150, rank: 15 },
];