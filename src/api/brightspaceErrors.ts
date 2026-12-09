// The four ways a Brightspace call can fail. Every screen handles them the same way (docs/architecture/data-layer.md).
export class BrightspaceError extends Error {
  constructor(message: string) {
    super(message);
    // Keeps `instanceof` working for subclasses of Error after the code is compiled.
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = new.target.name;
  }
}

// No answer at all: the phone is offline or Brightspace cannot be reached.
export class OfflineError extends BrightspaceError {}

// Brightspace says nobody is signed in (the session ended).
export class SignedOutError extends BrightspaceError {}

// Brightspace answered, but with a status the app cannot use.
export class HttpError extends BrightspaceError {
  constructor(
    public readonly status: number,
    public readonly path: string,
  ) {
    super(`HTTP ${status} for ${path}`);
  }
}

// Brightspace answered 200, but the shape was not what the app expects. Only field names are kept, never values.
export class FormatError extends BrightspaceError {
  constructor(
    public readonly path: string,
    public readonly fields: string[],
  ) {
    super(`Unexpected shape from ${path}: ${fields.join(', ')}`);
  }
}
