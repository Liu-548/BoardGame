// Phòng co-tuong = khung phòng chung + trận đấu 2 người (docs/co-chung/02-THIET-KE.md mục 5). Không chứa luật.
import { duelRoom } from "../../../shared/duel/room";
import { xiangqiRules } from "../core/rules";

export class CoTuongRoom extends duelRoom(xiangqiRules) {}
