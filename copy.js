/*
 * @Author       : HCLonely
 * @Date         : 2022-01-03 14:18:53
 * @LastEditTime : 2025-08-11 14:13:24
 * @LastEditors  : HCLonely
 * @FilePath     : /auto-task/copy.js
 * @Description  : 复制文件到备用源网站
 */

/* eslint-disable @typescript-eslint/no-var-requires */
const fs = require('node:fs');
const path = require('node:path');
const { name, version, change } = require('./package.json');

const source = path.join(__dirname, 'dist');
const publicDir = path.join(__dirname, 'doc', 'docs', 'public');
const downloads = path.join(publicDir, 'dist');
const files = ['auto-task.css', 'auto-task.i18n.js', 'auto-task.modules.js', 'auto-task.website.js'];
for (const base of ['auto-task', 'auto-task.min', 'auto-task.compatibility']) {
  files.push(`${base}.user.js`, `${base}.all.user.js`);
}

// 先检查整套产物，避免源文件缺失时沿用备用源中的旧版本。
for (const file of files) {
  fs.accessSync(path.join(source, file), fs.constants.R_OK);
}
fs.mkdirSync(downloads, { recursive: true });
for (const file of files) {
  fs.copyFileSync(path.join(source, file), path.join(downloads, file));
}
// updateChecker 通过站点根路径 /package.json 发现更新并读取更新说明。
fs.writeFileSync(path.join(publicDir, 'package.json'), JSON.stringify({ name, version, change }, null, 2) + '\n');
console.log(`Synced ${files.length} download files for ${name} ${version}.`);
