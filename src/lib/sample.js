/**
 * Select a diverse sample of transcripts for Claude to analyze qualitatively.
 * Runs client-side to avoid sending the full dataset to the server.
 * @param {Array<Object>} records
 * @returns {{ summaries: Array<Object>, samples: Array<Object> }}
 */
export function prepareForClaude(records) {
	const summaries = records
		.filter(r => (r.conversation_summary || '').trim())
		.map(r => ({
			classification: r.classification || '',
			summary: r.conversation_summary,
			company: r.lead_companyName || '',
		}));

	const selected = new Set();
	const samples = [];

	function add(record) {
		const id = record.session_id || JSON.stringify(record).slice(0, 100);
		if (selected.has(id)) return;
		selected.add(id);
		samples.push({
			classification: record.classification || '',
			summary: record.conversation_summary || '',
			transcript: record.transcript || '',
			company: record.lead_companyName || '',
		});
	}

	const byLength = [...records].sort((a, b) =>
		(b.transcript || '').length - (a.transcript || '').length
	);

	// 10 qualified leads with longest transcripts
	byLength.filter(r => r.classification === 'Qualified').slice(0, 10).forEach(add);

	// 10 "no outcome" sessions (longest)
	byLength.filter(r => r.classification === 'No outcome').slice(0, 10).forEach(add);

	// 5 with negative sentiment
	records.filter(r => {
		const s = (r.conversation_summary || '').toLowerCase();
		return /frustrat|disappoint|dissatisf|confus|annoy|unhappy/.test(s);
	}).slice(0, 5).forEach(add);

	// 5 mentioning competitors
	records.filter(r => {
		const t = (r.transcript || '').toLowerCase();
		return /knime|dataiku|informatica|talend/.test(t);
	}).slice(0, 5).forEach(add);

	// 5 about pricing
	records.filter(r => {
		const s = (r.conversation_summary || '').toLowerCase();
		return s.includes('pric') || s.includes('cost');
	}).slice(0, 5).forEach(add);

	// 5 unqualified
	records.filter(r => r.classification === 'Unqualified').slice(0, 5).forEach(add);

	// Fill remaining up to 50 with random picks
	const remaining = records.filter(r => {
		const id = r.session_id || JSON.stringify(r).slice(0, 100);
		return !selected.has(id);
	});
	const shuffled = remaining.sort(() => Math.random() - 0.5);
	for (const r of shuffled) {
		if (samples.length >= 50) break;
		add(r);
	}

	return { summaries, samples };
}
