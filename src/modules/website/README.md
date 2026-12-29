# 网站模块

原 `src/scripts/website/` 已迁移至此目录。`index.ts` 导出 `Websites` 网站列表、各网站类、`Website` 基类、`websiteOptions` 和任务转换工具。

网站业务类型统一在 `types.ts` 中导出，包括任务模型、存储格式、网站接口和各站点 API 数据类型。使用方应显式导入类型：

```ts
import type { WebsiteTask, WebsiteStoredTasksInput } from './types';
```

配置、HTTP、日志和社交兼容层类型分别放在 `src/scripts/` 对应的类型模块中，通过 `import type` 引用。`src/types/` 仅保留浏览器/用户脚本环境、第三方模块与资源，以及页面提供的全局函数声明（例如 `Prys.d.ts`），不再提供隐式全局业务类型。

浏览器构建入口为 `browser.ts`，产物为 `dist/auto-task.website.js`，可通过用户脚本的 `@require` 加载：

```js
// @require https://github.com/HCLonely/auto-task/raw/main/dist/auto-task.i18n.js
// @require https://github.com/HCLonely/auto-task/raw/main/dist/auto-task.modules.js
// @require https://github.com/HCLonely/auto-task/raw/main/dist/auto-task.website.js

const WebsiteClass = AutoTaskWebsite.Websites.find(Website => Website.test());
```

网站模块运行于浏览器用户脚本环境，沿用项目头部的第三方依赖、GM 授权和页面环境；上面三个 `@require` 应放在第三方依赖之后。加载只提供 API，主脚本负责网站识别、实例化及 UI 初始化。它不是供 Node.js 直接执行的 CommonJS 包。

网站实现继续复用 `src/scripts/` 中的配置、日志、工具和社交兼容层。浏览器入口同时暴露主脚本使用的共享运行时命名空间，构建时将主脚本的对应引用指向同一实例，避免配置和日志状态重复。

继承 `Website` 的站点通过 `toggleTask` 自动互斥执行和撤销操作。自定义入口如果绕过 `toggleTask`，应使用同一实例的 `taskBatch.run` 包裹整个异步操作，并等待所有已发出的请求结束。批次运行期间，重复调用会直接返回 `false`，不会排队。验证流程内部调用 `getKey` 时应沿用当前批次，避免重复加锁。

运行 `npm test` 检查代码规范和类型。运行 `npm run build:all` 后，在浏览器中分别检查外部资源版的 `@require` 加载及全资源版的内嵌依赖，确认两个版本都能识别站点并初始化按钮。
