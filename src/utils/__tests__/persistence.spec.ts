import { describe, expect, it } from "vitest";
import type { Break } from "@/utils/break.ts";
import {
  applySaved,
  parseSaved,
  type SavedTile,
  serialize,
  toSaved,
} from "@/utils/persistence.ts";

import { builtWall } from "@/utils/__tests__/fixture.ts";
import type { Tile } from "@/types.ts";
import { Tiles } from "@/data/tiles.ts";
import { TOTAL_TILES } from "@/constants/rules.ts";

const xOffset = 100;
function savedTilesFixture(): SavedTile[] {
  const { tiles } = builtWall(xOffset);
  tiles.forEach((t, i) => {
    t.x = t.id * 10;
    t.y = t.id * 3;
    t.isFaceUp = t.id % 2 === 0;
    t.orientation = ([0, 90, 180, 270] as const)[t.id % 4]!;
    t.zIndex = i;
  });
  return toSaved(tiles, null, xOffset, false).tiles;
}
function savedTableFixture() {
  const { tiles: baseTiles } = builtWall(xOffset);
  const tiles = toSaved(baseTiles, null, xOffset, false).tiles;

  const baseSavedTable = {
    version: 1,
    brk: null,
    tableOriginX: 0,
    handsDealt: false,
    tiles,
  };
  return { tiles, baseSavedTable };
}

const baseTile: Tile = {
  id: 0,
  x: 100,
  y: 200,
  isFaceUp: false,
  zIndex: 0,
  orientation: 90,
  src: "",
  name: "",
};

describe("parseSaved", () => {
  describe("parseSaved deep equals toSaved", () => {
    it.each<{
      description: string;
      brk: Break | null;
    }>([
      {
        description: "with break set",
        brk: { seat: "South", total: 2 },
      },
      {
        description: "with no break set",
        brk: null,
      },
    ])("$description", ({ brk }) => {
      const normalizedBreak = brk ?? undefined;
      const { tiles } = builtWall(xOffset, normalizedBreak);

      const parse = parseSaved(serialize(toSaved(tiles, brk, xOffset, false)));
      const saved = toSaved(tiles, brk, xOffset, false);

      expect(parse).toEqual(saved);
    });

    it("handsDealt survives round trip", () => {
      const brk: Break = { seat: "East", total: 7 };
      const { tiles } = builtWall(xOffset, brk);

      const saved = toSaved(tiles, brk, xOffset, true);

      expect(parseSaved(serialize(saved))?.handsDealt).toBe(true);
    });
  });

  it("saves valid table data", () => {
    const { baseSavedTable } = savedTableFixture();

    expect(parseSaved(JSON.stringify(baseSavedTable))).not.toBeNull();
  });

  describe("returns null on missing, malformed, and wrong-level type data", () => {
    it.each<{
      description: string;
      data: string | null;
    }>([
      {
        description: "missing",
        data: null,
      },
      {
        description: "malformed",
        data: "{ not json }",
      },
      {
        description: "null string",
        data: "null",
      },
      {
        description: "empty array string",
        data: "[]",
      },
      {
        description: "number string",
        data: "42",
      },
    ])("$description", ({ data }) => {
      const result = parseSaved(data);
      expect(result).toEqual(null);
    });
  });

  describe("returns null on invalid fields in saved table", () => {
    describe("invalid version", () => {
      it.each<number>([0, 2])("version %d", (version) => {
        let { baseSavedTable } = savedTableFixture();
        baseSavedTable = {
          ...baseSavedTable,
          version,
        };

        expect(parseSaved(JSON.stringify(baseSavedTable))).toBeNull();
      });
    });

    describe("invalid tile count", () => {
      it("135", () => {
        let { tiles, baseSavedTable } = savedTableFixture();
        tiles.pop();
        baseSavedTable = {
          ...baseSavedTable,
          tiles,
        };

        const result = parseSaved(JSON.stringify(baseSavedTable));

        expect(result).toBeNull();
      });
      it("137", () => {
        let { tiles, baseSavedTable } = savedTableFixture();
        tiles.push({
          id: 137,
          x: 100,
          y: 200,
          isFaceUp: false,
          zIndex: 137,
          orientation: 0,
        });
        baseSavedTable = {
          ...baseSavedTable,
          tiles,
        };

        const result = parseSaved(JSON.stringify(baseSavedTable));

        expect(result).toBeNull();
      });
    });

    describe("invalid tile ids", () => {
      it("duplicate id", () => {
        let { tiles, baseSavedTable } = savedTableFixture();
        // Remove tile id = 135
        tiles.pop();
        // Add duplicate tile id = 0
        tiles.push({
          ...baseTile,
          id: 0,
        });
        baseSavedTable = {
          ...baseSavedTable,
          tiles,
        };

        const result = parseSaved(JSON.stringify(baseSavedTable));

        expect(result).toBeNull();
      });

      it("missing id", () => {
        let { tiles, baseSavedTable } = savedTableFixture();
        let modifiedTile = tiles[0];
        if (modifiedTile === undefined) {
          throw new Error("Invalid tiles setup in savedTileFixture");
        }
        // Modify one valid tile id to be invalid
        modifiedTile.id = 999;
        baseSavedTable = {
          ...baseSavedTable,
          tiles,
        };

        const result = parseSaved(JSON.stringify(baseSavedTable));

        expect(result).toBeNull();
      });

      it.each<{
        description: string;
        tile: object;
      }>([
        { description: "id not an integer", tile: { ...baseTile, id: 1.5 } },
        { description: "id is a string", tile: { ...baseTile, id: "1" } },
      ])("$description", ({ tile }) => {
        let { tiles, baseSavedTable } = savedTableFixture();
        // Replace tile id 1
        const modifiedTiles = tiles.map((t) => (t.id === 1 ? tile : t));
        const savedTable = {
          ...baseSavedTable,
          tiles: modifiedTiles,
        };

        const result = parseSaved(JSON.stringify(savedTable));

        expect(result).toBeNull();
      });
    });

    describe("invalid tile data", () => {
      it.each<{
        description: string;
        tile: object;
      }>([
        {
          description: "x is a string",
          tile: { ...baseTile, id: 135, x: "10" },
        },
        {
          description: "x is null",
          tile: { ...baseTile, id: 135, x: null },
        },
        {
          description: "x is infinite",
          tile: { ...baseTile, id: 135, x: 1e400 },
        },
        {
          description: "isFaceUp is a number",
          tile: { ...baseTile, id: 135, isFaceUp: 1 },
        },
        {
          description: "orientation is invalid",
          tile: { ...baseTile, id: 135, orientation: 45 },
        },
      ])("$description", ({ tile }) => {
        let { tiles, baseSavedTable } = savedTableFixture();
        // Replace last tile with modified tile and save to table
        tiles.pop();
        const modifiedTiles = [...tiles, tile];
        const savedTable = {
          ...baseSavedTable,
          tiles: modifiedTiles,
        };

        const result = parseSaved(JSON.stringify(savedTable));

        expect(result).toBeNull();
      });
    });

    describe("invalid break", () => {
      it.each<{
        total: number;
        seat: string;
      }>([
        {
          total: 13,
          seat: "East",
        },
        {
          total: 6.5,
          seat: "East",
        },
        {
          total: 7,
          seat: "Up",
        },
      ])("$total $seat", (brk) => {
        const { baseSavedTable } = savedTableFixture();
        const savedTable = {
          ...baseSavedTable,
          brk,
        };

        const result = parseSaved(JSON.stringify(savedTable));

        expect(result).toBeNull();
      });
    });

    describe("invalid handsDealt", () => {
      it.each(["true", 1, 0, null])("%s", (value) => {
        const { baseSavedTable } = savedTableFixture();

        const savedTable = {
          ...baseSavedTable,
          handsDealt: value,
        };

        const result = parseSaved(JSON.stringify(savedTable));

        expect(result).toBeNull();
      });
    });

    describe("invalid tableOriginX", () => {
      it.each<{
        description: string;
        value: any;
      }>([
        {
          description: "tableOriginX is a string",
          value: "foobar",
        },
        {
          description: "tableOriginX is not finite",
          value: 1e400,
        },
      ])("$description", ({ value }) => {
        const { baseSavedTable } = savedTableFixture();

        const savedTable = {
          ...baseSavedTable,
          tableOriginX: value,
        };

        const result = parseSaved(JSON.stringify(savedTable));

        expect(result).toBeNull();
      });
    });

    it("rejects when handsDealt is true when brk is null", () => {
      const { baseSavedTable } = savedTableFixture();

      const savedTable = {
        ...baseSavedTable,
        handsDealt: true,
      };

      const result = parseSaved(JSON.stringify(savedTable));

      expect(result).toBeNull();
    });
  });
});

