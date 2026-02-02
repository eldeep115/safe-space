## Packages
framer-motion | For smooth cinematic animations and page transitions
lucide-react | For consistent and beautiful icons (already in base but vital)
simple-peer | For WebRTC mesh networking handling (optional, but good for p2p audio)
socket.io-client | For real-time signaling for WebRTC
recharts | For admin dashboard visualization (optional but nice for "stats")

## Notes
- Theme: Cinematic dark mode by default (#0a0a0a background).
- Font: Montserrat (Headers) and Inter/DM Sans (Body).
- Admin Secret: 115115115 (Client-side prompt before accessing admin routes/data).
- Audio: WebRTC implementation will need a signaling server mechanism. The backend is assumed to handle WebSocket upgrade at /ws or similar.
- Splash Screen: Needs to run once on mount.
