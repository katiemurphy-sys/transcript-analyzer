<script>
	import FileUpload from '$lib/components/FileUpload.svelte';
	import MetricsCards from '$lib/components/MetricsCards.svelte';
	import DataTable from '$lib/components/DataTable.svelte';
	import InsightSection from '$lib/components/InsightSection.svelte';
	import { computeStats } from '$lib/stats.js';
	import { prepareForClaude } from '$lib/sample.js';

	let state = $state('upload'); // 'upload' | 'analyzing' | 'results' | 'error'
	let progress = $state('');
	let errorMessage = $state('');
	let fileName = $state('');
	let stats = $state(null);
	let insights = $state('');
	let themes = $state([]);
	let elapsed = $state(0);
	let timer = null;

	function startTimer() {
		elapsed = 0;
		timer = setInterval(() => elapsed++, 1000);
	}

	function stopTimer() {
		if (timer) { clearInterval(timer); timer = null; }
	}

	async function handleData(records, name) {
		fileName = name;
		state = 'analyzing';
		startTimer();

		try {
			// Step 1: Compute stats client-side
			progress = `Computing stats on ${records.length.toLocaleString()} records...`;
			await new Promise(r => setTimeout(r, 0)); // let UI update
			const computed = computeStats(records);
			stats = computed;

			// Step 2: Sample transcripts client-side (keeps payload small)
			progress = 'Preparing data for AI analysis...';
			await new Promise(r => setTimeout(r, 0));
			const { summaries, samples } = prepareForClaude(records);

			// Step 3: Send only stats + summaries + samples to server for Claude call
			progress = 'Analyzing with Claude...';
			const response = await fetch('/api/analyze', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ stats: computed, summaries, samples }),
			});

			if (!response.ok) {
				const err = await response.json().catch(() => ({ error: 'Unknown error' }));
				throw new Error(err.error || `Server error: ${response.status}`);
			}

			const result = await response.json();
			stopTimer();

			insights = result.insights;
			themes = result.themes || [];
			state = 'results';
		} catch (err) {
			stopTimer();
			errorMessage = err.message;
			state = 'error';
		}
	}

	function reset() {
		state = 'upload';
		stats = null;
		insights = '';
		themes = [];
		errorMessage = '';
		fileName = '';
		elapsed = 0;
	}
</script>

