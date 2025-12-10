import { DurableObject } from "cloudflare:workers";
import type { DemoItem, Room, Player, Stroke, GameState } from '@shared/types';
import { MOCK_ITEMS, WORD_BANK } from '@shared/mock-data';
const MAX_ROOMS = 100; // To prevent abuse
const ROOM_TTL = 3600 * 1000; // 1 hour in milliseconds
// **DO NOT MODIFY THE CLASS NAME**
export class GlobalDurableObject extends DurableObject {
    // --- Existing Demo Methods ---
    async getCounterValue(): Promise<number> {
      const value = (await this.ctx.storage.get("counter_value")) || 0;
      return value as number;
    }
    async increment(amount = 1): Promise<number> {
      let value: number = (await this.ctx.storage.get("counter_value")) || 0;
      value += amount;
      await this.ctx.storage.put("counter_value", value);
      return value;
    }
    async getDemoItems(): Promise<DemoItem[]> {
      const items = await this.ctx.storage.get("demo_items");
      if (items) { return items as DemoItem[]; }
      await this.ctx.storage.put("demo_items", MOCK_ITEMS);
      return MOCK_ITEMS;
    }
    // ... other demo methods ...
    // --- DoodleGuess Methods ---
    async getRoom(roomId: string): Promise<Room | undefined> {
        return this.ctx.storage.get<Room>(`room_${roomId}`);
    }
    private async saveRoom(room: Room): Promise<void> {
        await this.ctx.storage.put(`room_${room.id}`, room);
        await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL);
    }
    async createRoom(roomName: string, playerName: string, roundsTotal: number = 3, roundDuration: number = 60): Promise<{ room: Room; player: Player }> {
        const roomList = await this.ctx.storage.get<string[]>('room_list') || [];
        if (roomList.length >= MAX_ROOMS) {
            throw new Error("Maximum number of rooms reached. Please try again later.");
        }
        const roomId = crypto.randomUUID().substring(0, 6).toUpperCase();
        const playerId = crypto.randomUUID();
        const owner: Player = { id: playerId, name: playerName, score: 0 };
        const room: Room = {
            id: roomId,
            name: roomName,
            players: [owner],
            ownerId: owner.id,
            state: 'lobby',
            currentRound: 0,
            roundsTotal: Math.max(1, Math.min(10, roundsTotal)),
            roundDuration: Math.max(30, Math.min(120, roundDuration)),
            sequence: 1,
        };
        await this.saveRoom(room);
        await this.ctx.storage.put('room_list', [...roomList, roomId]);
        return { room, player: owner };
    }
    async joinRoom(roomId: string, playerName: string): Promise<{ room: Room; player: Player }> {
        const room = await this.getRoom(roomId);
        if (!room) throw new Error("Room not found");
        if (room.players.length >= 8) throw new Error("Room is full");
        if (room.state !== 'lobby') throw new Error("Game has already started");
        const newPlayer: Player = { id: crypto.randomUUID(), name: playerName, score: 0 };
        room.players.push(newPlayer);
        room.sequence++;
        await this.saveRoom(room);
        return { room, player: newPlayer };
    }
    async startRound(roomId: string, playerId: string): Promise<Room> {
        const room = await this.getRoom(roomId);
        if (!room) throw new Error("Room not found");
        if (room.ownerId !== playerId) throw new Error("Only the owner can start the game");
        if (room.state !== 'lobby' && room.state !== 'round-ended') throw new Error("Game is not in a startable state");
        room.currentRound++;
        if (room.currentRound > room.roundsTotal) {
            room.state = 'ended';
            room.sequence++;
            await this.saveRoom(room);
            return room;
        }
        const drawerIndex = (room.currentRound - 1) % room.players.length;
        room.currentDrawerId = room.players[drawerIndex].id;
        const word = WORD_BANK[Math.floor(Math.random() * WORD_BANK.length)];
        room.currentWord = word;
        room.currentWordMask = word.replace(/[a-zA-Z]/g, '_');
        room.state = 'in-round';
        room.roundEndsAt = Date.now() + room.roundDuration * 1000;
        room.roundGuessed = false;
        room.sequence++;
        await this.ctx.storage.delete(`strokes_${roomId}`);
        await this.saveRoom(room);
        return room;
    }
    async addStrokes(roomId: string, playerId: string, strokeData: Omit<Stroke, 'id' | 'seq'>): Promise<void> {
        const room = await this.getRoom(roomId);
        if (!room || room.state !== 'in-round' || room.currentDrawerId !== playerId) return;
        const stroke: Stroke = {
            ...strokeData,
            id: crypto.randomUUID(),
            seq: room.sequence + 1,
        };
        const strokes = await this.ctx.storage.get<Stroke[]>(`strokes_${roomId}`) || [];
        strokes.push(stroke);
        await this.ctx.storage.put(`strokes_${roomId}`, strokes);
        room.sequence++;
        await this.saveRoom(room);
    }
    async getUpdates(roomId: string, since: number): Promise<{ room: Room; strokes: Stroke[] }> {
        const room = await this.getRoom(roomId);
        if (!room) throw new Error("Room not found");
        if (room.sequence <= since) {
            return { room, strokes: [] };
        }
        const allStrokes = await this.ctx.storage.get<Stroke[]>(`strokes_${roomId}`) || [];
        const newStrokes = allStrokes.filter(s => s.seq > since);
        return { room, strokes: newStrokes };
    }
    async submitGuess(roomId: string, playerId: string, guess: string): Promise<{ correct: boolean; player?: Player }> {
        const room = await this.getRoom(roomId);
        if (!room || room.state !== 'in-round' || room.currentDrawerId === playerId) {
            return { correct: false };
        }
        const correct = guess.trim().toLowerCase() === room.currentWord?.toLowerCase();
        if (correct && !room.roundGuessed) {
            const guesser = room.players.find(p => p.id === playerId);
            const drawer = room.players.find(p => p.id === room.currentDrawerId);
            if (guesser) {
                const timeLeft = Math.max(0, (room.roundEndsAt! - Date.now()) / 1000);
                const score = 50 + Math.floor(timeLeft);
                guesser.score += score;
                if(drawer) drawer.score += 25;
                room.roundGuessed = true;
                room.state = 'round-ended';
                room.sequence++;
                await this.saveRoom(room);
                // Start next round after a delay
                this.ctx.storage.setAlarm(Date.now() + 5000);
                return { correct: true, player: guesser };
            }
        }
        return { correct: false };
    }
    async alarm() {
        // Check for rooms that need to transition state
        const roomList = await this.ctx.storage.get<string[]>('room_list') || [];
        for (const roomId of roomList) {
            const room = await this.getRoom(roomId);
            if (room) {
                if (room.state === 'in-round' && room.roundEndsAt && Date.now() > room.roundEndsAt) {
                    if (!room.roundGuessed) {
                        room.currentWordMask = room.currentWord; // Reveal word
                    }
                    room.state = 'round-ended';
                    room.sequence++;
                    await this.saveRoom(room);
                    this.ctx.storage.setAlarm(Date.now() + 5000); // Wait 5s then start next round
                } else if (room.state === 'round-ended') {
                    await this.startRound(roomId, room.ownerId);
                }
            }
        }
    }
}