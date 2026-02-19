<script>
	let { funnel } = $props();
</script>

<div class="cards">
	<div class="card">
		<div class="card-value">{funnel.totalSessions.toLocaleString()}</div>
		<div class="card-label">Total Sessions</div>
	</div>
	<div class="card">
		<div class="card-value">{funnel.engagementRate}%</div>
		<div class="card-label">User Engagement</div>
		<div class="card-detail">{funnel.sessionsWithUserEngagement.toLocaleString()} sessions</div>
	</div>
	<div class="card">
		<div class="card-value">{funnel.qualifiedRate}%</div>
		<div class="card-label">Qualified Leads</div>
		<div class="card-detail">{funnel.qualified.toLocaleString()} sessions</div>
	</div>
	<div class="card">
		<div class="card-value">{funnel.emailCaptureRate}%</div>
		<div class="card-label">Email Capture</div>
		<div class="card-detail">{funnel.emailCaptured.toLocaleString()} captured</div>
	</div>
	<div class="card">
		<div class="card-value">{funnel.demoRate}%</div>
		<div class="card-label">Demos Shown</div>
		<div class="card-detail">{funnel.demosShown.toLocaleString()} sessions</div>
	</div>
	<div class="card">
		<div class="card-value">{funnel.bounceRate}%</div>
		<div class="card-label">Bounce Rate</div>
		<div class="card-detail">{funnel.bounceNoUserMessage.toLocaleString()} bounced</div>
	</div>
</div>

<style>
	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
		gap: 16px;
		margin-bottom: 32px;
	}

	.card {
		background: white;
		border-radius: 10px;
		padding: 20px;
		box-shadow: 0 1px 3px rgba(0,0,0,0.08);
		text-align: center;
	}

	.card-value {
		font-size: 28px;
		font-weight: 700;
		color: #1e1e2e;
		font-family: 'SF Mono', 'Menlo', monospace;
	}

	.card-label {
		font-size: 13px;
		color: #666;
		margin-top: 4px;
		font-weight: 500;
	}

	.card-detail {
		font-size: 11px;
		color: #999;
		margin-top: 2px;
	}
</style>
