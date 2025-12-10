import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Toaster, toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import Confetti from 'react-confetti';
import { useWindowSize } from 'react-use';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Users, Crown, Pencil, Clock, Trophy, LogOut, CheckCircle } from 'lucide-react';
import { DrawCanvas } from '@/components/DrawCanvas';
import { GuessInput } from '@/components/GuessInput';
import { useGameStore } from '@/hooks/useGameStore';
import type { Room, ApiResponse, Stroke, Player } from '@shared/types';
const fetchRoom = async (roomId: string): Promise<Room> => {
  const res = await fetch(`/api/room/${roomId}`);
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ error: 'Failed to fetch room' }));
    throw new Error(errorData.error || 'Failed to fetch room');
  }
  const data: ApiResponse<Room> = await res.json();
  if (!data.success || !data.data) throw new Error(data.error || 'Failed to fetch room');
  return data.data;
};
const fetchUpdates = async (roomId: string, since: number, playerId: string): Promise<{ room: Room; strokes: Stroke[] }> => {
  const res = await fetch(`/api/room/${roomId}/updates?since=${since}&playerId=${playerId}`);
  const data: ApiResponse<{ room: Room; strokes: Stroke[] }> = await res.json();
  if (!data.success || !data.data) throw new Error(data.error || 'Failed to fetch updates');
  return data.data;
};
const getWordCategory = (word?: string): string => {
    if (!word) return '...';
    // This is a simple placeholder. A real implementation would use a word list with categories.
    const animalWords = ['cat', 'dog', 'fish', 'bird', 'duck'];
    if (animalWords.includes(word)) return 'Animal';
    return 'Object';
}
export function GameRoomPage() {
  const { id: roomId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { width, height } = useWindowSize();
  const { room, player, strokes, setRoom, addStrokes, clearCanvas } = useGameStore(state => ({
    room: state.room,
    player: state.player,
    strokes: state.strokes,
    setRoom: state.setRoom,
    addStrokes: state.addStrokes,
    clearCanvas: state.clearCanvas,
  }));
  const [showConfetti, setShowConfetti] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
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
        if (me) useGameStore.setState({ player: me });
        else {
            toast.error("You are not in this room. Redirecting...");
            setTimeout(() => navigate('/'), 2000);
        }
      }
    }
  }, [initialRoomData, setRoom, roomId, navigate]);
  useEffect(() => {
    if (!roomId || !player) return;
    const interval = setInterval(async () => {
      try {
        const data = await fetchUpdates(roomId, room?.sequence || 0, player.id);
        if (data.room.currentRound !== room?.currentRound) {
            clearCanvas();
        }
        setRoom(data.room);
        if (data.strokes.length > 0) {
          addStrokes(data.strokes);
        }
      } catch (e) {
        console.error('Failed to fetch updates:', e);
        toast.error('Connection lost, retrying...');
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [roomId, player, room?.sequence, room?.currentRound, setRoom, addStrokes, clearCanvas]);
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
    mutationFn: (stroke: Omit<Stroke, 'id' | 'seq'>) => fetch(`/api/room/${roomId}/strokes`, { method: 'POST', body: JSON.stringify({ stroke, playerId: player?.id }), headers: { 'Content-Type': 'application/json' } }),
  });
  const guessMutation = useMutation({
    mutationFn: async (guess: string): Promise<boolean> => {
      const res = await fetch(`/api/room/${roomId}/guess`, { method: 'POST', body: JSON.stringify({ guess, playerId: player?.id }), headers: { 'Content-Type': 'application/json' } });
      const data: ApiResponse<{ correct: boolean; player?: Player }> = await res.json();
      if (!data.success) {
        toast.error(data.error || 'Guess failed');
        return false;
      }
      if (data.data?.correct) {
        toast.success('You guessed it!');
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 5000);
        if (data.data.player) {
          useGameStore.getState().updatePlayer(data.data.player.id, data.data.player);
        }
        return true;
      }
      toast.warning('Not quite, try again!');
      return false;
    },
  });
  if (isLoading) return <div className="min-h-screen center-col bg-slate-50"><Skeleton className="h-64 w-full max-w-3xl" /></div>;
  if (error) return <div className="min-h-screen center-col bg-red-50 text-red-600">Error: {error.message}. <Button onClick={() => navigate('/')}>Go Home</Button></div>;
  if (!room || !player) return <div className="min-h-screen center-col">Joining room... If you are stuck, please go back and rejoin.</div>;
  const sortedPlayers = [...room.players].sort((a, b) => b.score - a.score);
  const renderLobby = () => (
    <div className="center-col space-y-8 text-center animate-fade-in">
      <h1 className="text-4xl font-bold">Waiting for players...</h1>
      <p className="text-muted-foreground">Room: <span className="font-bold text-foreground">{room.name}</span> ({roomId})</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
        <Card>
          <CardHeader><CardTitle>Players ({room.players.length}/8)</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {room.players.map(p => <li key={p.id} className="flex items-center justify-between">{p.name} {p.id === room.ownerId && <Crown className="w-4 h-4 text-yellow-500" />}</li>)}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Game Settings</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <p>Rounds: <Badge>{room.roundsTotal}</Badge></p>
            <p>Time per round: <Badge>{room.roundDuration}s</Badge></p>
          </CardContent>
        </Card>
      </div>
      {isOwner ? 
        <Button onClick={() => startGameMutation.mutate()} disabled={startGameMutation.isPending || room.players.length < 2} className="btn-gradient px-8 py-4 text-lg">Start Game</Button>
        : <Button disabled className="px-8 py-4 text-lg"><CheckCircle className="mr-2 h-4 w-4" /> Ready (Waiting for host)</Button>
      }
      {room.players.length < 2 && isOwner && <p className="text-sm text-muted-foreground">Need at least 2 players to start.</p>}
    </div>
  );
  const renderGame = () => (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 h-full">
      {/* Left Panel */}
      <div className="col-span-12 md:col-span-2 space-y-4">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Users className="w-5 h-5" /> Players</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {sortedPlayers.map(p => (
                <li key={p.id} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 truncate">
                    {p.id === room.ownerId && <Crown className="w-4 h-4 text-yellow-500 flex-shrink-0" />}
                    {p.id === room.currentDrawerId && <Pencil className="w-4 h-4 text-blue-500 flex-shrink-0" />}
                    <span className="truncate">{p.name}</span>
                  </span>
                  <Badge variant="secondary">{p.score}</Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
      {/* Center Panel */}
      <div className="col-span-12 md:col-span-8 flex flex-col gap-4 h-full min-h-[400px] md:min-h-0">
        <Card className="flex-grow flex flex-col">
          <CardHeader className="p-4 border-b">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                <span className="font-mono text-xl font-bold">{timeLeft}s</span>
                <Progress value={(timeLeft / room.roundDuration) * 100} className="w-20 md:w-32" />
              </div>
              <div className="text-center">
                <Badge variant="outline">{getWordCategory(room.currentWord)}</Badge>
                <AnimatePresence mode="wait">
                  <motion.p key={room.currentWordMask} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} className="text-2xl font-bold tracking-widest mt-1">
                    {isDrawer ? room.currentWord : room.currentWordMask}
                  </motion.p>
                </AnimatePresence>
              </div>
              <div className="text-right">
                <Badge>Round {room.currentRound}/{room.roundsTotal}</Badge>
              </div>
            </motion.div>
          </CardHeader>
          <CardContent className="p-2 flex-grow relative">
            <DrawCanvas isDrawer={isDrawer} onDraw={(stroke) => drawMutation.mutate(stroke)} strokes={strokes} className="w-full h-full" />
          </CardContent>
        </Card>
        {!isDrawer && <GuessInput onSubmit={(guess) => guessMutation.mutateAsync(guess)} disabled={guessMutation.isPending} />}
      </div>
      {/* Right Panel */}
      <div className="col-span-12 md:col-span-2 space-y-4">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Trophy className="w-5 h-5" /> Leaderboard</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {sortedPlayers.map((p, idx) => (
                <li key={p.id} className="flex items-center justify-between">
                  <span className="truncate">{idx + 1}. {p.name}</span>
                  <Badge variant="secondary">{p.score}</Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Button variant="outline" className="w-full" onClick={() => navigate('/')}><LogOut className="w-4 h-4 mr-2" /> Leave Room</Button>
      </div>
    </div>
  );
  const renderEndGame = () => (
    <div className="center-col space-y-8 text-center">
        <h1 className="text-5xl font-bold text-gradient">Game Over!</h1>
        <Card className="w-full max-w-md animate-scale-in">
            <CardHeader>
                <CardTitle className="flex items-center justify-center gap-2 text-2xl">
                    <Trophy className="w-8 h-8 text-yellow-400" /> Final Scores
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {sortedPlayers.map((p, idx) => (
                    <div key={p.id} className={`flex items-center justify-between p-3 rounded-lg ${idx === 0 ? 'bg-yellow-100 dark:bg-yellow-900/50' : ''}`}>
                        <div className="flex items-center gap-3">
                            <span className="font-bold text-lg w-6">{idx + 1}.</span>
                            <span className="font-medium">{p.name}</span>
                        </div>
                        <Badge variant={idx === 0 ? "default" : "secondary"} className="text-lg">{p.score}</Badge>
                    </div>
                ))}
            </CardContent>
        </Card>
        <Button onClick={() => navigate('/')} className="btn-gradient px-8 py-4 text-lg">Play Again</Button>
    </div>
  );
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-screen">
      <div className="py-6 h-full flex flex-col">
        {showConfetti && <Confetti width={width} height={height} recycle={false} onConfettiComplete={() => setShowConfetti(false)} />}
        <Toaster richColors />
        <AnimatePresence mode="wait">
          <motion.div key={room.state} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full">
            {room.state === 'lobby' && renderLobby()}
            {room.state === 'in-round' && renderGame()}
            {room.state === 'round-ended' && renderGame()}
            {room.state === 'ended' && renderEndGame()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}