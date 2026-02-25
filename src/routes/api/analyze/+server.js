import { json } from '@sveltejs/kit';
import { ANTHROPIC_API_KEY } from '$env/static/private';
import Anthropic from '@anthropic-ai/sdk';
import { buildPrompt } from '$lib/prompt.js';

const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

/** @type {import('./$types').RequestHandler} */
export async function POST({ request }) {
	let body;
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body' }, { status: 400 });
	}

	const { stats, summaries, samples } = body;

	if (!stats || !summaries || !samples) {
		return json({ error: 'Missing required fields: stats, summaries, samples' }, { status: 400 });
	}

	// Build prompt and call Claude
	const { system, userMessage } = buildPrompt(stats, summaries, samples);

	try {
		const response = await client.messages.create({
			model: 'claude-sonnet-4-5-20250929',
			max_tokens: 8192,
			temperature: 0,
			system,
			messages: [{ role: 'user', content: userMessage }],
		});

		const fullText = response.content
			.filter(block => block.type === 'text')
			.map(block => block.text)
			.join('\n\n');

		// Extract structured themes JSON block
		const themesMatch = fullText.match(/```json-themes\n([\s\S]*?)\n```/);
		let themes = [];
		if (themesMatch) {
			try {
				themes = JSON.parse(themesMatch[1]);
			} catch {
				// Leave themes empty if parsing fails
			}
		}

		// Remove the themes block from the markdown insights
		const insights = fullText.replace(/```json-themes[\s\S]*?```/, '').trim();

		return json({ insights, themes });
	} catch (err) {
		console.error('Claude API error:', err);
		const message = err?.message || 'Unknown error calling Claude API';
		return json({ error: `Claude API error: ${message}` }, { status: 502 });
	}
}
