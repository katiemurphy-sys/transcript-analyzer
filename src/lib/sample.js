/**
 * Select a diverse sample of transcripts for Claude to analyze qualitatively.
 * Runs client-side to avoid sending the full dataset to the server.
 * Keeps total payload under ~150K tokens for Claude's context window.
 * @param {Array<Object>} records
 * @returns {{ summaries: Array<Object>, samples: Array<Object> }}
 */

import { MEETING_PATTERNS } from './constants.js';

export function prepareForClaude(records) {
	// Send all summaries but compact them into single strings to reduce token overhead
	const summaries = records
		.filter(r => (r.conversation_summary || '').trim())
		.map(r => {
			const parts = [r.conversation_summary.trim()];
			if (r.classification) parts.push(`[${r.classification}]`);
			if (r.lead_companyName) parts.push(`[${r.lead_companyName}]`);
			return parts.join(' ');
		});

	const selected = new Set();
	const samples = [];
	const MAX_SAMPLES = 30;
	const MAX_TRANSCRIPT_CHARS = 3000;

	function add(record) {
		const id = record.session_id || JSON.stringify(record).slice(0, 100);
		if (selected.has(id)) return;
		if (samples.length >= MAX_SAMPLES) return;
		selected.add(id);
		const transcript = (record.transcript || '').slice(0, MAX_TRANSCRIPT_CHARS);
		samples.push({
			classification: record.classification || '',
			summary: record.conversation_summary || '',
			transcript,
			company: record.lead_companyName || '',
		});
	}

	const byLength = [...records].sort((a, b) =>
		(b.transcript || '').length - (a.transcript || '').length
	);

	// 5 qualified leads with longest transcripts
	byLength.filter(r => r.classification === 'Qualified').slice(0, 5).forEach(add);

	// 3 high-engagement positive sessions: qualified + email captured
	records.filter(r =>
		r.classification === 'Qualified' && (r.lead_email || '').trim()
	).slice(0, 3).forEach(add);

	// 3 sessions with meeting mentioned (positive outcome signal)
	records.filter(r => {
		const t = (r.transcript || '').toLowerCase();
		return MEETING_PATTERNS.some(p => t.includes(p));
	}).slice(0, 3).forEach(add);

	// 4 "no outcome" sessions (longest)
	byLength.filter(r => r.classification === 'No outcome').slice(0, 4).forEach(add);

	// 3 with negative sentiment
	records.filter(r => {
		const s = (r.conversation_summary || '').toLowerCase();
		return /frustrat|disappoint|dissatisf|confus|annoy|unhappy/.test(s);
	}).slice(0, 3).forEach(add);

	// 3 mentioning competitors
	records.filter(r => {
		const t = (r.transcript || '').toLowerCase();
		return /knime|dataiku|informatica|talend/.test(t);
	}).slice(0, 3).forEach(add);

	// 3 about pricing
	records.filter(r => {
		const s = (r.conversation_summary || '').toLowerCase();
		return s.includes('pric') || s.includes('cost');
	}).slice(0, 3).forEach(add);

	// 3 unqualified
	records.filter(r => r.classification === 'Unqualified').slice(0, 3).forEach(add);

	// Fill remaining up to MAX_SAMPLES with random picks
	const remaining = records.filter(r => {
		const id = r.session_id || JSON.stringify(r).slice(0, 100);
		return !selected.has(id);
	});
	const shuffled = remaining.sort(() => Math.random() - 0.5);
	for (const r of shuffled) {
		if (samples.length >= MAX_SAMPLES) break;
		add(r);
	}

	return { summaries, samples };
}
