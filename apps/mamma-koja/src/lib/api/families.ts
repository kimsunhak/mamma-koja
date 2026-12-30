import { randomUUID } from "node:crypto";
import type { Client } from "@libsql/client";
import { DAY_MS } from "@/lib/time";
import type { Family, Invite, Member, Role } from "./family-types";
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
  /** 권한이 없거나 마지막 관리자라 내보내지 않았으면 false */
  removeMember(
    actorId: number,
    familyId: string,
    userId: number
  ): Promise<boolean>;
};

const IS_ADMIN = `EXISTS (
  SELECT 1 FROM members
  WHERE family_id = :familyId AND user_id = :actorId AND role = 'admin'
)`;

const LEAVES_AN_ADMIN = `EXISTS (
  SELECT 1 FROM members
  WHERE family_id = :familyId AND user_id <> :userId AND role = 'admin'
)`;

const FAMILY_WAS_CREATED =
  "EXISTS (SELECT 1 FROM families WHERE id = :familyId)";

export function createFamilyRepository(db: Client): FamilyRepository {
  async function issueUnconditionally(now: number): Promise<string> {
    const token = createToken();
    await db.execute({
      sql: "INSERT INTO invites (token_hash, expires_at) VALUES (?, ?)",
      args: [hashToken(token), now + INVITE_MS]
    });
    return token;
  }

  return {
    async list(userId) {
      const { rows } = await db.execute({
        sql: `SELECT f.id, f.name, m.role
              FROM members m JOIN families f ON f.id = m.family_id
              WHERE m.user_id = ? ORDER BY m.rowid`,
        args: [userId]
      });
      return rows.map((row) => ({
        id: String(row.id),
        name: String(row.name),
        role: row.role as Role
      }));
    },
    async create(userId, token, name, now) {
      const familyId = randomUUID();
      const tokenHash = hashToken(token);
      const [created] = await db.batch(
        [
          {
            sql: `INSERT INTO families (id, name, created_at)
                  SELECT :familyId, :name, :now WHERE EXISTS (
                    SELECT 1 FROM invites
                    WHERE token_hash = :tokenHash AND family_id IS NULL
                      AND expires_at > :now
                  )`,
            args: { familyId, name, now, tokenHash }
          },
          {
            sql: `INSERT INTO members (family_id, user_id, role)
                  SELECT :familyId, :userId, 'admin' WHERE ${FAMILY_WAS_CREATED}`,
            args: { familyId, userId }
          },
          {
            sql: `UPDATE users SET is_app_admin = 1
                  WHERE id = :userId AND ${FAMILY_WAS_CREATED}
                    AND NOT EXISTS (SELECT 1 FROM users WHERE is_app_admin = 1)`,
            args: { familyId, userId }
          },
          {
            sql: `DELETE FROM invites
                  WHERE token_hash = :tokenHash AND ${FAMILY_WAS_CREATED}`,
            args: { familyId, tokenHash }
          }
        ],
        "write"
      );
      return created?.rowsAffected === 1 ? familyId : null;
    },
    async join(userId, token, now) {
      const args = { userId, now, tokenHash: hashToken(token) };
      const [, joined] = await db.batch(
        [
          {
            sql: `INSERT INTO members (family_id, user_id, role)
                  SELECT family_id, :userId, 'member' FROM invites
                  WHERE token_hash = :tokenHash AND family_id IS NOT NULL
                    AND expires_at > :now
                  ON CONFLICT DO NOTHING`,
            args
          },
          {
            sql: `SELECT 1 FROM invites i
                  JOIN members m ON m.family_id = i.family_id
                  WHERE i.token_hash = :tokenHash AND i.expires_at > :now
                    AND m.user_id = :userId`,
            args
          }
        ],
        "write"
      );
      return joined?.rows.length === 1;
    },
    async findInvite(token, now) {
      const { rows } = await db.execute({
        sql: `SELECT i.family_id, f.name
              FROM invites i LEFT JOIN families f ON f.id = i.family_id
              WHERE i.token_hash = ? AND i.expires_at > ?`,
        args: [hashToken(token), now]
      });
      const row = rows[0];
      if (!row) return null;
      if (row.family_id === null) return { kind: "family" };
      return {
        kind: "member",
        familyId: String(row.family_id),
        familyName: String(row.name)
      };
    },
    issueFirstFamilyInvite: issueUnconditionally,
    async issueFamilyInvite(actorId, now) {
      const { rows } = await db.execute({
        sql: "SELECT 1 FROM users WHERE id = ? AND is_app_admin = 1",
        args: [actorId]
      });
      return rows.length === 1 ? issueUnconditionally(now) : null;
    },
    async issueMemberInvite(actorId, familyId, now) {
      const token = createToken();
      const [, issued] = await db.batch(
        [
          {
            sql: `DELETE FROM invites WHERE family_id = :familyId AND ${IS_ADMIN}`,
            args: { familyId, actorId }
          },
          {
            sql: `INSERT INTO invites (token_hash, family_id, expires_at)
                  SELECT :tokenHash, :familyId, :expiresAt WHERE ${IS_ADMIN}`,
            args: {
              tokenHash: hashToken(token),
              familyId,
              actorId,
              expiresAt: now + INVITE_MS
            }
          }
        ],
        "write"
      );
      return issued?.rowsAffected === 1 ? token : null;
    },
    async listMembers(userId, familyId) {
      const { rows } = await db.execute({
        sql: `SELECT u.id, u.nickname, m.role
              FROM members m JOIN users u ON u.id = m.user_id
              WHERE m.family_id = :familyId AND EXISTS (
                SELECT 1 FROM members
                WHERE family_id = :familyId AND user_id = :userId
              )
              ORDER BY m.rowid`,
        args: { familyId, userId }
      });
      return rows.map((row) => ({
        userId: Number(row.id),
        nickname: String(row.nickname),
        role: row.role as Role
      }));
    },
    async setRole(actorId, familyId, userId, role) {
      const { rowsAffected } = await db.execute({
        sql: `UPDATE members SET role = :role
              WHERE family_id = :familyId AND user_id = :userId
                AND ${IS_ADMIN} AND (:role = 'admin' OR ${LEAVES_AN_ADMIN})`,
        args: { actorId, familyId, userId, role }
      });
      return rowsAffected === 1;
    },
    async removeMember(actorId, familyId, userId) {
      const { rowsAffected } = await db.execute({
        sql: `DELETE FROM members
              WHERE family_id = :familyId AND user_id = :userId
                AND ${IS_ADMIN} AND ${LEAVES_AN_ADMIN}`,
        args: { actorId, familyId, userId }
      });
      return rowsAffected === 1;
    }
  };
}
