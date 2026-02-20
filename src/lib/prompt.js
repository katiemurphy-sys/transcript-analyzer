/**
 * Builds the Claude API prompt for qualitative analysis.
 * Receives pre-computed stats, summaries, and sampled transcripts.
 */

/**
 * Build the messages for the Claude API call.
 * @param {Object} stats - output from computeStats()
 * @param {Array<Object>} summaries - conversation summaries
 * @param {Array<Object>} samples - sampled full transcripts
 * @returns {{ system: string, userMessage: string }}
 */
export function buildPrompt(stats, summaries, samples) {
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
