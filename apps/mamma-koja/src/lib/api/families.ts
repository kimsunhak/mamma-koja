import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { DAY_MS } from "@/lib/time";
import type { Family, Invite, Member, Role } from "./family-types";
import { inTransaction } from "./open-database";
import { createToken, hashToken } from "./token";

const INVITE_MS = 7 * DAY_MS;

export type FamilyRepository = {
  /** 들어온 순서 */
  list(userId: number): Promise<Family[]>;
  /** 새 가족 링크를 쓰고 가족을 만든다. 쓸 수 없는 링크면 null */
  create(
    userId: number,
    token: string,
    name: string,
    now: number
  ): Promise<string | null>;
  /** 가족 초대 링크로 들어간다. 쓸 수 없는 링크면 false */
  join(userId: number, token: string, now: number): Promise<boolean>;
  findInvite(token: string, now: number): Promise<Invite | null>;
  /** 앱 관리자가 아직 없을 때 명령으로만 부른다. */
  issueFirstFamilyInvite(now: number): Promise<string>;
  /** 앱 관리자가 아니면 null */
  issueFamilyInvite(actorId: number, now: number): Promise<string | null>;
  /** 이전 가족 초대 링크를 대신한다. 가족 관리자가 아니면 null */
  issueMemberInvite(
    actorId: number,
    familyId: string,
    now: number
  ): Promise<string | null>;
  /** 같은 가족이 아니면 비어 있다. */
  listMembers(userId: number, familyId: string): Promise<Member[]>;
  /** 권한이 없거나 마지막 관리자라 바꾸지 않았으면 false */
  setRole(
    actorId: number,
    familyId: string,
    userId: number,
    role: Role
  ): Promise<boolean>;
  /** 본인이나 관리자가 아니면 false */
  setDescription(
    actorId: number,
    familyId: string,
    userId: number,
    description: string
  ): Promise<boolean>;
  /** 초대 링크도 없앤다. 권한이 없거나 마지막 관리자라 내보내지 않았으면 false */
  removeMember(
    actorId: number,
    familyId: string,
    userId: number
  ): Promise<boolean>;
};

/** 한 가족의 구성원을 바꾸는 일은 한 번에 하나씩 한다. 동시에 바꾸면 관리자가 모두 사라질 수 있다. */
async function lockFamily(transaction: PoolClient, familyId: string) {
  await transaction.query("SELECT 1 FROM families WHERE id = $1 FOR UPDATE", [
    familyId
  ]);
}

const isAdmin = (familyId: string, userId: string) => `EXISTS (
  SELECT 1 FROM members
  WHERE family_id = ${familyId} AND user_id = ${userId} AND role = 'admin'
)`;

const hasOtherAdmin = (familyId: string, userId: string) => `EXISTS (
  SELECT 1 FROM members
  WHERE family_id = ${familyId} AND user_id <> ${userId} AND role = 'admin'
)`;

