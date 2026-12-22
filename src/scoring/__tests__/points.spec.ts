import { describe, expect, it } from "vitest";
import {
  getBasePoints,
  getHandPoints,
  type Limit,
  type PointsResult,
} from "@/scoring/points.ts";

// Unskip one test at a time, top to bottom.
//
// Rules: WRC Rules 2022, section 11.2 (pp. 37-38), except where docs/score-calculator-spec.md
// differs: no kiriage mangan, and 13+ han is a counted yakuman.
// Expected values were checked against the Python `mahjong` library, version 2.3.0.

describe("getBasePoints", () => {
  // Base = fu x 2^(2 + han)
  it("scores 1 han 30 fu", () => {
    expect(getBasePoints(1, 30)).toEqual({ points: 240, limit: null });
  });

  it.skip.each<{ han: number; fu: number; points: number }>([
    { han: 2, fu: 30, points: 480 },
    { han: 2, fu: 40, points: 640 },
    { han: 3, fu: 20, points: 640 },
    { han: 3, fu: 30, points: 960 },
    { han: 2, fu: 25, points: 400 },
  ])("scores $han han $fu fu", ({ han, fu, points }) => {
    expect(getBasePoints(han, fu)).toEqual({ points, limit: null });
  });

  it.skip.each<{ han: number; fu: number }>([
    { han: 4, fu: 40 },
    { han: 3, fu: 70 },
  ])("caps $han han $fu fu at mangan", ({ han, fu }) => {
    expect(getBasePoints(han, fu)).toEqual({ points: 2000, limit: "Mangan" });
  });

  // Kiriage mangan would round both of these up to 2,000. This ruleset doesn't use it.
  it.skip.each<{ han: number; fu: number }>([
    { han: 4, fu: 30 },
    { han: 3, fu: 60 },
  ])("leaves $han han $fu fu just below mangan", ({ han, fu }) => {
    expect(getBasePoints(han, fu)).toEqual({ points: 1920, limit: null });
  });

  it.skip.each<{ han: number; points: number; limit: Limit }>([
    { han: 5, points: 2000, limit: "Mangan" },
    { han: 6, points: 3000, limit: "Haneman" },
    { han: 7, points: 3000, limit: "Haneman" },
    { han: 8, points: 4000, limit: "Baiman" },
    { han: 10, points: 4000, limit: "Baiman" },
    { han: 11, points: 6000, limit: "Sanbaiman" },
    { han: 12, points: 6000, limit: "Sanbaiman" },
    { han: 13, points: 8000, limit: "Counted Yakuman" },
  ])("scores $han han as $limit", ({ han, points, limit }) => {
    expect(getBasePoints(han, 30)).toEqual({ points, limit });
  });

  it.skip("ignores fu from 5 han up", () => {
    expect(getBasePoints(5, 20)).toEqual({ points: 2000, limit: "Mangan" });
    expect(getBasePoints(5, 110)).toEqual({ points: 2000, limit: "Mangan" });
  });

  it.skip("counts 26 han as a single yakuman", () => {
    expect(getBasePoints(26, 30)).toEqual({
      points: 8000,
      limit: "Counted Yakuman",
    });
  });
});

