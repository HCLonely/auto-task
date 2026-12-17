/*
 * @Author       : HCLonely
 * @Date         : 2022-01-03 14:18:53
 * @LastEditTime : 2025-08-11 14:13:24
 * @LastEditors  : HCLonely
 * @FilePath     : /auto-task/copy.js
 * @Description  : 复制文件到备用源网站
 */

/* eslint-disable @typescript-eslint/no-var-requires */
const fs = require('node:fs/promises');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { name, version, change } = require('./package.json');

const source = path.join(__dirname, 'dist');
const publicDir = path.join(__dirname, 'doc', 'docs', 'public');
const downloads = path.join(publicDir, 'dist');
const files = ['auto-task.css', 'auto-task.i18n.js', 'auto-task.modules.js', 'auto-task.website.js'];
for (const base of ['auto-task', 'auto-task.min', 'auto-task.compatibility']) {
  files.push(`${base}.user.js`, `${base}.all.user.js`);
}

// Windows 上文件可能被短暂占用。最多额外等待 1 秒，持续失败时保留原始错误。
const withRetry = async (operation) => {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (process.platform !== 'win32' || attempt >= 4
        || !['UNKNOWN', 'EBUSY', 'EPERM', 'EACCES'].includes(error.code)) {
        throw error;
      }
      await delay(100 * (attempt + 1));
    }
  }
};

// 按字节比较，跳过未变化的文件。直接写入已读取的内容，避免再次调用系统 copyfile。
const writeIfChanged = async (target, content) => {
  try {
    const current = await withRetry(() => fs.readFile(target));
    if (current.equals(content)) {
      return;
    }
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
  await withRetry(() => fs.writeFile(target, content));
};

(async () => {
  // 先读齐整套产物，避免源文件缺失时只更新部分下载文件。
  const contents = await Promise.all(files.map(file => withRetry(() => fs.readFile(path.join(source, file)))));
  await fs.mkdir(downloads, { recursive: true });
  for (const [index, file] of files.entries()) {
    await writeIfChanged(path.join(downloads, file), contents[index]);
  }
  // updateChecker 通过站点根路径 /package.json 发现更新并读取更新说明。
  const metadata = JSON.stringify({ name, version, change }, null, 2) + '\n';
  await writeIfChanged(path.join(publicDir, 'package.json'), Buffer.from(metadata));
  console.log(`Synced ${files.length} download files for ${name} ${version}.`);
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
