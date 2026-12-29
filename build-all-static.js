/*
 * @Author       : HCLonely
 * @Date         : 2022-05-22 10:13:54
 * @LastEditTime : 2025-06-17 09:15:23
 * @LastEditors  : HCLonely
 * @FilePath     : /auto-task-v5/build-all-static.js
 * @Description  : 构建全资源版本
 */
/* eslint-disable @typescript-eslint/no-var-requires */

(async () => {
  const fs = require('fs-extra');
  const path = require('path');
  const chalk = await import('chalk');

  const resourcePaths = {
    autoTaskStyle: './dist/auto-task.css'
  };
  const headerEnd = '// ==/UserScript==';
  for (const name of ['auto-task', 'auto-task.compatibility', 'auto-task.min']) {
    const fileName = `${name}.all.user.js`;
    const source = fs.readFileSync(`./dist/${name}.user.js`, 'utf8');
    const headerEndIndex = source.indexOf(headerEnd);
    if (headerEndIndex < 0) {
      throw new Error(`Missing userscript header in ${name}.user.js`);
    }
    const headerText = source.slice(0, headerEndIndex);
    const requireJsName = [...headerText.matchAll(/\/\/ @require[^\S\r\n]+(https?:\/\/\S+)/g)]
      .map((match) => path.posix.basename(new URL(match[1]).pathname));
    const requireJsText = requireJsName.map((file) => fs.readFileSync(path.join(
      ['auto-task.i18n.js', 'auto-task.modules.js', 'auto-task.website.js'].includes(file) ? './dist' : './src/static', file
    ), 'utf8')).join('\n');
    const resources = Object.fromEntries([...headerText.matchAll(/\/\/ @resource[^\S\r\n]+(\w+)[^\S\r\n]+(https?:\/\/\S+)/g)]
      .map((match) => {
        const resourcePath = resourcePaths[match[1]];
        if (!resourcePath) throw new Error(`Unknown resource: ${match[1]}`);
        return [match[1], fs.readFileSync(resourcePath, 'utf8')];
      }));
    // 保留 @name 和 @namespace，升级全资源版时继续沿用原有设置和历史。
    const header = headerText
      .replace(/^(\/\/ @(?:updateURL|installURL|downloadURL)[ \t]+\S+\/)[^/\s]+\.user\.js/gm, `$1${fileName}`)
      .replace(/\/\/ @require[^\r\n]*\r?\n/g, '')
      .replace(/\/\/ @resource[^\r\n]*\r?\n/g, '');
    const body = source.slice(headerEndIndex + headerEnd.length)
      .replace(/GM_getResourceText\(\s*(['"])(\w+)\1\s*\)/g, (match, quote, resourceName) => {
        if (!Object.hasOwn(resources, resourceName)) throw new Error(`Missing resource: ${resourceName}`);
        return JSON.stringify(resources[resourceName]);
      });
    // 普通版和对应的全资源版共用脚本名，更新提示需要单独记录全资源版文件名。
    const bundleInfo = `const AUTO_TASK_ALL_FILENAME = ${JSON.stringify(fileName)};`;
    const output = `${header}${headerEnd}\n\n${requireJsText}\n${bundleInfo}${body}`;
    fs.writeFileSync(`./dist/${fileName}`, output);
  }

  console.log(`All static version files generated ${chalk.default.green.bold('successfully')}!`);
})();
