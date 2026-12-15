import { describe, expect, it } from "vitest";
import { rectsIntersect, tileToRect } from "@/utils/geometry.ts";
import { type Orientation, orientedRect } from "@/utils/wall.ts";
import type { Tile } from "@/types.ts";

// Smoke test: proves Vitest runs, TypeScript compiles, and the "@" alias resolves.
describe("rectsIntersect", () => {
  it("treats touching edges as non-overlapping", () => {
    const a = { left: 0, right: 10, top: 0, bottom: 10 };
    const b = { left: 10, right: 20, top: 0, bottom: 10 };

    expect(rectsIntersect(a, b)).toBe(false);
  });
});

describe("tileToRect", () => {
  const tile: Tile = {
    id: 1,
    src: "",
    name: "",
    orientation: 0,
    isFaceUp: false,
    x: 0,
    y: 0,
    zIndex: 1,
  };

  it("calls orientedRect", () => {
    const pos = { x: 100, y: 200 };
    const orientation: Orientation = 90;
    const currentTile = { ...tile, ...pos, orientation };

    const tileRect = tileToRect(currentTile);

    expect(tileRect).toEqual(
      orientedRect(
        { x: currentTile.x, y: currentTile.y },
        currentTile.orientation,
      ),
    );
  });
});
