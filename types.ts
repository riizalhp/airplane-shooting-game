
export interface GameObject {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type PlayerState = Pick<GameObject, 'x' | 'y'>;

export type EnemyState = GameObject;

export type ProjectileState = GameObject;

export interface ExplosionState {
  id: number;
  x: number;
  y: number;
  size: number;
}

export type GameState = 'PRE_GAME' | 'PLAYING' | 'GAME_OVER';
