import { Hono } from "hono";
import { Env } from './core-utils';
import type { DemoItem, ApiResponse, Room, Player, Stroke, Message, GlobalPlayer } from '@shared/types';
export function userRoutes(app: Hono<{ Bindings: Env }>) {
    // --- DoodleGuess Routes ---
    app.post('/api/room', async (c) => {
        try {
            const { roomName, playerName, roundsTotal, roundDuration, themeId, customWords } = await c.req.json<{
                roomName: string;
                playerName: string;
                roundsTotal?: number;
                roundDuration?: number;
                themeId?: string;
                customWords?: string[];
            }>();
            if (!roomName || !playerName) return c.json({ success: false, error: 'Room name and player name are required' }, 400);
            const durableObjectStub = c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
            const data = await durableObjectStub.createRoom(roomName, playerName, roundsTotal, roundDuration, themeId, customWords);
            return c.json({ success: true, data } satisfies ApiResponse<{ room: Room; player: Player }>);
        } catch (e) {
            return c.json({ success: false, error: (e as Error).message }, 500);
        }
    });
    app.get('/api/room/:id', async (c) => {
        try {
            const id = c.req.param('id');
            const durableObjectStub = c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
            const room = await durableObjectStub.getRoom(id);
            if (!room) return c.json({ success: false, error: 'Room not found' }, 404);
            return c.json({ success: true, data: room } satisfies ApiResponse<Room>);
        } catch (e) {
            return c.json({ success: false, error: (e as Error).message }, 500);
        }
    });
    app.post('/api/room/:id/join', async (c) => {
        try {
            const roomId = c.req.param('id');
            const { playerName } = await c.req.json<{ playerName: string }>();
            if (!playerName) return c.json({ success: false, error: 'Player name is required' }, 400);
            const durableObjectStub = c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
            const data = await durableObjectStub.joinRoom(roomId, playerName);
            return c.json({ success: true, data } satisfies ApiResponse<{ room: Room; player: Player }>);
        } catch (e) {
            return c.json({ success: false, error: (e as Error).message }, 500);
        }
    });
    app.post('/api/room/:id/start', async (c) => {
        try {
            const roomId = c.req.param('id');
            const { playerId } = await c.req.json<{ playerId: string }>();
            const durableObjectStub = c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
            const data = await durableObjectStub.startRound(roomId, playerId);
            return c.json({ success: true, data } satisfies ApiResponse<Room>);
        } catch (e) {
            return c.json({ success: false, error: (e as Error).message }, 500);
        }
    });
    app.post('/api/room/:id/strokes', async (c) => {
        try {
            const roomId = c.req.param('id');
            const { stroke, playerId } = await c.req.json<{ stroke: Omit<Stroke, 'id' | 'seq'>; playerId: string }>();
            const durableObjectStub = c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
            await durableObjectStub.addStrokes(roomId, playerId, stroke);
            return c.json({ success: true });
        } catch (e) {
            return c.json({ success: false, error: (e as Error).message }, 500);
        }
    });
    app.get('/api/room/:id/updates', async (c) => {
        try {
            const roomId = c.req.param('id');
            const playerId = c.req.query('playerId');
            const durableObjectStub = c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
            const data = await durableObjectStub.getUpdates(roomId);
            if (data.room && data.room.currentDrawerId !== playerId) {
                delete data.room.currentWord;
            }
            return c.json({ success: true, data } satisfies ApiResponse<{ room: Room; strokes: Stroke[]; messages: Message[] }>);
        } catch (e) {
            return c.json({ success: false, error: (e as Error).message }, 500);
        }
    });
    app.post('/api/room/:id/guess', async (c) => {
        try {
            const roomId = c.req.param('id');
            const { guess, playerId } = await c.req.json<{ guess: string; playerId: string }>();
            const durableObjectStub = c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
            const data = await durableObjectStub.submitGuess(roomId, playerId, guess);
            return c.json({ success: true, data } satisfies ApiResponse<{ correct: boolean, player?: Player }>);
        } catch (e) {
            return c.json({ success: false, error: (e as Error).message }, 500);
        }
    });
    app.post('/api/room/:id/message', async (c) => {
        try {
            const roomId = c.req.param('id');
            const { playerId, text } = await c.req.json<{ playerId: string; text: string }>();
            const durableObjectStub = c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
            const room = await durableObjectStub.sendMessage(roomId, playerId, text);
            return c.json({ success: true, data: room } satisfies ApiResponse<Room>);
        } catch (e) {
            return c.json({ success: false, error: (e as Error).message }, 500);
        }
    });
    app.post('/api/room/:id/clear', async (c) => {
        try {
            const roomId = c.req.param('id');
            const { playerId } = await c.req.json<{ playerId: string }>();
            const durableObjectStub = c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
            await durableObjectStub.clearStrokes(roomId, playerId);
            return c.json({ success: true });
        } catch (e) {
            return c.json({ success: false, error: (e as Error).message }, 500);
        }
    });
    app.get('/api/leaderboard', async (c) => {
        try {
            const durableObjectStub = c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
            const data = await durableObjectStub.getGlobalLeaderboard();
            return c.json({ success: true, data } satisfies ApiResponse<GlobalPlayer[]>);
        } catch (e) {
            return c.json({ success: false, error: (e as Error).message }, 500);
        }
    });
    app.get('/api/room/:id/replay', async (c) => {
        try {
            const roomId = c.req.param('id');
            const durableObjectStub = c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
            const data = await durableObjectStub.getReplayStrokes(roomId);
            return c.json({ success: true, data } satisfies ApiResponse<Stroke[]>);
        } catch (e) {
            return c.json({ success: false, error: (e as Error).message }, 500);
        }
    });
    // --- Existing Demo Routes ---
    app.get('/api/test', (c) => c.json({ success: true, data: { name: 'CF Workers Demo' }}));
    app.get('/api/counter', async (c) => {
        const durableObjectStub = c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
        const data = await durableObjectStub.getCounterValue();
        return c.json({ success: true, data } satisfies ApiResponse<number>);
    });
    app.post('/api/counter/increment', async (c) => {
        const durableObjectStub = c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
        const data = await durableObjectStub.increment();
        return c.json({ success: true, data } satisfies ApiResponse<number>);
    });
}