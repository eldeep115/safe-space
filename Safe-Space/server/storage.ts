import { users, rooms, messages, activityLogs, type User, type InsertUser, type Room, type InsertRoom, type Message, type InsertMessage, type ActivityLog, type InsertActivityLog } from "@shared/schema";
import { db } from "./db";
import { eq, sql, asc, desc } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Room operations
  getRooms(): Promise<Room[]>;
  getRoom(id: number): Promise<Room | undefined>;
  createRoom(room: InsertRoom): Promise<Room>;
  
  // Admin operations
  getUserCount(): Promise<number>;
  getRoomCount(): Promise<number>;
  getAllUsers(): Promise<User[]>;
  getAllRooms(): Promise<Room[]>;
  deleteUser(id: number): Promise<void>;
  closeRoom(id: number): Promise<void>;
  deleteRoom(id: number): Promise<void>;
  getMessages(roomId: number): Promise<Message[]>;
  createMessage(insertMessage: InsertMessage): Promise<Message>;
  
  // Activity Log operations
  logActivity(log: InsertActivityLog): Promise<ActivityLog>;
  getActivityLogs(): Promise<(ActivityLog & { username: string | null })[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getRooms(): Promise<Room[]> {
    return await db.select().from(rooms).where(eq(rooms.isActive, true));
  }

  async getRoom(id: number): Promise<Room | undefined> {
    const [room] = await db.select().from(rooms).where(eq(rooms.id, id));
    return room;
  }

  async createRoom(insertRoom: InsertRoom): Promise<Room> {
    const [room] = await db.insert(rooms).values(insertRoom).returning();
    return room;
  }

  async getUserCount(): Promise<number> {
    const [count] = await db.select({ count: sql<number>`count(*)` }).from(users).where(eq(users.isActive, true));
    return Number(count.count);
  }

  async getRoomCount(): Promise<number> {
    const [count] = await db.select({ count: sql<number>`count(*)` }).from(rooms).where(eq(rooms.isActive, true));
    return Number(count.count);
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.isActive, true));
  }

  async getAllRooms(): Promise<Room[]> {
    return await db.select().from(rooms).where(eq(rooms.isActive, true));
  }

  async deleteUser(id: number): Promise<void> {
    // Delete activity logs associated with this user first to avoid FK constraint error
    await db.delete(activityLogs).where(eq(activityLogs.userId, id));
    // Re-assign or delete rooms created by this user to avoid FK constraint error
    await db.delete(rooms).where(eq(rooms.createdBy, id));
    // Completely remove the user to allow re-registration with same username
    await db.delete(users).where(eq(users.id, id));
  }

  async closeRoom(id: number): Promise<void> {
    await db.update(rooms).set({ isActive: false }).where(eq(rooms.id, id));
  }

  async deleteRoom(id: number): Promise<void> {
    await db.update(rooms).set({ isActive: false }).where(eq(rooms.id, id));
  }

  async getMessages(roomId: number): Promise<Message[]> {
    return await db.select().from(messages).where(eq(messages.roomId, roomId)).orderBy(asc(messages.createdAt));
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db.insert(messages).values(insertMessage).returning();
    return message;
  }

  async logActivity(log: InsertActivityLog): Promise<ActivityLog> {
    const [activityLog] = await db.insert(activityLogs).values(log).returning();
    return activityLog;
  }

  async getActivityLogs(): Promise<(ActivityLog & { username: string | null })[]> {
    return await db.select({
      id: activityLogs.id,
      userId: activityLogs.userId,
      action: activityLogs.action,
      details: activityLogs.details,
      createdAt: activityLogs.createdAt,
      username: users.username,
    })
    .from(activityLogs)
    .leftJoin(users, eq(activityLogs.userId, users.id))
    .orderBy(desc(activityLogs.createdAt))
    .limit(100);
  }
}

export const storage = new DatabaseStorage();
