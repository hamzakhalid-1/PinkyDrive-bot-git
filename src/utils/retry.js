const { logger } = require('./logger');

async function retryWithExponentialBackoff({
    fn,
    maxRetries = 3,
    initialDelayMs = 1000,
    context = 'RetryHandler'
}) {
    let lastError;
    let delay = initialDelayMs;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            logger.debug(context, `Attempt ${attempt}/${maxRetries}`);
            const result = await fn();
            return result;
        } catch (error) {
            lastError = error;
            logger.warn(
                context,
                `Attempt ${attempt} failed, retrying in ${delay}ms`,
                { error: error.message }
            );

            if (attempt < maxRetries) {
                await new Promise(resolve => setTimeout(resolve, delay));
                delay = Math.min(delay * 2, 30000); // Cap at 30s
            }
        }
    }

    logger.error(context, `All ${maxRetries} attempts failed`, lastError);
    throw lastError;
}

module.exports = {
    retryWithExponentialBackoff
};
