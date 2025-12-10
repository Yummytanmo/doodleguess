import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Paintbrush, Users, LogIn, PlayCircle, Upload, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Toaster, toast } from 'sonner';
import type { ApiResponse, Room, Player } from '@shared/types';
import { CATEGORIZED_WORDS, AI_MOCK_THEMES } from '@shared/mock-data';
export function HomePage() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lang] = useState('zh'); // Mock language state
  // Create Room State
  const [createRoomName, setCreateRoomName] = useState('');
  const [createPlayerName, setCreatePlayerName] = useState('匿名画家');
  const [rounds, setRounds] = useState(3);
  const [duration, setDuration] = useState(60);
  const [selectedThemeId, setSelectedThemeId] = useState('');
  const [customWords, setCustomWords] = useState<string[]>([]);
  const [aiPrompt, setAiPrompt] = useState('');
  // Join Room State
  const [joinRoomId, setJoinRoomId] = useState('');
  const [joinPlayerName, setJoinPlayerName] = useState('匿名猜画者');
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        let words: string[] = [];
        if (file.type === 'application/json') {
          const data = JSON.parse(content);
          words = Array.isArray(data) ? data : (Array.isArray(data.words) ? data.words : []);
        } else { // CSV
          words = content.split(/,|\n/).map(w => w.trim()).filter(Boolean);
        }
        if (words.length === 0 || !words.every(w => typeof w === 'string')) {
          throw new Error('Invalid file format. Must be an array of strings.');
        }
        setCustomWords(words);
        setSelectedThemeId('');
        toast.success(`成功上传 ${words.length} 个词 / Successfully uploaded ${words.length} words.`);
      } catch (error) {
        toast.error((error as Error).message);
      }
    };
    reader.readAsText(file);
  };
  const handleGenerateAiTheme = () => {
    const prompt = aiPrompt.trim();
    if (!prompt) return;
    const keywords = Object.keys(AI_MOCK_THEMES);
    const foundKeyword = keywords.find(k => prompt.includes(k));
    const words = AI_MOCK_THEMES[foundKeyword || '默认'];
    setCustomWords(words);
    setSelectedThemeId('');
    toast.success(`AI 已生成 ${words.length} 个词 / AI generated ${words.length} words.`);
  };
  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createRoomName.trim() || !createPlayerName.trim()) {
      toast.error('请填写所有字段 / Please fill in all fields.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomName: createRoomName,
          playerName: createPlayerName,
          roundsTotal: rounds,
          roundDuration: duration,
          themeId: customWords.length > 0 ? undefined : selectedThemeId || undefined,
          customWords: customWords.length > 0 ? customWords : undefined,
        }),
      });
      const data: ApiResponse<{ room: Room; player: Player }> = await res.json();
      if (data.success && data.data) {
        sessionStorage.setItem(`doodleguess_player_${data.data.room.id}`, data.data.player.id);
        toast.success(`房间 "${data.data.room.name}" 已��建! / Room created!`);
        navigate(`/room/${data.data.room.id}`);
      } else {
        throw new Error(data.error || 'Failed to create room');
      }
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinRoomId.trim() || !joinPlayerName.trim()) {
      toast.error('请填写所有字段 / Please fill in all fields.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/room/${joinRoomId.toUpperCase()}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName: joinPlayerName }),
      });
      const data: ApiResponse<{ room: Room; player: Player }> = await res.json();
      if (data.success && data.data) {
        sessionStorage.setItem(`doodleguess_player_${data.data.room.id}`, data.data.player.id);
        toast.success(`已加入房间! / Joined room!`);
        navigate(`/room/${data.data.room.id}`);
      } else {
        throw new Error(data.error || 'Failed to join room');
      }
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <div className="min-h-screen w-full bg-amber-50 dark:bg-gray-900">
      <ThemeToggle />
      <Toaster richColors />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-16 md:py-24 lg:py-32 flex flex-col items-center justify-center min-h-screen">
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="text-center space-y-4 mb-12">
            <div className="inline-block p-4 bg-gradient-to-r from-[#FF6B35] to-[#FFD44D] rounded-full shadow-lg"><Paintbrush className="h-12 w-12 text-white" /></div>
            <h1 className="text-5xl md:text-7xl font-display font-bold text-gray-800 dark:text-white">{lang === 'zh' ? '画猜大师' : 'DoodleGuess'}</h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">{lang === 'zh' ? '��个快节奏的绘画和猜词游戏。创建房间���邀请朋友，开始狂欢吧！' : 'The fast-paced game of drawing and guessing. Create a room, invite your friends, and let the fun begin!'}</p>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="w-full max-w-md">
            <Tabs defaultValue="create" className="w-full">
              <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="create"><Users className="w-4 h-4 mr-2" />{lang === 'zh' ? '创建房间' : 'Create Room'}</TabsTrigger><TabsTrigger value="join"><LogIn className="w-4 h-4 mr-2" />{lang === 'zh' ? '加入房间' : 'Join Room'}</TabsTrigger></TabsList>
              <TabsContent value="create">
                <Card className="rounded-2xl shadow-soft"><CardHeader><CardTitle>{lang === 'zh' ? '创建新房间' : 'Create a New Room'}</CardTitle><CardDescription>{lang === 'zh' ? '开始新游戏并邀请他人加入。' : 'Start a new game and invite others to join.'}</CardDescription></CardHeader>
                  <CardContent>
                    <form onSubmit={handleCreateRoom} className="space-y-4">
                      <div className="space-y-2"><Label htmlFor="c-room-name">{lang === 'zh' ? '房间名' : 'Room Name'}</Label><Input id="c-room-name" placeholder={lang === 'zh' ? '我的欢��派对' : 'My Awesome Game'} value={createRoomName} onChange={e => setCreateRoomName(e.target.value)} required /></div>
                      <div className="space-y-2"><Label htmlFor="c-player-name">{lang === 'zh' ? '你的名字' : 'Your Name'}</Label><Input id="c-player-name" value={createPlayerName} onChange={e => setCreatePlayerName(e.target.value)} required /></div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2"><Label htmlFor="c-rounds">{lang === 'zh' ? '回合 (1-10)' : 'Rounds (1-10)'}</Label><Input id="c-rounds" type="number" min="1" max="10" value={rounds} onChange={e => setRounds(parseInt(e.target.value))} /></div>
                        <div className="space-y-2"><Label htmlFor="c-duration">{lang === 'zh' ? '时间 (30-120s)' : 'Time (30-120s)'}</Label><Input id="c-duration" type="number" min="30" max="120" step="15" value={duration} onChange={e => setDuration(parseInt(e.target.value))} /></div>
                      </div>
                      <div className="space-y-2"><Label>{lang === 'zh' ? '选择主题' : 'Select Theme'}</Label>
                        <Select value={customWords.length > 0 ? 'custom' : selectedThemeId} onValueChange={v => { if (v !== 'custom') { setSelectedThemeId(v); setCustomWords([]); } }}><SelectTrigger><SelectValue placeholder={lang === 'zh' ? '默认主题' : 'Default Theme'} /></SelectTrigger>
                          <SelectContent>{CATEGORIZED_WORDS.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name_zh} / {cat.name_en}</SelectItem>)}{customWords.length > 0 && <SelectItem value="custom" disabled>{lang === 'zh' ? `自定义 (${customWords.length}词)` : `Custom (${customWords.length} words)`}</SelectItem>}</SelectContent></Select>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <Dialog><DialogTrigger asChild><Button variant="outline" size="sm"><Upload className="w-4 h-4 mr-2" />{lang === 'zh' ? '上传' : 'Upload'}</Button></DialogTrigger>
                            <DialogContent><DialogHeader><DialogTitle>{lang === 'zh' ? '上传自定义主题' : 'Upload Custom Theme'}</DialogTitle><DialogDescription>{lang === 'zh' ? '上传一个JSON��CSV文件，其中包含单词列表。' : 'Upload a JSON or CSV file with a list of words.'}</DialogDescription></DialogHeader><Input type="file" accept=".json,.csv" onChange={handleFileChange} /></DialogContent></Dialog>
                          <Dialog><DialogTrigger asChild><Button variant="outline" size="sm"><Sparkles className="w-4 h-4 mr-2" />{lang === 'zh' ? 'AI 生成' : 'AI Generate'}</Button></DialogTrigger>
                            <DialogContent><DialogHeader><DialogTitle>{lang === 'zh' ? 'AI 生成主题' : 'AI Generate Theme'}</DialogTitle><DialogDescription>{lang === 'zh' ? '输入一个提示，AI会为你���成词库。' : 'Enter a prompt and AI will generate words for you.'}</DialogDescription></DialogHeader><Textarea placeholder={lang === 'zh' ? "例如��生成10个关于太空的词" : "e.g., Generate 10 words about space"} value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} /><DialogFooter><Button onClick={handleGenerateAiTheme}>{lang === 'zh' ? '生成' : 'Generate'}</Button></DialogFooter></DialogContent></Dialog>
                        </div>
                      </div>
                      <Button type="submit" className="w-full btn-gradient text-base py-6" disabled={isSubmitting}>{isSubmitting ? (lang === 'zh' ? '创建中...' : 'Creating...') : (lang === 'zh' ? '创建并开始' : 'Create & Play')}</Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>
              <TabsContent value="join">
                <Card className="rounded-2xl shadow-soft"><CardHeader><CardTitle>{lang === 'zh' ? '加入已有房间' : 'Join an Existing Room'}</CardTitle><CardDescription>{lang === 'zh' ? '输入房间ID加入游戏。' : 'Enter a room ID to join a game.'}</CardDescription></CardHeader>
                  <CardContent>
                    <form onSubmit={handleJoinRoom} className="space-y-4">
                      <div className="space-y-2"><Label htmlFor="j-room-id">{lang === 'zh' ? '房间ID' : 'Room ID'}</Label><Input id="j-room-id" placeholder={lang === 'zh' ? '输入房间ID' : 'Enter Room ID'} value={joinRoomId} onChange={e => setJoinRoomId(e.target.value)} required /></div>
                      <div className="space-y-2"><Label htmlFor="j-player-name">{lang === 'zh' ? '你的名字' : 'Your Name'}</Label><Input id="j-player-name" value={joinPlayerName} onChange={e => setJoinPlayerName(e.target.value)} required /></div>
                      <Button type="submit" className="w-full btn-gradient text-base py-6" disabled={isSubmitting}>{isSubmitting ? (lang === 'zh' ? '加入中...' : 'Joining...') : (lang === 'zh' ? '加入游戏' : 'Join Game')}</Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
            <Button variant="outline" className="w-full mt-4" onClick={() => navigate('/room/DEMO123')}><PlayCircle className="w-4 h-4 mr-2" />{lang === 'zh' ? '体验演示房间' : 'Try a Demo Room'}</Button>
          </motion.div>
          <footer className="absolute bottom-8 text-center text-muted-foreground/80"><p>Built with ❤️ at Cloudflare</p></footer>
        </div>
      </div>
    </div>
  );
}