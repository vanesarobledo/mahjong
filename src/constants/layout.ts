import { HAND_SLOTS, WALL_SIZE } from "@/constants/rules.ts";

// Tiles
export const TILE_WIDTH = 45,
  TILE_HEIGHT = 65;
export const TILE_PADDING = 10;
export const TILES_PER_ROW = 16;
export const DRAG_THRESHOLD = 3;

// Wall
export const STACK_OFFSET = 8;

// Rule: CORNER_GAP ≥ TILE_HEIGHT + STACK_OFFSET
export const CORNER_GAP = TILE_HEIGHT + STACK_OFFSET + 5;

// Hands
export const HAND_ZONE_PADDING = 20;
export const TABLE_HAND_GAP = HAND_ZONE_PADDING + 10;

// Derived from tile size
export const BREAK_GAP = TILE_WIDTH / 2;
export const DRAWN_TILE_GAP = TILE_WIDTH / 2;
// Rule: STACK_TOLERANCE ≥ STACK_OFFSET
export const STACK_TOLERANCE = TILE_WIDTH / 4;
export const SIDE_TILE_OFFSET = (TILE_HEIGHT - TILE_WIDTH) / 2;
export const HAND_MARGIN = TABLE_HAND_GAP + TILE_HEIGHT + HAND_ZONE_PADDING;
export const WALL_LENGTH = WALL_SIZE * TILE_WIDTH;
export const HAND_LENGTH = HAND_SLOTS * TILE_WIDTH + DRAWN_TILE_GAP;
export const TABLE_SIZE = 2 * CORNER_GAP + WALL_LENGTH;
export const MIN_BOARD_HEIGHT = 2 * HAND_MARGIN + TABLE_SIZE;
export const MIN_BOARD_WIDTH = 2 * HAND_MARGIN + TABLE_SIZE;
