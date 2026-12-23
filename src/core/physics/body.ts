import type { Solidity } from '../world/blockTable';

/** Kotak fisika: (x, y) = tengah bawah (kaki). Sumbu y bertambah ke bawah. */
export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly w: number;
  readonly h: number;
  onGround: boolean;
}

/** Kembalikan kepadatan tile; tile di luar dunia harus dilaporkan 'solid'. */
export type SolidityQuery = (tx: number, ty: number) => Solidity;

const EPS = 1e-6;

/**
 * Menggerakkan body satu langkah dengan tabrakan AABB per sumbu terhadap grid tile.
 * Aman dari tembus blok selama perpindahan per langkah < setengah tile (divalidasi di config).
 */
export function moveBody(body: Body, dt: number, tile: number, query: SolidityQuery): void {
  const hw = body.w / 2;

  body.x += body.vx * dt;
  let blockedX = false;
  {
    const minTx = Math.floor((body.x - hw) / tile);
    const maxTx = Math.floor((body.x + hw - EPS) / tile);
    const minTy = Math.floor((body.y - body.h) / tile);
    const maxTy = Math.floor((body.y - EPS) / tile);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (query(tx, ty) !== 'solid') continue;
        if (body.vx > 0) body.x = Math.min(body.x, tx * tile - hw);
        else if (body.vx < 0) body.x = Math.max(body.x, (tx + 1) * tile + hw);
        else continue;
        blockedX = true;
      }
    }
  }
  if (blockedX) body.vx = 0;

  const previousBottom = body.y;
  body.y += body.vy * dt;
  body.onGround = false;
  let blockedY = false;
  {
    const minTx = Math.floor((body.x - hw) / tile);
    const maxTx = Math.floor((body.x + hw - EPS) / tile);
    const minTy = Math.floor((body.y - body.h) / tile);
    const maxTy = Math.floor((body.y - EPS) / tile);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const solidity = query(tx, ty);
        if (solidity === 'none') continue;
        if (solidity === 'oneway') {
          if (body.vy > 0 && previousBottom <= ty * tile + EPS) {
            body.y = Math.min(body.y, ty * tile);
            body.onGround = true;
            blockedY = true;
          }
          continue;
        }
        if (body.vy > 0) {
          body.y = Math.min(body.y, ty * tile);
          body.onGround = true;
          blockedY = true;
        } else if (body.vy < 0) {
          body.y = Math.max(body.y, (ty + 1) * tile + body.h);
          blockedY = true;
        }
      }
    }
  }
  if (blockedY) body.vy = 0;
}
