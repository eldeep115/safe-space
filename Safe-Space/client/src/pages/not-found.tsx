import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Ghost } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background text-foreground p-4">
      <div className="w-24 h-24 rounded-full bg-secondary/30 flex items-center justify-center mb-6 animate-pulse">
        <Ghost className="w-12 h-12 text-muted-foreground" />
      </div>
      <h1 className="text-4xl font-display font-bold mb-2">404</h1>
      <p className="text-muted-foreground mb-8 text-center max-w-sm">
        The frequency you are trying to reach does not exist in this sector.
      </p>
      <Link href="/">
        <Button variant="outline" className="border-white/10 hover:bg-white/5">
          Return to Base
        </Button>
      </Link>
    </div>
  );
}
