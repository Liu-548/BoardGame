// Phòng Durable Object cho 1 game cờ 2 người = khung phòng chung + adapter trận đấu (02 chung mục 5).
// Tách khỏi adapter.ts vì file này nạp BaseRoom (Cloudflare) lúc chạy — core/ không được import file này.
import { BaseRoom } from "../room/base-room";
import { makeDuelAdapter } from "./adapter";
import type { DuelAction, DuelConfig, DuelRules, DuelState, DuelView } from "./types";

export function duelRoom<P, M, X, C>(rules: DuelRules<P, M, X, C>) {
  const adapter = makeDuelAdapter(rules);
  return class extends BaseRoom<DuelState<P, M, C>, DuelAction<M, X>, DuelView, DuelConfig<C>> {
    constructor(ctx: DurableObjectState, env: { DEV_TOOLS?: string }) {
      super(ctx, adapter, env.DEV_TOOLS === "1");
    }
  };
}
