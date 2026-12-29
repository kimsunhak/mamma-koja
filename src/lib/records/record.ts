import { z } from "zod";
import { MINUTE_MS } from "../time";

export const RECORD_KINDS = ["breast", "bottle", "sleep", "diaper"] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];

/** 휴대폰 시계가 서버보다 조금 빨라도 "지금" 기록은 저장되어야 한다. */
const CLOCK_SKEW_MS = 2 * MINUTE_MS;

const timestamp = z.number().int().positive();
const period = { startedAt: timestamp, endedAt: timestamp.nullable() };

const recordInputSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("breast"), ...period }),
  z.object({
    kind: z.literal("bottle"),
    ...period,
    milk: z.enum(["formula", "expressed"]),
    amountMl: z
      .number("먹은 양을 입력해 주세요.")
      .int("먹은 양은 소수점 없이 입력해 주세요.")
      .min(1, "먹은 양을 입력해 주세요.")
      .max(500, "먹은 양은 500ml 이하로 입력해 주세요."),
  }),
  z.object({ kind: z.literal("sleep"), ...period }),
  z.object({
    kind: z.literal("diaper"),
    startedAt: timestamp,
    contents: z.enum(["pee", "poop", "both"], "소변인지 대변인지 골라 주세요."),
  }),
]);

export type RecordInput = z.infer<typeof recordInputSchema>;
export type BabyRecord = RecordInput & { id: number };
export type PeriodRecord = Exclude<BabyRecord, { kind: "diaper" }>;

export type ParseResult =
  | { ok: true; input: RecordInput }
  | { ok: false; message: string };

export function isOngoing(record: BabyRecord): record is PeriodRecord {
  return record.kind !== "diaper" && record.endedAt === null;
}

export function parseRecordInput(raw: unknown, now: number): ParseResult {
  const parsed = recordInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0].message };
  }

  const input = parsed.data;
  const latest = now + CLOCK_SKEW_MS;
  if (input.startedAt > latest) {
    return {
      ok: false,
      message: "아직 오지 않은 시각이에요. 오전·오후를 확인해 주세요.",
    };
  }
  if (input.kind !== "diaper" && input.endedAt !== null) {
    if (input.endedAt < input.startedAt) {
      return {
        ok: false,
        message:
          "끝난 시각이 시작보다 빨라요. 날짜와 오전·오후를 확인해 주세요.",
      };
    }
    if (input.endedAt > latest) {
      return {
        ok: false,
        message: "끝난 시각이 아직 오지 않았어요. 오전·오후를 확인해 주세요.",
      };
    }
  }
  return { ok: true, input };
}
