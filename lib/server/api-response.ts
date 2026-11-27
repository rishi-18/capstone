import { NextResponse } from "next/server";

export type ApiErrorCode =
  | "UNAUTHENTICATED"
  | "UNAUTHORIZED"
  | "NOT_FOUND"
  | "INVALID_INPUT"
  | "INVALID_STATE"
  | "OUT_OF_SCOPE"
  | "WEB_SEARCH_UNAVAILABLE"
  | "PROVIDER_FAILURE"
  | "INTERNAL_ERROR";

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ data }, { status: 200, ...init });
}

export function apiError(
  status: 400 | 401 | 403 | 404 | 409 | 413 | 422 | 500 | 502 | 503,
  code: ApiErrorCode,
  message: string
) {
  return NextResponse.json({ error: { code, message } }, { status });
}
