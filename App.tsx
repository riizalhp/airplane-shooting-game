
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, PlayerState, EnemyState, ProjectileState, ExplosionState } from './types';
import * as C from './constants';

// --- HELPER FUNCTIONS ---
const isColliding = <T extends { x: number; y: number; width: number; height: number; }>(obj1: T, obj2: T): boolean => {
  return (
    obj1.x < obj2.x + obj2.width &&
    obj1.x + obj1.width > obj2.x &&
    obj1.y < obj2.y + obj2.height &&
    obj1.y + obj1.height > obj2.y
  );
};

// --- ICON COMPONENTS (for visual representation) ---

const PlayerIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="text-cyan-400 drop-shadow-[0_0_8px_rgba(56,189,248,0.8)]">
    <path d="M12 2L2.5 21.5h19L12 2zm0 4.24L17.22 19H6.78L12 6.24z" />
    <path d="M12 13l-2 4h4l-2-4z" />
  </svg>
);

const EnemyIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]">
    <path d="M12 22L2 3.5h20L12 22zm0-4.24L6.78 5h10.44L12 17.76z" />
  </svg>
);

const HeartIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 text-red-500">
        <path fillRule="evenodd" d="M12.964 3.63a1.5 1.5 0 00-1.928 0L3.32 10.72a6.375 6.375 0 00-1.82 4.472V19.5a2.25 2.25 0 002.25 2.25h1.5a.75.75 0 00.75-.75V15.375a3 3 0 013-3h3a3 3 0 013 3v5.625a.75.75 0 00.75.75h1.5a2.25 2.25 0 002.25-2.25v-4.308a6.375 6.375 0 00-1.82-4.472L12.964 3.63z" clipRule="evenodd" />
    </svg>
);


// --- UI SCREEN COMPONENTS ---

const StartScreen: React.FC<{ onStart: () => void }> = ({ onStart }) => (
  <div className="absolute inset-0 bg-black bg-opacity-60 flex flex-col justify-center items-center text-white z-10">
    <h1 className="text-6xl font-bold text-cyan-300 drop-shadow-[0_0_10px_rgba(56,189,248,0.9)] tracking-widest">GALACTIC ANNIHILATOR</h1>
    <p className="mt-4 text-xl text-slate-300">Move your mouse to control the ship. Click to fire.</p>
    <button
      onClick={onStart}
      className="mt-8 px-8 py-4 bg-cyan-500 text-slate-900 font-bold text-2xl rounded-lg border-2 border-cyan-300 hover:bg-cyan-400 hover:scale-105 transition-transform transform-gpu animate-pulse"
    >
      START GAME
    </button>
  </div>
);

const GameOverScreen: React.FC<{ score: number; onRestart: () => void }> = ({ score, onRestart }) => (
  <div className="absolute inset-0 bg-black bg-opacity-60 flex flex-col justify-center items-center text-white z-10">
    <h1 className="text-6xl font-bold text-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.9)]">GAME OVER</h1>
    <p className="mt-4 text-3xl text-slate-200">Final Score: <span className="font-bold text-cyan-300">{score}</span></p>
    <button
      onClick={onRestart}
      className="mt-8 px-8 py-4 bg-red-600 text-white font-bold text-2xl rounded-lg border-2 border-red-400 hover:bg-red-500 hover:scale-105 transition-transform"
    >
      RESTART
    </button>
  </div>
);

const GameUI: React.FC<{ score: number; lives: number }> = ({ score, lives }) => (
  <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center text-white font-bold z-10">
    <div className="flex items-center gap-2 text-2xl">
      <span className="text-slate-300">LIVES:</span>
        <div className="flex gap-1">
            {Array.from({ length: lives }).map((_, i) => <HeartIcon key={i} />)}
        </div>
    </div>
    <div className="text-2xl">
      <span className="text-slate-300">SCORE:</span> <span className="text-cyan-300">{score}</span>
    </div>
  </div>
);

// --- GAME OBJECT COMPONENTS ---

const Player: React.FC<{ player: PlayerState }> = React.memo(({ player }) => (
  <div
    style={{
      left: player.x,
      top: player.y,
      width: C.PLAYER_WIDTH,
      height: C.PLAYER_HEIGHT,
    }}
    className="absolute"
  >
    <PlayerIcon />
  </div>
));

const Enemy: React.FC<{ enemy: EnemyState }> = React.memo(({ enemy }) => (
  <div
    style={{
      left: enemy.x,
      top: enemy.y,
      width: C.ENEMY_WIDTH,
      height: C.ENEMY_HEIGHT,
    }}
    className="absolute"
  >
    <EnemyIcon />
  </div>
));

