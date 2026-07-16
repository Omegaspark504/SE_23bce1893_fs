const { trainCategorizer } = require('./trainCategorizer');
const { trainForecast } = require('./trainForecast');
const { trainRisk } = require('./trainRisk');
const { trainTrend } = require('./trainTrend');

async function trainAll() {
  await trainCategorizer();
  trainForecast();
  trainRisk();
  trainTrend();
}

module.exports = { trainAll };

if (require.main === module) {
  trainAll().catch((err) => {
    console.error('[trainAll] failed:', err);
    process.exit(1);
  });
}
