import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowLeft, Trophy } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import type { ApiResponse, GlobalPlayer } from '@shared/types';
const fetchLeaderboard = async (): Promise<GlobalPlayer[]> => {
  const res = await fetch('/api/leaderboard');
  const data: ApiResponse<GlobalPlayer[]> = await res.json();
  if (!data.success || !data.data) throw new Error('Failed to fetch leaderboard');
  return data.data.sort((a, b) => a.rank - b.rank);
};
export function LeaderboardPage() {
  const { data: players, isLoading } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: fetchLeaderboard,
  });
  const topThree = players?.slice(0, 3) || [];
  const others = players?.slice(3) || [];
  const getRankBadge = (rank: number) => {
    if (rank === 1) return 'bg-gradient-to-r from-yellow-400 to-amber-500 text-white';
    if (rank === 2) return 'bg-gradient-to-r from-slate-300 to-slate-400 text-white';
    if (rank === 3) return 'bg-gradient-to-r from-orange-400 to-yellow-600 text-white';
    return 'bg-muted text-muted-foreground';
  };
  return (
    <div className="min-h-screen bg-amber-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-16 md:py-24">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center space-y-4 mb-12"
          >
            <div className="inline-block p-4 bg-gradient-to-r from-[#FF6B35] to-[#FFD44D] rounded-full shadow-lg">
              <Trophy className="h-12 w-12 text-white" />
            </div>
            <h1 className="text-5xl md:text-7xl font-display font-bold text-gray-800 dark:text-white">
              Global Leaderboard
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground">See who are the best DoodleGuess masters!</p>
            <Button asChild variant="ghost">
              <Link to="/"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Home</Link>
            </Button>
          </motion.div>
          {isLoading ? (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}
              </div>
              <Skeleton className="h-96 w-full" />
            </div>
          ) : (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
                {topThree.map((player, i) => (
                  <motion.div key={player.id} whileHover={{ y: -5, scale: 1.02 }}>
                    <Card className="text-center rounded-2xl shadow-soft">
                      <CardHeader className="items-center space-y-4">
                        <Badge className={`text-2xl px-4 py-2 ${getRankBadge(player.rank)}`}>#{player.rank}</Badge>
                        <Avatar className="h-20 w-20">
                          <AvatarFallback className="text-3xl">{player.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <CardTitle className="text-2xl">{player.name}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-3xl font-bold text-primary">{player.score.toLocaleString()} pts</p>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
              <Card className="rounded-2xl shadow-soft">
                <CardHeader>
                  <CardTitle>All Rankings</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[100px]">Rank</TableHead>
                        <TableHead>Player</TableHead>
                        <TableHead className="text-right">Score</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {others.map((player) => (
                        <TableRow key={player.id}>
                          <TableCell className="font-medium">#{player.rank}</TableCell>
                          <TableCell>{player.name}</TableCell>
                          <TableCell className="text-right">{player.score.toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}