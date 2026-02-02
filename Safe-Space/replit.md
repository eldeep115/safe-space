# Safe Space - Real-time Audio Chat Application

## Overview

Safe Space is a real-time secure audio chat application that allows users to create and join private audio rooms. The platform features user authentication, room management with optional password protection, WebRTC-based audio communication, and an admin dashboard for platform oversight. The application uses a cinematic dark theme with smooth animations and is built with a modern React frontend and Express backend.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight alternative to React Router)
- **State Management**: TanStack React Query for server state, React hooks for local state
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Animations**: Framer Motion for cinematic transitions and effects
- **Build Tool**: Vite with hot module replacement

The frontend follows a component-based architecture with:
- Pages in `client/src/pages/` for route-level components
- Reusable components in `client/src/components/`
- Custom hooks in `client/src/hooks/` for data fetching and business logic
- UI primitives from shadcn/ui in `client/src/components/ui/`

### Backend Architecture
- **Framework**: Express 5 on Node.js
- **Real-time Communication**: Socket.IO for WebRTC signaling
- **Authentication**: Passport.js with local strategy, session-based auth
- **Session Storage**: PostgreSQL via connect-pg-simple
- **Password Security**: scrypt hashing with timing-safe comparison

The server follows a modular structure:
- `server/routes.ts` - API endpoints and Socket.IO setup
- `server/storage.ts` - Database access layer with repository pattern
- `server/db.ts` - Database connection configuration
- `server/static.ts` - Static file serving for production

### Data Storage
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts` (shared between frontend and backend)
- **Migrations**: Drizzle Kit with `db:push` command
- **Tables**:
  - `users` - User accounts with hashed passwords
  - `rooms` - Audio chat rooms with optional password protection
  - `session` - Express session persistence

### API Structure
- API contracts defined in `shared/routes.ts` with Zod validation
- RESTful endpoints under `/api/` prefix
- Admin endpoints require `x-admin-code` header (secret: 115115115)
- WebSocket connections via Socket.IO for real-time signaling

### Authentication Flow
1. Registration creates user with scrypt-hashed password
2. Login validates credentials and creates session
3. Sessions persist in PostgreSQL for horizontal scaling
4. Protected routes use `ensureAuthenticated` middleware
5. Admin routes additionally require secret code validation

### Real-time Audio
- WebRTC for peer-to-peer audio connections
- Socket.IO handles signaling (offer/answer/ICE candidates)
- Client-side WebRTC abstraction in `client/src/hooks/use-webrtc.ts`
- Room-based signaling for multi-user audio sessions

## External Dependencies

### Database
- **PostgreSQL**: Primary database for users, rooms, and sessions
- Connection via `DATABASE_URL` environment variable
- Drizzle ORM for type-safe queries

### Frontend Libraries
- **@tanstack/react-query**: Server state management
- **framer-motion**: Animation library for cinematic effects
- **socket.io-client**: WebSocket client for real-time signaling
- **react-hook-form** + **zod**: Form handling with validation
- **date-fns**: Date formatting utilities
- **lucide-react**: Icon library

### Backend Libraries
- **express-session** + **connect-pg-simple**: Session management
- **passport** + **passport-local**: Authentication
- **socket.io**: WebSocket server for signaling
- **drizzle-orm** + **drizzle-zod**: Database ORM with schema validation

### Build & Development
- **Vite**: Frontend build tool with HMR
- **esbuild**: Server bundling for production
- **tsx**: TypeScript execution for development
- **Replit plugins**: Dev banner, cartographer, runtime error overlay