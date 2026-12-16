// store.js: a tiny database kept in one JSON file.

const fs = require('node:fs');
const path = require('node:path');

function createStore(file, seed = []) {
  fs.mkdirSync(path.dirname(file), { recursive: true });

  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, JSON.stringify(seed, null, 2));
  }

  return {
    all() {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    },

    save(items) {
      const tmp = `${file}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(items, null, 2));
      fs.renameSync(tmp, file);
    },
  };
}

module.exports = { createStore };
