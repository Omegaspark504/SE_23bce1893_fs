const fs = require('fs');
const path = require('path');

const ARTIFACTS_DIR = path.join(__dirname, 'artifacts');

function ensureDir() {
  if (!fs.existsSync(ARTIFACTS_DIR)) fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });
}

function saveArtifact(name, data) {
  ensureDir();
  fs.writeFileSync(path.join(ARTIFACTS_DIR, `${name}.json`), JSON.stringify(data));
}

function loadArtifact(name) {
  const filePath = path.join(ARTIFACTS_DIR, `${name}.json`);
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

module.exports = { ARTIFACTS_DIR, saveArtifact, loadArtifact };
