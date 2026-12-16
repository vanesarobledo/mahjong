import { describe, expect, it } from "vitest";
import { handSlotPosition, handZoneRect, sortPlan } from "@/utils/hand.ts";
import {
  allSlots,
  type Orientation,
  orientedRect,
  type Seat,
  slotPosition,
} from "@/utils/wall.ts";
import { type Point, type Rect, rectsIntersect } from "@/utils/geometry.ts";
import { HAND_SLOTS } from "@/constants/rules.ts";
import {
  DRAWN_TILE_GAP,
  HAND_LENGTH,
  HAND_MARGIN,
  HAND_ZONE_PADDING,
  MIN_BOARD_HEIGHT,
  MIN_BOARD_WIDTH,
  TABLE_HAND_GAP,
  TABLE_SIZE,
  TILE_HEIGHT,
  TILE_WIDTH,
} from "@/constants/layout.ts";
import type { Break } from "@/utils/break.ts";
import { handTileFixture } from "@/utils/__tests__/fixture.ts";
import type { Tile } from "@/types.ts";

const handSlots = Array.from({ length: HAND_SLOTS }, (_, i) => i);
const seats: Seat[] = ["East", "West", "North", "South"];

const tableSquare: Rect = {
  top: HAND_MARGIN,
  left: HAND_MARGIN,
  right: TABLE_SIZE + HAND_MARGIN,
  bottom: TABLE_SIZE + HAND_MARGIN,
};

function getHand(
  seat: Seat,
): { index: number; position: Point & { orientation: Orientation } }[] {
  return handSlots.map((index) => {
    return {
      index,
      position: handSlotPosition(seat, index),
    };
  });
}

function getAllHandFootprints() {
  const hands = seats.flatMap((seat) =>
    handSlots.map((index) => ({ seat, index })),
  );

  return hands.map((s) => {
    const pos = handSlotPosition(s.seat, s.index);
    return {
      hand: s,
      rect: orientedRect(pos, pos.orientation),
    };
  });
}

