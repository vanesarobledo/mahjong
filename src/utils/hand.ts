import { type Orientation, type Seat, seatOrientation } from "@/utils/wall.ts";
import type { Point, Rect } from "@/utils/geometry.ts";
import { HAND_SIZE, HAND_SLOTS } from "@/constants/rules.ts";
import {
  DRAWN_TILE_GAP,
  HAND_LENGTH,
  HAND_MARGIN,
  HAND_ZONE_PADDING,
  SIDE_TILE_OFFSET,
  TABLE_HAND_GAP,
  TABLE_SIZE,
  TILE_HEIGHT,
  TILE_WIDTH,
} from "@/constants/layout.ts";
import type { Tile } from "@/types.ts";

const HAND_INSET = (TABLE_SIZE - HAND_LENGTH) / 2;

export function handSlotPosition(
  seat: Seat,
  index: number,
): Point & { orientation: Orientation } {
  if (index < 0 || index > HAND_SLOTS - 1) {
    throw new Error("Invalid slot index");
  }

  let handX = 0,
    handY = 0;
  const orientation = seatOrientation(seat);

  if (seat === "East") {
    handX = index * TILE_WIDTH;
    handY = TABLE_SIZE + TABLE_HAND_GAP;
  }

  if (seat === "South") {
    handX = TABLE_SIZE + TABLE_HAND_GAP + SIDE_TILE_OFFSET;
    handY =
      (HAND_SLOTS - index) * TILE_WIDTH - DRAWN_TILE_GAP - SIDE_TILE_OFFSET;
  }

  if (seat === "West") {
    handX = (HAND_SLOTS - index) * TILE_WIDTH - DRAWN_TILE_GAP;
    handY = -TABLE_HAND_GAP - TILE_HEIGHT;
  }

  if (seat === "North") {
    handX = -TABLE_HAND_GAP - TILE_HEIGHT + SIDE_TILE_OFFSET;
    handY = index * TILE_WIDTH - SIDE_TILE_OFFSET;
  }

  handY += HAND_MARGIN;
  handX += HAND_MARGIN;

  if (seat === "East" || seat === "West") handX += HAND_INSET;
  if (seat === "South" || seat === "North") handY += HAND_INSET;

  if (index === HAND_SIZE) {
    if (seat === "South") handY -= DRAWN_TILE_GAP;
    if (seat === "North") handY += DRAWN_TILE_GAP;
    if (seat === "West") handX -= DRAWN_TILE_GAP;
    if (seat === "East") handX += DRAWN_TILE_GAP;
  }

  return {
    x: handX,
    y: handY,
    orientation: orientation,
  };
}
export function handZoneRect(seat: Seat): Rect {
  let left = 0,
    top = 0,
    right = 0,
    bottom = 0;

  if (seat === "East") {
    const handLeft = HAND_MARGIN + HAND_INSET;
    const handTop = HAND_MARGIN + TABLE_SIZE + TABLE_HAND_GAP;

    left = handLeft - HAND_ZONE_PADDING;
    right = handLeft + HAND_LENGTH + HAND_ZONE_PADDING;
    top = handTop - HAND_ZONE_PADDING;
    bottom = handTop + TILE_HEIGHT + HAND_ZONE_PADDING;
  }

  if (seat === "South") {
    const handLeft = HAND_MARGIN + TABLE_SIZE + TABLE_HAND_GAP;
    const handTop = HAND_MARGIN + HAND_INSET;

    left = handLeft - HAND_ZONE_PADDING;
    right = handLeft + HAND_ZONE_PADDING + TILE_HEIGHT;
    top = handTop - HAND_ZONE_PADDING;
    bottom = handTop + HAND_ZONE_PADDING + HAND_LENGTH;
  }

  if (seat === "West") {
    const handRight = HAND_MARGIN + HAND_INSET;
    const handTop = HAND_MARGIN - TABLE_HAND_GAP;

    left = handRight - HAND_ZONE_PADDING;
    right = handRight + HAND_LENGTH + HAND_ZONE_PADDING;
    top = handTop - HAND_ZONE_PADDING - TILE_HEIGHT;
    bottom = handTop + HAND_ZONE_PADDING;
  }

  if (seat === "North") {
    const handLeft = HAND_MARGIN - TABLE_HAND_GAP;
    const handTop = HAND_MARGIN + HAND_INSET;

    left = handLeft - HAND_ZONE_PADDING - TILE_HEIGHT;
    right = handLeft + HAND_ZONE_PADDING;
    top = handTop - HAND_ZONE_PADDING;
    bottom = handTop + HAND_ZONE_PADDING + HAND_LENGTH;
  }

  return {
    left,
    top,
    right,
    bottom,
  };
}

export function sortPlan(
  handTiles: Tile[],
): Array<{ id: number; handIndex: number }> {
  const sorted: Array<{ id: number; handIndex: number }> = [];

  [...handTiles]
    .sort((a, b) => a.id - b.id)
    .forEach((tile, i) => {
      sorted.push({
        id: tile.id,
        handIndex: i,
      });
    });

  return sorted;
}
