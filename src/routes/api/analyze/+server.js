import { json } from '@sveltejs/kit';
import { ANTHROPIC_API_KEY } from '$env/static/private';
import Anthropic from '@anthropic-ai/sdk';
import { computeStats } from '$lib/stats.js';
import { buildPrompt } from '$lib/prompt.js';

const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

/** @type {import('./$types').RequestHandler} */
export async function POST({ request }) {
	let records;
	try {
		records = await request.json();
	} catch {
		return json({ error: 'Invalid JSON body' }, { status: 400 });
	}

	if (!Array.isArray(records) || records.length === 0) {
		return json({ error: 'Expected a non-empty array of records' }, { status: 400 });
	}

	// Validate that records have a transcript field
	const withTranscript = records.filter(r => r.transcript && typeof r.transcript === 'string');
	if (withTranscript.length === 0) {
		return json({ error: 'No records found with a "transcript" field' }, { status: 400 });
	}

	// Compute quantitative stats
	const stats = computeStats(withTranscript);

	// Build prompt and call Claude
	const { system, userMessage } = buildPrompt(stats, withTranscript);

	try {
		const response = await client.messages.create({
			model: 'claude-sonnet-4-5-20250929',
			max_tokens: 8192,
			temperature: 0,
			system,
			messages: [{ role: 'user', content: userMessage }],
		});

		const insights = response.content
			.filter(block => block.type === 'text')
			.map(block => block.text)
			.join('\n\n');

		return json({ stats, insights });
	} catch (err) {
		console.error('Claude API error:', err);
		const message = err?.message || 'Unknown error calling Claude API';
		return json({ error: `Claude API error: ${message}` }, { status: 502 });
	}
}