describe("handSlotPosition", () => {
  it("throws for an index outside 0-13", () => {
    expect(() => handSlotPosition("East", 14)).toThrow("Invalid slot index");
    expect(() => handSlotPosition("East", -1)).toThrow("Invalid slot index");
  });

  describe("orientation per seat equals seatOrientation(seat)", () => {
    it.each<{ seat: Seat; expected: Orientation }>([
      { seat: "East", expected: 0 },
      { seat: "North", expected: 90 },
      { seat: "West", expected: 180 },
      { seat: "South", expected: 270 },
    ])("returns orientation for $seat = $expected", ({ seat, expected }) => {
      expect(handSlotPosition(seat, 1).orientation).toBe(expected);
    });
  });

  describe("index 0 is at the owner's left for each hand", () => {
    it.each<{
      seat: Seat;
      axis: "x" | "y";
      size: "smallest" | "largest";
    }>([
      {
        seat: "East",
        axis: "x",
        size: "smallest",
      },
      {
        seat: "West",
        axis: "x",
        size: "largest",
      },
      {
        seat: "North",
        axis: "y",
        size: "smallest",
      },
      {
        seat: "South",
        axis: "y",
        size: "largest",
      },
    ])("$seat has the $size $axis", ({ seat, axis, size }) => {
      const otherAxis = axis === "x" ? "y" : "x";

      const hand = getHand(seat);

      if (!hand[0]) {
        throw new Error("Hand not built correctly");
      }

      const positions = hand.map((s) => s.position[axis]);
      const otherPositions = hand.map((s) => s.position[otherAxis]);

      // Guard against empty hand
      expect(new Set(positions).size).toBe(HAND_SLOTS);
      expect(new Set(otherPositions).size).toBe(1);

      const actual =
        size === "smallest" ? Math.min(...positions) : Math.max(...positions);

      expect(actual, `${seat} 0 has ${size} ${axis}`).toBe(
        hand[0].position[axis],
      );
    });
  });

  describe("adjacent indices from 0-12 are TILE_WIDTH apart along the hand's axis", () => {
    it.each<{
      seat: Seat;
      axis: "x" | "y";
    }>([
      {
        seat: "East",
        axis: "x",
      },
      {
        seat: "West",
        axis: "x",
      },
      {
        seat: "North",
        axis: "y",
      },
      {
        seat: "South",
        axis: "y",
      },
    ])("$seat along $axis axis", ({ seat, axis }) => {
      for (let i = 0; i < 12; i++) {
        const current = handSlotPosition(seat, i);
        const next = handSlotPosition(seat, i + 1);

        expect(
          Math.abs(current[axis] - next[axis]),
          `slots ${i}->${i + 1}`,
        ).toBe(TILE_WIDTH);
      }
    });
  });

  describe("index 12 → 13 is TILE_WIDTH + DRAWN_TILE_GAP apart", () => {
    it.each<{
      seat: Seat;
      axis: "x" | "y";
      sign: 1 | -1;
    }>([
      {
        seat: "East",
        axis: "x",
        sign: 1,
      },
      {
        seat: "West",
        axis: "x",
        sign: -1,
      },
      {
        seat: "North",
        axis: "y",
        sign: 1,
      },
      {
        seat: "South",
        axis: "y",
        sign: -1,
      },
    ])("$seat along $axis axis", ({ seat, axis, sign }) => {
      const index12 = handSlotPosition(seat, 12);
      const index13 = handSlotPosition(seat, 13);

      expect(sign * (index13[axis] - index12[axis])).toBe(
        TILE_WIDTH + DRAWN_TILE_GAP,
      );
    });
  });

  describe("each hand is centred along its table side", () => {
    const tableCentreLine = HAND_MARGIN + TABLE_SIZE / 2;
    it.each<{
      seat: Seat;
      axis: "x" | "y";
    }>([
      {
        seat: "East",
        axis: "x",
      },
      {
        seat: "West",
        axis: "x",
      },
      {
        seat: "North",
        axis: "y",
      },
      {
        seat: "South",
        axis: "y",
      },
    ])("$seat along $axis axis", ({ seat, axis }) => {
      const handSlot0 = handSlotPosition(seat, 0);
      const handSlot13 = handSlotPosition(seat, 13);

      const handSlot0Footprint = orientedRect(handSlot0, handSlot0.orientation);
      const handSlot13Footprint = orientedRect(
        handSlot13,
        handSlot13.orientation,
      );

      let midpoint;
      if (axis === "x") {
        midpoint =
          (Math.max(handSlot0Footprint.right, handSlot13Footprint.right) +
            Math.min(handSlot0Footprint.left, handSlot13Footprint.left)) /
          2;
      } else {
        midpoint =
          (Math.max(handSlot0Footprint.bottom, handSlot13Footprint.bottom) +
            Math.min(handSlot0Footprint.top, handSlot13Footprint.top)) /
          2;
      }

      expect(midpoint).toBeCloseTo(tableCentreLine);
    });
  });

  describe("each hand's near footprint edge is exactly TABLE_HAND_GAP from the table edge", () => {
    it.each<{
      seat: Seat;
      handEdge: keyof Rect;
      tableEdge: keyof Rect;
      sign: 1 | -1;
    }>([
      {
        seat: "East",
        handEdge: "top",
        tableEdge: "bottom",
        sign: 1,
      },
      {
        seat: "North",
        handEdge: "right",
        tableEdge: "left",
        sign: -1,
      },
      {
        seat: "West",
        handEdge: "bottom",
        tableEdge: "top",
        sign: -1,
      },
      {
        seat: "South",
        handEdge: "left",
        tableEdge: "right",
        sign: 1,
      },
    ])("$seat", ({ seat, handEdge, tableEdge, sign }) => {
      const handFootprints = getHand(seat).map((h) => {
        return orientedRect(h.position, h.position.orientation);
      });

      const gaps = handFootprints.map(
        (h) => sign * (h[handEdge] - tableSquare[tableEdge]),
      );
      const gap = Math.min(...gaps);

      expect(gap).toBe(TABLE_HAND_GAP);
    });
  });

  const wall = allSlots();
  function getWallFootPrints(brk?: Break) {
    return wall.map((slot) => {
      const slotPos = slotPosition(slot, brk);
      const rect = orientedRect(slotPos, slotPos.orientation);
      return {
        label: `${slot.seat} ${slot.stack} ${slot.layer}`,
        rect,
      };
    });
  }

  describe("no hand footprint intersects any wall footprint", () => {
    function collisionsWithHandSlotsAndWall(seat: Seat, brk?: Break): string[] {
      let collisions = [];
      const handSlotPositions = getHand(seat);
      const handFootprints = handSlotPositions.map((h) => {
        return {
          hand: h,
          rect: orientedRect(h.position, h.position.orientation),
        };
      });
      const wallFootprints = getWallFootPrints(brk);

      for (const [_i, a] of handFootprints.entries()) {
        for (const b of wallFootprints) {
          if (rectsIntersect(a.rect, b.rect)) {
            collisions.push(`${seat} ${a.hand.index} × ${b.label}`);
          }
        }
      }

      return collisions;
    }

    describe("unbroken wall", () => {
      it.each<Seat>(seats)("%s", (seat) => {
        expect(collisionsWithHandSlotsAndWall(seat)).toEqual([]);
      });
    });

    describe("every wall break", () => {
      it.each<Break>([
        {
          seat: "South",
          total: 2,
        },
        {
          seat: "West",
          total: 3,
        },
        {
          seat: "North",
          total: 4,
        },
        {
          seat: "East",
          total: 5,
        },
        {
          seat: "South",
          total: 6,
        },
        {
          seat: "West",
          total: 7,
        },
        {
          seat: "North",
          total: 8,
        },
        {
          seat: "East",
          total: 9,
        },
        {
          seat: "South",
          total: 10,
        },
        {
          seat: "West",
          total: 11,
        },
        {
          seat: "North",
          total: 12,
        },
      ])("$seat $total", (brk) => {
        let collisions = [];
        const handSlotPositions = getAllHandFootprints();
        const wallFootprints = getWallFootPrints(brk);

        for (const [_i, a] of handSlotPositions.entries()) {
          for (const b of wallFootprints) {
            if (rectsIntersect(a.rect, b.rect)) {
              collisions.push(`${a.hand.seat} ${a.hand.index} × ${b.label}`);
            }
          }
        }

        expect(collisions).toEqual([]);
      });
    });
  });

  it("every hand footprint does not intersect each other", () => {
    const handFootprints = getAllHandFootprints();

    let collisions = [];

    for (const [i, a] of handFootprints.entries()) {
      for (const b of handFootprints.slice(i + 1)) {
        if (rectsIntersect(a.rect, b.rect)) {
          collisions.push(
            `${a.hand.seat} ${a.hand.index} × ${b.hand.seat} ${b.hand.index} collided`,
          );
        }
      }
    }

    expect(collisions).toEqual([]);
  });

  it("every hand footprint does not intersect table square", () => {
    const handFootprints = getAllHandFootprints();

    let collisions = [];

    for (const [_i, a] of handFootprints.entries()) {
      if (rectsIntersect(a.rect, tableSquare)) {
        collisions.push(`${a} collided with the table square`);
      }
    }

    expect(collisions).toEqual([]);
  });

  it("every hand footprint lies inside MIN_BOARD_WIDTH × MIN_BOARD_HEIGHT", () => {
    const handFootprints = getAllHandFootprints();
    const boardRect: Rect = {
      top: 0,
      left: 0,
      bottom: MIN_BOARD_HEIGHT,
      right: MIN_BOARD_WIDTH,
    };

    for (const [_i, handFootprint] of handFootprints.entries()) {
      expect(
        handFootprint.rect.top,
        `${handFootprint.hand.seat} ${handFootprint.hand.index} top`,
      ).toBeGreaterThanOrEqual(boardRect.top);
      expect(
        handFootprint.rect.left,
        `${handFootprint.hand.seat} ${handFootprint.hand.index} left`,
      ).toBeGreaterThanOrEqual(boardRect.left);
      expect(
        handFootprint.rect.bottom,
        `${handFootprint.hand.seat} ${handFootprint.hand.index} bottom`,
      ).toBeLessThanOrEqual(boardRect.bottom);
      expect(
        handFootprint.rect.right,
        `${handFootprint.hand.seat} ${handFootprint.hand.index} right`,
      ).toBeLessThanOrEqual(boardRect.right);
    }
  });
});

