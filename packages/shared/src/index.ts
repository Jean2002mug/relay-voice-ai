import { z } from "zod";

export const healthSchema = z.object({
  service: z.literal("relay-voice-api"),
  status: z.literal("ok"),
});
export type Health = z.infer<typeof healthSchema>;

export const errorSchema = z.object({
  error: z.object({
    code: z.enum(["NOT_FOUND", "INTERNAL_ERROR"]),
    message: z.string(),
    requestId: z.uuid(),
  }),
});
export type ApiError = z.infer<typeof errorSchema>;
