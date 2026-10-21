'use strict';

const fs = require('fs');
const path = require('path');

function getFlag() {
  const flagFile = process.env.FLAG_FILE;

  if (flagFile) {
    const content = fs.readFileSync(flagFile, 'utf8').trim();
    if (!content) {
      throw new Error('dynamic flag file is empty');
    }
    return content;
  }

  // GZCTF historically supplies the value directly.  Keep this compatibility
  // for local migration and instance managers that do not use a mounted file.
  if (process.env.GZCTF_FLAG) {
    return process.env.GZCTF_FLAG;
  }

  if (process.env.FLAG) {
    return process.env.FLAG;
  }

  throw new Error('No flag source configured (FLAG_FILE, GZCTF_FLAG, or FLAG)');
}

module.exports = {
  getFlag,

  PORT: (() => {
    const port = Number.parseInt(process.env.PORT ?? '3000', 10);
    return Number.isInteger(port) && port >= 0 && port <= 65535 ? port : 3000;
  })(),

  JWT_SECRET:
    process.env.JWT_SECRET ||
    'siakad-jomokerto-dev-secret-do-not-use-in-real-life',

  DB_PATH:
    process.env.DB_PATH ||
    path.join(__dirname, '..', 'data', 'siakad.db'),
};
