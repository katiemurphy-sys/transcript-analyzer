<script>
	import Papa from 'papaparse';

	let { onData } = $props();

	let dragOver = $state(false);
	let error = $state('');
	let fileName = $state('');

	function handleFile(file) {
		error = '';
		fileName = file.name;
		const ext = file.name.split('.').pop().toLowerCase();

		if (ext === 'json') {
			const reader = new FileReader();
			reader.onload = (e) => {
				try {
					const data = JSON.parse(e.target.result);
					validate(data);
				} catch (err) {
					error = `Failed to parse JSON: ${err.message}`;
				}
			};
			reader.readAsText(file);
		} else if (ext === 'csv') {
			Papa.parse(file, {
				header: true,
				skipEmptyLines: true,
				complete(results) {
					if (results.errors.length > 0) {
						error = `CSV parse errors: ${results.errors.map(e => e.message).join(', ')}`;
						return;
					}
					validate(results.data);
				},
				error(err) {
					error = `Failed to parse CSV: ${err.message}`;
				}
			});
		} else {
			error = 'Please upload a .json or .csv file';
		}
	}

	function validate(data) {
		if (!Array.isArray(data)) {
			error = 'File must contain an array of records';
			return;
		}
		if (data.length === 0) {
			error = 'File contains no records';
			return;
		}
		const withTranscript = data.filter(r => r.transcript && typeof r.transcript === 'string');
		if (withTranscript.length === 0) {
			error = 'No records found with a "transcript" field. Expected each record to have a "transcript" string property.';
			return;
		}
		onData(data, fileName);
	}

	function onDrop(e) {
		e.preventDefault();
		dragOver = false;
		const file = e.dataTransfer?.files?.[0];
		if (file) handleFile(file);
	}

	function onInput(e) {
		const file = e.target.files?.[0];
		if (file) handleFile(file);
	}
</script>

<div
	class="upload-zone"
	class:drag-over={dragOver}
	ondragover={(e) => { e.preventDefault(); dragOver = true; }}
	ondragleave={() => dragOver = false}
	ondrop={onDrop}
	role="button"
	tabindex="0"
>
	<div class="upload-content">
		<div class="upload-icon">&#128196;</div>
		<p class="upload-title">Drop your file here</p>
		<p class="upload-subtitle">or click to browse</p>
		<p class="upload-formats">Accepts .json or .csv</p>
		<input
			type="file"
			accept=".json,.csv"
			oninput={onInput}
			class="file-input"
		/>
	</div>
</div>

{#if error}
	<div class="error">{error}</div>
{/if}

<style>
	.upload-zone {
		position: relative;
		border: 2px dashed #ccc;
		border-radius: 12px;
		padding: 48px 24px;
		text-align: center;
		cursor: pointer;
		transition: all 0.2s;
		background: #fafafa;
	}

	.upload-zone:hover,
	.upload-zone.drag-over {
		border-color: #4f46e5;
		background: #f0f0ff;
	}

	.upload-icon {
		font-size: 48px;
		margin-bottom: 12px;
	}

	.upload-title {
		font-size: 18px;
		font-weight: 600;
		margin: 0 0 4px;
		color: #333;
	}

	.upload-subtitle {
		font-size: 14px;
		color: #666;
		margin: 0 0 8px;
	}

	.upload-formats {
		font-size: 12px;
		color: #999;
		margin: 0;
	}

	.file-input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}

	.error {
		margin-top: 16px;
		padding: 12px 16px;
		background: #fef2f2;
		border: 1px solid #fecaca;
		border-radius: 8px;
		color: #dc2626;
		font-size: 14px;
	}
</style>
