import type { DemoItem, GlobalPlayer } from './types';
export const MOCK_ITEMS: DemoItem[] = [
  { id: '1', name: 'Demo Item A', value: 42 },
  { id: '2', name: 'Demo Item B', value: 73 }
];
export const CATEGORIZED_WORDS = [
    { id: 'animal', name_zh: '动物', name_en: 'Animal', words: ['猫', '狗', '鱼', '鸟', '鸭子', '狮子', '老虎', '���', '大象', '猴子', 'cat', 'dog', 'fish', 'bird', 'duck', 'lion', 'tiger', 'bear', 'elephant', 'monkey'] },
    { id: 'object', name_zh: '物体', name_en: 'Object', words: ['房子', '车', '书', '椅子', '钥匙', '门', '床', '杯子', '球', '帽子', '鞋', '船', 'house', 'car', 'book', 'chair', 'key', 'door', 'bed', 'cup', 'ball', 'hat', 'shoe', 'boat'] },
    { id: 'food', name_zh: '食物', name_en: 'Food', words: ['苹果', '蛋糕', '披��', '香蕉', '面包', '奶酪', '寿司', '塔可', 'apple', 'cake', 'pizza', 'banana', 'bread', 'cheese', 'sushi', 'taco'] },
    { id: 'nature', name_zh: '自然', name_en: 'Nature', words: ['太阳', '树', '花', '���亮', '星星', '桥', '河', '山', 'sun', 'tree', 'flower', 'moon', 'star', 'bridge', 'river', 'mountain'] },
    { id: 'action', name_zh: '动��', name_en: 'Action', words: ['跳', '跑', '游泳', '���', '跳舞', '唱歌', 'jump', 'run', 'swim', 'fly', 'dance', 'sing'] },
    { id: 'place', name_zh: '地点', name_en: 'Place', words: ['城堡', '学校', '海滩', '城市', '森林', 'castle', 'school', 'beach', 'city', 'forest'] },
    { id: 'technology', name_zh: '科技', name_en: 'Technology', words: ['飞机', '轮船', '自行车', '��脑', '手机', '机器人', 'plane', 'ship', 'bicycle', 'computer', 'phone', 'robot'] }
];
export const WORD_BANK = CATEGORIZED_WORDS.flatMap(c => c.words);
export const AI_MOCK_THEMES: { [key: string]: string[] } = {
  '太空': ['星星', '���球', '火箭', '月亮', '飞碟', '宇航员', '黑��', '星云', '彗星', '空间站'],
  '海洋': ['鱼', '鲨鱼', '海豚', '鲸鱼', '海龟', '珊瑚', '海星', '潜水艇', '船', '灯塔'],
  '森林': ['树', '熊', '鹿', '狐狸', '猫���鹰', '蘑菇', '帐篷', '篝火', '小溪', '背��客'],
  '食物': ['披萨', '汉堡', '寿司', '冰淇淋', '蛋糕', '薯��', '甜甜圈', '面条', '沙拉', '咖啡'],
  '默认': WORD_BANK.slice(0, 20),
};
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