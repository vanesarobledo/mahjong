export type WinType = "Tsumo" | "Ron";

export type Limit =
  "Mangan" | "Haneman" | "Baiman" | "Sanbaiman" | "Counted Yakuman";

export type Payment =
  | {
      kind: "Ron";
      discarderPays: number;
    }
  | {
      kind: "Non-Dealer Tsumo";
      dealerPays: number;
      nonDealerPays: number;
    }
  | {
      kind: "Dealer Tsumo";
      nonDealerPays: number;
    };

export type PointsResult = {
  payment: Payment;
  riichiPoints: number;
  total: number;
};

export function getBasePoints(han: number, fu: number): { points: number, limit: Limit | null} {
  let points = fu * Math.pow(2, 2 + han);
  let limit: Limit | null = null;

  if (points > 2000) {
    points = 2000;
    limit = "Mangan";
  }

  return {
    points,
    limit
  }
}

export function getHandPoints(handInfo: {
  isDealer: boolean;
  winType: WinType;
  basePoints: number;
  riichiSticks: number;
  honba: number;
}): PointsResult {
  throw new Error("Not implemented");
}
