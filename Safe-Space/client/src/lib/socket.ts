import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function useSocket() {
  const [s, setS] = useState<Socket | null>(socket);

  useEffect(() => {
    if (!socket) {
      socket = io({
        path: "/socket.io", // Standard path
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: Infinity,
        transports: ['websocket', 'polling']
      });
      
      socket.on("connect", () => {
        console.log("Connected to signaling server with ID:", socket?.id);
      });
      
      socket.on("disconnect", () => {
        console.log("Disconnected from signaling server");
      });

      setS(socket);
    }
  }, []);

  return s;
}
