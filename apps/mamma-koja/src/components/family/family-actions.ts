"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRepositories } from "@/lib/api/database-client";
import { requireViewer, signOut } from "@/lib/api/viewer";
import { parseFamilyName, parseMemberDescription } from "@/lib/family-input";
import { appOrigin } from "@/lib/server-config";
import type { ActionFailure, ActionResult } from "../action-result";

export type InviteLinkResult = { ok: true; url: string } | ActionFailure;

const INVITE_GONE: ActionFailure = {
  ok: false,
  message: "쓸 수 없는 초대 링크예요. 초대한 사람에게 새 링크를 받아 주세요."
};

const NOT_ALLOWED: ActionFailure = {
  ok: false,
  message: "관리자만 할 수 있어요. 화면을 새로고침해 주세요."
};

const NOT_CHANGED: ActionFailure = {
  ok: false,
  message:
    "바꾸지 못했어요. 관리자만 바꿀 수 있고, 가족에는 관리자가 한 명 이상 있어야 해요."
};

const NOT_DESCRIBED: ActionFailure = {
  ok: false,
  message:
    "저장하지 못했어요. 자기 설명이 아니면 관리자만 고칠 수 있어요. 화면을 새로고침해 주세요."
};

const tokenSchema = z.string().min(1);
const familyIdSchema = z.uuid();
const userIdSchema = z.number().int().positive();
const roleSchema = z.enum(["admin", "member"]);

function refreshAll(): void {
  revalidatePath("/", "layout");
}

function inviteLink(token: string | null): InviteLinkResult {
  return token
    ? { ok: true, url: `${appOrigin()}/invite/${token}` }
    : NOT_ALLOWED;
}

export async function joinFamily(token: string): Promise<ActionResult> {
  const viewer = await requireViewer();
  const { families } = getRepositories();
  const joined = await families.join(
    viewer.id,
    tokenSchema.parse(token),
    Date.now()
  );
  if (!joined) return INVITE_GONE;
  refreshAll();
  return { ok: true };
}

export async function createFamily(
  token: string,
  rawName: string
): Promise<ActionResult> {
  const viewer = await requireViewer();
  const parsed = parseFamilyName(rawName);
  if (!parsed.ok) return parsed;
  const { families } = getRepositories();
  const familyId = await families.create(
    viewer.id,
    tokenSchema.parse(token),
    parsed.name,
    Date.now()
  );
  if (!familyId) return INVITE_GONE;
  refreshAll();
  return { ok: true };
}

export async function createMemberInvite(
  familyId: string
): Promise<InviteLinkResult> {
  const viewer = await requireViewer();
  const { families } = getRepositories();
  return inviteLink(
    await families.issueMemberInvite(
      viewer.id,
      familyIdSchema.parse(familyId),
      Date.now()
    )
  );
}

export async function createFamilyInvite(): Promise<InviteLinkResult> {
  const viewer = await requireViewer();
  const { families } = getRepositories();
  return inviteLink(await families.issueFamilyInvite(viewer.id, Date.now()));
}

export async function changeRole(
  familyId: string,
  userId: number,
  role: "admin" | "member"
): Promise<ActionResult> {
  const viewer = await requireViewer();
  const { families } = getRepositories();
  const changed = await families.setRole(
    viewer.id,
    familyIdSchema.parse(familyId),
    userIdSchema.parse(userId),
    roleSchema.parse(role)
  );
  refreshAll();
  return changed ? { ok: true } : NOT_CHANGED;
}

export async function describeMember(
  familyId: string,
  userId: number,
  rawDescription: string
): Promise<ActionResult> {
  const viewer = await requireViewer();
  const parsed = parseMemberDescription(rawDescription);
  if (!parsed.ok) return parsed;
  const { families } = getRepositories();
  const described = await families.setDescription(
    viewer.id,
    familyIdSchema.parse(familyId),
    userIdSchema.parse(userId),
    parsed.description
  );
  refreshAll();
  return described ? { ok: true } : NOT_DESCRIBED;
}

export async function removeMember(
  familyId: string,
  userId: number
): Promise<ActionResult> {
  const viewer = await requireViewer();
  const { families } = getRepositories();
  const removed = await families.removeMember(
    viewer.id,
    familyIdSchema.parse(familyId),
    userIdSchema.parse(userId)
  );
  refreshAll();
  return removed ? { ok: true } : NOT_CHANGED;
}

export async function logOut(): Promise<ActionResult> {
  await signOut();
  refreshAll();
  return { ok: true };
}