const Projectile: React.FC<{ projectile: ProjectileState }> = React.memo(({ projectile }) => (
  <div
    style={{
      left: projectile.x,
      top: projectile.y,
      width: C.PROJECTILE_WIDTH,
      height: C.PROJECTILE_HEIGHT,
    }}
    className="absolute bg-yellow-300 rounded-full shadow-[0_0_10px_2px_rgba(250,204,21,0.8)]"
  />
));

const Explosion: React.FC<{ explosion: ExplosionState }> = React.memo(({ explosion }) => (
  <div
    style={{
      left: explosion.x - explosion.size / 2,
      top: explosion.y - explosion.size / 2,
      width: explosion.size,
      height: explosion.size,
    }}
    className="absolute rounded-full bg-gradient-to-radial from-yellow-300 via-orange-500 to-red-600 animate-ping"
  />
));


// --- MAIN APP COMPONENT ---

function App() {
  const [gameState, setGameState] = useState<GameState>('PRE_GAME');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(C.PLAYER_INITIAL_LIVES);
  
  // Use refs for high-frequency update objects to prevent re-renders every frame
  const playerRef = useRef<PlayerState>({ x: (C.GAME_WIDTH - C.PLAYER_WIDTH) / 2, y: C.GAME_HEIGHT - C.PLAYER_HEIGHT - 20 });
  const enemiesRef = useRef<EnemyState[]>([]);
  const projectilesRef = useRef<ProjectileState[]>([]);
  const explosionsRef = useRef<ExplosionState[]>([]);
  
  const gameAreaRef = useRef<HTMLDivElement>(null);
  const animationFrameId = useRef<number>();
  const lastEnemySpawnTime = useRef(0);
  const lastShotTime = useRef(0);
  
  // State for triggering re-renders from the game loop
  const [frame, setFrame] = useState(0);

  const resetGame = useCallback(() => {
    setScore(0);
    setLives(C.PLAYER_INITIAL_LIVES);
    playerRef.current = { x: (C.GAME_WIDTH - C.PLAYER_WIDTH) / 2, y: C.GAME_HEIGHT - C.PLAYER_HEIGHT - 20 };
    enemiesRef.current = [];
    projectilesRef.current = [];
    explosionsRef.current = [];
    lastEnemySpawnTime.current = Date.now();
  }, []);

  const handleStart = () => {
    resetGame();
    setGameState('PLAYING');
  };

  const gameLoop = useCallback(() => {
    const now = Date.now();
    
    // --- UPDATE POSITIONS ---
    projectilesRef.current = projectilesRef.current
      .map(p => ({ ...p, y: p.y - C.PROJECTILE_SPEED }))
      .filter(p => p.y + C.PROJECTILE_HEIGHT > 0);
      
    enemiesRef.current = enemiesRef.current
      .map(e => ({ ...e, y: e.y + C.ENEMY_SPEED }))
      .filter(e => e.y < C.GAME_HEIGHT);

    // --- SPAWN NEW ENEMIES ---
    if (now - lastEnemySpawnTime.current > C.ENEMY_SPAWN_INTERVAL) {
      lastEnemySpawnTime.current = now;
      const newEnemy: EnemyState = {
        id: now,
        x: Math.random() * (C.GAME_WIDTH - C.ENEMY_WIDTH),
        y: -C.ENEMY_HEIGHT,
        width: C.ENEMY_WIDTH,
        height: C.ENEMY_HEIGHT,
      };
      enemiesRef.current.push(newEnemy);
    }
    
    // --- COLLISION DETECTION ---
    const newExplosions: ExplosionState[] = [];
    const enemiesToRemove = new Set<number>();
    const projectilesToRemove = new Set<number>();
    let newScore = score;
    let newLives = lives;

    // Projectiles vs Enemies
    for (const projectile of projectilesRef.current) {
      for (const enemy of enemiesRef.current) {
        if (isColliding(projectile, enemy)) {
          projectilesToRemove.add(projectile.id);
          enemiesToRemove.add(enemy.id);
          newExplosions.push({ id: enemy.id, x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2, size: C.EXPLOSION_SIZE });
          newScore += 100;
        }
      }
    }
    
    // Player vs Enemies
    const playerBounds = { ...playerRef.current, width: C.PLAYER_WIDTH, height: C.PLAYER_HEIGHT };
     for (const enemy of enemiesRef.current) {
        if (!enemiesToRemove.has(enemy.id) && isColliding(playerBounds, enemy)) {
            enemiesToRemove.add(enemy.id);
            newExplosions.push({ id: Date.now(), x: playerRef.current.x + C.PLAYER_WIDTH / 2, y: playerRef.current.y + C.PLAYER_HEIGHT/2, size: C.EXPLOSION_SIZE * 1.5 });
            newLives -= 1;
        }
    }

    // Update state based on collisions
    if (projectilesToRemove.size > 0 || enemiesToRemove.size > 0) {
      projectilesRef.current = projectilesRef.current.filter(p => !projectilesToRemove.has(p.id));
      enemiesRef.current = enemiesRef.current.filter(e => !enemiesToRemove.has(e.id));
      setScore(newScore);
      if (newLives !== lives) setLives(newLives);
    }

    if(newExplosions.length > 0) {
        explosionsRef.current.push(...newExplosions);
        setTimeout(() => {
            explosionsRef.current = explosionsRef.current.filter(exp => !newExplosions.some(ne => ne.id === exp.id));
        }, C.EXPLOSION_LIFESPAN);
    }
    
    // --- CHECK GAME OVER ---
    if (newLives <= 0) {
      setGameState('GAME_OVER');
      return;
    }
    
    // --- REQUEST NEXT FRAME ---
    setFrame(f => f + 1); // Trigger re-render
    animationFrameId.current = requestAnimationFrame(gameLoop);
  }, [score, lives, resetGame]);

  useEffect(() => {
    if (gameState === 'PLAYING') {
      animationFrameId.current = requestAnimationFrame(gameLoop);
    }
    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [gameState, gameLoop]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (gameState !== 'PLAYING' || !gameAreaRef.current) return;
    const rect = gameAreaRef.current.getBoundingClientRect();
    
    const x = e.clientX - rect.left - (C.PLAYER_WIDTH / 2);
    const y = e.clientY - rect.top - (C.PLAYER_HEIGHT / 2);

    const newX = Math.max(0, Math.min(C.GAME_WIDTH - C.PLAYER_WIDTH, x));
    const newY = Math.max(0, Math.min(C.GAME_HEIGHT - C.PLAYER_HEIGHT, y));

    // Create a new object for the ref to ensure React.memo detects the change in the Player component.
    // This also enables full X/Y movement for a better user experience.
    playerRef.current = { x: newX, y: newY };
  };
  
  const handleMouseClick = () => {
      if (gameState !== 'PLAYING') return;
      const now = Date.now();
      if(now - lastShotTime.current > C.SHOOTING_COOLDOWN) {
          lastShotTime.current = now;
          const newProjectile: ProjectileState = {
              id: now,
              x: playerRef.current.x + (C.PLAYER_WIDTH / 2) - (C.PROJECTILE_WIDTH / 2),
              y: playerRef.current.y,
              width: C.PROJECTILE_WIDTH,
              height: C.PROJECTILE_HEIGHT
          };
          projectilesRef.current.push(newProjectile);
      }
  };

  const Starfield: React.FC<{className: string, size: number}> = ({className, size}) => (
      <div className={`absolute inset-0 ${className}`} style={{
          backgroundImage: `url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzIiBoZWlnaHQ9IjMiIHZpZXdCb3g9IjAgMCAxIDEiPjxyZWN0IHdpZHRoPSIxIiBoZWlnaHQ9IjEiIGZpbGw9IndoaXRlIiAvPjwvc3ZnPg==')`,
          backgroundRepeat: 'repeat',
          backgroundSize: `${size}px ${size}px`,
          opacity: 0.8
      }}></div>
  );

  return (
    <main className="h-screen w-screen bg-slate-950 flex justify-center items-center font-mono">
      <div
        ref={gameAreaRef}
        className="relative bg-gradient-to-b from-slate-900 to-indigo-950 shadow-2xl shadow-cyan-500/20 overflow-hidden cursor-none"
        style={{ width: C.GAME_WIDTH, height: C.GAME_HEIGHT }}
        onMouseMove={handleMouseMove}
        onClick={handleMouseClick}
      >
        <Starfield className="animate-bg-slow" size={1} />
        <Starfield className="animate-bg-medium" size={2} />
        <Starfield className="animate-bg-fast" size={3} />
      
        {gameState === 'PRE_GAME' && <StartScreen onStart={handleStart} />}
        {gameState === 'GAME_OVER' && <GameOverScreen score={score} onRestart={handleStart} />}

        {gameState === 'PLAYING' && (
          <>
            <GameUI score={score} lives={lives} />
            <Player player={playerRef.current} />
            {enemiesRef.current.map(enemy => <Enemy key={enemy.id} enemy={enemy} />)}
            {projectilesRef.current.map(p => <Projectile key={p.id} projectile={p} />)}
            {explosionsRef.current.map(exp => <Explosion key={exp.id} explosion={exp} />)}
          </>
        )}
      </div>
    </main>
  );
}

export default App;
