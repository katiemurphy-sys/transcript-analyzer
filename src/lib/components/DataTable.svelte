<script>
	let { headers, rows, maxRows = 0 } = $props();

	let expanded = $state(false);

	const displayRows = $derived(
		maxRows > 0 && !expanded ? rows.slice(0, maxRows) : rows
	);
	const hasMore = $derived(maxRows > 0 && rows.length > maxRows);
</script>

<div class="table-container">
	<table>
		<thead>
			<tr>
				{#each headers as header}
					<th>{header}</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each displayRows as row}
				<tr>
					{#each row as cell}
						<td>{cell}</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
	{#if hasMore}
		<button class="expand-btn" onclick={() => expanded = !expanded}>
			{expanded ? 'Show less' : `Show all ${rows.length} rows`}
		</button>
	{/if}
</div>

<style>
	.table-container {
		overflow-x: auto;
		margin-bottom: 24px;
	}

	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 13px;
	}

	th {
		text-align: left;
		padding: 8px 12px;
		background: #f7f7f8;
		border-bottom: 2px solid #e5e5e5;
		font-weight: 600;
		color: #444;
		white-space: nowrap;
	}

	td {
		padding: 6px 12px;
		border-bottom: 1px solid #eee;
		color: #333;
	}

	tr:hover td {
		background: #fafafa;
	}

	.expand-btn {
		display: block;
		margin: 8px auto 0;
		padding: 6px 16px;
		background: none;
		border: 1px solid #ddd;
		border-radius: 6px;
		color: #666;
		font-size: 12px;
		cursor: pointer;
	}

	.expand-btn:hover {
		background: #f5f5f5;
	}
</style>