export function createFamilyRepository(db: Pool): FamilyRepository {
  async function issueUnconditionally(now: number): Promise<string> {
    const token = createToken();
    await db.query(
      "INSERT INTO invites (token_hash, expires_at) VALUES ($1, $2)",
      [hashToken(token), now + INVITE_MS]
    );
    return token;
  }

  return {
    async list(userId) {
      const { rows } = await db.query<Family>(
        `SELECT f.id, f.name, m.role
         FROM members m JOIN families f ON f.id = m.family_id
         WHERE m.user_id = $1 ORDER BY m.id`,
        [userId]
      );
      return rows;
    },
    create(userId, token, name, now) {
      return inTransaction(db, async (transaction) => {
        const used = await transaction.query(
          `DELETE FROM invites
           WHERE token_hash = $1 AND family_id IS NULL AND expires_at > $2`,
          [hashToken(token), now]
        );
        if (used.rowCount === 0) return null;

        const familyId = randomUUID();
        await transaction.query(
          "INSERT INTO families (id, name, created_at) VALUES ($1, $2, $3)",
          [familyId, name, now]
        );
        await transaction.query(
          "INSERT INTO members (family_id, user_id, role) VALUES ($1, $2, 'admin')",
          [familyId, userId]
        );
        await transaction.query(
          `UPDATE users SET is_app_admin = TRUE
           WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM users WHERE is_app_admin)`,
          [userId]
        );
        return familyId;
      });
    },
    async join(userId, token, now) {
      // 이미 구성원이면 권한을 그대로 두면서, 링크를 쓸 수 있었는지는 알 수 있게 한다.
      const { rowCount } = await db.query(
        `INSERT INTO members (family_id, user_id, role)
         SELECT family_id, $1, 'member' FROM invites
         WHERE token_hash = $2 AND family_id IS NOT NULL AND expires_at > $3
         ON CONFLICT (family_id, user_id) DO UPDATE SET role = members.role`,
        [userId, hashToken(token), now]
      );
      return rowCount === 1;
    },
    async findInvite(token, now) {
      const { rows } = await db.query<{
        familyId: string | null;
        familyName: string;
      }>(
        `SELECT i.family_id AS "familyId", f.name AS "familyName"
         FROM invites i LEFT JOIN families f ON f.id = i.family_id
         WHERE i.token_hash = $1 AND i.expires_at > $2`,
        [hashToken(token), now]
      );
      const row = rows[0];
      if (!row) return null;
      const { familyId, familyName } = row;
      if (familyId === null) return { kind: "family" };
      return { kind: "member", familyId, familyName };
    },
    issueFirstFamilyInvite: issueUnconditionally,
    async issueFamilyInvite(actorId, now) {
      const { rows } = await db.query(
        "SELECT 1 FROM users WHERE id = $1 AND is_app_admin",
        [actorId]
      );
      return rows.length === 1 ? issueUnconditionally(now) : null;
    },
    async issueMemberInvite(actorId, familyId, now) {
      const token = createToken();
      const { rowCount } = await db.query(
        `INSERT INTO invites (token_hash, family_id, expires_at)
         SELECT $1, family_id, $2 FROM members
         WHERE family_id = $3 AND user_id = $4 AND role = 'admin'
         ON CONFLICT (family_id) DO UPDATE
         SET token_hash = excluded.token_hash, expires_at = excluded.expires_at`,
        [hashToken(token), now + INVITE_MS, familyId, actorId]
      );
      return rowCount === 1 ? token : null;
    },
    async listMembers(userId, familyId) {
      const { rows } = await db.query<Member>(
        `SELECT u.id AS "userId", u.nickname, m.role, m.description
         FROM members m JOIN users u ON u.id = m.user_id
         WHERE m.family_id = $1 AND EXISTS (
           SELECT 1 FROM members WHERE family_id = $1 AND user_id = $2
         )
         ORDER BY m.id`,
        [familyId, userId]
      );
      return rows;
    },
    setRole(actorId, familyId, userId, role) {
      return inTransaction(db, async (transaction) => {
        await lockFamily(transaction, familyId);
        const { rowCount } = await transaction.query(
          `UPDATE members SET role = $4
           WHERE family_id = $1 AND user_id = $2 AND ${isAdmin("$1", "$3")}
             AND ($4 = 'admin' OR ${hasOtherAdmin("$1", "$2")})`,
          [familyId, userId, actorId, role]
        );
        return rowCount === 1;
      });
    },
    async setDescription(actorId, familyId, userId, description) {
      const { rowCount } = await db.query(
        `UPDATE members SET description = $4
         WHERE family_id = $1 AND user_id = $2
           AND (user_id = $3 OR ${isAdmin("$1", "$3")})`,
        [familyId, userId, actorId, description]
      );
      return rowCount === 1;
    },
    removeMember(actorId, familyId, userId) {
      return inTransaction(db, async (transaction) => {
        await lockFamily(transaction, familyId);
        const { rowCount } = await transaction.query(
          `DELETE FROM members
           WHERE family_id = $1 AND user_id = $2 AND ${isAdmin("$1", "$3")}
             AND ${hasOtherAdmin("$1", "$2")}`,
          [familyId, userId, actorId]
        );
        if (rowCount !== 1) return false;
        // 남겨 두면 내보낸 사람이 전에 받은 링크로 다시 들어온다.
        await transaction.query("DELETE FROM invites WHERE family_id = $1", [
          familyId
        ]);
        return true;
      });
    }
  };
}
