const https = require('https');
const { CATEGORIES } = require('../categories');

// Soft dependency: we looked for a bundleable public transaction dataset to
// supplement the synthetic expense-categorization data. The one candidate
// with a usable plain-CSV file (ahsan084/Banking-Dataset, MIT licensed) only
// records "Transaction Type" as Withdrawal/Deposit/Transfer — there's no
// merchant/description field and no mapping onto spending categories like
// Groceries/Transport/Housing. categoryMap is left empty to make that
// mismatch explicit rather than fabricate a mapping; validation below will
// correctly reject it and training falls back to synthetic data only. If a
// better-fitting dataset is found later, add it here with a real
// categoryMap and it'll be picked up automatically.
const CANDIDATE_DATASETS = [
  {
    name: 'ahsan084/Banking-Dataset',
    url: 'https://raw.githubusercontent.com/ahsan084/Banking-Dataset/main/Comprehensive_Banking_Database.csv',
    descriptionColumn: 'Transaction Type',
    amountColumn: 'Transaction Amount',
    categoryColumn: 'Transaction Type',
    categoryMap: {},
  },
];

function fetchText(url, { timeoutMs = 8000 } = {}) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`Request to ${url} failed with status ${res.statusCode}`));
        return;
      }
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => resolve(data));
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => req.destroy(new Error('Request timed out')));
  });
}

function parseCsv(text) {
  const lines = text.split('\n').filter(Boolean);
  if (!lines.length) return { header: [], rows: [] };
  const header = lines[0].split(',').map((h) => h.trim());
  const rows = lines.slice(1).map((line) => {
    const cells = line.split(',');
    const row = {};
    header.forEach((h, idx) => {
      row[h] = cells[idx];
    });
    return row;
  });
  return { header, rows };
}

// Attempts to load a bundleable public transaction-categorization dataset
// and map it onto our 6 expense categories. Any failure (network, missing
// columns, unmappable categories) is logged and yields an empty array, so
// the categorizer training script continues with synthetic data only.
async function loadPublicExpenseDataset() {
  for (const candidate of CANDIDATE_DATASETS) {
    try {
      const text = await fetchText(candidate.url);
      const { header, rows } = parseCsv(text);

      if (!header.includes(candidate.descriptionColumn) || !header.includes(candidate.amountColumn)) {
        console.warn(`[datasetLoader] ${candidate.name}: expected columns not found, skipping.`);
        continue;
      }

      const mapped = rows
        .map((row) => {
          const category = candidate.categoryMap[row[candidate.categoryColumn]];
          const amount = Number(row[candidate.amountColumn]);
          if (!category || !Number.isFinite(amount)) return null;
          return {
            description: row[candidate.descriptionColumn],
            amount,
            category,
            date: new Date().toISOString(),
          };
        })
        .filter(Boolean);

      const distinctCategories = new Set(mapped.map((r) => r.category));
      if (mapped.length < 50 || distinctCategories.size < 3) {
        console.warn(
          `[datasetLoader] ${candidate.name}: no usable mapping onto ${CATEGORIES.join('/')} ` +
            `(only ${distinctCategories.size} categories mapped) — falling back to synthetic data only.`,
        );
        continue;
      }

      console.log(`[datasetLoader] Loaded ${mapped.length} rows from ${candidate.name}.`);
      return mapped;
    } catch (err) {
      console.warn(`[datasetLoader] Failed to load ${candidate.name}: ${err.message}`);
    }
  }
  return [];
}

module.exports = { loadPublicExpenseDataset, CANDIDATE_DATASETS };
