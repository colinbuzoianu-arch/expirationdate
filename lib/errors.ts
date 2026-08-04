export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

/// Thrown by can()/mutate() when the caller's role doesn't grant an action.
/// Never leaks whether the target record exists — see NotFoundError.
export class ForbiddenError extends AppError {
  constructor(message = "You don't have permission to do that.") {
    super(message);
  }
}

/// Thrown by mutate() before anything else runs when ctx.isDemo is true.
/// Belt-and-braces alongside the VIEWER role the demo membership carries —
/// the read-only guarantee must not depend on nobody accidentally changing
/// that role later.
export class DemoReadOnlyError extends AppError {
  constructor(message = "This is a read-only demo. Get early access to use your own register.") {
    super(message);
  }
}

/// Thrown for "not found OR not yours" — a lookup with someone else's tenant's
/// id must fail exactly the same way as a lookup with a nonexistent id, so it
/// never confirms which id space the record lives in.
export class NotFoundError extends AppError {
  constructor(message = "Not found.") {
    super(message);
  }
}

/// Thrown at the server-action boundary when zod rejects the input. Kept
/// distinct from the data-layer errors above — this one means "the request
/// itself was malformed," not "the request was refused."
export class ValidationError extends AppError {}
