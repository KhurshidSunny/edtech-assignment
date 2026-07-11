import { NextResponse } from "next/server";

type ApiErrorBody = {
  error: {
    code: string;
    message: string;
  };
};

export function apiError(code: string, message: string, status: number): NextResponse<ApiErrorBody> {
  return NextResponse.json({ error: { code, message } }, { status });
}

export function apiSuccess<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, { status });
}
