export class BaseError extends Error {}

export class StatusError<TStatus extends number | undefined = number | undefined> extends BaseError {
  readonly status: TStatus;
  constructor(status: TStatus, message: string | undefined) {
    super(`${status} ${message}`);
    this.status = status;
  }
}

export class TimeoutError extends StatusError<undefined> {
  constructor({ message }: { message?: string } = {}) {
    super(undefined, message ?? "timed out");
  }
}
