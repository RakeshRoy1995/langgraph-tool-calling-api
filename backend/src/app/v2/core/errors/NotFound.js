const AppError = require('./AppError');

class NotFoundError extends AppError {
    constructor(message, details) {
        super(message);
        this.name = 'NotFoundError';
        this.statusCode = 404;
        if (details !== undefined) this.details = details;
        Error.captureStackTrace?.(this, NotFoundError);
    }
}

module.exports = NotFoundError;