// Error class module: defines an application error base class and three business subclasses, each carrying a stable error code and detail category.
export class AppError extends Error {
  code: string;
  detail: string;

  constructor(message: string, code: string, detail: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.detail = detail;
  }

  describe(): string {
    return this.name + "[" + this.code + "] " + this.message;
  }
}

export class ValidationError extends AppError {
  field: string;

  constructor(message: string, code: string, field: string) {
    super(message, code, "validation");
    this.name = "ValidationError";
    this.field = field;
  }
}

export class NotFoundError extends AppError {
  key: string;

  constructor(message: string, code: string, key: string) {
    super(message, code, "lookup");
    this.name = "NotFoundError";
    this.key = key;
  }
}

export class PaymentError extends AppError {
  retryable: boolean;

  constructor(message: string, code: string, retryable: boolean) {
    super(message, code, "payment");
    this.name = "PaymentError";
    this.retryable = retryable;
  }
}
