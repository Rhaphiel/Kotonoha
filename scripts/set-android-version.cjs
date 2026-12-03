const fs = require('node:fs');
const path = require('node:path');
const {version} = require('../package.json');

const gradleFile = path.join(__dirname, '..', 'android', 'app', 'build.gradle');
const current = fs.readFileSync(gradleFile, 'utf8');
const declarations = /^(\s*versionName\s+)["'][^"'\r\n]+["']/gm;
if ([...current.matchAll(declarations)].length !== 1) {
  throw new Error('Expected one Android versionName in android/app/build.gradle');
}

const versionName = version.replace(/^(\d+\.\d+)\.0$/, '$1');
const updated = current.replace(declarations, (_line, prefix) => `${prefix}"${versionName}"`);
if (updated !== current) fs.writeFileSync(gradleFile, updated, 'utf8');
