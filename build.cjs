const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const game = path.join(__dirname, 'game');
execFileSync(process.execPath, ['build.cjs'], { cwd: game, stdio: 'inherit' });
const html = fs.readFileSync(path.join(game, 'game.html'), 'utf8');
const mobile = html.replace('initial-scale=1', 'initial-scale=1,viewport-fit=cover')
  .replace('</style>', 'body{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}</style>')
  .replace('<script>', '<script src="settings.js"></script><script>');
fs.writeFileSync(path.join(__dirname, 'mobile', 'www', 'index.html'), mobile);
