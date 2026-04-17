const Groq = require('groq-sdk');

function createGroqService({ apiKey, model }) {
    const groq = new Groq({ apiKey });

    return {
        async analyzeIdentityImage() {
            throw new Error('Image verification requires Gemini. Set GEMINI_API_KEY to enable this flow.');
        },
        async generateJson({ messages, systemPrompt, temperature = 0.1 }) {
            const response = await groq.chat.completions.create({
                messages: [{ content: systemPrompt, role: 'system' }, ...messages],
                model,
                response_format: { type: 'json_object' },
                temperature
            });

            return JSON.parse(response.choices[0]?.message?.content || '{}');
        },
        providerName: 'groq'
    };
}

module.exports = {
    createGroqService
};