<div class="app">
	<header>
		<h1>Transcript Analyzer</h1>
		<p class="subtitle">Upload conversation transcripts for AI-powered analysis</p>
	</header>

	{#if state === 'upload'}
		<div class="upload-container">
			<FileUpload onData={handleData} />
		</div>

	{:else if state === 'analyzing'}
		<div class="loading">
			<div class="spinner"></div>
			<p class="loading-text">{progress}</p>
			<p class="loading-elapsed">{elapsed}s elapsed</p>
		</div>

	{:else if state === 'error'}
		<div class="error-container">
			<div class="error-icon">!</div>
			<h2>Analysis Failed</h2>
			<p class="error-message">{errorMessage}</p>
			<button class="btn" onclick={reset}>Try Again</button>
		</div>

	{:else if state === 'results'}
		<div class="results">
			<div class="results-header">
				<div>
					<span class="results-file">{fileName}</span>
					<span class="results-meta">
						{stats.funnel.totalSessions.toLocaleString()} sessions
						{#if stats.dateRange.earliest}
							&middot; {stats.dateRange.earliest.slice(0,10)} to {stats.dateRange.latest.slice(0,10)}
						{/if}
						&middot; analyzed in {elapsed}s
					</span>
				</div>
				<button class="btn btn-outline" onclick={reset}>New Analysis</button>
			</div>

			<!-- Funnel Metrics -->
			<section>
				<h2>Funnel Metrics</h2>
				<MetricsCards funnel={stats.funnel} />
			</section>

			<!-- Engagement Metrics -->
			<section>
				<h2>Engagement Metrics</h2>
				<div class="engagement-cards">
					<div class="engagement-card">
						<span class="engagement-value">{stats.funnel.emailCaptured.toLocaleString()}</span>
						<span class="engagement-label">Emails Shared</span>
						<span class="engagement-rate">{stats.funnel.emailCaptureRate}% of sessions</span>
					</div>
					<div class="engagement-card">
						<span class="engagement-value">{stats.funnel.meetingMentioned.toLocaleString()}</span>
						<span class="engagement-label">Meetings Booked</span>
						<span class="engagement-rate">{stats.funnel.totalSessions > 0 ? (stats.funnel.meetingMentioned / stats.funnel.totalSessions * 100).toFixed(1) : '0'}% of sessions</span>
					</div>
					<div class="engagement-card">
						<span class="engagement-value">{stats.funnel.demosShown.toLocaleString()}</span>
						<span class="engagement-label">Demos Shown</span>
						<span class="engagement-rate">{stats.funnel.demoRate}% of sessions</span>
					</div>
				</div>
			</section>

			<!-- Claude Insights -->
			<section class="insights-section">
				<h2>AI Analysis</h2>
				<InsightSection content={insights} />
			</section>

			<!-- Recurring Topic Themes -->
			{#if themes.length > 0}
				<section>
					<h2>Recurring Topic Themes</h2>
					<DataTable
						headers={['Theme', 'Conversations']}
						rows={themes.map(t => [t.theme, t.conversations])}
					/>
				</section>
			{/if}

			<!-- Competitors -->
			{#if stats.competitors.length > 0}
				<section>
					<h2>Competitor & Tool Mentions</h2>
					<DataTable
						headers={['Tool', 'Sessions']}
						rows={stats.competitors.map(c => [c.name, c.count])}
					/>
				</section>
			{/if}

			<!-- Classifications -->
			<section>
				<h2>Classification Breakdown</h2>
				<DataTable
					headers={['Classification', 'Count']}
					rows={stats.classifications.map(c => [c.name, c.count])}
				/>
			</section>

			<!-- Daily Volume -->
			{#if stats.dailyVolume.length > 0}
				<section>
					<h2>Daily Volume</h2>
					<DataTable
						headers={['Date', 'Sessions']}
						rows={stats.dailyVolume.map(d => [d.date, d.count])}
					/>
				</section>
			{/if}

			<!-- Demo Stats -->
			{#if stats.demoStats.sessionsWithDemo > 0}
				<section>
					<h2>Demo Analysis</h2>
					<div class="demo-stats">
						<div class="demo-stat">
							<span class="demo-value">{stats.demoStats.sessionsWithDemo}</span>
							<span class="demo-label">Sessions with demo</span>
						</div>
						<div class="demo-stat">
							<span class="demo-value">{stats.demoStats.avgDemoSteps}</span>
							<span class="demo-label">Avg demo steps</span>
						</div>
						<div class="demo-stat">
							<span class="demo-value">{stats.demoStats.avgContinuePrompts}</span>
							<span class="demo-label">Avg "continue" prompts per session</span>
						</div>
						<div class="demo-stat">
							<span class="demo-value">{stats.demoStats.pctContinueMessages}%</span>
							<span class="demo-label">User messages that are just "yes/continue"</span>
						</div>
					</div>
				</section>
			{/if}

			<!-- Pain Keywords -->
			{#if stats.painKeywords.length > 0}
				<section>
					<h2>Pain Point Keywords</h2>
					<DataTable
						headers={['Keyword', 'Sessions']}
						rows={stats.painKeywords.map(p => [p.name, p.count])}
						maxRows={10}
					/>
				</section>
			{/if}

			<!-- Companies -->
			{#if stats.companies.length > 0}
				<section>
					<h2>Top Companies</h2>
					<DataTable
						headers={['Company', 'Sessions']}
						rows={stats.companies.map(c => [c.name, c.count])}
						maxRows={10}
					/>
				</section>
			{/if}

			<!-- Message Distribution -->
			{#if stats.messageDistribution.length > 0}
				<section>
					<h2>User Message Count Distribution</h2>
					<DataTable
						headers={['Messages', 'Sessions']}
						rows={stats.messageDistribution.map(m => [m.messages, m.sessions])}
						maxRows={15}
					/>
				</section>
			{/if}

			<!-- Misc stats -->
			<section>
				<h2>Other Stats</h2>
				<DataTable
					headers={['Metric', 'Value']}
					rows={[
						['Non-English sessions', stats.nonEnglishSessions],
						['Internal employee sessions', stats.internalSessions],
						['Names captured', stats.funnel.nameCaptured],
						]}
				/>
			</section>
		</div>
	{/if}
</div>

<style>
	:global(body) {
		margin: 0;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		background: #f3f4f6;
		color: #333;
	}

	.app {
		max-width: 960px;
		margin: 0 auto;
		padding: 32px 24px;
	}

	header {
		text-align: center;
		margin-bottom: 40px;
	}

	header h1 {
		font-size: 28px;
		font-weight: 700;
		color: #1e1e2e;
		margin: 0 0 4px;
	}

	.subtitle {
		color: #666;
		font-size: 15px;
		margin: 0;
	}

	.upload-container {
		max-width: 500px;
		margin: 0 auto;
	}

	/* Loading */
	.loading {
		text-align: center;
		padding: 80px 0;
	}

	.spinner {
		width: 40px;
		height: 40px;
		border: 3px solid #e5e5e5;
		border-top-color: #4f46e5;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
		margin: 0 auto 20px;
	}

	@keyframes spin {
		to { transform: rotate(360deg); }
	}

	.loading-text {
		font-size: 16px;
		color: #444;
		margin: 0 0 4px;
	}

	.loading-elapsed {
		font-size: 13px;
		color: #999;
		font-family: 'SF Mono', 'Menlo', monospace;
	}

	/* Error */
	.error-container {
		text-align: center;
		padding: 60px 0;
	}

	.error-icon {
		width: 48px;
		height: 48px;
		border-radius: 50%;
		background: #fef2f2;
		color: #dc2626;
		font-size: 24px;
		font-weight: 700;
		line-height: 48px;
		margin: 0 auto 16px;
	}

	.error-container h2 {
		margin: 0 0 8px;
		color: #1e1e2e;
	}

	.error-message {
		color: #dc2626;
		font-size: 14px;
		margin: 0 0 24px;
		max-width: 500px;
		margin-left: auto;
		margin-right: auto;
	}

	/* Buttons */
	.btn {
		padding: 10px 20px;
		border: none;
		border-radius: 8px;
		font-size: 14px;
		font-weight: 500;
		cursor: pointer;
		background: #4f46e5;
		color: white;
	}

	.btn:hover {
		background: #4338ca;
	}

	.btn-outline {
		background: white;
		color: #444;
		border: 1px solid #ddd;
	}

	.btn-outline:hover {
		background: #f5f5f5;
	}

	/* Results */
	.results-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 24px;
		flex-wrap: wrap;
		gap: 12px;
	}

	.results-file {
		font-weight: 600;
		font-size: 16px;
		color: #1e1e2e;
	}

	.results-meta {
		font-size: 13px;
		color: #888;
		margin-left: 8px;
	}

	section {
		margin-bottom: 36px;
	}

	section h2 {
		font-size: 18px;
		font-weight: 600;
		color: #1e1e2e;
		margin: 0 0 16px;
		padding-bottom: 8px;
		border-bottom: 1px solid #e5e5e5;
	}

	.insights-section {
		background: white;
		border-radius: 10px;
		padding: 24px;
		box-shadow: 0 1px 3px rgba(0,0,0,0.08);
	}

	.demo-stats {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
		gap: 16px;
	}

	.demo-stat {
		background: white;
		border-radius: 10px;
		padding: 16px;
		box-shadow: 0 1px 3px rgba(0,0,0,0.08);
		text-align: center;
	}

	.demo-value {
		display: block;
		font-size: 24px;
		font-weight: 700;
		color: #1e1e2e;
		font-family: 'SF Mono', 'Menlo', monospace;
	}

	.demo-label {
		display: block;
		font-size: 12px;
		color: #666;
		margin-top: 4px;
	}

	.engagement-cards {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
		gap: 16px;
	}

	.engagement-card {
		background: white;
		border-radius: 10px;
		padding: 20px;
		box-shadow: 0 1px 3px rgba(0,0,0,0.08);
		text-align: center;
		border-top: 3px solid #4f46e5;
	}

	.engagement-value {
		display: block;
		font-size: 32px;
		font-weight: 700;
		color: #1e1e2e;
		font-family: 'SF Mono', 'Menlo', monospace;
	}

	.engagement-label {
		display: block;
		font-size: 14px;
		font-weight: 600;
		color: #444;
		margin-top: 6px;
	}

	.engagement-rate {
		display: block;
		font-size: 12px;
		color: #888;
		margin-top: 2px;
	}
</style>
