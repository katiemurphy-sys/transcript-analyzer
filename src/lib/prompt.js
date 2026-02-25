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
	const system = `You are an expert conversation analyst. You analyze chatbot conversation transcripts and produce structured, balanced, actionable insights. Surface both strengths and areas for improvement with equal rigor. Be precise, not verbose. Every insight must be grounded in the data provided. Do not invent quotes or attribute statements incorrectly.`;

	const userMessage = `Analyze this dataset of AI chatbot conversation transcripts. I've already computed quantitative stats — your job is to provide qualitative analysis covering both what's working well and where there's room to improve.

## COMPUTED STATS (already calculated — do not recompute these)

\`\`\`json
${JSON.stringify(stats, null, 2)}
\`\`\`

## ALL CONVERSATION SUMMARIES (${summaries.length} total)

${summaries.map((s, i) => `${i + 1}. ${s}`).join('\n')}

## SAMPLE FULL TRANSCRIPTS (${samples.length} representative conversations)

\`\`\`json
${JSON.stringify(samples, null, 2)}
\`\`\`

## YOUR TASK

Using the stats above as ground truth for numbers, and the summaries + sample transcripts for qualitative analysis, produce the following sections in markdown:

### 1. Executive Summary
3-5 sentences synthesizing the most important takeaways — cover both strengths and areas for improvement.

### 2. What's Working Well
Bullet points highlighting positive patterns. Look for: features users engage with enthusiastically, conversations that end in email capture or meeting bookings, high-engagement sessions with many back-and-forth exchanges, smooth demo completions, use cases the chatbot handles confidently. Each bullet: **[Signal]** — description. Include supporting evidence from the data.

### 3. Recurring Topic Themes
Identify the top 5-8 themes that appear most frequently across conversations. Do not limit yourself to predefined categories — identify what users actually talk about. For each theme:
- **Theme name** — brief description of how this topic comes up
- Estimated frequency (how many conversations touch this theme)
- Whether it skews positive, negative, or neutral in tone

### 4. Constructive Feedback & Pain Points
Bullet points on friction, confusion, or unmet needs. Each: **[Topic]** — description. Importance: high/medium/low. Include context on who raised it and how often.

### 5. Key Decisions & Observations
A markdown table with columns: #, Finding, Evidence, Importance (High/Medium/Low)

### 6. Sentiment & Dynamics
2-4 sentences on overall tone, what drives positive vs. negative sentiment, and patterns in high-engagement conversations.

### 7. Key Quotes
Use blockquote format. Include speaker context. Pick 6-10 of the most revealing quotes — aim for a mix of positive and critical voices. Use EXACT words from the transcripts — do not paraphrase.

### 8. Recommendations
3-5 specific, actionable recommendations. For each, indicate whether it's about amplifying what's working or addressing a gap.

IMPORTANT: Use the pre-computed stats for all numbers. Do not guess or estimate counts — reference the exact figures from the stats JSON.

After all 8 sections, output this machine-readable block so the UI can render a themes table. Use the exact format — no extra text before or after the block:

\`\`\`json-themes
[
  { "theme": "Theme Name", "conversations": 42 },
  { "theme": "Another Theme", "conversations": 17 }
]
\`\`\`

The "conversations" count should match what you wrote in section 3. Include all themes you identified.`;

	return { system, userMessage };
}
