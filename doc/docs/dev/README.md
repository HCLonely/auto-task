---
title: 参与开发
lang: zh-CN
---

## 如何参与开发

1. Fork 本仓库
2. 克隆仓库到本地
3. 运行 `npm ci` 按锁定文件安装依赖
4. 添加功能/修复 BUG
5. 运行`npm test`无报错
6. 提交 PR

## 环境、构建与测试

需要 Node.js 20.19+（20.x）、22.13+（22.x）或 >=24.0.0，以满足当前工具链要求；建议使用 Node.js 22.20+ 或 24.12+。以下命令均在项目根目录执行。脚本通过用户脚本管理器安装后在支持的网站上运行，不需要启动本地应用服务；地区恢复功能无需新增环境变量。

- `npm run lint`：运行 ESLint 检查；`npm run lint:fix` 自动修复支持的问题。
- `npm test`：运行 ESLint 和 TypeScript 类型检查。
- `npm run build` 和 `npm run build:all` 等效。两者都会检查并构建脚本及全资源版本，随后由 npm 自动执行一次 `postbuild`，更新发布配置、备用下载文件和文档日志。

### 社交模块接入

网站生命周期中，`after()` 钩子在页面加载完成后执行：若 `document.readyState` 尚未达到 `complete`，主入口会等待 `window.load`，已加载完成时直接执行。

`src/scripts/social/clients.ts` 的工厂集中注入配置、GM 存储和日志，返回 `src/modules/social/` 的原生实例。网站直接调用业务方法；项目仅为 `dispose()` 接入幂等监听清理。新平台应在工厂中接入依赖，不新增平台包装类或方法转发。网站结果直接使用 `SocialTaskResult`，读取逐项结果时保留可选链。

`src/modules/website/browser.ts` 通过 `socialClients` 导出工厂，主脚本导入该文件时由 Rollup 映射到 `AutoTaskWebsite.socialClients`。修改入口时需同步这两处，并运行 `npm test`、`npm run rollup` 和 `node build-all-static.js`。本地若存在 `tests/social-clients.cjs`、`tests/module-failure.cjs`，可分别验证实例与存储兼容及失败日志；后者需要本机 Edge，均不连接真实社交账户。测试目录按项目约定忽略。更多职责见 [社交模块接入说明](https://github.com/HCLonely/auto-task/blob/dev/src/scripts/social/README.md)。

### 依赖安全维护

根目录和 `doc/` 各自维护 `package-lock.json`，应分别运行 `npm ci` 和 `npm --prefix doc ci`。使用 `npm audit` 和 `npm --prefix doc audit` 检查全部依赖，包括构建工具；不要通过排除开发依赖隐藏漏洞。

根项目将 TypeDoc 固定在 0.28.20，并通过 `overrides` 为它指定 minimatch 11.0.13。`npm ci` 和 `npm run docs:api` 都会运行 `patch-typedoc.js`，将目录遍历改为使用 minimatch 11 的部分路径匹配接口。脚本可以重复运行，跳过安装脚本后也能在生成文档时应用补丁。升级 TypeDoc 时，请核对[上游兼容性问题](https://github.com/TypeStrong/typedoc/issues/3150)，同步检查版本约束、覆盖规则和补丁，再运行 `npm audit` 与 `npm run docs:api -- --treatWarningsAsErrors`。

运行时依赖同时存在于 `src/scripts/header.js` 的 CDN 地址和 `src/static/` 的全资源内嵌文件中。更新时需同步实际版本和第三方许可证。依赖变更后运行 `npm test`、`npm --ignore-scripts run build` 和 `npm --prefix doc run docs:build`；其中 `--ignore-scripts` 仅用于跳过构建后的发布文件同步，构建主体仍会执行。

### 样式资源构建

`npm run rollup` 会将 `src/style/auto-task.scss` 编译为 `dist/auto-task.css`，再由 `node build-all-static.js` 将 CSS 内嵌到三个全资源版本。若本地存在样式测试，可运行 `node --test tests/style-build.test.cjs` 验证产物。

发布时需将 CSS 与脚本一起提交到版本 tag 并发布。资源地址固定到 `package.json` 对应的 `v<version>` tag；本地安装测试需使用已包含该 CSS 的 tag 或临时可访问资源地址。

### 排错与 GiveeClub 地区恢复

GiveeClub 通过 `resetAreaAfterTasks: false` 延后批次结束后的地区恢复，用户点击 `button#submitEventActions` 时调用同一 Steam 实例的 `resetArea()`，恢复操作进入该实例队列。重复初始化不会重复注册监听，动态按钮及其内部元素点击均受支持，脚本模拟点击不会触发恢复。其他网站继续在批次结束后恢复。

若地区未恢复，检查是否实际点击了网站提交按钮，以及 Steam 商店授权是否有效，并查看脚本地区恢复状态日志。样式未加载时，检查对应版本 tag 中的 CSS 资源是否存在。

社交任务失败时，日志区域优先显示接口错误说明，其次显示已知业务原因、HTTP 状态码或传输错误；只有没有可识别原因时才提示查看调试日志。接口说明中的 HTML 转换为纯文本，子操作的失败原因传递给所属任务，并在重试请求开始时重新收集。Steam 鉴赏家接口返回 `success.success = 25` 时，保留接口列出的忽略鉴赏家、关注上限及帐户受限等可能原因，不将其直接判定为达到关注上限。

## API 文档

[查看 TSDoc API 文档](/tsdoc/)，可按模块查阅类型、方法、参数和返回值说明。

在项目根目录运行 `npm run docs:api` 可从源码注释重新生成文档。文档站启动和构建时也会自动生成；开发过程中修改源码注释后，需要再次运行该命令并刷新页面。

## 依赖关系图

<a href="/report.html" target="_blank">查看原页面</a>

<iframe src="/report.html" style="width: 100%;height: 500px;"></iframe>
