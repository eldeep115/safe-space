import type { Express, NextFunction, Request, Response } from "express";
import { createServer, type Server } from "http";
import { Server as SocketIOServer } from "socket.io";
import { storage } from "./storage";
import { api, errorSchemas, type WebRTCSignal } from "@shared/routes";
import { z } from "zod";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);
const PostgresStore = connectPg(session);

// --- Auth Helper Functions ---
async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePassword(supplied: string, stored: string): Promise<boolean> {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

// --- Middleware ---
function ensureAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated()) return next();
  res.status(401).json({ message: "Not authenticated" });
}

function ensureAdminSecret(req: Request, res: Response, next: NextFunction) {
  const secret = req.headers["x-admin-code"];
  if (secret === "115115115") return next();
  res.status(403).json({ message: "Invalid admin secret code" });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // --- Session & Passport Setup ---
  app.use(
    session({
      store: new PostgresStore({ pool, createTableIfMissing: true }),
      secret: process.env.SESSION_SECRET || "safe-space-secret",
      resave: false,
      saveUninitialized: false,
      cookie: { maxAge: 30 * 24 * 60 * 60 * 1000 }, // 30 days
    })
  );

  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user) return done(null, false, { message: "Incorrect username" });
        
        const isValid = await comparePassword(password, user.password);
        if (!isValid) return done(null, false, { message: "Incorrect password" });
        
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    })
  );

  passport.serializeUser((user: any, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      if (!user) {
        return done(null, false);
      }
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  // --- Auth Routes ---
  app.post(api.auth.register.path, async (req, res, next) => {
    try {
      const input = api.auth.register.input.parse(req.body);
      
      const existing = await storage.getUserByUsername(input.username);
      if (existing) {
        return res.status(409).json({ message: "Username already exists" });
      }

      const hashedPassword = await hashPassword(input.password);
      const user = await storage.createUser({ ...input, password: hashedPassword });
      
      await storage.logActivity({
        userId: user.id,
        action: "User Registered",
        details: `User ${user.username} registered.`
      });

      req.login(user, (err) => {
        if (err) return next(err);
        io.emit("dashboard-update");
        res.status(201).json(user);
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      next(err);
    }
  });

  app.post(api.auth.login.path, passport.authenticate("local"), async (req, res) => {
    const user = req.user as any;
    await storage.logActivity({
      userId: user.id,
      action: "User Login",
      details: `User ${user.username} logged in.`
    });
    res.status(200).json(req.user);
  });

  app.post(api.auth.logout.path, (req, res, next) => {
    const user = req.user as any;
    req.logout(async (err) => {
      if (err) return next(err);
      
      // If the user was soft-deleted/deactivated, delete them permanently on logout
      // to allow immediate re-registration with the same username
      if (user && user.isActive === false) {
        await storage.deleteUser(user.id);
      }
      
      res.sendStatus(200);
    });
  });

  app.get(api.auth.me.path, (req, res) => {
    res.json(req.user || null);
  });

  // --- Room Routes ---
  app.get(api.rooms.list.path, ensureAuthenticated, async (req, res) => {
    const rooms = await storage.getRooms();
    res.json(rooms);
  });

  app.post(api.rooms.create.path, ensureAuthenticated, async (req, res) => {
    try {
      const input = api.rooms.create.input.parse(req.body);
      const room = await storage.createRoom({
        ...input,
        createdBy: (req.user as any).id
      });

      await storage.logActivity({
        userId: (req.user as any).id,
        action: "Room Created",
        details: `Room ${room.name} created.`
      });

      io.emit("dashboard-update");
      res.status(201).json(room);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post(api.rooms.join.path, ensureAuthenticated, async (req, res) => {
    const roomId = Number(req.params.id);
    const room = await storage.getRoom(roomId);
    if (!room) return res.status(404).json({ message: "Room not found" });

    if (room.password) {
      if (req.body.password !== room.password) {
        return res.status(403).json({ success: false, message: "Incorrect password" });
      }
    }
    res.json({ success: true });
  });

  app.get(api.rooms.messages.path, ensureAuthenticated, async (req, res) => {
    const roomId = Number(req.params.id);
    const messages = await storage.getMessages(roomId);
    res.json(messages);
  });

  // --- Admin Routes ---
  app.get(api.admin.stats.path, ensureAdminSecret, async (req, res) => {
    const [totalUsers, activeRooms, users, rooms, logs] = await Promise.all([
      storage.getUserCount(),
      storage.getRoomCount(),
      storage.getAllUsers(),
      storage.getAllRooms(),
      storage.getActivityLogs(),
    ]);
    res.json({ totalUsers, activeRooms, users, rooms, logs });
  });

  app.post(api.admin.kickUser.path, ensureAdminSecret, async (req, res) => {
    const userId = Number(req.params.id);
    await storage.deleteUser(userId);
    
    // Emit remote logout event for the specific user
    io.emit("remote-logout", { userId });
    io.emit("dashboard-update");
    res.json({ message: "User deleted/kicked" });
  });

  app.post(api.admin.closeRoom.path, ensureAdminSecret, async (req, res) => {
    const roomId = Number(req.params.id);
    await storage.closeRoom(roomId);
    
    // Emit expulsion event for all users in the room
    io.to(roomId.toString()).emit("room-closed");
    io.emit("dashboard-update");
    res.json({ message: "Room closed" });
  });

  app.delete(api.admin.deleteRoom.path, ensureAdminSecret, async (req, res) => {
    const roomId = Number(req.params.id);
    await storage.deleteRoom(roomId);
    
    // Emit expulsion event for all users in the room
    io.to(roomId.toString()).emit("room-closed");
    io.emit("dashboard-update");
    res.json({ message: "Room deleted" });
  });

  // --- WebSocket Signaling (Socket.IO) ---
  const io = new SocketIOServer(httpServer, {
    path: '/socket.io', // Standard path requested by user
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.id}`);

    socket.on("join-room", async ({ roomId, userId }: { roomId: number, userId: number }) => {
      if (!roomId || !userId) return;
      
      (socket as any).userId = userId;
      const roomStr = roomId.toString();
      
      // Leave previous rooms (except own socket id)
      for (const room of socket.rooms) {
        if (room !== socket.id && room !== roomStr) {
          socket.leave(room);
        }
      }
      
      socket.join(roomStr);
      
      const user = await storage.getUser(userId);
      const username = user?.username || "Anonymous";
      
      console.log(`User ${username} (${socket.id}) joined room ${roomStr}`);
      
      await storage.logActivity({
        userId: userId,
        action: "Joined Room",
        details: `User ${username} joined room ${roomStr}.`
      });

      // Update dashboard counts
      const clients = io.sockets.adapter.rooms.get(roomStr);
      const userCount = clients?.size || 0;
      io.emit("dashboard-update", { roomId: Number(roomStr), userCount });

      // Build unique user list for the room
      if (clients) {
        const uniqueUsersMap = new Map();
        const clientIds = Array.from(clients);
        
        for (const sId of clientIds) {
          const clientSocket = io.sockets.sockets.get(sId);
          if (clientSocket) {
            const uId = (clientSocket as any).userId;
            if (uId && !uniqueUsersMap.has(uId)) {
              const u = await storage.getUser(uId);
              uniqueUsersMap.set(uId, {
                id: uId,
                username: u?.username || "Anonymous",
                socketId: sId
              });
            }
          }
        }
        const usersInRoomList = Array.from(uniqueUsersMap.values());
        console.log(`Room ${roomStr} user list updated:`, usersInRoomList.map(u => u.username));
        io.to(roomStr).emit("room-users", usersInRoomList);
      }
    });

    socket.on("chat-message", async (data: { roomId: number, content: string, userId: number }) => {
      try {
        console.log(`Message received from ${socket.id} for room ${data.roomId}: ${data.content}`);
        const user = await storage.getUser(data.userId);
        const message = await storage.createMessage({
          roomId: data.roomId,
          userId: data.userId,
          content: data.content
        });
        
        const messageWithUser = {
          ...message,
          username: user?.username || "User",
          id: message.id // Ensure ID is present for client-side keys
        };

        const roomStr = data.roomId.toString();
        // User requested event name "receive-message" and broadcasting to EVERYONE in same room
        console.log(`Broadcasting to room ${roomStr}`);
        io.to(roomStr).emit("receive-message", messageWithUser);
      } catch (err) {
        console.error("Error in chat-message:", err);
      }
    });

    socket.on("signal", (payload) => {
      io.to(payload.to).emit("signal", {
        signal: payload.signal,
        from: socket.id
      });
    });

    socket.on("typing", ({ roomId, isTyping }: { roomId: number, isTyping: boolean }) => {
      const roomStr = roomId.toString();
      const userId = (socket as any).userId;
      socket.to(roomStr).emit("user-typing", { userId, isTyping });
    });

    socket.on("disconnecting", async () => {
      console.log(`User disconnecting: ${socket.id}`);
      const roomsToProcess = Array.from(socket.rooms);
      for (const room of roomsToProcess) {
        if (room !== socket.id) {
          const userId = (socket as any).userId;
          
          // Update dashboard counts (current size minus this disconnecting socket)
          const usersInRoomCount = (io.sockets.adapter.rooms.get(room)?.size || 1) - 1;
          io.emit("dashboard-update", { roomId: Number(room), userCount: usersInRoomCount });
          
          // Broadcast updated user list to others
          const clients = io.sockets.adapter.rooms.get(room);
          if (clients) {
            const uniqueUsersMap = new Map();
            const clientIds = Array.from(clients).filter(id => id !== socket.id);
            
            for (const sId of clientIds) {
              const clientSocket = io.sockets.sockets.get(sId);
              if (clientSocket) {
                const uId = (clientSocket as any).userId;
                if (uId && !uniqueUsersMap.has(uId)) {
                  const u = await storage.getUser(uId);
                  uniqueUsersMap.set(uId, {
                    id: uId,
                    username: u?.username || "Anonymous",
                    socketId: sId
                  });
                }
              }
            }
            const usersInRoomList = Array.from(uniqueUsersMap.values());
            io.to(room).emit("room-users", usersInRoomList);
            io.to(room).emit("user-left", { socketId: socket.id, userId });
          }

          // Auto-close if empty
          if (usersInRoomCount === 0) {
            await storage.closeRoom(Number(room));
            io.emit("dashboard-update", { roomId: Number(room), isActive: false });
          }
        }
      }
    });
  });

  return httpServer;
}
