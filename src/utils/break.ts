import type { Seat, Slot } from "@/utils/wall.ts";
import { WALL_SIZE } from "@/constants.ts";

export type Break = { total: number; seat: Seat };

const breakSouth = [2, 6, 10];
const breakWest = [3, 7, 11];
const breakNorth = [4, 8, 12];

export function computeBreak(die1: number, die2: number): Break {
  if (Math.max(die1, die2) > 6 || Math.min(die1, die2) <= 0) {
    throw new Error("Dice rolled must be 1d6; only inputs 1-6 are allowed");
  }

  const total = die1 + die2;
  let seat: Seat = "East";
  if (breakSouth.includes(total)) {
    seat = "South";
  } else if (breakWest.includes(total)) {
    seat = "West";
  } else if (breakNorth.includes(total)) {
    seat = "North";
  }

  return {
    total,
    seat,
  };
}

export function deadWallStacks(
  brk: Break,
): Array<{ seat: Seat; stack: number }> {
  let deadWall = [];

  let seat = brk.seat;
  let stack = brk.total;
  if (brk.seat === "North") stack += 17;
  if (brk.seat === "West") stack += 34;
  if (brk.seat === "South") stack += 51;

  for (let i = 0; i < 7; i++) {
    let stackNum = (((stack - i) % WALL_SIZE) + WALL_SIZE) % WALL_SIZE;

    // Wrap occurred
    if (stackNum === 0) {
      if (brk.seat === "East") seat = "South";
      if (brk.seat === "North") seat = "East";
      if (brk.seat === "West") seat = "North";
      if (brk.seat === "South") seat = "West";
    }

    deadWall.push({
      seat,
      stack: stackNum === 0 ? WALL_SIZE : stackNum,
    });
  }
  return deadWall;
}

export function doraIndicatorSlot(brk: Break): Slot {
  const deadWall = deadWallStacks(brk);
  const dora = deadWall.at(2);
  if (dora === undefined) {
    throw new Error("Dead wall not built correctly");
  }
  return { ...dora, layer: "top" };
}

export function liveWallStacks(
  brk: Break,
): Array<{ seat: Seat; stack: number }> {
  let liveWall = [];

  let seat = brk.seat;
  let stack = brk.total + 1;
  if (brk.seat === "North") stack += 17;
  if (brk.seat === "West") stack += 34;
  if (brk.seat === "South") stack += 51;

  for (let i = 0; i < 61; i++) {
    let stackNum = (((stack + i) % WALL_SIZE) + WALL_SIZE) % WALL_SIZE;

    // Wrap occurred
    if (stackNum === 1) {
      if (seat === "East") seat = "North";
      else if (seat === "North") seat = "West";
      else if (seat === "West") seat = "South";
      else if (seat === "South") seat = "East";
    }

    liveWall.push({
      seat,
      stack: stackNum === 0 ? WALL_SIZE : stackNum,
    });
  }
  return liveWall;
}