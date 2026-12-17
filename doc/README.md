## [auto-task](https://github.com/HCLonely/auto-task) 脚本的使用文档
## Documentation for the use of [auto-task](https://github.com/HCLonely/auto-task) scripts

## 本地开发与构建

文档站使用 VitePress，保留中英文内容和现有目录形式的访问路径。

在完整仓库开发时，Node.js 版本遵循根目录 `package.json`，建议使用 22.20+ 或 24.12+。依赖审计、Vite 安全版本覆盖与更新验证方法见[开发指南](docs/dev/README.md#依赖安全维护)。

请在完整的 `auto-task` 源码仓库中运行。TSDoc 生成需要上级目录中的 `src/`、`tsconfig.json`、`typedoc.json` 和根目录依赖，仅复制 `doc/` 目录无法生成 API 文档。

在仓库根目录执行：

```bash
npm ci
npm --prefix doc ci
npm --prefix doc run docs:dev
```

在根目录运行 `npm run build:docs` 可从源码构建脚本和文档站。已有本次构建的 `dist/` 时，运行 `npm --prefix doc run docs:build` 即可复用这些产物。文档构建先将六种安装包、三个模块和 CSS 复制到 `docs/public/dist/`，并根据根项目的版本和更新说明生成 `docs/public/package.json`。VitePress 会将它们发布到站点的 `/dist/` 和 `/package.json`。

本地预览构建结果：`npm --prefix doc run docs:preview`。部署目录为 `doc/docs/.vitepress/dist/`。

两条文档站命令都会先生成 API 文档。也可在根目录单独执行 `npm run docs:api`；开发服务器运行期间修改源码注释后，重新执行此命令并刷新页面。

文档入口为 `/tsdoc/`，完整 API 页面为 `/api/index.html`。生成目录 `docs/public/api/` 不提交 Git，VitePress 构建会将其复制到站点输出目录。若单独部署文档仓库，先在完整源码仓库生成 API 并同步生成目录。Doc Sync 工作流会从同一提交的 `dist/` 准备备用下载文件和版本信息。在独立文档仓库运行 `npx vitepress build docs` 可直接使用这些静态资源。

站点配置位于 `docs/.vitepress/config.js`。Markdown 继续使用 `README.md` 文件名，通过路由重写生成各目录的 `index.html`，因此更新日志同步脚本和已有文档链接无需调整。图片、下载脚本及独立 HTML 页面位于 `docs/public/`。
