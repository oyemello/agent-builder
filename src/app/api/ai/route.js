import { NextResponse } from 'next/server';
import OpenAI from 'openai';

// Initialize OpenAI client
// Ensure you have OPENAI_API_KEY in your .env.local file
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || 'mock-key',
});

export async function POST(req) {
    try {
        const { prompt, systemPrompt } = await req.json();

        if (!process.env.OPENAI_API_KEY) {
            // Return mock response if no key is present (for demo purposes)
            return NextResponse.json({
                result: `[MOCK AI RESPONSE]\n\nProcessing input: "${prompt}"\n\nWith system prompt: "${systemPrompt?.slice(0, 50)}..."\n\n(Set OPENAI_API_KEY to get real responses)`
            });
        }

        const completion = await openai.chat.completions.create({
            messages: [
                { role: 'system', content: systemPrompt || 'You are a helpful assistant.' },
                { role: 'user', content: prompt },
            ],
            model: 'gpt-3.5-turbo',
        });

        return NextResponse.json({ result: completion.choices[0].message.content });
    } catch (error) {
        console.error('OpenAI API Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
