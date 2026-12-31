import { z } from "zod";
import { MINUTE_MS } from "./time";

/** 휴대폰 시계가 서버보다 조금 빨라도 "지금" 기록은 저장되어야 한다. */
const CLOCK_SKEW_MS = 2 * MINUTE_MS;

const timestamp = z.number().int().positive();
const period = { startedAt: timestamp, endedAt: timestamp.nullable() };

const amount = (label: string, max: number) =>
  z
    .number(`${label}을 입력해 주세요.`)
    .int(`${label}은 소수점 없이 입력해 주세요.`)
    .min(1, `${label}을 입력해 주세요.`)
    .max(max, `${label}은 ${max}ml 이하로 입력해 주세요.`);
const eatenMl = amount("먹은 양", 500);

const recordInputSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("breast"), ...period }),
  z.object({ kind: z.literal("expressed"), ...period, amountMl: eatenMl }),
  z.object({ kind: z.literal("formula"), ...period, amountMl: eatenMl }),
  z.object({
    kind: z.literal("pumping"),
    startedAt: timestamp,
    amountMl: amount("짠 양", 1000)
  }),
  z.object({ kind: z.literal("sleep"), ...period }),
  z.object({
    kind: z.literal("diaper"),
    startedAt: timestamp,
    contents: z.enum(["pee", "poop", "both"], "소변인지 대변인지 골라 주세요.")
  })
]);

export type RecordInput = z.infer<typeof recordInputSchema>;

export type ParseResult =
  { ok: true; input: RecordInput } | { ok: false; message: string };

const finishInputSchema = z.object({ amountMl: eatenMl.optional() });

export type FinishInput = z.infer<typeof finishInputSchema>;

export type ParseFinishResult =
  { ok: true; input: FinishInput } | { ok: false; message: string };

export function parseFinishInput(raw: unknown): ParseFinishResult {
  const parsed = finishInputSchema.safeParse(raw);
  return parsed.success
    ? { ok: true, input: parsed.data }
    : {
        ok: false,
        message: parsed.error.issues[0]?.message ?? parsed.error.message
      };
}

export function parseRecordInput(raw: unknown, now: number): ParseResult {
  const parsed = recordInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? parsed.error.message
    };
  }

  const input = parsed.data;
  const latest = now + CLOCK_SKEW_MS;
  if (input.startedAt > latest) {
    return {
      ok: false,
      message: "아직 오지 않은 시각이에요. 오전·오후를 확인해 주세요."
    };
  }
  if ("endedAt" in input && input.endedAt !== null) {
    if (input.endedAt < input.startedAt) {
      return {
        ok: false,
        message:
          "끝난 시각이 시작보다 빨라요. 날짜와 오전·오후를 확인해 주세요."
      };
    }
    if (input.endedAt > latest) {
      return {
        ok: false,
        message: "끝난 시각이 아직 오지 않았어요. 오전·오후를 확인해 주세요."
      };
    }
  }
  return { ok: true, input };
}
