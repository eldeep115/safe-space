interface AudioVisualizerProps {
  isActive: boolean;
  className?: string;
}

export function AudioVisualizer({ isActive, className = "" }: AudioVisualizerProps) {
  return (
    <div className={`flex items-center justify-center gap-1 h-8 ${className}`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className={`w-1 bg-primary rounded-full transition-all duration-300 ${
            isActive ? "bar" : "h-1 opacity-30"
          }`}
          style={{ animationDelay: `${i * 0.1}s` }}
        />
      ))}
    </div>
  );
}
