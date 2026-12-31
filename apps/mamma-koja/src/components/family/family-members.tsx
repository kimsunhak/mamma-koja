"use client";

import { useState } from "react";
import type { Family, Member } from "@/lib/api/family-types";
import { ConfirmDialog } from "../confirm-dialog";
import { ErrorMessage } from "../error-message";
import { useServerAction } from "../use-server-action";
import { changeRole, createMemberInvite, removeMember } from "./family-actions";
import { InviteLink } from "./invite-link";
import { MemberDescriptionForm } from "./member-description-form";

const ROLE_LABEL = { admin: "관리자", member: "구성원" } as const;

const actionButton =
  "h-11 whitespace-nowrap rounded-xl font-bold text-sm disabled:opacity-60";

export function FamilyMembers({
  family,
  members,
  viewerId
}: {
  family: Family;
  members: Member[];
  viewerId: number;
}) {
  const [removedCount, setRemovedCount] = useState(0);
  const isAdmin = family.role === "admin";
  return (
    <div className="space-y-4">
      <ul
        aria-label={`${family.name} 구성원`}
        className="divide-y divide-line rounded-3xl bg-surface shadow-card"
      >
        {members.map((member) => (
          <MemberRow
            key={member.userId}
            familyId={family.id}
            member={member}
            isViewer={member.userId === viewerId}
            canDescribe={isAdmin || member.userId === viewerId}
            canManage={isAdmin && member.userId !== viewerId}
            onRemoved={() => setRemovedCount((count) => count + 1)}
          />
        ))}
      </ul>
      {isAdmin && (
        <InviteLink
          // 내보내면 초대 링크도 없어지므로 화면에 남은 링크를 치운다.
          key={removedCount}
          label="가족 초대 링크 만들기"
          description="7일 동안 여러 명이 쓸 수 있어요. 새로 만들면 이전 링크는 쓸 수 없어요."
          create={() => createMemberInvite(family.id)}
        />
      )}
    </div>
  );
}

function MemberRow({
  familyId,
  member,
  isViewer,
  canDescribe,
  canManage,
  onRemoved
}: {
  familyId: string;
  member: Member;
  isViewer: boolean;
  canDescribe: boolean;
  canManage: boolean;
  onRemoved: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [describing, setDescribing] = useState(false);
  const { pending, error, run } = useServerAction();
  const nextRole = member.role === "admin" ? "member" : "admin";

  async function remove() {
    const result = await removeMember(familyId, member.userId);
    if (result.ok) onRemoved();
    return result;
  }

  return (
    <li className="flex flex-col gap-3 p-4">
      <div>
        <p className="wrap-anywhere font-bold">
          {member.nickname}
          {isViewer && " (나)"}
        </p>
        <p className="mt-1 wrap-anywhere text-muted text-sm">
          {member.description && `${member.description} · `}
          {ROLE_LABEL[member.role]}
        </p>
      </div>
      {/* 가장 긴 "구성원으로 변경"이 좁은 휴대폰에서도 한 줄에 들어가는 비율이다. */}
      <div className="grid grid-cols-[3fr_4fr_3fr] gap-2 empty:hidden">
        {canDescribe && (
          <button
            type="button"
            disabled={describing}
            className={`${actionButton} bg-accent-tint text-accent`}
            onClick={() => setDescribing(true)}
          >
            {member.description ? "설명 고치기" : "설명 쓰기"}
          </button>
        )}
        {canManage && (
          <>
            <button
              type="button"
              disabled={pending}
              className={`${actionButton} bg-page text-muted`}
              onClick={() =>
                run(() => changeRole(familyId, member.userId, nextRole))
              }
            >
              {nextRole === "admin" ? "관리자로 변경" : "구성원으로 변경"}
            </button>
            <button
              type="button"
              className={`${actionButton} bg-danger-tint text-danger`}
              onClick={() => setConfirming(true)}
            >
              내보내기
            </button>
          </>
        )}
      </div>
      {describing && (
        <MemberDescriptionForm
          familyId={familyId}
          member={member}
          onClose={() => setDescribing(false)}
        />
      )}
      <ErrorMessage>{error}</ErrorMessage>
      {confirming && (
        <ConfirmDialog
          title={`${member.nickname} 님을 내보낼까요?`}
          description="더는 이 가족의 기록을 볼 수 없어요. 남긴 기록은 그대로 있어요. 보내 둔 가족 초대 링크는 쓸 수 없게 돼요."
          confirmLabel="내보내기"
          onConfirm={remove}
          onClose={() => setConfirming(false)}
        />
      )}
    </li>
  );
}