describe("handZoneRect", () => {
  describe("every handZoneRect has the same depth and length", () => {
    const expectedDepth = TILE_HEIGHT + 2 * HAND_ZONE_PADDING;
    const expectedLength = HAND_LENGTH + 2 * HAND_ZONE_PADDING;

    it.each<{
      seat: Seat;
      depthAxis: "width" | "height";
    }>([
      {
        seat: "East",
        depthAxis: "height",
      },
      {
        seat: "South",
        depthAxis: "width",
      },
      {
        seat: "West",
        depthAxis: "height",
      },
      {
        seat: "North",
        depthAxis: "width",
      },
    ])("$seat", ({ seat, depthAxis }) => {
      const zone = handZoneRect(seat);

      const width = zone.right - zone.left;
      const height = zone.bottom - zone.top;

      let depth;
      let length;

      if (depthAxis === "width") {
        depth = width;
        length = height;
      } else {
        depth = height;
        length = width;
      }

      expect(depth, `${seat} depth`).toBe(expectedDepth);
      expect(length, `${seat} length`).toBe(expectedLength);
    });
  });

  describe("every handZoneRect has HAND_ZONE_PADDING on every side of its hand", () => {
    it.each<Seat>(seats)("%s", (seat) => {
      const zone = handZoneRect(seat);

      const handFootprints = getAllHandFootprints().filter(
        (f) => f.hand.seat === seat,
      );

      const handBoundingBox: Rect = {
        top: Math.min(...handFootprints.map((f) => f.rect.top)),
        left: Math.min(...handFootprints.map((f) => f.rect.left)),
        bottom: Math.max(...handFootprints.map((f) => f.rect.bottom)),
        right: Math.max(...handFootprints.map((f) => f.rect.right)),
      };

      const leftGap = handBoundingBox.left - zone.left;
      const topGap = handBoundingBox.top - zone.top;
      const rightGap = zone.right - handBoundingBox.right;
      const bottomGap = zone.bottom - handBoundingBox.bottom;

      expect.soft(leftGap, `${seat} left`).toBe(HAND_ZONE_PADDING);
      expect.soft(topGap, `${seat} top`).toBe(HAND_ZONE_PADDING);
      expect.soft(rightGap, `${seat} right`).toBe(HAND_ZONE_PADDING);
      expect.soft(bottomGap, `${seat} bottom`).toBe(HAND_ZONE_PADDING);
    });
  });

  describe("every hand footprint lies inside its own handZoneRect", () => {
    it.each<Seat>(seats)("%s", (seat) => {
      const handFootprints = getAllHandFootprints().filter(
        (f) => f.hand.seat === seat,
      );
      const handZone = handZoneRect(seat);

      for (const [_i, handFootprint] of handFootprints.entries()) {
        expect(
          handFootprint.rect.top,
          `${handFootprint.hand.seat} ${handFootprint.hand.index} top`,
        ).toBeGreaterThanOrEqual(handZone.top);
        expect(
          handFootprint.rect.left,
          `${handFootprint.hand.seat} ${handFootprint.hand.index} left`,
        ).toBeGreaterThanOrEqual(handZone.left);
        expect(
          handFootprint.rect.bottom,
          `${handFootprint.hand.seat} ${handFootprint.hand.index} bottom`,
        ).toBeLessThanOrEqual(handZone.bottom);
        expect(
          handFootprint.rect.right,
          `${handFootprint.hand.seat} ${handFootprint.hand.index} right`,
        ).toBeLessThanOrEqual(handZone.right);
      }
    });
  });

  it("every handZoneRect does not intersect with each other", () => {
    const handZoneRects = [
      { seat: "East", rect: handZoneRect("East") },
      { seat: "South", rect: handZoneRect("South") },
      { seat: "West", rect: handZoneRect("West") },
      { seat: "North", rect: handZoneRect("North") },
    ];

    let collisions = [];

    for (let i = 0; i < handZoneRects.length; i++) {
      for (let j = i + 1; j < handZoneRects.length; j++) {
        const a = handZoneRects[i]!;
        const b = handZoneRects[j]!;

        if (rectsIntersect(a.rect, b.rect)) {
          collisions.push(`${a.seat} × ${b.seat}`);
        }
      }
    }

    expect(collisions).toEqual([]);
  });

  it("every handZoneRect does not intersect table square", () => {
    const handZoneRects = [
      { seat: "East", rect: handZoneRect("East") },
      { seat: "South", rect: handZoneRect("South") },
      { seat: "West", rect: handZoneRect("West") },
      { seat: "North", rect: handZoneRect("North") },
    ];

    let collisions = [];

    for (const [_i, a] of handZoneRects.entries()) {
      if (rectsIntersect(a.rect, tableSquare)) {
        collisions.push(`${a.seat} rect collided with the table square`);
      }
    }

    expect(collisions).toEqual([]);
  });
});

