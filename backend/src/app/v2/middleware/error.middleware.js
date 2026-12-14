const { DatabaseError } = require('sequelize');
const { LoggerService, LanguageConvertService } = require('../services');
const { ErrorConstant } = require('../constant');

// eslint-disable-next-line no-unused-vars
module.exports = async(error, req, res, next) => {
    
    try {
        let logMessage;
        const level = 'error';
        const statusCode = error.statusCode || 400;

        if (error instanceof DatabaseError) {
            error.message = 'Query Exception';
        }

        if (error.name !== ErrorConstant.AUTH_VALIDATION_ERROR) {
            const errorLines = error.stack.split('\n').slice(1)[0]
            const filePath = errorLines.match(/at (?:(.+?)\s+\()?(?:(.+?):(\d+)(?::(\d+))?|([^)]+))\)?/)[2];
            logMessage = `${error.message} [${filePath}] ${req.method} ${req.path} ${statusCode}`;
        } else if (error.name === ErrorConstant.AUTH_TOKEN_EXPIRE_ERROR) {
            logMessage = error.message;
            const message= await LanguageConvertService.getContentValue(req, 'AUTH_TOKEN_IS_EXPIRE' || 'AUTH_SYSTEM_ERROR');
            
            return res.status(401).json({
                error: message
            });
        } else {
            logMessage = error.message
        }
        // Get localized error message
        const message= await LanguageConvertService.getContentValue(req, error.message || 'AUTH_SYSTEM_ERROR');

        LoggerService.logger(level, logMessage)
        return res.status(statusCode).json({
            error: message
        });
    } catch (error) {
        return res.status(503).json({
            error: ErrorConstant.AUTH_SYSTEM_ERROR
        });
    }
};