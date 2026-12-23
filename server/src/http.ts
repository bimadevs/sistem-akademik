import { z } from 'zod';

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors?: Record<string, string[] | undefined>;

  constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors?: Record<string, string[] | undefined>,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  throw new HttpError(400, 'VALIDATION_ERROR', 'Periksa isian dan coba lagi.', z.flattenError(result.error).fieldErrors);
}

export function isDbError(error: unknown, code: string, constraint?: string) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code &&
    (!constraint || ('constraint' in error && error.constraint === constraint));
}
