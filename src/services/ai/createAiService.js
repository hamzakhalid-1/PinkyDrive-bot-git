const { createGeminiService } = require('./geminiService');
const { createGroqService } = require('./groqService');

function createAiService({ env }) {
    const requestedProvider = env.aiProvider;

    if (requestedProvider === 'gemini') {
        if (!env.geminiApiKey) {
            throw new Error('AI_PROVIDER is set to gemini but GEMINI_API_KEY is missing.');
        }

        return createGeminiService({
            apiKey: env.geminiApiKey,
            model: env.geminiModel
        });
    }

    if (requestedProvider === 'groq') {
        if (!env.groqApiKey) {
            throw new Error('AI_PROVIDER is set to groq but GROQ_API_KEY is missing.');
        }

        return createGroqService({
            apiKey: env.groqApiKey,
            model: env.groqModel
        });
    }

    if (env.geminiApiKey) {
        return createGeminiService({
            apiKey: env.geminiApiKey,
            model: env.geminiModel
        });
    }

    if (env.groqApiKey) {
        console.warn('[AI] GEMINI_API_KEY is missing. Falling back to Groq until migration is complete.');
        return createGroqService({
            apiKey: env.groqApiKey,
            model: env.groqModel
        });
    }

    throw new Error('Missing AI credentials. Set GEMINI_API_KEY or GROQ_API_KEY.');
}

module.exports = {
    createAiService
};
