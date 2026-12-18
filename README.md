# Piggy Blog

一个基于 Next.js 构建的个人博客，纸感视觉风格，支持中英双语、MDX 文章、图片画廊、RSS 订阅、GitHub 评论、阅读量统计、GitHub 动态及在线文章管理。

[在线预览](https://xiaozhulzq.netlify.app)

## 项目功能

### 内容与页面

- **首页**：个人引言、近期文章、标签主题、特别收录文章，以及带贪吃蛇动画的 GitHub 贡献热力图。
- **文章**：MDX 渲染，支持 GFM、KaTeX 数学公式、Prism 代码高亮、GitHub 风格提示块（alert）、标题锚点与目录、图片缩放、阅读进度条、上一篇 / 下一篇导航及结构化数据。
- **归档**：文件树视图、标签 / 分类筛选，侧栏提供写作档案统计（月度发文热力图、总字数、阅读量排行、随机翻一篇）。
- **标签**：标签归档页及每个标签独立的 RSS 订阅。
- **项目**：项目列表与详情页（含目标、功能与后续计划），数据当前为示例。
- **职业历程**：时间线概览、提交轨迹动画、技术栈图标，数据当前为示例。
- **关于**：终端风格的档案页（支持 `echo` 命令重绘小猪）、个人资料、本地时间、音乐播放器（可切歌、查看同步歌词、调节音量）等展示区。
- **照片**：支持分组 / 瀑布流两种布局、点击放大，部分图片支持原图与油画版切换。
- **搜索**：全站文章搜索面板，可按标题或关键词检索。
- **中英双语**：中文（默认，无路径前缀）与英文（`/en`），基于 `next-intl`。
- **外观主题**：浅色 / 深色 / 跟随系统，并提供 9 种纸感主题配色；Giscus 评论主题会跟随站点配色实时切换。
- **RSS**：站点级订阅 `/feed.xml` 与标签级订阅 `/tags/[tag]/feed.xml`。

### 服务与后台

- **评论系统**：集成 Giscus，使用 GitHub Discussions 管理评论。
- **阅读统计**：基于 Upstash Redis 统计文章浏览量，以及首页、归档、项目、职业历程、关于等页面的浏览数据（未配置时自动降级，不影响页面展示）。
- **GitHub 动态**：通过 GraphQL API 获取贡献日历、连续贡献天数与公开仓库数。
- **在线文章管理**：访问 `/admin`，使用 GitHub OAuth 登录后，可浏览仓库文章、按状态筛选、新建 / 上传导入 Markdown、实时预览、自动暂存本地草稿、发布 / 存为草稿 / 彻底删除，并跟踪 Netlify 部署进度。

## 技术栈

Next.js 16（App Router、Turbopack、Cache Components）· React 19 · TypeScript · Tailwind CSS 4 · MDX · next-intl · NextAuth v5 · Giscus · Upstash Redis · Motion · KaTeX · Prism · Playwright

## 项目结构

```text
src/
  app/                 # App Router 路由：/[locale] 页面、/admin、API、RSS、Giscus 主题
  components/          # 页面组件（homepage、blog、archive、about、career、photos、projects 等）
  content/             # MDX 文章（blog/）与作者信息（authors/）
  data/                # 站点元数据、生成的文章清单、后台、统计与示例数据
  i18n/                # 语言路由与元数据工具
  messages/            # 中英文界面文案
  css/  layouts/  utils/  hooks/
scripts/
  generate-content.mjs # 扫描 MDX 并生成 src/data/generated（构建/开发前自动执行）
  mdx/                 # remark / rehype 插件与后台编译逻辑
tests/
  *.test.mjs           # Node 内置测试（后台部署、草稿存储、预览逻辑）
  browser/             # Playwright 浏览器测试
public/                # 静态资源（照片、插画、音频等）
```

## 快速开始

**环境要求：** Node.js 24、pnpm（版本以 `package.json` 的 `packageManager` 为准）。

```bash
pnpm install --frozen-lockfile
pnpm dev
```

启动后访问 [http://localhost:3000](http://localhost:3000)。

基础博客功能无需配置环境变量即可运行；评论、阅读统计、GitHub 动态与在线文章管理均为可选功能，按需配置即可。

常用脚本：

| 命令               | 说明                                               |
| ------------------ | -------------------------------------------------- |
| `pnpm dev`         | 生成文章清单并启动开发服务器                       |
| `pnpm build`       | 生成文章清单并构建生产版本                         |
| `pnpm start`       | 启动生产服务器                                     |
| `pnpm content`     | 仅刷新 `src/data/generated` 下的文章清单与索引     |
| `pnpm lint`        | 运行 ESLint                                        |
| `pnpm test`        | 运行 Node 单元测试                                 |
| `pnpm test:browser`| 运行 Playwright 浏览器测试（需先执行 `pnpm build`）|

## 环境配置

在项目根目录创建 `.env.local`，根据需要添加以下配置（可参考 `.env.example`）。

| 功能         | 环境变量                                                                                      |
| ------------ | --------------------------------------------------------------------------------------------- |
| Giscus 评论  | `NEXT_PUBLIC_GISCUS_REPO_ID`、`NEXT_PUBLIC_GISCUS_CATEGORY`、`NEXT_PUBLIC_GISCUS_CATEGORY_ID` |
| 阅读量统计   | `UPSTASH_REDIS_REST_URL`、`UPSTASH_REDIS_REST_TOKEN`                                          |
| GitHub 动态  | `GITHUB_ACTIVITY_TOKEN`                                                                       |
| 在线文章管理 | `AUTH_URL`、`AUTH_GITHUB_ID`、`AUTH_GITHUB_SECRET`、`AUTH_SECRET`、`BLOG_GITHUB_TOKEN`        |

### 1. Giscus 评论

使用 GitHub Discussions 作为评论存储服务。

1. 在 GitHub 创建公开仓库，进入 **Settings → General → Features**，开启 Discussions。
2. 安装 [Giscus GitHub App](https://github.com/apps/giscus)，授权访问对应仓库。
3. 打开 [Giscus 配置页面](https://giscus.app/zh-CN)，选择仓库和 Discussion 分类。
4. 将生成的参数对应填入环境变量：

| Giscus 参数        | 环境变量                         |
| ------------------ | -------------------------------- |
| `data-repo-id`     | `NEXT_PUBLIC_GISCUS_REPO_ID`     |
| `data-category`    | `NEXT_PUBLIC_GISCUS_CATEGORY`    |
| `data-category-id` | `NEXT_PUBLIC_GISCUS_CATEGORY_ID` |

5. 修改 `src/components/blog/ArticleComments.tsx` 中的仓库名称。

### 2. Upstash 阅读量统计

使用 Upstash Redis 存储文章浏览量及页面浏览统计。

1. 注册 [Upstash](https://upstash.com/) 并登录控制台。
2. 创建一个 Redis 数据库。
3. 进入数据库详情页，找到 **REST API**。
4. 复制 REST URL 和 REST Token，分别填入：

```dotenv
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

### 3. GitHub 动态

用于获取首页 GitHub 贡献活动数据。

1. 进入 GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens。
2. 创建 Fine-grained Token，根据项目实际调用的 GitHub API 配置必要的只读权限。
3. 将生成的 Token 填入：

```dotenv
GITHUB_ACTIVITY_TOKEN=
```

### 4. 在线文章管理

通过 GitHub OAuth 实现身份认证，并使用 GitHub API 管理文章。

**创建 GitHub OAuth App**

进入 GitHub → Settings → Developer settings → OAuth Apps → New OAuth App。

- Homepage URL：博客站点地址。
- Authorization callback URL：`博客站点地址/api/auth/callback/github`。

创建完成后获取：

- Client ID → `AUTH_GITHUB_ID`
- Client Secret → `AUTH_GITHUB_SECRET`

**生成认证密钥**

`AUTH_URL` 填写博客站点完整地址，本地开发使用 `http://localhost:3000`，线上使用 HTTPS 地址。

通过以下命令生成 `AUTH_SECRET`：

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

**创建 GitHub 发布 Token**

1. 创建 GitHub Fine-grained personal access token。
2. 将 Repository access 限制为存放博客文章的仓库。
3. 在 Repository permissions 中，将 Contents 设置为 **Read and write**。
4. 将生成的 Token 填入 `BLOG_GITHUB_TOKEN`。

**修改项目配置**

使用自己的 GitHub 账号时，还需要根据实际情况修改：

- `src/auth.ts`：GitHub 用户名及用户 ID（仅该账号可登录后台）。
- `src/data/admin-article-server.ts`：文章仓库、分支与文章目录配置。
- `src/data/siteMetadata.ts`：站点及仓库信息。

## 写作

将 `.mdx` 文件放入 `src/content/blog`。文章头部使用 YAML frontmatter：

```yaml
---
title: 文章标题
date: '2026-01-01'
tags: ['tag']
draft: false
summary: 文章摘要
---
```

可用字段：`title`、`date`（必填，`date` 支持 `YYYY-MM-DD` 或带时区的 ISO 时间）、`tags`、`draft`、`summary`、`lastmod`、`authors`（对应 `src/content/authors`）、`images`、`layout`（`PostLayout` / `PostSimple` / `PostBanner`）、`canonicalUrl`。`draft: true` 的文章不会出现在站点和文章索引中。

正文支持 GFM、数学公式（`$...$` / `$$...$$`）、代码块标题（写法如 ```` ```js:文件名 ````）以及 `[!NOTE]` 等 GitHub 提示块。

开发期间新增、删除文章或修改文章元信息后，执行以下命令刷新文章清单：

```bash
pnpm content
```

（`pnpm dev` 与 `pnpm build` 也会自动执行该步骤；生成结果位于 `src/data/generated`，不入库。）

也可以通过 `/admin` 在线管理草稿和发布文章。使用前需要完成在线文章管理相关配置。

## 测试与检查

```bash
pnpm lint
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:browser
```

- `pnpm test` 使用 Node 内置测试运行器，覆盖后台文章部署状态、草稿存储与文章预览编译等逻辑。
- `pnpm test:browser` 使用 Playwright，会自动启动 `http://localhost:3100` 的生产服务器，覆盖语言切换、归档分类、标签与 RSS、GitHub 动态、照片画廊、关于页音乐播放器、职业历程播放器等交互。

GitHub Actions（`.github/workflows/checks.yml`）会在推送到 `main` 及 PR 时依次执行以上检查。

## 部署

### Netlify

1. 从 GitHub 导入项目。
2. Build command：`pnpm build`
3. Publish directory：`.next`
4. 在 Build 环境变量中设置 `NODE_VERSION=24`。
5. 添加所需环境变量并部署。

环境变量作用域：

- **Builds**：评论系统相关的 `NEXT_PUBLIC_GISCUS_*` 变量（构建时内联）。
- **Functions**：其他服务端变量。

配置完成后重新部署。开启 Git 自动部署后，推送到 `main` 分支即可触发更新。

参考：[Netlify Next.js 部署文档](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)。

### Docker Compose

在项目根目录执行：

```bash
docker compose up --build -d --wait
```

默认访问地址为 `http://localhost:3000`。镜像以 `NEXT_STANDALONE=1` 构建为 standalone 输出，并以非 root 用户运行。

可通过项目根目录 `.env` 中的以下变量修改监听地址及端口：

```dotenv
BLOG_BIND_ADDRESS=127.0.0.1
BLOG_PORT=3000
```

Giscus 相关变量作为构建参数传入，其余服务端变量在运行时注入（参考 `compose.yaml`）。更新代码后，重新执行部署命令即可。

## 自定义

- `src/data/siteMetadata.ts`：站点标题、描述、域名、仓库与 GitHub 链接。
- 页面内容数据：`src/data/featuredPosts.ts`（首页特别收录）、`src/data/projectsData.ts`（项目，当前为示例）、`src/data/careerData.ts`（职业历程，当前为示例）。
- `src/utils/palettes.ts`：主题配色列表；`src/messages/zh.json`、`src/messages/en.json`：界面文案。
- `public/static/images/about/snapshot-previews`：照片页图片资源。

## 许可证

[MIT](LICENSE)