describe("toSaved", () => {
  it("returns no extra fields on Tile: src and name are missing", () => {
    const brk = null;
    const { tiles } = builtWall(xOffset);

    const saved = toSaved(tiles, brk, xOffset, false);

    for (const tile of saved.tiles) {
      expect(tile).not.toHaveProperty("src");
      expect(tile).not.toHaveProperty("name");
    }
  });
});

describe("applySaved", () => {
  describe("on a shuffled fresh tiles array", () => {
    it("applies saved fields to each tile by id, whatever its array position", () => {
      const saved = savedTilesFixture().reverse();

      const { tiles: fresh } = builtWall(xOffset);

      applySaved(fresh, saved);

      for (const appliedTile of fresh) {
        const expectedTile = saved.find((tile) => tile.id === appliedTile.id);
        if (expectedTile === undefined) {
          throw new Error("Invalid tiles setup in savedTileFixture");
        }

        expect(appliedTile).toMatchObject({
          id: expectedTile.id,
          x: expectedTile.x,
          y: expectedTile.y,
          orientation: expectedTile.orientation,
          isFaceUp: expectedTile.isFaceUp,
        });
      }
    });

    it("leaves src and name unchanged", () => {
      const saved = savedTilesFixture();

      const { tiles: fresh } = builtWall(xOffset);
      const expected = new Map(
        fresh.map((tile) => [tile.id, { name: tile.name, src: tile.src }]),
      );

      applySaved(fresh, saved);

      for (const appliedTile of fresh) {
        const expectedTile = expected.get(appliedTile.id);
        if (expectedTile === undefined) {
          throw new Error("Invalid tiles setup in savedTileFixture");
        }

        expect(appliedTile).toMatchObject({
          name: expectedTile.name,
          src: expectedTile.src,
        });
      }
    });
  });

  it("normalizes zIndex values", () => {
    const saved = savedTilesFixture();
    saved.forEach((t) => {
      t.zIndex = ((t.id * 37) % 136) * 10 + 5;
    });
    const expectedSortedIds = saved
      .sort((a, b) => a.zIndex - b.zIndex)
      .map((t) => t.id);

    const { tiles: fresh } = builtWall(xOffset);

    const result = applySaved(fresh, saved);
    const resultSortedIds = fresh
      .sort((a, b) => a.zIndex - b.zIndex)
      .map((t) => t.id);
    const resultZIndices = fresh.map((t) => t.zIndex).sort((a, b) => a - b);

    expect(result).toBe(136);
    expect(resultZIndices).toEqual(
      Array.from({ length: TOTAL_TILES }, (_, i) => i),
    );
    expect(expectedSortedIds).toEqual(resultSortedIds);
  });
});
