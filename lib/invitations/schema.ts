import { z } from "zod";

export const invitationFieldSchema = z.object({
  key: z.string().trim().regex(/^[a-z][a-z0-9_]{0,39}$/),
  label: z.string().trim().min(2).max(80),
  type: z.enum(["text", "textarea", "date", "time", "email", "url", "tel"]),
  required: z.boolean(),
});

export const digitalInvitationConfigSchema = z
  .object({
    demoUrl: z
      .string()
      .trim()
      .url()
      .max(500)
      .refine((value) => {
        try {
          return ["http:", "https:"].includes(new URL(value).protocol);
        } catch {
          return false;
        }
      }, "URL demo harus menggunakan HTTP atau HTTPS."),
    fields: z.array(invitationFieldSchema).min(1).max(30),
  })
  .superRefine((config, ctx) => {
    const keys = new Set<string>();
    for (const [index, field] of config.fields.entries()) {
      if (keys.has(field.key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["fields", index, "key"],
          message: "ID kolom form tidak boleh duplikat.",
        });
      }
      keys.add(field.key);
    }
  });

export type DigitalInvitationConfig = z.infer<
  typeof digitalInvitationConfigSchema
>;
export type InvitationFieldConfig = z.infer<typeof invitationFieldSchema>;
export type InvitationFieldType = InvitationFieldConfig["type"];

function responseFieldSchema(field: InvitationFieldConfig): z.ZodTypeAny {
  const baseSchema = z
    .string()
    .trim()
    .max(500, `${field.label} maksimal 500 karakter.`);
  let schema: z.ZodType<string> = field.required
    ? baseSchema.min(1, `${field.label} wajib diisi.`)
    : baseSchema;

  if (field.type === "date") {
    schema = schema.refine((value) => {
      if (!value) return true;
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
      if (!match) return false;
      const [, year, month, day] = match;
      const parsed = new Date(
        Date.UTC(Number(year), Number(month) - 1, Number(day))
      );
      return (
        parsed.getUTCFullYear() === Number(year) &&
        parsed.getUTCMonth() === Number(month) - 1 &&
        parsed.getUTCDate() === Number(day)
      );
    }, `${field.label} tidak valid.`);
  } else if (field.type === "time") {
    schema = schema.refine((value) => !value || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value), `${field.label} tidak valid.`);
  } else if (field.type === "email") {
    schema = schema.refine((value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), `${field.label} tidak valid.`);
  } else if (field.type === "url") {
    schema = schema.refine((value) => {
      if (!value) return true;
      try {
        return ["http:", "https:"].includes(new URL(value).protocol);
      } catch {
        return false;
      }
    }, `${field.label} harus berupa URL HTTP atau HTTPS.`);
  } else if (field.type === "tel") {
    schema = schema.refine((value) => !value || /^[+\d ()-]{8,24}$/.test(value), `${field.label} tidak valid.`);
  }

  if (field.required) return schema;
  return schema.optional().transform((value) => value ?? "");
}

export function invitationResponsesSchema(fields: InvitationFieldConfig[]) {
  const shape: z.ZodRawShape = {};
  for (const field of fields) {
    shape[field.key] = responseFieldSchema(field);
  }
  return z.object(shape).strict();
}

export interface InvitationAnswer {
  key: string;
  label: string;
  value: string;
}
