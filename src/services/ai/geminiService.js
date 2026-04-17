const GEMINI_API_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

async function requestGemini({ apiKey, body, model }) {
    const response = await fetch(`${GEMINI_API_BASE_URL}/${model}:generateContent?key=${apiKey}`, {
        body: JSON.stringify(body),
        headers: {
            'Content-Type': 'application/json'
        },
        method: 'POST'
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(`Gemini API error ${response.status}: ${JSON.stringify(data)}`);
    }

    return data;
}

function extractTextFromCandidate(data) {
    return (
        data?.candidates?.[0]?.content?.parts
            ?.map(part => part.text || '')
            .join('')
            .trim() || ''
    );
}

function toGeminiRole(role) {
    return role === 'assistant' ? 'model' : 'user';
}

function createGeminiService({ apiKey, model }) {
    return {
        async analyzeIdentityImage({ dataBase64, mimeType, prompt }) {
            const response = await requestGemini({
                apiKey,
                body: {
                    contents: [
                        {
                            parts: [
                                { text: prompt },
                                {
                                    inline_data: {
                                        data: dataBase64,
                                        mime_type: mimeType
                                    }
                                }
                            ],
                            role: 'user'
                        }
                    ],
                    generationConfig: {
                        responseMimeType: 'application/json',
                        temperature: 0.1
                    }
                },
                model
            });

            const text = extractTextFromCandidate(response) || '{}';
            return JSON.parse(text);
        },
        async generateJson({ messages, systemPrompt, temperature = 0.1 }) {
            const response = await requestGemini({
                apiKey,
                body: {
                    contents: messages.map(message => ({
                        parts: [{ text: message.content }],
                        role: toGeminiRole(message.role)
                    })),
                    generationConfig: {
                        responseMimeType: 'application/json',
                        temperature
                    },
                    systemInstruction: {
                        parts: [{ text: systemPrompt }]
                    }
                },
                model
            });

            const text = extractTextFromCandidate(response) || '{}';
            return JSON.parse(text);
        },
        providerName: 'gemini'
    };
}

module.exports = {
    createGeminiService
};
