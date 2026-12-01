import "server-only";

import { NonRetriableError } from "inngest";

import { AppError } from "@/server/errors";

export async function nonRetriableOnClientError<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof AppError && error.httpStatus >= 400 && error.httpStatus < 500) {
      throw new NonRetriableError(error.userMessage);
    }
    throw error;
  }
}
