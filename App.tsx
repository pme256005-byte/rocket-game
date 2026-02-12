import React, { useState, useEffect, useRef, useCallback } from "react";
import { Asteroid, GameStatus } from "./types";

const GAME_WIDTH = 100; // Percentage based
const GAME_HEIGHT = 100;
const SHIP_WIDTH = 4;
const SHIP_HEIGHT = 6;
const SHIP_SPEED = 1.2;
const ASTEROID_SPAWN_RATE = 0.05;

const App: React.FC = () => {
  const [status, setStatus] = useState<GameStatus>(GameStatus.START);
  const [score, setScore] = useState(0);

  // Ship Position
  const [shipPos, setShipPos] = useState({ x: 50, y: 80 });
  const [asteroids, setAsteroids] = useState<Asteroid[]>([]);

  // Refs for logic loop to avoid stale closures
  const shipPosRef = useRef({ x: 50, y: 80 });
  const asteroidsRef = useRef<Asteroid[]>([]);
  const keysPressed = useRef<Set<string>>(new Set());
  // Fix: Provide initial value to useRef to avoid "Expected 1 arguments, but got 0" TypeScript error
  const requestRef = useRef<number | null>(null);
  const scoreRef = useRef<number>(0);

  const startGame = () => {
    setScore(0);
    scoreRef.current = 0;
    setShipPos({ x: 50, y: 80 });
    shipPosRef.current = { x: 50, y: 80 };
    setAsteroids([]);
    asteroidsRef.current = [];
    setStatus(GameStatus.PLAYING);
  };

  const endGame = useCallback(() => {
    setStatus(GameStatus.GAMEOVER);
  }, []);

  // Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => keysPressed.current.add(e.code);
    const handleKeyUp = (e: KeyboardEvent) =>
      keysPressed.current.delete(e.code);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  // Main Game Loop
  const update = useCallback(() => {
    if (status !== GameStatus.PLAYING) return;

    // Move Ship
    const nextPos = { ...shipPosRef.current };
    if (keysPressed.current.has("ArrowLeft") || keysPressed.current.has("KeyA"))
      nextPos.x -= SHIP_SPEED;
    if (
      keysPressed.current.has("ArrowRight") ||
      keysPressed.current.has("KeyD")
    )
      nextPos.x += SHIP_SPEED;
    if (keysPressed.current.has("ArrowUp") || keysPressed.current.has("KeyW"))
      nextPos.y -= SHIP_SPEED;
    if (keysPressed.current.has("ArrowDown") || keysPressed.current.has("KeyS"))
      nextPos.y += SHIP_SPEED;

    // Boundaries
    nextPos.x = Math.max(0, Math.min(GAME_WIDTH - SHIP_WIDTH, nextPos.x));
    nextPos.y = Math.max(0, Math.min(GAME_HEIGHT - SHIP_HEIGHT, nextPos.y));
    shipPosRef.current = nextPos;
    setShipPos(nextPos);

    // Spawn Asteroids
    if (Math.random() < ASTEROID_SPAWN_RATE) {
      const size = 3 + Math.random() * 5;
      const newAsteroid: Asteroid = {
        id: Math.random().toString(36).substr(2, 9),
        x: Math.random() * (100 - size),
        y: -10,
        width: size,
        height: size,
        speed: 0.5 + Math.random() * 1.5,
        rotation: Math.random() * 360,
        size,
      };
      asteroidsRef.current.push(newAsteroid);
    }

    // Move and Filter Asteroids
    asteroidsRef.current = asteroidsRef.current
      .map((a) => ({ ...a, y: a.y + a.speed, rotation: a.rotation + 2 }))
      .filter((a) => a.y < 110);

    // Collision Detection
    for (const a of asteroidsRef.current) {
      const shipX = shipPosRef.current.x + SHIP_WIDTH / 2;
      const shipY = shipPosRef.current.y + SHIP_HEIGHT / 2;
      const asteroidX = a.x + a.size / 2;
      const asteroidY = a.y + a.size / 2;

      const distance = Math.sqrt(
        Math.pow(shipX - asteroidX, 2) + Math.pow(shipY - asteroidY, 2),
      );
      if (distance < (SHIP_WIDTH / 2 + a.size / 2) * 0.8) {
        endGame();
        return;
      }
    }

    setAsteroids([...asteroidsRef.current]);
    scoreRef.current += 1;
    setScore(Math.floor(scoreRef.current / 10));

    requestRef.current = requestAnimationFrame(update);
  }, [status, endGame]);

  useEffect(() => {
    if (status === GameStatus.PLAYING) {
      requestRef.current = requestAnimationFrame(update);
    } else {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [status, update]);

  return (
    <div className="relative w-full h-screen bg-slate-950 flex flex-col items-center justify-center overflow-hidden">
      {/* Background Parallax Stars */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {[...Array(50)].map((_, i) => (
          <div
            key={i}
            className="star"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              width: `${1 + Math.random() * 2}px`,
              height: `${1 + Math.random() * 2}px`,
              opacity: 0.3 + Math.random() * 0.7,
              animation: `drift ${10 + Math.random() * 20}s linear infinite`,
              animationDelay: `-${Math.random() * 20}s`,
            }}
          />
        ))}
      </div>

      {/* UI Overlay */}
      {status === GameStatus.START && (
        <div className="z-20 text-center p-8 bg-slate-900/80 backdrop-blur-lg rounded-2xl border border-blue-500/30 shadow-2xl max-w-md">
          <h1 className="text-5xl font-black mb-4 bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent italic">
            NEBULA NAVIGATOR
          </h1>
          <div className="space-y-4">
            <button
              onClick={startGame}
              className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-all transform hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(37,99,235,0.4)]"
            >
              LAUNCH MISSION
            </button>
            <div className="flex justify-center gap-6 text-slate-400 text-sm">
              <span className="flex items-center gap-2">
                <i className="fa-solid fa-keyboard"></i> ARROWS / WASD
              </span>
            </div>
          </div>
        </div>
      )}

      {status === GameStatus.PLAYING && (
        <>
          <div className="absolute top-8 left-8 z-20">
            <div className="text-slate-500 uppercase tracking-widest text-xs mb-1">
              Current Sector
            </div>
            <div className="text-3xl font-mono text-cyan-400 font-bold">
              {score.toLocaleString()} KM
            </div>
          </div>

          {/* Rocket Ship */}
          <div
            className="absolute z-10 transition-transform duration-75 ease-out rocket-glow"
            style={{
              left: `${shipPos.x}%`,
              top: `${shipPos.y}%`,
              width: `${SHIP_WIDTH}vw`,
              height: `${SHIP_HEIGHT}vh`,
            }}
          >
            <div className="relative w-full h-full">
              <i className="fa-solid fa-rocket text-blue-500 text-4xl transform -rotate-45"></i>
              {/* Engine Flame */}
              <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-4 h-8 bg-gradient-to-t from-transparent via-orange-500 to-yellow-300 rounded-full animate-pulse opacity-80 blur-sm"></div>
            </div>
          </div>

          {/* Asteroids */}
          {asteroids.map((a) => (
            <div
              key={a.id}
              className="absolute z-5 asteroid-glow text-slate-400"
              style={{
                left: `${a.x}%`,
                top: `${a.y}%`,
                width: `${a.size}vw`,
                height: `${a.size}vw`,
                transform: `rotate(${a.rotation}deg)`,
              }}
            >
              <i className="fa-solid fa-meteor text-2xl"></i>
            </div>
          ))}
        </>
      )}

      {status === GameStatus.GAMEOVER && (
        <div className="z-20 text-center p-8 bg-red-950/80 backdrop-blur-lg rounded-2xl border border-red-500/30 shadow-2xl max-w-md animate-in fade-in zoom-in duration-300">
          <div className="mb-8">
            <i className="fa-solid fa-triangle-exclamation text-red-500 text-6xl mb-4"></i>
            <h2 className="text-4xl font-black text-white mb-2 italic">
              HULL BREACHED
            </h2>
            <div className="text-slate-300 text-xl font-mono">
              FINAL SCORE: {score}
            </div>
          </div>
          <button
            onClick={startGame}
            className="w-full py-4 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition-all transform hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(220,38,38,0.4)]"
          >
            RESPAWN AT CHECKPOINT
          </button>
        </div>
      )}

      {/* Decorative Hud Elements */}
      <div className="absolute bottom-4 right-4 text-slate-700 font-mono text-[10px] pointer-events-none select-none">
        NAV_SYS_v2.4 // RADAR_ACTIVE // NEBULA_DENSITY: HIGH
      </div>
    </div>
  );
};

export default App;
