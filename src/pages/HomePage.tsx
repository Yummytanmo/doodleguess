import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Paintbrush, Users, LogIn, PlayCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Toaster, toast } from 'sonner';
import type { ApiResponse, Room, Player } from '@shared/types';
export function HomePage() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Create Room State
  const [createRoomName, setCreateRoomName] = useState('');
  const [createPlayerName, setCreatePlayerName] = useState('Anonymous Painter');
  const [rounds, setRounds] = useState(3);
  const [duration, setDuration] = useState(60);
  // Join Room State
  const [joinRoomId, setJoinRoomId] = useState('');
  const [joinPlayerName, setJoinPlayerName] = useState('Anonymous Guesser');
  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createRoomName.trim() || !createPlayerName.trim()) {
      toast.error('Please fill in all fields.');
      return;
    }
    if (rounds < 1 || rounds > 10 || duration < 30 || duration > 120) {
      toast.error('Invalid game settings. Please check the values.');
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
        }),
      });
      const data: ApiResponse<{ room: Room; player: Player }> = await res.json();
      if (data.success && data.data) {
        sessionStorage.setItem(`doodleguess_player_${data.data.room.id}`, data.data.player.id);
        toast.success(`Room "${data.data.room.name}" created!`);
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
      toast.error('Please fill in all fields.');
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
        toast.success(`Joined room!`);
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
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center space-y-4 mb-12"
          >
            <div className="inline-block p-4 bg-gradient-to-r from-[#FF6B35] to-[#FFD44D] rounded-full shadow-lg">
              <Paintbrush className="h-12 w-12 text-white" />
            </div>
            <h1 className="text-5xl md:text-7xl font-display font-bold text-gray-800 dark:text-white">
              DoodleGuess
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              The fast-paced game of drawing and guessing. Create a room, invite your friends, and let the fun begin!
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="w-full max-w-md"
          >
            <Tabs defaultValue="create" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="create"><Users className="w-4 h-4 mr-2" />Create Room</TabsTrigger>
                <TabsTrigger value="join"><LogIn className="w-4 h-4 mr-2" />Join Room</TabsTrigger>
              </TabsList>
              <TabsContent value="create">
                <Card className="rounded-2xl shadow-soft">
                  <CardHeader>
                    <CardTitle>Create a New Room</CardTitle>
                    <CardDescription>Start a new game and invite others to join.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleCreateRoom} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="c-room-name">Room Name</Label>
                        <Input id="c-room-name" placeholder="My Awesome Game" value={createRoomName} onChange={e => setCreateRoomName(e.target.value)} required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="c-player-name">Your Name</Label>
                        <Input id="c-player-name" value={createPlayerName} onChange={e => setCreatePlayerName(e.target.value)} required />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="c-rounds">Rounds (1-10)</Label>
                          <Input id="c-rounds" type="number" min="1" max="10" value={rounds} onChange={e => setRounds(parseInt(e.target.value))} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="c-duration">Time (30-120s)</Label>
                          <Input id="c-duration" type="number" min="30" max="120" step="15" value={duration} onChange={e => setDuration(parseInt(e.target.value))} />
                        </div>
                      </div>
                      <Button type="submit" className="w-full btn-gradient text-base py-6" disabled={isSubmitting}>
                        {isSubmitting ? 'Creating...' : 'Create & Play'}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>
              <TabsContent value="join">
                <Card className="rounded-2xl shadow-soft">
                  <CardHeader>
                    <CardTitle>Join an Existing Room</CardTitle>
                    <CardDescription>Enter a room ID to join a game in progress.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleJoinRoom} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="j-room-id">Room ID</Label>
                        <Input id="j-room-id" placeholder="Enter Room ID" value={joinRoomId} onChange={e => setJoinRoomId(e.target.value)} required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="j-player-name">Your Name</Label>
                        <Input id="j-player-name" value={joinPlayerName} onChange={e => setJoinPlayerName(e.target.value)} required />
                      </div>
                      <Button type="submit" className="w-full btn-gradient text-base py-6" disabled={isSubmitting}>
                        {isSubmitting ? 'Joining...' : 'Join Game'}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
            <Button variant="outline" className="w-full mt-4" onClick={() => navigate('/room/DEMO123')}><PlayCircle className="w-4 h-4 mr-2" /> Try a Demo Room</Button>
          </motion.div>
          <footer className="absolute bottom-8 text-center text-muted-foreground/80">
            <p>Built with ❤️ at Cloudflare</p>
          </footer>
        </div>
      </div>
    </div>
  );
}