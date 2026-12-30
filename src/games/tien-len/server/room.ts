// Phòng Tiến lên = khung phòng chung + adapter (giống Câu cá). Không chứa luật.
import { BaseRoom } from "../../../shared/room/base-room";
import type { GameAdapter } from "../../../shared/room/base-room";
import { cardRooms } from "../../../shared/room/card-rooms";
import type { CardRoomEnv } from "../../../shared/room/card-rooms";
import { reduce } from "../core/reduce";
import { defaultConfig, sanitizeConfig, setupGame, validateConfig } from "../core/setup";
import type { Action, Config, GameState } from "../core/types";
import { MAX_PLAYERS, MIN_PLAYERS } from "../core/types";
import { viewFor } from "../core/view";
import type { TienLenView } from "../core/view";

const adapter: GameAdapter<GameState, Action, TienLenView, Config> = {
  defaultConfig,
  validateConfig,
  sanitizeConfig,
  setup: setupGame,
  reduce,
  viewFor,
  deadline: (state) => state.pending[state.pending.length - 1]?.endsAt ?? null,
  timeUpAction: (_state, now) => ({ type: "TIME_UP", now }),
  isOver: (state) => state.over,
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
};

export class TienLenRoom extends BaseRoom<GameState, Action, TienLenView, Config> {
  constructor(ctx: DurableObjectState, env: CardRoomEnv) {
    super(ctx, adapter, env.DEV_TOOLS === "1", cardRooms(env));
  }
}
