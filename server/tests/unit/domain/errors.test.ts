import { describe, expect, it } from "vitest";
import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  InternalServerError,
  NotFoundError,
  TooManyRequestsError,
  UnauthorizedError,
  ValidationError,
} from "../../../src/domain/errors";

describe("Domain error classes", () => {
  it.each([
    { ErrorClass: BadRequestError, status: 400, defaultMessage: "Bad Request" },
    {
      ErrorClass: UnauthorizedError,
      status: 401,
      defaultMessage: "Unauthorized",
    },
    { ErrorClass: ForbiddenError, status: 403, defaultMessage: "Forbidden" },
    { ErrorClass: NotFoundError, status: 404, defaultMessage: "Not Found" },
    { ErrorClass: ConflictError, status: 409, defaultMessage: "Conflict" },
    {
      ErrorClass: ValidationError,
      status: 422,
      defaultMessage: "Unprocessable Entity",
    },
    {
      ErrorClass: TooManyRequestsError,
      status: 429,
      defaultMessage: "Too Many Requests",
    },
    {
      ErrorClass: InternalServerError,
      status: 500,
      defaultMessage: "Internal Server Error",
    },
  ])(
    "$ErrorClass.name extends AppError with status $status",
    ({ ErrorClass, status, defaultMessage }) => {
      const defaultErr = new ErrorClass();
      expect(defaultErr).toBeInstanceOf(Error);
      expect(defaultErr).toBeInstanceOf(AppError);
      expect(defaultErr).toBeInstanceOf(ErrorClass);
      expect(defaultErr.status).toBe(status);
      expect(defaultErr.message).toBe(defaultMessage);
      expect(defaultErr.name).toBe(ErrorClass.name);

      const customErr = new ErrorClass("Custom message");
      expect(customErr.message).toBe("Custom message");
      expect(customErr.status).toBe(status);
    },
  );
});
