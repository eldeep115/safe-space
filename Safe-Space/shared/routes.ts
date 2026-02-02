import { z } from 'zod';
import { insertUserSchema, insertRoomSchema, users, rooms } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  unauthorized: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  forbidden: z.object({
    message: z.string(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  conflict: z.object({
    message: z.string(),
  }),
};

export const api = {
  auth: {
    register: {
      method: 'POST' as const,
      path: '/api/register',
      input: insertUserSchema,
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
        409: errorSchemas.conflict,
      },
    },
    login: {
      method: 'POST' as const,
      path: '/api/login',
      input: z.object({
        username: z.string(),
        password: z.string(),
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/logout',
      responses: {
        200: z.void(),
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/user',
      responses: {
        200: z.custom<typeof users.$inferSelect>().nullable(),
      },
    },
  },
  rooms: {
    list: {
      method: 'GET' as const,
      path: '/api/rooms',
      responses: {
        200: z.array(z.custom<typeof rooms.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/rooms',
      input: insertRoomSchema,
      responses: {
        201: z.custom<typeof rooms.$inferSelect>(),
        401: errorSchemas.unauthorized,
        400: errorSchemas.validation,
      },
    },
    join: {
      method: 'POST' as const,
      path: '/api/rooms/:id/join',
      input: z.object({
        password: z.string().optional(),
      }),
      responses: {
        200: z.object({ success: z.boolean() }),
        401: errorSchemas.unauthorized,
        403: errorSchemas.forbidden,
      },
    },
    messages: {
      method: 'GET' as const,
      path: '/api/rooms/:id/messages',
      responses: {
        200: z.array(z.any()),
      },
    },
  },
  admin: {
    stats: {
      method: 'GET' as const,
      path: '/api/admin/stats',
      // Protected by the secret code header: "x-admin-code"
      responses: {
        200: z.object({
          totalUsers: z.number(),
          activeRooms: z.number(),
          users: z.array(z.custom<typeof users.$inferSelect>()),
          rooms: z.array(z.custom<typeof rooms.$inferSelect>()),
          logs: z.array(z.any()).optional(),
        }),
        403: errorSchemas.forbidden,
      },
    },
    kickUser: {
      method: 'POST' as const,
      path: '/api/admin/users/:id/kick',
      responses: {
        200: z.object({ message: z.string() }),
        403: errorSchemas.forbidden,
      },
    },
    closeRoom: {
      method: 'POST' as const,
      path: '/api/admin/rooms/:id/close',
      responses: {
        200: z.object({ message: z.string() }),
        403: errorSchemas.forbidden,
      },
    },
    deleteRoom: {
      method: 'DELETE' as const,
      path: '/api/admin/rooms/:id',
      responses: {
        200: z.object({ message: z.string() }),
        403: errorSchemas.forbidden,
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

// WebSocket signaling types
export type WebRTCSignal = {
  type: 'offer' | 'answer' | 'ice-candidate';
  payload: any;
  to: string; // socket id
  from?: string; // injected by server
};
