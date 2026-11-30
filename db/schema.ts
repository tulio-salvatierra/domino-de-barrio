import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
export const rooms = sqliteTable('domino_rooms', {
  code: text('code').primaryKey(),
  state: text('state').notNull(),
  revision: integer('revision').notNull().default(0),
  updatedAt: integer('updated_at').notNull(),
});
export const presence = sqliteTable('domino_presence', {
  id: text('id').primaryKey(),
  roomCode: text('room_code').notNull().references(()=>rooms.code,{onDelete:'cascade'}),
  seat: integer('seat').notNull(),
  lastSeen: integer('last_seen').notNull(),
});
