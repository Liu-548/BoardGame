// Phòng Poker = khung phòng chung + adapter (giống Câu cá). Không chứa luật.
import { BaseRoom } from "../../../shared/room/base-room";
import type { GameAdapter } from "../../../shared/room/base-room";
import { cardRooms } from "../../../shared/room/card-rooms";
import type { CardRoomEnv } from "../../../shared/room/card-rooms";
import { reduce } from "../core/reduce";
import { setupGame } from "../core/setup";
import type { Action, GameState } from "../core/types";
import { MAX_PLAYERS, MIN_PLAYERS } from "../core/types";
import { viewFor } from "../core/view";
import type { PokerView } from "../core/view";

type Config = Record<string, never>; // chưa có gì để chỉnh

const adapter: GameAdapter<GameState, Action, PokerView, Config> = {
  defaultConfig: () => ({}),
  validateConfig: (_config, playerCount) => (playerCount < MIN_PLAYERS ? `Cần ít nhất ${MIN_PLAYERS} người` : null),
  sanitizeConfig: () => ({}),
  setup: (players, seed, _config, now) => setupGame(players, seed, now),
  reduce,
  viewFor,
  deadline: (state) => state.pending[state.pending.length - 1]?.endsAt ?? null,
  timeUpAction: (_state, now) => ({ type: "TIME_UP", now }),
  isOver: (state) => state.over,
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
};

export class PokerRoom extends BaseRoom<GameState, Action, PokerView, Config> {
  constructor(ctx: DurableObjectState, env: CardRoomEnv) {
    super(ctx, adapter, env.DEV_TOOLS === "1", cardRooms(env));
  }
}
