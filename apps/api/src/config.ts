import { z } from "zod";

const originSchema = z
  .url({ protocol: /^https?$/ })
  .pipe(
    z.string().refine((value) => {
      const url = new URL(value);
      return value === url.origin || value === url.origin + "/";
    }, "Expected an HTTP origin"),
  )
  .transform((value) => new URL(value).origin);

const configSchema = z.object({
  PORT: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(65535))
    .default(3001),
  CORS_ORIGINS: z
    .string()
    .default("http://127.0.0.1:5173,http://localhost:5173")
    .transform((value) =>
      value.trim() ? value.split(",").map((item) => item.trim()) : [],
    )
    .pipe(z.array(originSchema)),
});

export function readConfig(env: NodeJS.ProcessEnv) {
  const result = configSchema.safeParse(env);
  if (!result.success) {
    const fields = new Set(result.error.issues.map((issue) => issue.path[0]));
    throw new Error("Invalid configuration for " + [...fields].join(", "));
  }
  return { port: result.data.PORT, corsOrigins: result.data.CORS_ORIGINS };
}
