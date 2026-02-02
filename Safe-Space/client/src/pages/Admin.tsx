import { useState, useEffect } from "react";
import { useAdminStats, useKickUser, useCloseRoom, useDeleteRoom } from "@/hooks/use-admin";
import { useCreateRoom } from "@/hooks/use-rooms";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ShieldAlert, LogOut, Loader2, Users, Radio, Activity, Plus } from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { useSocket } from "@/lib/socket";

export default function AdminPage() {
  const [secretCode, setSecretCode] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState("");
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [newRoom, setNewRoom] = useState({ name: "", description: "", password: "" });
  const { toast } = useToast();

  const { data: stats, isLoading, refetch } = useAdminStats(isAuthenticated ? secretCode : "");
  const kickMutation = useKickUser(secretCode);
  const closeRoomMutation = useCloseRoom(secretCode);
  const deleteRoomMutation = useDeleteRoom(secretCode);
  const createRoomMutation = useCreateRoom();
  const socket = useSocket();

  useEffect(() => {
    if (!socket || !isAuthenticated) return;
    
    const handleUpdate = () => refetch();

    socket.on('dashboard-update', handleUpdate);
    socket.on('user-joined', handleUpdate);
    socket.on('user-left', handleUpdate);

    return () => {
      socket.off('dashboard-update', handleUpdate);
      socket.off('user-joined', handleUpdate);
      socket.off('user-left', handleUpdate);
    };
  }, [socket, isAuthenticated, refetch]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (secretCode === "115115115") {
      setIsAuthenticated(true);
      setError("");
      setTimeout(() => refetch(), 100);
    } else {
      setError("Access Denied: Invalid Security Clearance");
    }
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    createRoomMutation.mutate(newRoom, {
      onSuccess: () => {
        toast({ title: "Success", description: "Room created successfully" });
        setShowCreateRoom(false);
        setNewRoom({ name: "", description: "", password: "" });
        refetch();
      },
      onError: (err: any) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <Card className="w-full max-w-md bg-black border-red-900/30 shadow-2xl shadow-red-900/10">
          <CardHeader className="text-center border-b border-white/5 pb-8">
            <div className="w-16 h-16 rounded-full bg-red-900/20 mx-auto flex items-center justify-center mb-4 text-red-500">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <CardTitle className="text-2xl font-bold text-red-500 tracking-tight">Restricted Area</CardTitle>
            <CardDescription>Enter admin security code to proceed.</CardDescription>
          </CardHeader>
          <CardContent className="pt-8">
            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                type="password"
                placeholder="Security Code"
                className="bg-red-950/10 border-red-900/30 text-center text-lg tracking-[0.5em] font-mono focus:border-red-500/50"
                value={secretCode}
                onChange={(e) => setSecretCode(e.target.value)}
              />
              {error && <p className="text-red-500 text-sm text-center font-mono">{error}</p>}
              <Button type="submit" className="w-full bg-red-900 hover:bg-red-800 text-red-100">
                Verify Clearance
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-red-500" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8 p-6 rounded-2xl bg-gradient-to-r from-red-950/30 to-background border border-red-900/20">
        <div>
          <h1 className="text-3xl font-display font-bold text-red-50 mb-2">Admin Command Center</h1>
          <p className="text-red-200/60">System monitoring and user management.</p>
        </div>
        <div className="flex gap-4">
          <Button 
            variant="outline" 
            onClick={() => setShowCreateRoom(true)}
            className="border-primary/30 hover:bg-primary/20 text-primary"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Room
          </Button>
          <Button variant="outline" onClick={() => setIsAuthenticated(false)} className="border-red-900/30 hover:bg-red-950/30 text-red-400">
            <LogOut className="w-4 h-4 mr-2" />
            Lock Console
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {showCreateRoom && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <Card className="w-full max-w-md bg-secondary border-white/10">
              <CardHeader>
                <CardTitle>Create New Audio Room</CardTitle>
                <CardDescription>Enter details for the new room.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateRoom} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Room Name</label>
                    <Input 
                      required 
                      value={newRoom.name}
                      onChange={(e) => setNewRoom({ ...newRoom, name: e.target.value })}
                      placeholder="e.g. Chill Space"
                      className="bg-background border-white/10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Description</label>
                    <Input 
                      value={newRoom.description}
                      onChange={(e) => setNewRoom({ ...newRoom, description: e.target.value })}
                      placeholder="What is this room about?"
                      className="bg-background border-white/10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Password (Optional)</label>
                    <Input 
                      type="password"
                      value={newRoom.password}
                      onChange={(e) => setNewRoom({ ...newRoom, password: e.target.value })}
                      placeholder="Leave blank for public room"
                      className="bg-background border-white/10"
                    />
                  </div>
                  <div className="flex justify-end gap-3 pt-4">
                    <Button variant="ghost" type="button" onClick={() => setShowCreateRoom(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={createRoomMutation.isPending}>
                      {createRoomMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      Create Room
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <StatCard 
          title="Total Users" 
          value={stats?.totalUsers || 0} 
          icon={<Users className="w-6 h-6 text-blue-400" />}
          delay={0}
        />
        <StatCard 
          title="Active Rooms" 
          value={stats?.activeRooms || 0} 
          icon={<Radio className="w-6 h-6 text-green-400" />}
          delay={0.1}
        />
        <StatCard 
          title="System Status" 
          value="Online" 
          icon={<Activity className="w-6 h-6 text-purple-400" />}
          delay={0.2}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="rounded-xl border border-white/10 bg-secondary/20 overflow-hidden mb-8"
      >
        <div className="p-6 border-b border-white/5">
          <h2 className="text-xl font-bold">Activity Log</h2>
        </div>
        <ScrollArea className="h-[300px]">
          <Table>
            <TableHeader className="bg-white/5">
              <TableRow className="border-white/5 hover:bg-transparent">
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Details</TableHead>
                <TableHead>Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats?.logs?.map((log: any) => (
                <TableRow key={log.id} className="border-white/5 hover:bg-white/5">
                  <TableCell className="font-bold">{log.username || "System"}</TableCell>
                  <TableCell>
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-500/10 text-blue-400">
                      {log.action}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{log.details}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {log.createdAt ? format(new Date(log.createdAt), 'MMM d, HH:mm') : 'N/A'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="rounded-xl border border-white/10 bg-secondary/20 overflow-hidden"
      >
        <div className="p-6 border-b border-white/5">
          <h2 className="text-xl font-bold">Registered Users</h2>
        </div>
        <Table>
          <TableHeader className="bg-white/5">
            <TableRow className="border-white/5 hover:bg-transparent">
              <TableHead>User ID</TableHead>
              <TableHead>Username</TableHead>
              <TableHead>Joined Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stats?.users.map((user) => (
              <TableRow key={user.id} className="border-white/5 hover:bg-white/5">
                <TableCell className="font-mono text-muted-foreground">{String(user.id).substring(0, 8)}...</TableCell>
                <TableCell className="font-bold">{user.username}</TableCell>
                <TableCell>{user.createdAt ? format(new Date(user.createdAt), 'MMM d, yyyy') : 'N/A'}</TableCell>
                <TableCell>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${user.isAdmin ? 'bg-purple-500/10 text-purple-400' : 'bg-green-500/10 text-green-400'}`}>
                    {user.isAdmin ? 'Admin' : 'Member'}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  {!user.isAdmin && (
                    <Button 
                      variant="destructive" 
                      size="sm"
                      onClick={() => kickMutation.mutate(user.id)}
                      disabled={kickMutation.isPending}
                      className="bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20"
                    >
                      Force Logout
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="rounded-xl border border-white/10 bg-secondary/20 overflow-hidden mt-8"
      >
        <div className="p-6 border-b border-white/5">
          <h2 className="text-xl font-bold">Active Rooms</h2>
        </div>
        <Table>
          <TableHeader className="bg-white/5">
            <TableRow className="border-white/5 hover:bg-transparent">
              <TableHead>Room Name</TableHead>
              <TableHead>Password</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {stats?.rooms.filter(r => r.isActive).map((room) => (
              <TableRow key={room.id} className="border-white/5 hover:bg-white/5">
                <TableCell className="font-bold">{room.name}</TableCell>
                <TableCell className="text-muted-foreground">{room.password || 'None'}</TableCell>
                <TableCell>
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-500/10 text-green-400">
                    Active
                  </span>
                </TableCell>
                <TableCell className="text-right flex justify-end gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => closeRoomMutation.mutate(room.id)}
                    disabled={closeRoomMutation.isPending}
                    className="border-yellow-500/20 text-yellow-500 hover:bg-yellow-500/10"
                  >
                    Close
                  </Button>
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={() => {
                      if (confirm("Are you sure you want to PERMANENTLY delete this room?")) {
                        deleteRoomMutation.mutate(room.id);
                      }
                    }}
                    disabled={deleteRoomMutation.isPending}
                    className="bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20"
                  >
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </motion.div>
    </div>
  );
}

function StatCard({ title, value, icon, delay }: { title: string, value: string | number, icon: any, delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
    >
      <Card className="bg-secondary/20 border-white/5 backdrop-blur-sm">
        <CardContent className="flex items-center gap-4 p-6">
          <div className="p-3 rounded-xl bg-white/5 border border-white/5">
            {icon}
          </div>
          <div>
            <p className="text-sm text-muted-foreground font-medium">{title}</p>
            <p className="text-2xl font-bold font-display mt-1">{value}</p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
