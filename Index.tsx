import { useState, useEffect, useRef, useCallback } from "react";

const NEON_COLORS = [
  "hsl(180, 100%, 50%)",
  "hsl(300, 100%, 60%)",
  "hsl(120, 100%, 50%)",
  "hsl(60, 100%, 50%)",
  "hsl(330, 100%, 55%)",
  "hsl(200, 100%, 55%)",
  "hsl(0, 100%, 55%)",
  "hsl(270, 100%, 60%)",
];

const SPEEDS = {
  off: { duration: "0s", play: "paused", label: "Off", volume: 0, freq: 0 },
  low: { duration: "4s", play: "running", label: "Low", volume: 0.15, freq: 150 },
  medium: { duration: "2s", play: "running", label: "Medium", volume: 0.25, freq: 200 },
  high: { duration: "0.8s", play: "running", label: "High", volume: 0.4, freq: 280 },
} as const;

type Speed = keyof typeof SPEEDS;

const Index = () => {
  const [speed, setSpeed] = useState<Speed>("off");
  const [color, setColor] = useState(NEON_COLORS[0]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<{ source: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode } | null>(null);

  // Color cycling
  useEffect(() => {
    if (speed === "off") return;
    const interval = setInterval(() => {
      setColor(prev => {
        let next = prev;
        while (next === prev) next = NEON_COLORS[Math.floor(Math.random() * NEON_COLORS.length)];
        return next;
      });
    }, 5000);
    return () => clearInterval(interval);
  }, [speed]);

  const startAudio = useCallback((s: Speed) => {
    if (s === "off") {
      if (nodesRef.current) {
        nodesRef.current.gain.gain.linearRampToValueAtTime(0, audioCtxRef.current!.currentTime + 0.3);
        const src = nodesRef.current.source;
        setTimeout(() => { try { src.stop(); } catch {} }, 400);
        nodesRef.current = null;
      }
      return;
    }

    if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
    const ctx = audioCtxRef.current;

    if (nodesRef.current) {
      const { gain, filter } = nodesRef.current;
      const cfg = SPEEDS[s];
      gain.gain.linearRampToValueAtTime(cfg.volume, ctx.currentTime + 0.5);
      filter.frequency.linearRampToValueAtTime(cfg.freq, ctx.currentTime + 0.5);
      return;
    }

    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = SPEEDS[s].freq;
    filter.Q.value = 0.5;

    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(SPEEDS[s].volume, ctx.currentTime + 0.5);

    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    nodesRef.current = { source, gain, filter };
  }, []);

  useEffect(() => {
    startAudio(speed);
  }, [speed, startAudio]);

  useEffect(() => () => {
    if (nodesRef.current) try { nodesRef.current.source.stop(); } catch {}
  }, []);

  const cfg = SPEEDS[speed];
  const glowFilter = speed !== "off" ? `drop-shadow(0 0 20px ${color}) drop-shadow(0 0 40px ${color})` : "none";

  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-10 select-none">
      {/* Title */}
      <h1 className="text-3xl font-light tracking-widest uppercase text-muted-foreground">
        Zen Fan
      </h1>

      {/* Fan housing */}
      <div className="relative w-72 h-72 rounded-2xl bg-secondary border border-border flex items-center justify-center"
        style={{ boxShadow: speed !== "off" ? `0 0 60px ${color}40, inset 0 0 30px ${color}15` : "none", transition: "box-shadow 1.5s ease" }}>
        
        {/* Grill circles */}
        <div className="absolute inset-4 rounded-full border border-border/40" />
        <div className="absolute inset-8 rounded-full border border-border/30" />
        <div className="absolute inset-12 rounded-full border border-border/20" />

        {/* Blades */}
        <svg
          viewBox="-50 -50 100 100"
          className="w-52 h-52 fan-blades"
          style={{ "--fan-speed": cfg.duration, "--fan-play": cfg.play } as React.CSSProperties}
        >
          {[0, 90, 180, 270].map(angle => (
            <path
              key={angle}
              className="fan-blade"
              d="M0,-4 C12,-20 8,-44 0,-46 C-8,-44 -12,-20 0,-4Z"
              transform={`rotate(${angle})`}
              style={{ fill: speed !== "off" ? color : "hsl(var(--muted-foreground))", filter: glowFilter, transition: "fill 1.5s ease, filter 1.5s ease" }}
            />
          ))}
          {/* Center hub */}
          <circle r="6" fill="hsl(var(--secondary))" stroke="hsl(var(--border))" strokeWidth="1" />
        </svg>
      </div>

      {/* Controls */}
      <div className="flex gap-3">
        {(["off", "low", "medium", "high"] as Speed[]).map(s => (
          <button
            key={s}
            onClick={() => setSpeed(s)}
            className={`px-5 py-2.5 rounded-lg text-sm font-medium tracking-wide uppercase transition-all duration-300 ${
              speed === s
                ? "bg-primary/20 text-primary border border-primary/40 shadow-[0_0_15px_hsl(var(--primary)/0.3)]"
                : "bg-secondary text-muted-foreground border border-border hover:bg-muted hover:text-foreground"
            }`}
          >
            {SPEEDS[s].label}
          </button>
        ))}
      </div>

      <p className="text-xs text-muted-foreground/50 tracking-wider">click a speed · breathe · relax</p>
    </div>
  );
};

export default Index;
