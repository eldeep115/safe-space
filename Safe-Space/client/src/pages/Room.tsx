import { useParams, Link, useLocation } from "wouter";
import { useUser } from "@/hooks/use-auth";
import { useWebRTC } from "@/hooks/use-webrtc";
import { useRoom, useMessages } from "@/hooks/use-rooms";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Mic, MicOff, PhoneOff, Users, ArrowLeft, Send, MessageSquare } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { useSocket } from "@/lib/socket";

export default function Room() {
  const { id } = useParams<{ id: string }>();
  const roomId = parseInt(id || "0");
  const [, setLocation] = useLocation();
  const { data: user } = useUser();
  const { data: room, isLoading: isRoomLoading } = useRoom(roomId);
  const { data: initialMessages } = useMessages(roomId);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const socket = useSocket();
  const { isConnected, isMuted, toggleMute, peers, leaveRoom } = useWebRTC(roomId, user);
  const [participants, setParticipants] = useState<any[]>([]);

  useEffect(() => {
    setParticipants(prev => {
      // Create a map to ensure unique participants by id
      const participantMap = new Map();
      peers.forEach(p => participantMap.set(p.id, p));
      return Array.from(participantMap.values());
    });
  }, [peers]);

  const [showChat, setShowChat] = useState(false);

  useEffect(() => {
    if (initialMessages) setMessages(initialMessages);
  }, [initialMessages]);

  const [typingUsers, setTypingUsers] = useState<Set<number>>(new Set());
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!socket || !roomId || !user) return;
    
    console.log("Joining room:", roomId);
    socket.emit("join-room", { roomId, userId: user.id });

    const joinSound = new Audio("/sounds/join.mp3");
    const leaveSound = new Audio("/sounds/leave.mp3");
    const msgSound = new Audio("/sounds/message.mp3");

    // Message listeners

    socket.on('receive-message', (message: any) => {
      console.log("Received message:", message);
      setMessages(prev => {
        const exists = prev.some(m => m.id === message.id);
        if (exists) return prev;
        return [...prev, message];
      });
      if (user && message.userId !== user.id) {
        msgSound.play().catch(console.error);
      }
      setTypingUsers(prev => {
        const next = new Set(prev);
        next.delete(message.userId);
        return next;
      });
    });

    socket.on('room-users', (users: any[]) => {
      console.log("Room users updated (unique list):", users.map(u => u.username));
      setParticipants(users.filter(u => u.id !== user?.id));
    });

    socket.on('user-joined', (data: any) => {
      console.log("User joined notification:", data);
      joinSound.play().catch(console.error);
      // Room-users event will follow to update the list
    });

    socket.on('user-typing', ({ userId, isTyping }: { userId: number, isTyping: boolean }) => {
      setTypingUsers(prev => {
        const next = new Set(prev);
        if (isTyping) next.add(userId);
        else next.delete(userId);
        return next;
      });
    });

    socket.on('user-left', ({ userId, socketId }) => {
      console.log("User left:", userId, socketId);
      leaveSound.play().catch(console.error);
      setParticipants(prev => prev.filter(p => p.socketId !== socketId));
    });

    socket.on('room-closed', () => {
      setLocation("/dashboard");
    });

    return () => {
      socket.off('receive-message');
      socket.off('room-users');
      socket.off('user-joined');
      socket.off('user-left');
      socket.off('room-closed');
      socket.off('user-typing');
    };
  }, [socket, roomId, user, setLocation]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !socket) return;

    const messageContent = newMessage.trim();
    
    // We emit the message and wait for the 'new-message' event from the server
    // which is broadcast to all clients in the room including the sender.
    // This ensures consistency across all devices.
    socket.emit('chat-message', {
      roomId,
      userId: user.id,
      content: messageContent
    });
    setNewMessage("");
  };

  const handleLeave = () => {
    leaveRoom();
    setLocation("/dashboard");
  };

  if (!user) {
    window.location.href = "/login";
    return null;
  }

  if (isRoomLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Users className="w-12 h-12 text-primary" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] flex flex-col h-[calc(100vh-80px)]">
      <div className="container mx-auto px-4 py-6 flex-grow flex flex-col overflow-hidden">
        {/* Room Header */}
        <div className="flex items-center justify-between mb-6 shrink-0">
          <div>
            <Link href="/dashboard">
              <Button variant="ghost" className="text-muted-foreground hover:text-white pl-0 mb-1" onClick={handleLeave}>
                <ArrowLeft className="w-5 h-5 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <h1 className="text-2xl font-display font-bold text-white">{room?.name || `Room #${id}`}</h1>
          </div>
          <div className="flex items-center gap-3">
            <Button 
              variant="outline" 
              className="rounded-full border-white/10 bg-white/5 hover:bg-white/10"
              onClick={() => setShowChat(true)}
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              Chat
            </Button>
            <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${isConnected ? 'bg-green-500/20 text-green-500' : 'bg-yellow-500/20 text-yellow-500'}`}>
              {isConnected ? "Connected" : "Connecting..."}
            </div>
          </div>
        </div>

        {/* Full-screen Chat Overlay */}
        <AnimatePresence>
          {showChat && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="fixed inset-0 z-[100] bg-background flex flex-col"
            >
              <div className="container mx-auto px-4 py-4 flex flex-col h-full max-w-4xl">
                <header className="flex items-center justify-between mb-6 shrink-0 border-b border-white/10 pb-4">
                  <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => setShowChat(false)}>
                      <ArrowLeft className="w-6 h-6" />
                    </Button>
                    <h2 className="text-xl font-bold flex items-center gap-2">
                      <MessageSquare className="text-primary w-5 h-5" />
                      Room Chat: {room?.name}
                    </h2>
                  </div>
                </header>

                <ScrollArea className="flex-grow mb-4 px-2" ref={scrollRef}>
                  <div className="space-y-6 py-4">
                    {messages.map((msg, idx) => (
                      <div
                        key={msg.id || idx}
                        className={`flex flex-col ${msg.userId === user?.id ? 'items-end' : 'items-start'}`}
                      >
                        <div className={`max-w-[75%] p-4 rounded-3xl ${
                          msg.userId === user?.id 
                            ? 'bg-primary text-white rounded-tr-none shadow-lg shadow-primary/20' 
                            : 'bg-white/5 text-white rounded-tl-none border border-white/10'
                        }`}>
                          <p className="text-base leading-relaxed">{msg.content}</p>
                        </div>
                        <span className="text-xs text-muted-foreground mt-2 px-1 flex items-center gap-2">
                          <span className="font-medium text-white/40">{msg.userId === user?.id ? 'You' : (msg.username || 'User')}</span>
                          <span className="w-1 h-1 bg-white/20 rounded-full"></span>
                          <span>{msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now'}</span>
                        </span>
                      </div>
                    ))}
                    {participants.filter(p => typingUsers.has(p.id)).map(p => (
                      <div key={`typing-${p.id}`} className="flex flex-col items-start animate-in fade-in slide-in-from-bottom-2">
                        <div className="bg-white/5 border border-white/10 text-white p-3 rounded-3xl rounded-tl-none">
                          <div className="flex gap-1.5 h-3 items-center px-1">
                            <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-primary rounded-full" />
                            <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-primary rounded-full" />
                            <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-primary rounded-full" />
                          </div>
                        </div>
                        <span className="text-[10px] text-muted-foreground mt-2 px-1 italic">
                          {p.username} is typing...
                        </span>
                      </div>
                    ))}
                  </div>
                </ScrollArea>

                <form onSubmit={handleSendMessage} className="p-4 bg-white/5 rounded-3xl border border-white/10 flex gap-3 mb-8">
                  <Input
                    value={newMessage}
                    onChange={(e) => {
                      setNewMessage(e.target.value);
                      if (socket && roomId) {
                        socket.emit("typing", { roomId, isTyping: true });
                        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
                        typingTimeoutRef.current = setTimeout(() => {
                          socket.emit("typing", { roomId, isTyping: false });
                        }, 2000);
                      }
                    }}
                    placeholder="Type a message..."
                    className="bg-transparent border-0 focus-visible:ring-0 text-lg py-6"
                  />
                  <Button type="submit" size="lg" className="rounded-2xl px-6 shadow-xl shadow-primary/20">
                    <Send className="w-5 h-5 mr-2" />
                    Send
                  </Button>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content Grid */}
        <div className="flex-grow grid grid-cols-1 lg:grid-cols-3 gap-6 overflow-hidden min-h-0">
          {/* Participants & Stage */}
          <div className="lg:col-span-3 flex flex-col gap-6 overflow-hidden">
            <ScrollArea className="flex-grow bg-secondary/10 rounded-3xl border border-white/5 p-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                <UserAudioCard 
                  user={user} 
                  isMuted={isMuted} 
                  isSelf={true}
                />
                {participants.map((peer) => (
                  <UserAudioCard 
                    key={peer.socketId || peer.id} 
                    user={peer} 
                    isMuted={false}
                  />
                ))}
              </div>
              {participants.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center py-20 opacity-30">
                  <Users className="w-16 h-16 mb-4" />
                  <p className="text-lg font-medium">Waiting for others to join...</p>
                </div>
              )}
            </ScrollArea>
          </div>
        </div>

        {/* Controls Bar - Responsive Positioning */}
        <div className="mt-6 flex justify-center gap-4 py-2 shrink-0">
          <Button
            size="lg"
            variant={isMuted ? "destructive" : "secondary"}
            className={`w-14 h-14 rounded-full p-0 shadow-xl transition-all ${!isMuted ? 'bg-primary hover:bg-primary/80 text-white' : 'bg-red-500 text-white'}`}
            onClick={toggleMute}
          >
            {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </Button>

          <Button
            size="lg"
            variant="destructive"
            className="w-14 h-14 rounded-full p-0 bg-red-600 hover:bg-red-700 text-white shadow-xl transition-all"
            onClick={handleLeave}
          >
            <PhoneOff className="w-6 h-6" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function UserAudioCard({ user, isMuted, isSelf = false }: { user: any, isMuted: boolean, isSelf?: boolean }) {
  // Talking state would ideally come from stream analysis in a real app
  const [isTalking] = useState(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`relative aspect-square rounded-3xl bg-secondary/40 backdrop-blur-md border border-white/5 overflow-hidden flex flex-col items-center justify-center p-4 group transition-all duration-300 ${
        isTalking ? 'border-primary shadow-lg shadow-primary/20' : ''
      }`}
    >
      <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center text-2xl font-display font-bold mb-3 shadow-xl transition-all duration-300 ${
        isTalking ? 'bg-primary text-white scale-105 shadow-primary/40' : 'bg-white/5 text-muted-foreground'
      }`}>
        {user?.username?.substring(0, 2).toUpperCase() || "??"}
      </div>

      <div className="text-center w-full z-10">
        <h3 className="font-bold truncate text-sm mb-1 flex items-center justify-center gap-2">
          {user?.username || "Unknown"} {isSelf && <span className="text-[10px] bg-white/10 px-1.5 py-0.5 rounded text-muted-foreground font-normal">You</span>}
        </h3>
        <div className="h-4 flex items-center justify-center">
          {isMuted ? (
            <MicOff className="w-3 h-3 text-destructive opacity-70" />
          ) : (
            <div className="flex gap-0.5 h-3 items-end">
              <motion.div animate={{ height: [4, 12, 4] }} transition={{ repeat: Infinity, duration: 0.5 }} className="w-1 bg-primary rounded-full" />
              <motion.div animate={{ height: [8, 16, 8] }} transition={{ repeat: Infinity, duration: 0.6 }} className="w-1 bg-primary rounded-full" />
              <motion.div animate={{ height: [4, 12, 4] }} transition={{ repeat: Infinity, duration: 0.4 }} className="w-1 bg-primary rounded-full" />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
