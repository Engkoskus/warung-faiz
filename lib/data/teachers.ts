import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { getSql, withTransaction } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { normalizeWhatsapp } from "@/lib/utils";
import type { TeacherPartner, TeacherPartnerStatus } from "@/lib/types";
import type { teacherRegistrationSchema, teacherProfileSchema } from "@/lib/validation";
import type { z } from "zod";

type Row = Record<string, unknown>;

function otpHash(partnerId: string, code: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 characters.");
  }
  return createHmac("sha256", secret)
    .update(`${partnerId}:${code}`)
    .digest("hex");
}

function mapPartner(row: Row): TeacherPartner {
  return {
    id: String(row.id),
    fullName: String(row.fullName),
    whatsapp: String(row.whatsapp),
    schoolName: String(row.schoolName),
    schoolLevel: row.schoolLevel as TeacherPartner["schoolLevel"],
    schoolAddress: String(row.schoolAddress),
    subject: (row.subject as string | null) ?? null,
    email: (row.email as string | null) ?? null,
    status: row.status as TeacherPartnerStatus,
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
  };
}

export async function registerTeacher(
  input: z.infer<typeof teacherRegistrationSchema>
): Promise<void> {
  const sql = await getSql();
  const whatsapp = normalizeWhatsapp(input.whatsapp);
  const exists = await sql.query<{ id: string }>(
    "select id from teacher_partners where whatsapp = $1 limit 1",
    [whatsapp]
  );
  if (exists[0]) {
    throw new AppError(
      "Nomor WhatsApp ini sudah pernah digunakan untuk pendaftaran mitra.",
      409,
      "TEACHER_ALREADY_REGISTERED"
    );
  }
  await sql.query(
    `insert into teacher_partners
      (id, full_name, whatsapp, school_name, school_level, school_address, subject, email)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      randomUUID(),
      input.fullName,
      whatsapp,
      input.schoolName,
      input.schoolLevel,
      input.schoolAddress,
      input.subject?.trim() || null,
      input.email?.trim() || null,
    ]
  );
}

export async function createTeacherOtp(whatsappInput: string): Promise<{
  code: string;
  fullName: string;
} | null> {
  const whatsapp = normalizeWhatsapp(whatsappInput);
  const sql = await getSql();
  const rows = await sql.query<Row>(
    `select id, full_name from teacher_partners
     where whatsapp = $1 and status = 'approved' limit 1`,
    [whatsapp]
  );
  const partner = rows[0];
  if (!partner) return null;

  const code = String(randomInt(100000, 1000000));
  const id = randomUUID();
  await withTransaction(async (tx) => {
    await tx.query(
      `update teacher_otp_challenges set consumed_at = now()
       where partner_id = $1 and consumed_at is null`,
      [String(partner.id)]
    );
    await tx.query(
      `insert into teacher_otp_challenges (id, partner_id, code_hash, expires_at)
       values ($1,$2,$3,now() + interval '10 minutes')`,
      [id, String(partner.id), otpHash(String(partner.id), code)]
    );
  });
  return { code, fullName: String(partner.fullName) };
}

export async function verifyTeacherOtp(
  whatsappInput: string,
  code: string
): Promise<string | null> {
  const whatsapp = normalizeWhatsapp(whatsappInput);
  return withTransaction(async (tx) => {
    const rows = await tx.query<Row>(
      `select c.id, c.partner_id, c.code_hash, c.attempts, p.status
       from teacher_otp_challenges c
       join teacher_partners p on p.id = c.partner_id
       where p.whatsapp = $1 and c.consumed_at is null
         and c.expires_at > now() and c.attempts < 5
       order by c.created_at desc limit 1 for update of c`,
      [whatsapp]
    );
    const challenge = rows[0];
    if (!challenge || challenge.status !== "approved") return null;

    const expected = Buffer.from(String(challenge.codeHash), "hex");
    const actual = Buffer.from(otpHash(String(challenge.partnerId), code), "hex");
    const valid =
      expected.length === actual.length && timingSafeEqual(expected, actual);
    await tx.query(
      `update teacher_otp_challenges
       set attempts = attempts + 1,
           consumed_at = case when $2 then now()
             when attempts + 1 >= 5 then now()
             else consumed_at end
       where id = $1`,
      [String(challenge.id), valid]
    );
    return valid ? String(challenge.partnerId) : null;
  });
}

export async function listTeacherPartners(): Promise<TeacherPartner[]> {
  const sql = await getSql();
  const rows = await sql.query<Row>(
    `select * from teacher_partners order by
       case status when 'pending' then 0 else 1 end, created_at desc`
  );
  return rows.map(mapPartner);
}

export async function updateTeacherStatus(
  id: string,
  status: TeacherPartnerStatus,
  adminId: string
): Promise<void> {
  const sql = await getSql();
  const rows = await sql.query<{ id: string }>(
    `update teacher_partners
     set status = $1, verified_by = $2,
         verified_at = case when $1 = 'pending' then null else now() end,
         updated_at = now()
     where id = $3 returning id`,
    [status, adminId, id]
  );
  if (!rows[0]) throw new AppError("Mitra guru tidak ditemukan.", 404);
}

export async function updateTeacherProfile(
  partnerId: string,
  input: z.infer<typeof teacherProfileSchema>
): Promise<void> {
  const sql = await getSql();
  const rows = await sql.query<{ id: string }>(
    `update teacher_partners
     set full_name = $1, school_name = $2, school_level = $3,
         school_address = $4, subject = $5, email = $6, updated_at = now()
     where id = $7 and status = 'approved' returning id`,
    [
      input.fullName,
      input.schoolName,
      input.schoolLevel,
      input.schoolAddress,
      input.subject?.trim() || null,
      input.email?.trim() || null,
      partnerId,
    ]
  );
  if (!rows[0]) throw new AppError("Profil mitra tidak tersedia.", 404);
}

export async function listTeacherOrders(partnerId: string) {
  const sql = await getSql();
  return sql.query<Row>(
    `select o.order_number, o.public_token, o.status, o.total, o.created_at,
       oi.product_slug as service_code,
       oi.printing_spec->>'paperType' as paper_type,
       (oi.printing_spec->>'pageCount')::int as page_count,
       (oi.printing_spec->>'colorMode') as color_mode,
       (oi.printing_spec->>'sides') as sides,
       (oi.printing_spec->>'finishing')::int as finishing,
       oi.quantity as copies
     from orders o
     join order_items oi on oi.order_id = o.id
     where o.teacher_partner_id = $1
     order by o.created_at desc limit 100`,
    [partnerId]
  );
}
