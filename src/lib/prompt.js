/**
 * Builds the Claude API prompt for qualitative analysis.
 * Sends computed stats + conversation summaries + sample transcripts.
 */

/**
 * Select a diverse sample of transcripts for Claude to analyze qualitatively.
 * @param {Array<Object>} records
 * @returns {Array<Object>} sampled records (up to ~50)
 */
function sampleTranscripts(records) {
	const selected = new Set();
	const result = [];

	function add(record) {
		if (selected.has(record.session_id || record)) return;
		selected.add(record.session_id || record);
		result.push({
			classification: record.classification || '',
			summary: record.conversation_summary || '',
			transcript: record.transcript || '',
			company: record.lead_companyName || '',
		});
	}

	// Sort by transcript length descending for "longest" picks
	const byLength = [...records].sort((a, b) =>
		(b.transcript || '').length - (a.transcript || '').length
	);

	// 10 qualified leads with longest transcripts
	const qualified = byLength.filter(r => r.classification === 'Qualified');
	qualified.slice(0, 10).forEach(add);

	// 10 "no outcome" sessions (longest)
	const noOutcome = byLength.filter(r => r.classification === 'No outcome');
	noOutcome.slice(0, 10).forEach(add);

	// 5 with negative sentiment
	const negative = records.filter(r => {
		const s = (r.conversation_summary || '').toLowerCase();
		return /frustrat|disappoint|dissatisf|confus|annoy|unhappy/.test(s);
	});
	negative.slice(0, 5).forEach(add);

	// 5 mentioning competitors
	const withCompetitors = records.filter(r => {
		const t = (r.transcript || '').toLowerCase();
		return /knime|dataiku|informatica|talend/.test(t);
	});
	withCompetitors.slice(0, 5).forEach(add);

	// 5 about pricing
	const pricing = records.filter(r => {
		const s = (r.conversation_summary || '').toLowerCase();
		return s.includes('pric') || s.includes('cost');
	});
	pricing.slice(0, 5).forEach(add);

	// 5 unqualified
	const unqualified = records.filter(r => r.classification === 'Unqualified');
	unqualified.slice(0, 5).forEach(add);

	// Fill remaining up to 50 with random picks
	const remaining = records.filter(r => !selected.has(r.session_id || r));
	const shuffled = remaining.sort(() => Math.random() - 0.5);
	for (const r of shuffled) {
		if (result.length >= 50) break;
		add(r);
	}

	return result;
}

/**
 * Build the messages array for the Claude API call.
 * @param {Object} stats - output from computeStats()
 * @param {Array<Object>} records - full dataset
 * @returns {{ system: string, userMessage: string }}
 */
export function buildPrompt(stats, records) {
	const summaries = records
		.filter(r => (r.conversation_summary || '').trim())
		.map(r => ({
			classification: r.classification || '',
			summary: r.conversation_summary,
			company: r.lead_companyName || '',
		}));

	const samples = sampleTranscripts(records);

	const system = `You are an expert conversation analyst. You analyze chatbot conversation transcripts and produce structured, actionable insights. Be precise, not verbose. Every insight must be grounded in the data provided. Do not invent quotes or attribute statements incorrectly.`;

	const userMessage = `Analyze this dataset of AI chatbot conversation transcripts. I've already computed quantitative stats — your job is to provide qualitative analysis: pain points, sentiment, key quotes, ideas, and a synthesis.

## COMPUTED STATS (already calculated — do not recompute these)

\`\`\`json
${JSON.stringify(stats, null, 2)}
\`\`\`

## ALL CONVERSATION SUMMARIES (${summaries.length} total)

\`\`\`json
${JSON.stringify(summaries, null, 2)}
\`\`\`

## SAMPLE FULL TRANSCRIPTS (${samples.length} representative conversations)

\`\`\`json
${JSON.stringify(samples, null, 2)}
\`\`\`

## YOUR TASK

Using the stats above as ground truth for numbers, and the summaries + sample transcripts for qualitative analysis, produce the following sections in markdown:

### 1. Executive Summary
3-5 sentences synthesizing the most important takeaways.

### 2. Key Decisions & Observations
A markdown table with columns: #, Finding, Evidence, Importance (High/Medium/Low)

### 3. Pain Points & Frustrations
Bullet points. Each: **[Topic]** — description. Importance: high/medium/low. Include who raised it and context where possible.

### 4. Ideas & Opportunities
Bullet points. Each: **[Idea]** — description. Importance: high/medium/low.

### 5. Sentiment & Dynamics
2-4 sentences on overall tone, alignment, tension points.

### 6. Key Quotes
Use blockquote format. Include speaker context. Pick 5-8 of the most revealing quotes from the sample transcripts. Use EXACT words from the transcripts — do not paraphrase.

### 7. Recommendations
3-5 specific, actionable recommendations based on the data.

IMPORTANT: Use the pre-computed stats for all numbers. Do not guess or estimate counts — reference the exact figures from the stats JSON.`;

	return { system, userMessage };
}
