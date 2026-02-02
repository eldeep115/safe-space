// Hooks to abstract WebRTC logic
// NOTE: This assumes there is a WebSocket server running at standard location
import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

export function useWebRTC(roomId: number, user: any) {
  const [peers, setPeers] = useState<any[]>([]);
  const socketRef = useRef<Socket | null>(null);
  const userVideo = useRef<any>(null); // Placeholder for future video
  const peersRef = useRef<any[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  
  // This is a simplified simulation since true P2P mesh requires complex SimplePeer setup
  // For this demo, we'll focus on the UI states and socket connection
  
  useEffect(() => {
    if (!roomId || !user) return;

    // Connect to WebSocket
    // Note: In production this would be the actual backend URL
    const socket = io({ 
      path: '/socket.io',
      query: { roomId, userId: user.id } 
    });
    
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Connected to signaling server');
      setIsConnected(true);
      // Join room signaling - ensure roomId is number
      socket.emit("join-room", { roomId: Number(roomId), userId: user.id });
    });

    socket.on('user-joined', ({ userId, username, socketId }) => {
      console.log("User joined signal:", username);
      setPeers(prev => {
        if (prev.find(p => p.socketId === socketId)) return prev;
        return [...prev, { id: userId, username, socketId }];
      });
      
      // If we are joining an existing room, we need to make sure the other side knows we exist
      // In a mesh network, the joiner usually initiates. For now, we'll just log it.
    });

    socket.on("existing-users-list", (users: any[]) => {
      setPeers(prev => {
        const newPeers = [...prev];
        users.forEach(u => {
          if (!newPeers.some(p => p.id === u.id)) {
            newPeers.push(u);
          }
        });
        return newPeers;
      });
    });

    socket.on('user-left', ({ socketId }) => {
      setPeers(prev => prev.filter(p => p.socketId !== socketId));
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    // Cleanup
    return () => {
      socket.disconnect();
    };
  }, [roomId, user]);

  const toggleMute = () => {
    setIsMuted(!isMuted);
    // Logic to disable track
  };

  const leaveRoom = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
  };

  return {
    peers,
    isMuted,
    toggleMute,
    isConnected,
    socket: socketRef.current,
    leaveRoom
  };
}
