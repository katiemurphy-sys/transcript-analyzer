<script>
	import { marked } from 'marked';

	let { content } = $props();

	const html = $derived(marked(content || '', { breaks: true }));
</script>

<div class="insight-content">
	{@html html}
</div>

<style>
	.insight-content {
		font-size: 14px;
		line-height: 1.7;
		color: #333;
	}

	.insight-content :global(h1),
	.insight-content :global(h2),
	.insight-content :global(h3) {
		margin-top: 24px;
		margin-bottom: 12px;
		color: #1e1e2e;
	}

	.insight-content :global(h3) {
		font-size: 16px;
	}

	.insight-content :global(table) {
		width: 100%;
		border-collapse: collapse;
		margin: 16px 0;
		font-size: 13px;
	}

	.insight-content :global(th) {
		text-align: left;
		padding: 8px 12px;
		background: #f7f7f8;
		border-bottom: 2px solid #e5e5e5;
		font-weight: 600;
	}

	.insight-content :global(td) {
		padding: 6px 12px;
		border-bottom: 1px solid #eee;
	}

	.insight-content :global(blockquote) {
		border-left: 3px solid #4f46e5;
		margin: 16px 0;
		padding: 8px 16px;
		background: #f8f7ff;
		border-radius: 0 8px 8px 0;
	}

	.insight-content :global(blockquote p) {
		margin: 4px 0;
	}

	.insight-content :global(ul),
	.insight-content :global(ol) {
		padding-left: 24px;
		margin: 12px 0;
	}

	.insight-content :global(li) {
		margin-bottom: 8px;
	}

	.insight-content :global(strong) {
		color: #1e1e2e;
	}

	.insight-content :global(code) {
		background: #f1f1f3;
		padding: 2px 6px;
		border-radius: 4px;
		font-size: 12px;
	}
</style>
