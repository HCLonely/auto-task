// TypeDoc 0.28.20 遍历目录时使用了 minimatch 11 已移除的 matchOne。
// https://github.com/TypeStrong/typedoc/issues/3150
const fs = require('node:fs');
const path = require('node:path');

const typedoc = path.join(__dirname, 'node_modules', 'typedoc');
const manifest = path.join(typedoc, 'package.json');
if (!fs.existsSync(manifest)) {
  // npm ci --omit=dev 会跳过 TypeDoc。
  return;
}

const { version } = require(manifest);
if (version !== '0.28.20') {
  throw new Error(`TypeDoc ${version} 需要重新核对 minimatch 兼容补丁和 overrides。`);
}

const file = path.join(typedoc, 'dist', 'node-utils.js');
const source = fs.readFileSync(file, 'utf8');
// childPath 是以 / 拆分的路径。部分匹配允许继续遍历可能包含目标文件的子目录。
const original = `return mini.set.some((row) => mini.matchOne(
        childPath,
        row,
        /* partial */
        true
      ));`;
const replacement = 'return mini.match(childPath.join("/"), true);';

if (source.includes(replacement)) {
  return;
}
if (!source.includes(original)) {
  throw new Error('未找到预期的 TypeDoc 目录匹配逻辑，请检查安装文件和兼容补丁。');
}
fs.writeFileSync(file, source.replace(original, replacement));
