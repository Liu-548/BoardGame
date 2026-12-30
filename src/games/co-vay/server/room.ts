// Phòng co-vay = khung phòng chung + trận đấu 2 người (docs/co-chung/02-THIET-KE.md mục 5). Không chứa luật.
import { duelRoom } from "../../../shared/duel/room";
import { goRules } from "../core/rules";

export class CoVayRoom extends duelRoom(goRules) {}
