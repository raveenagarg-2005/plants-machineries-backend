type ApiErrorMeta = {
    actionKey?: "LOGOUT";
    errorKey?: string;
    stack?: string;
}
export class ApiError<T = unknown> extends Error {
    public readonly statusCode: number;
    public readonly success = false;

    public error: T | null;
    public errorKey?: string;
    public actionKey?: "LOGOUT" | (string & {}); // extensible but autocompletes LOGOUT

    constructor(
        statusCode: number,
        message: string = "Something went wrong...",
        error: T | null = null,
        meta?: ApiErrorMeta
    ) {
        super(message);

        this.name = this.constructor.name;
        this.statusCode = statusCode;
        this.error = error;
        this.success = false;
        this.errorKey = meta?.errorKey;
        this.actionKey = meta?.actionKey;

        if (meta?.stack) {
            this.stack = meta.stack;
        } else {
            Error.captureStackTrace(this, this.constructor);
        }
    }
}

export class BadRequestError<T = unknown> extends ApiError<T> {
    constructor(
        message = "Bad request",
        error: T | null = null
    ) {
        super(400, message, error);
    }
}

export class UnauthorizedError extends ApiError {
    constructor(
        message = "Unauthorized",
        meta?: ApiErrorMeta
    ) {
        super(401, message, null, { ...meta });
    }
}

export class ForbiddenError<T = unknown> extends ApiError<T> {
    constructor(
        message = "Forbidden",
        error: T | null = null
    ) {
        super(403, message, error);
    }
}

export class NotFoundError<T = unknown> extends ApiError<T> {
    constructor(
        message = "Resource not found",
        error: T | null = null
    ) {
        super(404, message, error);
    }
}


export class ConflictError<T = unknown> extends ApiError<T> {
    constructor(
        message = "Conflict",
        error: T | null = null
    ) {
        super(409, message, error);
    }
}