describe("getHandPoints", () => {
  describe("ron", () => {
    it.skip("charges the discarder 4x base for a non-dealer win", () => {
      expect(
        getHandPoints({
          isDealer: false,
          winType: "Ron",
          basePoints: 2000,
          riichiSticks: 0,
          honba: 0,
        }),
      ).toEqual<PointsResult>({
        payment: { kind: "Ron", discarderPays: 8000 },
        riichiPoints: 0,
        total: 8000,
      });
    });

    it.skip("charges the discarder 6x base for a dealer win", () => {
      expect(
        getHandPoints({
          isDealer: true,
          winType: "Ron",
          basePoints: 2000,
          riichiSticks: 0,
          honba: 0,
        }),
      ).toEqual<PointsResult>({
        payment: { kind: "Ron", discarderPays: 12000 },
        riichiPoints: 0,
        total: 12000,
      });
    });

    it.skip.each<{ isDealer: boolean; basePoints: number; pays: number }>([
      { isDealer: false, basePoints: 240, pays: 1000 },
      { isDealer: false, basePoints: 1920, pays: 7700 },
      { isDealer: true, basePoints: 640, pays: 3900 },
      { isDealer: false, basePoints: 400, pays: 1600 },
    ])(
      "rounds up to the next 100 (base $basePoints, dealer: $isDealer)",
      ({ isDealer, basePoints, pays }) => {
        expect(
          getHandPoints({
            isDealer,
            winType: "Ron",
            basePoints,
            riichiSticks: 0,
            honba: 0,
          }),
        ).toEqual<PointsResult>({
          payment: { kind: "Ron", discarderPays: pays },
          riichiPoints: 0,
          total: pays,
        });
      },
    );
  });

  describe("tsumo", () => {
    it.skip("splits a non-dealer win between the dealer and non-dealers", () => {
      expect(
        getHandPoints({
          isDealer: false,
          winType: "Tsumo",
          basePoints: 2000,
          riichiSticks: 0,
          honba: 0,
        }),
      ).toEqual<PointsResult>({
        payment: {
          kind: "Non-Dealer Tsumo",
          dealerPays: 4000,
          nonDealerPays: 2000,
        },
        riichiPoints: 0,
        total: 8000,
      });
    });

    it.skip("rounds each payment separately", () => {
      expect(
        getHandPoints({
          isDealer: false,
          winType: "Tsumo",
          basePoints: 240,
          riichiSticks: 0,
          honba: 0,
        }),
      ).toEqual<PointsResult>({
        payment: {
          kind: "Non-Dealer Tsumo",
          dealerPays: 500,
          nonDealerPays: 300,
        },
        riichiPoints: 0,
        total: 1100,
      });
    });

    // Doubling comes before rounding: 240 x 2 = 480, which rounds to 500.
    it.skip("charges every opponent 2x base for a dealer win", () => {
      expect(
        getHandPoints({
          isDealer: true,
          winType: "Tsumo",
          basePoints: 240,
          riichiSticks: 0,
          honba: 0,
        }),
      ).toEqual<PointsResult>({
        payment: { kind: "Dealer Tsumo", nonDealerPays: 500 },
        riichiPoints: 0,
        total: 1500,
      });
    });
  });

  describe("riichi sticks and honba", () => {
    it.skip("adds riichi sticks to the total, not to the payment", () => {
      expect(
        getHandPoints({
          isDealer: true,
          winType: "Ron",
          basePoints: 2000,
          riichiSticks: 2,
          honba: 0,
        }),
      ).toEqual<PointsResult>({
        payment: { kind: "Ron", discarderPays: 12000 },
        riichiPoints: 2000,
        total: 14000,
      });
    });

    // The next two are the example from the spec's "Payments" section.
    it.skip("adds 300 per honba to the discarder's payment", () => {
      expect(
        getHandPoints({
          isDealer: false,
          winType: "Ron",
          basePoints: 960,
          riichiSticks: 1,
          honba: 2,
        }),
      ).toEqual<PointsResult>({
        payment: { kind: "Ron", discarderPays: 4500 },
        riichiPoints: 1000,
        total: 5500,
      });
    });

    it.skip("adds 100 per honba to each payment on a non-dealer tsumo", () => {
      expect(
        getHandPoints({
          isDealer: false,
          winType: "Tsumo",
          basePoints: 960,
          riichiSticks: 1,
          honba: 2,
        }),
      ).toEqual<PointsResult>({
        payment: {
          kind: "Non-Dealer Tsumo",
          dealerPays: 2200,
          nonDealerPays: 1200,
        },
        riichiPoints: 1000,
        total: 5600,
      });
    });

    it.skip("adds 100 per honba to each payment on a dealer tsumo", () => {
      expect(
        getHandPoints({
          isDealer: true,
          winType: "Tsumo",
          basePoints: 640,
          riichiSticks: 1,
          honba: 1,
        }),
      ).toEqual<PointsResult>({
        payment: { kind: "Dealer Tsumo", nonDealerPays: 1400 },
        riichiPoints: 1000,
        total: 5200,
      });
    });
  });

  it.skip("scores a double yakuman from its base", () => {
    expect(
      getHandPoints({
        isDealer: true,
        winType: "Tsumo",
        basePoints: 16000,
        riichiSticks: 1,
        honba: 1,
      }),
    ).toEqual<PointsResult>({
      payment: { kind: "Dealer Tsumo", nonDealerPays: 32100 },
      riichiPoints: 1000,
      total: 97300,
    });
  });
});
