// makeDuelAdapter — nối luật cờ của 1 game vào khung phòng chung (02 chung mục 5, 6).
import type { GameAdapter } from "../room/base-room";
import { duelDeadline, reduceDuel } from "./reduce";
import { DEFAULT_TIME, TIME_CONTROLS } from "./types";
import type { DuelAction, DuelConfig, DuelRules, DuelState, DuelView, TimeControlId } from "./types";

export function makeDuelAdapter<P, M, X, C>(
  rules: DuelRules<P, M, X, C>,
): GameAdapter<DuelState<P, M, C>, DuelAction<M, X>, DuelView, DuelConfig<C>> {
  return {
    defaultConfig: () => ({ time: DEFAULT_TIME, game: rules.defaultGameConfig() }),
    validateConfig: (_config, playerCount) => (playerCount === 2 ? null : "Cần đúng 2 người"),
    sanitizeConfig(raw) {
      if (typeof raw !== "object" || raw === null) return null;
      const { time, game } = raw as { time?: unknown; game?: unknown };
      if (typeof time !== "string" || !Object.hasOwn(TIME_CONTROLS, time)) return null;
      const g = rules.sanitizeGameConfig(game);
      return g === null ? null : { time: time as TimeControlId, game: g };
    },
    // Chia màu bằng seed (server sinh ngẫu nhiên) — core không gọi Math.random (quy tắc 2).
    setup(players, seed, config, now) {
      const first = seed % 2;
      const tc = TIME_CONTROLS[config.time];
      return {
        config,
        players: players.map((p, i) => ({ ...p, color: rules.colors[i === first ? 0 : 1] })),
        pos: rules.start(config.game),
        moves: [],
        clock: tc ? { remainingMs: { [rules.colors[0]]: tc.baseMs, [rules.colors[1]]: tc.baseMs }, incMs: tc.incMs, runningSince: now } : null,
        drawOfferBy: null,
        takebackBy: null,
        result: null,
      };
    },
    reduce: (state, action) => reduceDuel(rules, state, action),
    viewFor: (s, playerId) => ({
      me: s.players.find((p) => p.id === playerId)?.color ?? null,
      players: s.players,
      pos: rules.publicPos(s.pos),
      moves: s.moves,
      turn: s.result ? null : rules.turn(s.pos),
      clock: s.clock,
      drawOfferBy: s.drawOfferBy,
      takebackBy: s.takebackBy,
      result: s.result,
      config: s.config,
      allowsDraw: rules.allowsDraw,
      canTakeback: s.result === null && rules.canTakeback?.(s.pos) !== false,
    }),
    deadline: (s) => duelDeadline(rules, s),
    timeUpAction: (_s, now) => ({ type: "TIME_UP", now }),
    isOver: (s) => s.result !== null,
    minPlayers: 2,
    maxPlayers: 2,
  };
}
