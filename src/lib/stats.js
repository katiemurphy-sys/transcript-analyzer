/**
 * Computes quantitative stats from an array of conversation transcript records.
 */

import { MEETING_PATTERNS, COMPETITOR_KEYWORDS, PAIN_KEYWORDS, CONTINUE_WORDS } from './constants.js';

/**
 * @param {Array<Object>} records
 * @returns {Object} computed stats
 */
export function computeStats(records) {
	const total = records.length;

	// Funnel metrics
	let withUserMsg = 0;
	let qualified = 0;
	let noOutcome = 0;
	let unqualified = 0;
	let other = 0;
	let unclassified = 0;
	let emailCaptured = 0;
	let nameCaptured = 0;
	let bounceNoUser = 0;
	let demosShown = 0;
	let meetingMentioned = 0;

	// Accumulators
	const classificationCounts = {};
	const dayCounts = {};
	const companyCounts = {};
	const competitorCounts = {};
	const painCounts = {};
	const msgCountDist = {};

	// Demo accumulators
	let totalDemoSteps = 0;
	let totalContinuePrompts = 0;
	let totalDemoUserMsgs = 0;
	let demoSessionCount = 0;

	// Non-English & internal
	let nonEnglishSessions = 0;
	let internalSessions = 0;

	for (const comp of COMPETITOR_KEYWORDS) {
		competitorCounts[comp] = 0;
	}
	for (const kw of PAIN_KEYWORDS) {
		painCounts[kw] = 0;
	}

	for (const record of records) {
		const transcript = (record.transcript || '').toLowerCase();
		const summary = (record.conversation_summary || '').toLowerCase();
		const classification = (record.classification || '').trim();

		// Classification
		classificationCounts[classification || '(none)'] = (classificationCounts[classification || '(none)'] || 0) + 1;

		if (classification === 'Qualified') qualified++;
		else if (classification === 'No outcome') noOutcome++;
		else if (classification === 'Unqualified') unqualified++;
		else if (classification === 'Other') other++;
		else unclassified++;

		// User engagement
		const hasUser = transcript.includes('user:');
		if (hasUser) withUserMsg++;
		else bounceNoUser++;

		// Email & name
		if ((record.lead_email || '').trim()) emailCaptured++;
		if ((record.lead_firstName || '').trim()) nameCaptured++;

		// Daily volume
		if (record.created_at) {
			const day = record.created_at.slice(0, 10);
			dayCounts[day] = (dayCounts[day] || 0) + 1;
		}

		// Companies
		const company = (record.lead_companyName || '').trim();
		if (company) {
			companyCounts[company] = (companyCounts[company] || 0) + 1;
		}

		// Competitors (from transcript only)
		for (const comp of COMPETITOR_KEYWORDS) {
			if (transcript.includes(comp)) {
				competitorCounts[comp]++;
			}
		}

		// Pain keywords (from transcript)
		for (const kw of PAIN_KEYWORDS) {
			if (transcript.includes(kw)) {
				painCounts[kw]++;
			}
		}

		// Meetings (expanded detection)
		if (MEETING_PATTERNS.some(p => transcript.includes(p))) {
			meetingMentioned++;
		}

		// User message count
		const userMsgCount = (transcript.match(/user:/gi) || []).length;
		msgCountDist[userMsgCount] = (msgCountDist[userMsgCount] || 0) + 1;

		// Demo analysis
		const hasDemoSegments = transcript.includes('demo_segment');
		if (hasDemoSegments) {
			demosShown++;
			demoSessionCount++;
			const demoSteps = (transcript.match(/demo_segment_\d+/g) || []).length;
			totalDemoSteps += demoSteps;

			const segments = transcript.split(/(user:|ai:)/i);
			let sessionContinue = 0;
			let sessionUserMsgs = 0;
			for (let i = 0; i < segments.length; i++) {
				if (segments[i].toLowerCase() === 'user:' && i + 1 < segments.length) {
					const msg = segments[i + 1].replace(/\[.*?\]/g, '').replace(/[^\w\s]/g, '').trim().toLowerCase();
					sessionUserMsgs++;
					const words = msg.split(/\s+/);
					if (words.length <= 5 && CONTINUE_WORDS.has(msg)) {
						sessionContinue++;
					}
				}
			}
			totalContinuePrompts += sessionContinue;
			totalDemoUserMsgs += sessionUserMsgs;
		}

		// Non-English
		if (summary.includes('spanish') || summary.includes('german') || summary.includes('french') ||
			summary.includes('japanese') || summary.includes('korean') || summary.includes('arabic') ||
			summary.includes('portuguese') || summary.includes('only respond in english')) {
			nonEnglishSessions++;
		}

		// Internal
		if ((record.lead_companyName || '').toLowerCase() === 'alteryx' ||
			summary.includes('alteryx employee') || summary.includes('internal')) {
			internalSessions++;
		}
	}

	// Sort helpers
	const sortedEntries = (obj) =>
		Object.entries(obj)
			.map(([key, count]) => ({ name: key, count }))
			.sort((a, b) => b.count - a.count);

	const sortedDateEntries = (obj) =>
		Object.entries(obj)
			.map(([date, count]) => ({ date, count }))
			.sort((a, b) => a.date.localeCompare(b.date));

	// Date range
	const dates = records.map(r => r.created_at).filter(Boolean).sort();

	return {
		funnel: {
			totalSessions: total,
			sessionsWithUserEngagement: withUserMsg,
			engagementRate: total > 0 ? (withUserMsg / total * 100).toFixed(1) : '0',
			demosShown,
			demoRate: total > 0 ? (demosShown / total * 100).toFixed(1) : '0',
			qualified,
			qualifiedRate: total > 0 ? (qualified / total * 100).toFixed(1) : '0',
			emailCaptured,
			emailCaptureRate: total > 0 ? (emailCaptured / total * 100).toFixed(1) : '0',
			nameCaptured,
			meetingMentioned,
			noOutcome,
			unqualified,
			other,
			unclassified,
			bounceNoUserMessage: bounceNoUser,
			bounceRate: total > 0 ? (bounceNoUser / total * 100).toFixed(1) : '0',
		},
		competitors: sortedEntries(competitorCounts).filter(c => c.count > 0),
		classifications: sortedEntries(classificationCounts),
		dailyVolume: sortedDateEntries(dayCounts),
		messageDistribution: Object.entries(msgCountDist)
			.map(([msgs, sessions]) => ({ messages: parseInt(msgs), sessions }))
			.sort((a, b) => a.messages - b.messages),
		companies: sortedEntries(companyCounts).slice(0, 20),
		dateRange: {
			earliest: dates[0] || null,
			latest: dates[dates.length - 1] || null,
		},
		demoStats: {
			sessionsWithDemo: demoSessionCount,
			avgDemoSteps: demoSessionCount > 0 ? (totalDemoSteps / demoSessionCount).toFixed(1) : '0',
			avgContinuePrompts: demoSessionCount > 0 ? (totalContinuePrompts / demoSessionCount).toFixed(1) : '0',
			pctContinueMessages: totalDemoUserMsgs > 0 ? (totalContinuePrompts / totalDemoUserMsgs * 100).toFixed(1) : '0',
		},
		painKeywords: sortedEntries(painCounts).filter(p => p.count > 0),
		nonEnglishSessions,
		internalSessions,
	};
}
