import { Heart } from "lucide-react";

export function Footer() {
  return (
    <footer className="w-full py-6 mt-auto border-t border-white/5 bg-background/50 backdrop-blur-sm z-10">
      <div className="container mx-auto px-4 text-center">
        <p className="text-sm text-muted-foreground flex items-center justify-center gap-2">
          Created by <span className="text-primary font-semibold">Yousef Eldeeb</span>
        </p>
        <p className="text-xs text-muted-foreground/60 mt-2">
          © 2026 Yousef Eldeeb. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
