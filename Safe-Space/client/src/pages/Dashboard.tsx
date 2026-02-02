import { useRooms, useCreateRoom, useJoinRoom } from "@/hooks/use-rooms";
import { useUser } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Users, Lock, Unlock, ArrowRight, Loader2, Volume2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { useSocket } from "@/lib/socket";
import { queryClient } from "@/lib/queryClient";
import { api } from "@shared/routes";

export default function Dashboard() {
  const { data: user, isLoading: isUserLoading } = useUser();
  const { data: rooms, isLoading: isRoomsLoading } = useRooms();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const socket = useSocket();
  
  useEffect(() => {
    if (!socket) return;
    
    const handleUpdate = () => {
      queryClient.invalidateQueries({ queryKey: [api.rooms.list.path] });
    };

    socket.on('dashboard-update', handleUpdate);

    return () => {
      socket.off('dashboard-update', handleUpdate);
    };
  }, [socket]);

  if (isUserLoading || isRoomsLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
        <p className="text-muted-foreground animate-pulse">Loading secure channels...</p>
      </div>
    );
  }

  if (!user) {
    window.location.href = "/login";
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="flex flex-col md:flex-row items-center justify-between mb-12 gap-6">
        <div>
          <h1 className="text-3xl font-display font-bold mb-2">Audio Rooms</h1>
          <p className="text-muted-foreground">Join an active room or create your own private space.</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button size="lg" className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20">
              <Plus className="w-4 h-4 mr-2" />
              Create Room
            </Button>
          </DialogTrigger>
          <CreateRoomDialog onClose={() => setIsCreateOpen(false)} />
        </Dialog>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {rooms?.map((room, index) => (
          <RoomCard key={room.id} room={room} index={index} />
        ))}
        
        {rooms?.length === 0 && (
          <div className="col-span-full py-20 text-center border border-dashed border-white/10 rounded-3xl bg-secondary/10">
            <Volume2 className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">No Active Rooms</h3>
            <p className="text-muted-foreground max-w-sm mx-auto mb-6">
              It's quiet here. Be the first to start a conversation!
            </p>
            <Button variant="outline" onClick={() => setIsCreateOpen(true)}>
              Start a Room
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function RoomCard({ room, index }: { room: any, index: number }) {
  const [, setLocation] = useLocation();
  const [password, setPassword] = useState("");
  const [showPasswordInput, setShowPasswordInput] = useState(false);
  const joinMutation = useJoinRoom();

  const handleJoin = async () => {
    if (room.password && !password && !showPasswordInput) {
      setShowPasswordInput(true);
      return;
    }

    try {
      await joinMutation.mutateAsync({ id: room.id, password: password || undefined });
      setLocation(`/room/${room.id}`);
    } catch (err) {
      // Error handling is managed by hook/mutation state display
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <Card className="bg-secondary/30 backdrop-blur-md border-white/10 overflow-hidden hover:border-primary/30 transition-all hover:-translate-y-1 hover:shadow-xl group h-full flex flex-col">
        <div className="h-2 w-full bg-gradient-to-r from-primary to-accent opacity-70 group-hover:opacity-100 transition-opacity" />
        <CardHeader>
          <div className="flex justify-between items-start mb-2">
            <div className={`p-2 rounded-lg ${room.password ? 'bg-amber-500/10 text-amber-500' : 'bg-green-500/10 text-green-500'}`}>
              {room.password ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            </div>
          </div>
          <CardTitle className="font-display tracking-tight text-xl">{room.name}</CardTitle>
          <CardDescription className="line-clamp-2">{room.description || "No description provided."}</CardDescription>
        </CardHeader>
        
        <CardContent className="flex-grow">
          {showPasswordInput && (
            <div className="mt-4 animate-in fade-in slide-in-from-top-2">
              <Label htmlFor={`pwd-${room.id}`} className="text-xs mb-1.5 block">Room Password</Label>
              <Input
                id={`pwd-${room.id}`}
                type="password"
                placeholder="Enter password..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-background/50 border-white/10"
                autoFocus
              />
              {joinMutation.isError && (
                <p className="text-destructive text-xs mt-1">Invalid password</p>
              )}
            </div>
          )}
        </CardContent>

        <CardFooter>
          <Button 
            className="w-full bg-primary hover:bg-primary/90 text-white font-bold"
            onClick={handleJoin}
            disabled={joinMutation.isPending}
          >
            {joinMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            {showPasswordInput ? "Confirm & Join" : "Join Room"}
            {!showPasswordInput && !joinMutation.isPending && <ArrowRight className="w-4 h-4 ml-2 opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />}
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

function CreateRoomDialog({ onClose }: { onClose: () => void }) {
  const createMutation = useCreateRoom();
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    password: ""
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createMutation.mutateAsync({
        name: formData.name,
        description: formData.description || undefined,
        password: formData.password || undefined
      });
      onClose();
    } catch (err) {
      // Error handled
    }
  };

  return (
    <DialogContent className="bg-[#0f0f11] border-white/10 text-white sm:max-w-[425px]">
      <DialogHeader>
        <DialogTitle>Create Audio Room</DialogTitle>
        <DialogDescription>
          Setup a new space for people to gather.
        </DialogDescription>
      </DialogHeader>
      
      <form onSubmit={handleSubmit} className="space-y-4 pt-4">
        <div className="space-y-2">
          <Label htmlFor="name">Room Name</Label>
          <Input 
            id="name" 
            required
            value={formData.name}
            onChange={e => setFormData({...formData, name: e.target.value})}
            className="bg-secondary/30 border-white/10"
            placeholder="e.g. Chill Lounge"
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="desc">Description (Optional)</Label>
          <Textarea 
            id="desc" 
            value={formData.description}
            onChange={e => setFormData({...formData, description: e.target.value})}
            className="bg-secondary/30 border-white/10 resize-none"
            placeholder="What's this room about?"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="pwd">Password (Optional)</Label>
          <Input 
            id="pwd" 
            type="password"
            value={formData.password}
            onChange={e => setFormData({...formData, password: e.target.value})}
            className="bg-secondary/30 border-white/10"
            placeholder="Leave empty for public room"
          />
        </div>

        <DialogFooter className="pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button 
            type="submit" 
            className="bg-primary hover:bg-primary/90"
            disabled={createMutation.isPending}
          >
            {createMutation.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            Create Room
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
