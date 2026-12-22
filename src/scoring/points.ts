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

export function getBasePoints(
  han: number,
  fu: number,
): { points: number; limit: Limit | null } {
  if (han === 5) {
    return {
      limit: "Mangan",
      points: 2000,
    };
  }

  if (han === 6 || han == 7) {
    return {
      limit: "Haneman",
      points: 3000,
    };
  }

  if (han >= 8 && han <= 10) {
    return {
      limit: "Baiman",
      points: 4000,
    };
  }

  if (han === 11 || han == 12) {
    return {
      limit: "Sanbaiman",
      points: 6000,
    };
  }

  if (han === 13) {
    return {
      limit: "Counted Yakuman",
      points: 8000,
    };
  }

  let limit: Limit | null = null;
  let points = fu * Math.pow(2, 2 + han);

  if (points > 2000) {
    points = 2000;
    limit = "Mangan";
  }

  return {
    points,
    limit,
  };
}

export function getHandPoints(handInfo: {
  isDealer: boolean;
  winType: WinType;
  basePoints: number;
  riichiSticks: number;
  honba: number;
}): PointsResult {
  const riichiPoints = handInfo.riichiSticks * 1000;
  const honbaPoints =
    handInfo.winType === "Ron" ? handInfo.honba * 300 : handInfo.honba * 100;
  let payment: Payment;
  let total = riichiPoints;

  if (handInfo.winType === "Ron") {
    const payoutMultiplier = handInfo.isDealer ? 6 : 4;

    const payout =
      Math.ceil((handInfo.basePoints * payoutMultiplier) / 100) * 100 +
      honbaPoints;

    payment = {
      kind: "Ron",
      discarderPays: payout,
    };

    total += payout;
  }

  if (handInfo.isDealer && handInfo.winType === "Tsumo") {
    const nonDealerPays =
      Math.ceil((handInfo.basePoints * 2) / 100) * 100 + honbaPoints;

    payment = {
      kind: "Dealer Tsumo",
      nonDealerPays,
    }

    total += nonDealerPays * 3;
  }

  else if (!handInfo.isDealer && handInfo.winType === "Tsumo") {
    const dealerPays =
      Math.ceil((handInfo.basePoints * 2) / 100) * 100 + honbaPoints;
    const nonDealerPays =
      Math.ceil(handInfo.basePoints / 100) * 100 + honbaPoints;

    payment = {
      kind: "Non-Dealer Tsumo",
      dealerPays,
      nonDealerPays,
    }

    total += dealerPays + 2 * nonDealerPays;
  }

  return {
    payment,
    riichiPoints,
    total,
  };
}
