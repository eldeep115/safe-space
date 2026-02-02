import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useState, useEffect } from "react";
import { useUser } from "@/hooks/use-auth";
import { useSocket } from "@/lib/socket";

// Components
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Splash } from "@/components/Splash";

// Pages
import Landing from "@/pages/Landing";
import AuthPage from "@/pages/Auth";
import Dashboard from "@/pages/Dashboard";
import Room from "@/pages/Room";
import AdminPage from "@/pages/Admin";
import NotFound from "@/pages/not-found";

function Router() {
  const { data: user } = useUser();
  const socket = useSocket();

  useEffect(() => {
    if (!socket || !user) return;

    const handleRemoteLogout = (data: { userId: number }) => {
      if (data.userId === user.id) {
        // Clear session and redirect to login
        window.location.href = "/login";
      }
    };

    socket.on("remote-logout", handleRemoteLogout);

    return () => {
      socket.off("remote-logout", handleRemoteLogout);
    };
  }, [socket, user]);

  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/login">
        {() => <AuthPage isRegister={false} />}
      </Route>
      <Route path="/register">
        {() => <AuthPage isRegister={true} />}
      </Route>
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/room/:id" component={Room} />
      <Route path="/admin" component={AdminPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  // Show splash screen only on initial load
  const [showSplash, setShowSplash] = useState(true);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {showSplash ? (
          <Splash onComplete={() => setShowSplash(false)} />
        ) : (
          <div className="flex flex-col min-h-screen bg-background text-foreground font-body overflow-x-hidden selection:bg-primary/30">
            <Header />
            <main className="flex-grow">
              <Router />
            </main>
            <Footer />
            <Toaster />
          </div>
        )}
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