describe("sortPlan", () => {
  const seat = "East";
  const xOffset = 30;

  const shuffledIds = [
    129, 43, 126, 92, 64, 121, 131, 81, 89, 1, 132, 108, 3, 50,
  ];
  const sortedIds = [
    1, 3, 43, 50, 64, 81, 89, 92, 108, 121, 126, 129, 131, 132,
  ];

  const handTiles = handTileFixture(seat, xOffset, shuffledIds);

  it("returns shuffled hand with ids ascending, with hand indices 0...n-1", () => {
    const expectedHandIndices = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];

    const result = sortPlan(handTiles);
    const resultHandIndices = result.map((t) => t.handIndex);
    const sortedResult = result.map((t) => t.id);

    expect(resultHandIndices).toEqual(expectedHandIndices);
    expect(sortedResult).toEqual(sortedIds);
  });

  it("returns highest id with hand index 13", () => {
    const expected = {
      id: 132,
      handIndex: 13,
    };

    const result = sortPlan(handTiles).find((s) => s.handIndex === 13);

    expect(result).toEqual(expected);
  });

  it("returns red fives last and tiles in order of Chun → Hatsu → Haku → Ton", () => {
    // Build tiles from scratch since fixture relies on tiles.ts; pins order
    const tiles: Tile[] = [
      {
        id: 18,
        src: "/img/tiles/Man5.svg",
        name: "Man5",
        isFaceUp: false,
        orientation: 0,
        x: 274.5,
        y: 1132,
        zIndex: 1,
      },
      {
        id: 108,
        src: "/img/tiles/Ton.svg",
        name: "Ton",
        isFaceUp: false,
        orientation: 0,
        x: 324.5,
        y: 1132,
        zIndex: 1,
      },
      {
        id: 19,
        src: "/img/tiles/Man5-Dora.svg",
        name: "Man5-Dora",
        isFaceUp: false,
        orientation: 0,
        x: 374.5,
        y: 1132,
        zIndex: 1,
      },
      {
        id: 132,
        src: "/img/tiles/Chun.svg",
        name: "Chun",
        isFaceUp: false,
        orientation: 0,
        x: 424.5,
        y: 1132,
        zIndex: 1,
      },
      {
        id: 17,
        src: "/img/tiles/Man5.svg",
        name: "Man5",
        isFaceUp: false,
        orientation: 0,
        x: 474.5,
        y: 1132,
        zIndex: 1,
      },
      {
        id: 124,
        src: "/img/tiles/Haku.svg",
        name: "Haku",
        isFaceUp: false,
        orientation: 0,
        x: 524.5,
        y: 1132,
        zIndex: 1,
      },
      {
        id: 128,
        src: "/img/tiles/Hatsu.svg",
        name: "Hatsu",
        isFaceUp: false,
        orientation: 0,
        x: 574.5,
        y: 1132,
        zIndex: 1,
      },
      {
        id: 16,
        src: "/img/tiles/Man5.svg",
        name: "Man5",
        isFaceUp: false,
        orientation: 0,
        x: 624.5,
        y: 1132,
        zIndex: 1,
      },
    ];
    const expected = [16, 17, 18, 19, 108, 124, 128, 132];

    const result = sortPlan(tiles).map((t) => t.id);

    expect(result).toEqual(expected);
  });

  it("returns empty array with no tiles", () => {
    const result = sortPlan([]);

    expect(result).toEqual([]);
  });

  it("does not alter input array order", () => {
    const result = sortPlan(handTiles);

    expect(handTiles.map((t) => t.id)).toEqual(shuffledIds)
  });
});
