import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Toaster, toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import Confetti from 'react-confetti';
import { useWindowSize } from 'react-use';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Drawer, DrawerContent, DrawerTrigger } from '@/components/ui/drawer';
import { Users, Crown, Pencil, Clock, Trophy, LogOut, CheckCircle, MessageSquare, Brush, Info } from 'lucide-react';
import { DrawCanvas } from '@/components/DrawCanvas';
import { GuessInput } from '@/components/GuessInput';
import { DrawTools } from '@/components/DrawTools';
import { ChatPanel } from '@/components/ChatPanel';
import { ReplayModal } from '@/components/ReplayModal';
import { useGameStore } from '@/hooks/useGameStore';
import { useBrushStore } from '@/hooks/useBrushStore';
import { useIsMobile } from '@/hooks/use-mobile';
import type { Room, ApiResponse, Stroke, Player, Message } from '@shared/types';
import { CATEGORIZED_WORDS } from '@shared/mock-data';
const fetchRoom = async (roomId: string): Promise<Room> => {
  const res = await fetch(`/api/room/${roomId}`);
  if (!res.ok) throw new Error('Failed to fetch room');
  const data: ApiResponse<Room> = await res.json();
  if (!data.success || !data.data) throw new Error(data.error || 'Failed to fetch room');
  return data.data;
};
const fetchUpdates = async (roomId: string, playerId: string): Promise<{ room: Room; strokes: Stroke[]; messages: Message[] }> => {
  const res = await fetch(`/api/room/${roomId}/updates?playerId=${playerId}`);
  const data: ApiResponse<{ room: Room; strokes: Stroke[], messages: Message[] }> = await res.json();
  if (!data.success || !data.data) throw new Error(data.error || 'Failed to fetch updates');
  return data.data;
};
const getWordCategory = (word?: string): string => {
    if (!word) return '...';
    const entry = CATEGORIZED_WORDS.find(cat => cat.words.includes(word.toLowerCase()));
    return entry ? `${entry.name_zh} / ${entry.name_en}` : '神秘 / Mystery';
}
export function GameRoomPage() {
  const { id: roomId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { width, height } = useWindowSize();
  const isMobile = useIsMobile();
  const [lang] = useState('zh'); // Mock language state
  // Zustand State
  const room = useGameStore(s => s.room);
  const player = useGameStore(s => s.player);
  const strokes = useGameStore(s => s.strokes);
  const setRoom = useGameStore(s => s.setRoom);
  const setPlayer = useGameStore(s => s.setPlayer);
  const setStrokes = useGameStore(s => s.setStrokes);
  const addStrokes = useGameStore(s => s.addStrokes);
  const setMessages = useGameStore(s => s.setMessages);
  const undoStroke = useGameStore(s => s.undoStroke);
  const clearCanvas = useGameStore(s => s.clearCanvas);
  const updatePlayer = useGameStore(s => s.updatePlayer);
  const { brushColor, brushSize } = useBrushStore();
  const [showConfetti, setShowConfetti] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const themeDisplayName = useMemo(() => {
    // If there's no theme object, show default
    if (!room?.theme) return lang === 'zh' ? '默认' : 'Default';
    // Narrow safely using 'in' checks
    if ('name' in room.theme && (room.theme as any).name) return (room.theme as any).name;
    if ('customWords' in room.theme && (room.theme as any).customWords) return lang === 'zh' ? '自定义' : 'Custom';
    return lang === 'zh' ? '默认' : 'Default';
  }, [room?.theme, lang]);
  const { data: initialRoomData, isLoading, error } = useQuery({
    queryKey: ['room', roomId],
    queryFn: () => fetchRoom(roomId!),
    enabled: !!roomId && !room,
    refetchOnWindowFocus: false,
  });
  useEffect(() => {
    if (initialRoomData) {
      setRoom(initialRoomData);
      const storedPlayerId = sessionStorage.getItem(`doodleguess_player_${roomId}`);
      if (storedPlayerId) {
        const me = initialRoomData.players.find(p => p.id === storedPlayerId);
        if (me) setPlayer(me);
        else {
            toast.error("你不在这个房间。正在重定向... / You are not in this room. Redirecting...");
            setTimeout(() => navigate('/'), 2000);
        }
      }
    }
  }, [initialRoomData, setRoom, setPlayer, roomId, navigate]);
  useEffect(() => {
    if (!roomId || !player) return;
    const interval = setInterval(async () => {
      try {
        const data = await fetchUpdates(roomId, player.id);
        setRoom(data.room);
        setStrokes(data.strokes);
        setMessages(data.messages);
      } catch (e) {
        console.error('Failed to fetch updates:', e);
      }
    }, 1200);
    return () => clearInterval(interval);
  }, [roomId, player, setRoom, setStrokes, setMessages]);
  useEffect(() => {
    if (room?.state === 'in-round' && room.roundEndsAt) {
      const updateTimer = () => {
        const remaining = Math.max(0, Math.round((room.roundEndsAt! - Date.now()) / 1000));
        setTimeLeft(remaining);
      };
      updateTimer();
      const timerInterval = setInterval(updateTimer, 1000);
      return () => clearInterval(timerInterval);
    }
  }, [room?.state, room?.roundEndsAt]);
  const isDrawer = useMemo(() => player?.id === room?.currentDrawerId, [player, room]);
  const isOwner = useMemo(() => player?.id === room?.ownerId, [player, room]);
  const startGameMutation = useMutation({
    mutationFn: () => fetch(`/api/room/${roomId}/start`, { method: 'POST', body: JSON.stringify({ playerId: player?.id }), headers: { 'Content-Type': 'application/json' } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['room', roomId] }),
    onError: (e: Error) => toast.error(e.message),
  });
  const drawMutation = useMutation({
    mutationFn: (stroke: Omit<Stroke, 'id' | 'seq'>) => {
      addStrokes([ { ...stroke, id: 'local', seq: 9999 } ]);
      return fetch(`/api/room/${roomId}/strokes`, { method: 'POST', body: JSON.stringify({ stroke, playerId: player?.id }), headers: { 'Content-Type': 'application/json' } });
    }
  });
  const clearMutation = useMutation({
    mutationFn: () => fetch(`/api/room/${roomId}/clear`, { method: 'POST', body: JSON.stringify({ playerId: player?.id }), headers: { 'Content-Type': 'application/json' } }),
    onSuccess: () => clearCanvas(),
    onError: () => toast.error('无法清除画布 / Failed to clear canvas.'),
  });
  const guessMutation = useMutation({
    mutationFn: async (guess: string): Promise<boolean> => {
      const res = await fetch(`/api/room/${roomId}/guess`, { method: 'POST', body: JSON.stringify({ guess, playerId: player?.id }), headers: { 'Content-Type': 'application/json' } });
      const data: ApiResponse<{ correct: boolean; player?: Player }> = await res.json();
      if (!data.success) {
        toast.error(data.error || '提交失败 / Guess failed');
        return false;
      }
      if (data.data?.correct) {
        toast.success('你猜对了! / You guessed it!');
        setShowConfetti(true);
        if (data.data.player) updatePlayer(data.data.player.id, data.data.player);
        return true;
      }
      toast.warning('不对哦，再试试! / Not quite, try again!');
      return false;
    },
  });
  if (isLoading) return <div className="min-h-screen center-col bg-slate-50"><Skeleton className="h-64 w-full max-w-3xl" /></div>;
  if (error) return <div className="min-h-screen center-col bg-red-50 text-red-600">Error: {error.message}. <Button onClick={() => navigate('/')}>返回首页 / Go Home</Button></div>;
  if (!room || !player) return <div className="min-h-screen center-col">正在加入房间... / Joining room...</div>;
  const sortedPlayers = [...room.players].sort((a, b) => b.score - a.score);


  const renderLobby = () => (
    <div className="center-col space-y-8 text-center animate-fade-in">
      <h1 className="text-4xl font-bold">{lang === 'zh' ? '等待玩家加入...' : 'Waiting for players...'}</h1>
      <p className="text-muted-foreground">{lang === 'zh' ? '房间' : 'Room'}: <span className="font-bold text-foreground">{room.name}</span> ({roomId})</p>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-4xl">
        <Card><CardHeader><CardTitle>{lang === 'zh' ? `玩家 (${room.players.length}/8)` : `Players (${room.players.length}/8)`}</CardTitle></CardHeader><CardContent><ul className="space-y-2">{room.players.map(p => <li key={p.id} className="flex items-center justify-between">{p.name} {p.id === room.ownerId && <Crown className="w-4 h-4 text-yellow-500" />}</li>)}</ul></CardContent></Card>
        <Card><CardHeader><CardTitle>{lang === 'zh' ? '游戏设置' : 'Game Settings'}</CardTitle></CardHeader><CardContent className="space-y-2 text-left">
            <div className="flex items-center justify-between"><span>{lang === 'zh' ? '回合数:' : 'Rounds:'}</span><Badge>{room.roundsTotal}</Badge></div>
            <div className="flex items-center justify-between"><span>{lang === 'zh' ? '每回合时间:' : 'Time per round:'}</span><Badge>{room.roundDuration}s</Badge></div>
        </CardContent></Card>
        <Card><CardHeader><CardTitle>{lang === 'zh' ? '当前主题' : 'Current Theme'}</CardTitle></CardHeader><CardContent><p className="font-medium">{themeDisplayName}</p></CardContent></Card>
      </div>
      {isOwner ? <Button onClick={() => startGameMutation.mutate()} disabled={startGameMutation.isPending || room.players.length < 2} className="btn-gradient px-8 py-4 text-lg">{lang === 'zh' ? '开始游戏' : 'Start Game'}</Button> : <Button disabled className="px-8 py-4 text-lg"><CheckCircle className="mr-2 h-4 w-4" />{lang === 'zh' ? '准备就绪' : 'Ready'}</Button>}
      {room.players.length < 2 && isOwner && <p className="text-sm text-muted-foreground">{lang === 'zh' ? '至少需要2名玩家才能开始。' : 'Need at least 2 players to start.'}</p>}
    </div>
  );
  const renderGameContent = () => (
    <>
      <div className="col-span-12 md:col-span-2 space-y-4">
        <Card><CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Users className="w-5 h-5" />{lang === 'zh' ? '玩家' : 'Players'}</CardTitle></CardHeader><CardContent><ul className="space-y-2 text-sm">{sortedPlayers.map(p => (<li key={p.id} className="flex items-center justify-between"><span className="flex items-center gap-2 truncate">{p.id === room.ownerId && <Crown className="w-4 h-4 text-yellow-500 flex-shrink-0" />}{p.id === room.currentDrawerId && <Pencil className="w-4 h-4 text-blue-500 flex-shrink-0" />}<span className="truncate">{p.name}</span></span><Badge variant="secondary">{p.score}</Badge></li>))}</ul></CardContent></Card>
      </div>
      <div className="col-span-12 md:col-span-8 flex flex-col gap-4 h-full min-h-[400px] md:min-h-0">
        <Card className="flex-grow flex flex-col"><CardHeader className="p-4 border-b"><motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-between items-center"><div className="flex items-center gap-2"><Clock className="w-5 h-5" /><span className="font-mono text-xl font-bold">{timeLeft}s</span><Progress value={(timeLeft / room.roundDuration) * 100} className="w-20 md:w-32" /></div><div className="text-center"><Badge variant="outline">{getWordCategory(room.currentWord)}</Badge><AnimatePresence mode="wait"><motion.p key={room.currentWordMask} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} className="text-2xl font-bold tracking-widest mt-1">{isDrawer ? room.currentWord : room.currentWordMask}</motion.p></AnimatePresence></div><div className="text-right"><Badge>{lang === 'zh' ? '回合' : 'Round'} {room.currentRound}/{room.roundsTotal}</Badge></div></motion.div></CardHeader><CardContent className="p-2 flex-grow relative"><DrawCanvas isDrawer={isDrawer} onDraw={(stroke) => drawMutation.mutate(stroke)} strokes={strokes} brushColor={brushColor} brushSize={brushSize} className="w-full h-full" /></CardContent></Card>
        {isDrawer && !isMobile && <DrawTools onUndo={undoStroke} onClear={() => clearMutation.mutate()} />}
        {!isDrawer && <GuessInput onSubmit={(guess) => guessMutation.mutateAsync(guess)} disabled={guessMutation.isPending} />}
      </div>
      <div className="col-span-12 md:col-span-2 space-y-4 h-full flex flex-col">
        <Card className="flex-grow flex flex-col"><CardHeader><CardTitle className="flex items-center gap-2 text-lg"><MessageSquare className="w-5 h-5" />{lang === 'zh' ? '聊天' : 'Chat'}</CardTitle></CardHeader><CardContent className="flex-grow"><ChatPanel roomId={roomId!} playerId={player.id} /></CardContent></Card>
        <Button variant="outline" className="w-full" onClick={() => navigate('/')}><LogOut className="w-4 h-4 mr-2" />{lang === 'zh' ? '离开' : 'Leave'}</Button>
      </div>
    </>
  );
  const renderGame = () => (
    isMobile ? (
      <div className="flex flex-col h-full gap-4">
        <div className="flex-grow flex flex-col gap-4 min-h-0">
          <Card className="flex-grow flex flex-col"><CardHeader className="p-2 border-b"><motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-between items-center text-xs"><div className="flex items-center gap-1"><Clock className="w-4 h-4" /><span className="font-mono font-bold">{timeLeft}s</span></div><div className="text-center"><Badge variant="outline" className="text-xs">{getWordCategory(room.currentWord)}</Badge><p className="text-lg font-bold tracking-widest">{isDrawer ? room.currentWord : room.currentWordMask}</p></div><Badge className="text-xs">R {room.currentRound}/{room.roundsTotal}</Badge></motion.div></CardHeader><CardContent className="p-1 flex-grow relative"><DrawCanvas isDrawer={isDrawer} onDraw={(stroke) => drawMutation.mutate(stroke)} strokes={strokes} brushColor={brushColor} brushSize={brushSize} className="w-full h-full" /></CardContent></Card>
          {!isDrawer && <GuessInput onSubmit={(guess) => guessMutation.mutateAsync(guess)} disabled={guessMutation.isPending} />}
        </div>
        <Drawer>
          <div className="flex justify-around">
            <>
              {isDrawer && <DrawerTrigger asChild><Button variant="outline"><Brush className="mr-2 h-4 w-4" />{lang === 'zh' ? '工具' : 'Tools'}</Button></DrawerTrigger>}
              <DrawerTrigger asChild><Button variant="outline"><MessageSquare className="mr-2 h-4 w-4" />{lang === 'zh' ? '聊天' : 'Chat'}</Button></DrawerTrigger>
              <DrawerTrigger asChild><Button variant="outline"><Users className="mr-2 h-4 w-4" />{lang === 'zh' ? '玩家' : 'Players'}</Button></DrawerTrigger>
            </>
          </div>
          <DrawerContent className="p-4">
            {isDrawer && <DrawTools onUndo={undoStroke} onClear={() => clearMutation.mutate()} className="mb-4" />}
            <div className="h-64"><ChatPanel roomId={roomId!} playerId={player.id} /></div>
          </DrawerContent>
        </Drawer>
      </div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 h-full">{renderGameContent()}</div>
    )
  );
  const renderEndGame = () => (
    <div className="center-col space-y-8 text-center">
        <h1 className="text-5xl font-bold text-gradient">{lang === 'zh' ? '游戏结束!' : 'Game Over!'}</h1>
        <Card className="w-full max-w-md animate-scale-in"><CardHeader><CardTitle className="flex items-center justify-center gap-2 text-2xl"><Trophy className="w-8 h-8 text-yellow-400" />{lang === 'zh' ? '最终得分' : 'Final Scores'}</CardTitle></CardHeader><CardContent className="space-y-4">{sortedPlayers.map((p, idx) => (<div key={p.id} className={`flex items-center justify-between p-3 rounded-lg ${idx === 0 ? 'bg-yellow-100 dark:bg-yellow-900/50' : ''}`}><div className="flex items-center gap-3"><span className="font-bold text-lg w-6">{idx + 1}.</span><span className="font-medium">{p.name}</span></div><Badge variant={idx === 0 ? "default" : "secondary"} className="text-lg">{p.score}</Badge></div>))}</CardContent></Card>
        <div className="flex gap-4"><Button onClick={() => navigate('/')} className="btn-gradient px-8 py-4 text-lg">{lang === 'zh' ? '再玩一次' : 'Play Again'}</Button><Button onClick={() => navigate('/leaderboard')} variant="outline" className="px-8 py-4 text-lg">{lang === 'zh' ? '查看排行榜' : 'View Leaderboard'}</Button></div>
    </div>
  );
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-screen">
      <div className="py-6 h-full flex flex-col">
        {showConfetti && <Confetti width={width} height={height} recycle={false} onConfettiComplete={() => setShowConfetti(false)} />}
        <Toaster richColors />
        <ReplayModal isOpen={room.state === 'round-ended'} onClose={() => {}} strokes={strokes} word={room.currentWord} />
        <AnimatePresence mode="wait">
          <motion.div key={room.state} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full">
            {room.state === 'lobby' && renderLobby()}
            {(room.state === 'in-round' || room.state === 'round-ended') && renderGame()}
            {room.state === 'ended' && renderEndGame()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}