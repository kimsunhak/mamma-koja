"use client";

import { type FormEvent, useState } from "react";
import { createRecord, deleteRecord, updateRecord } from "./record-actions";
import { CONTENTS_LABEL, KIND_LABEL } from "@/lib/record-text";
import type { BabyRecord, RecordKind } from "@/lib/api/record-types";
import type { RecordInput } from "@/lib/record-input";
import { type ClockParts, fromClockParts, toClockParts } from "@/lib/time";
import { Choice } from "@mamma-koja/ui/components/choice";
import { TimeField } from "../date-time/time-field";
import { ErrorMessage } from "../error-message";
import { useServerAction } from "../use-server-action";

type Contents = keyof typeof CONTENTS_LABEL;

export type FormTarget =
  | {
      kind: RecordKind;
      record: null;
      babyId: number;
      /** 누구의 기록인지 알려야 할 때만 있다. */
      babyName: string | null;
    }
  | { kind: RecordKind; record: BabyRecord; finishing: boolean };

const FEEDING_WORDS = {
  start: "먹기 시작한 시각",
  end: "다 먹은 시각",
  ongoing: "아직 먹는 중",
  done: "다 먹었어요"
};

const WORDS = {
  breast: FEEDING_WORDS,
  expressed: FEEDING_WORDS,
  formula: FEEDING_WORDS,
  pumping: { start: "유축한 시각" },
  sleep: {
    start: "잠든 시각",
    end: "깬 시각",
    ongoing: "아직 자는 중",
    done: "깼어요"
  },
  diaper: { start: "기저귀 간 시각" }
} as const;

const BOTTLE_OPTIONS = [
  { value: "expressed", label: KIND_LABEL.expressed },
  { value: "formula", label: KIND_LABEL.formula }
] as const;

const CONTENTS_OPTIONS = [
  { value: "pee", label: CONTENTS_LABEL.pee },
  { value: "poop", label: CONTENTS_LABEL.poop },
  { value: "both", label: "둘 다" }
] as const;

const AMOUNT_PRESETS = [60, 80, 100, 120, 140, 160];

function initialEnd(target: FormTarget): ClockParts | null {
  const { record } = target;
  if (record === null || !("endedAt" in record)) return null;
  if (record.endedAt !== null) return toClockParts(record.endedAt);
  return target.finishing ? toClockParts(Date.now()) : null;
}

export function RecordForm({
  target,
  onDone
}: {
  target: FormTarget;
  onDone: () => void;
}) {
  const { record } = target;
  const [kind, setKind] = useState(target.kind);
  const [start, setStart] = useState(() =>
    toClockParts(record?.startedAt ?? Date.now())
  );
  const [end, setEnd] = useState(() => initialEnd(target));
  const [amount, setAmount] = useState(
    record && "amountMl" in record ? String(record.amountMl) : ""
  );
  const [contents, setContents] = useState<Contents | null>(
    record?.kind === "diaper" ? record.contents : null
  );
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const { pending, error, run } = useServerAction();
  const words = WORDS[kind];
  const isBottle = kind === "expressed" || kind === "formula";

  function toInput(): RecordInput {
    const startedAt = fromClockParts(start);
    const endedAt = end ? fromClockParts(end) : null;
    switch (kind) {
      case "breast":
      case "sleep":
        return { kind, startedAt, endedAt };
      case "expressed":
      case "formula":
        return { kind, startedAt, endedAt, amountMl: Number(amount) };
      case "pumping":
        return { kind, startedAt, amountMl: Number(amount) };
      case "diaper":
        // 고르지 않은 상태도 그대로 보내 서버 검증이 안내 문구를 정하게 한다.
        return { kind, startedAt, contents: contents as Contents };
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    run(
      () =>
        target.record
          ? updateRecord(target.record.id, toInput())
          : createRecord(target.babyId, toInput()),
      onDone
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      {isBottle && record && (
        <Choice
          legend="종류"
          options={BOTTLE_OPTIONS}
          value={kind}
          onChange={setKind}
        />
      )}

      {(isBottle || kind === "pumping") && (
        <div>
          <label
            htmlFor="amount"
            className="mb-2 block font-bold text-muted text-sm"
          >
            {isBottle ? "먹은 양" : "짠 양"}
          </label>
          <div className="flex h-14 items-center rounded-2xl bg-page px-4 focus-within:outline-2 focus-within:outline-accent">
            <input
              id="amount"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              className="min-w-0 flex-1 bg-transparent font-extrabold text-2xl text-ink outline-none placeholder:text-muted/60"
              value={amount}
              onChange={(event) =>
                setAmount(event.target.value.replace(/\D/g, ""))
              }
            />
            <span className="text-muted">ml</span>
          </div>
          <div className="mt-2 grid grid-cols-6 gap-1.5">
            {AMOUNT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                aria-pressed={amount === String(preset)}
                className="h-11 rounded-xl bg-page text-muted tabular-nums aria-pressed:bg-kind-tint aria-pressed:font-bold aria-pressed:text-kind"
                onClick={() => setAmount(String(preset))}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      )}

      {kind === "diaper" && (
        <Choice
          legend="무엇을 했나요?"
          options={CONTENTS_OPTIONS}
          value={contents}
          onChange={setContents}
        />
      )}

      <TimeField
        legend={words.start}
        value={start}
        onChange={(change) =>
          setStart((current) => ({ ...current, ...change }))
        }
      />

      {"end" in words && (
        <div className="space-y-4">
          <Choice
            legend="지금 상태"
            options={[
              { value: "ongoing", label: words.ongoing },
              { value: "done", label: words.done }
            ]}
            value={end ? "done" : "ongoing"}
            onChange={(state) =>
              setEnd(state === "done" ? toClockParts(Date.now()) : null)
            }
          />
          {end && (
            <TimeField
              legend={words.end}
              value={end}
              onChange={(change) =>
                setEnd((current) => current && { ...current, ...change })
              }
            />
          )}
        </div>
      )}

      <div className="sticky bottom-0 -mx-5 space-y-3 bg-surface px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <ErrorMessage>{error}</ErrorMessage>
        <div className="flex gap-2">
          {record && (
            <button
              type="button"
              disabled={pending}
              className="h-14 rounded-2xl bg-danger-tint px-5 font-bold text-danger disabled:opacity-60"
              onClick={() => {
                if (confirmingDelete)
                  run(() => deleteRecord(record.id), onDone);
                else setConfirmingDelete(true);
              }}
            >
              {confirmingDelete ? "정말 지우기" : "지우기"}
            </button>
          )}
          <button
            type="submit"
            disabled={pending}
            className="h-14 flex-1 rounded-2xl bg-accent font-bold text-on-accent disabled:opacity-60"
          >
            {pending ? "저장하는 중" : "저장"}
          </button>
        </div>
      </div>
    </form>
  );
}
