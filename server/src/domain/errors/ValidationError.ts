import { AppError } from "./AppError";

export class ValidationError extends AppError {
  constructor(message = "Unprocessable Entity") {
    super(message, 422);
  }
}
