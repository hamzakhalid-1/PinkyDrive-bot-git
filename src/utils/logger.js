const LOG_LEVELS = {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3
};

const currentLogLevel = LOG_LEVELS[process.env.LOG_LEVEL || 'INFO'] || LOG_LEVELS.INFO;

function formatTimestamp() {
    return new Date().toISOString();
}

function shouldLog(level) {
    return LOG_LEVELS[level] >= currentLogLevel;
}

function formatMessage(level, context, message, data) {
    const timestamp = formatTimestamp();
    const contextStr = context ? `[${context}]` : '';
    const dataStr = data ? ` ${JSON.stringify(data)}` : '';
    return `${timestamp} ${level} ${contextStr} ${message}${dataStr}`;
}

const logger = {
    debug: (context, message, data) => {
        if (shouldLog('DEBUG')) {
            console.log(formatMessage('DEBUG', context, message, data));
        }
    },
    info: (context, message, data) => {
        if (shouldLog('INFO')) {
            console.log(formatMessage('INFO', context, message, data));
        }
    },
    warn: (context, message, data) => {
        if (shouldLog('WARN')) {
            console.warn(formatMessage('WARN', context, message, data));
        }
    },
    error: (context, message, error) => {
        if (shouldLog('ERROR')) {
            const errorData = error instanceof Error ? {
                message: error.message,
                stack: error.stack
            } : error;
            console.error(formatMessage('ERROR', context, message, errorData));
        }
    }
};

module.exports = {
    logger
};
