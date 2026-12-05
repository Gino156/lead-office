/**
 * Swap procedural meshes for real models by setting a URL here.
 * Files live in /public, so '/models/characters/Rogue.glb' = public/models/characters/Rogue.glb
 * Leave a value `undefined` to keep the built-in low-poly mesh.
 */
import type { AgentId } from './simulation';

export type FurnitureKind =
  | 'desk'
  | 'monitor'
  | 'serverRack'
  | 'plant'
  | 'coffeeStation'
  | 'whiteboard'
  | 'glassPartition'
  | 'sofa';

export const CHARACTER_MODELS: Record<AgentId, string | undefined> = {
  scout: undefined, // e.g. '/models/characters/Mage.glb'
  nova: undefined, // e.g. '/models/characters/Rogue.glb'
  blaze: undefined, // e.g. '/models/characters/Barbarian.glb'
  ace: undefined, // e.g. '/models/characters/Knight.glb'
};

export const FURNITURE_MODELS: Record<FurnitureKind, string | undefined> = {
  desk: undefined, // e.g. '/models/furniture/desk.glb'
  monitor: undefined,
  serverRack: undefined,
  plant: undefined,
  coffeeStation: undefined,
  whiteboard: undefined,
  glassPartition: undefined,
  sofa: undefined,
};

/** Tune imported character models (different packs use different scales/orientations). */
export const CHARACTER_TUNING = { scale: 1, rotationY: 0, yOffset: 0 };

/** Tune imported furniture models. Applied to every furniture GLB. */
export const FURNITURE_TUNING = { scale: 1, rotationY: 0 };

/**
 * Text on the in-world screens uses troika-three-text, which downloads a default font from a CDN.
 * To work fully offline, drop a .woff/.ttf in /public/fonts and set e.g. '/fonts/Inter.woff'.
 */
export const FONT_URL: string | undefined = undefined;
