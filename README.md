# Piggy Blog

一个基于 Next.js 构建的个人博客，支持 MDX 文章、GitHub 评论、阅读量统计、GitHub 动态及在线文章管理。

[在线预览](https://xiaozhulzq.netlify.app)

## 项目特性

- **文章管理**：基于 MDX，支持 Markdown 写作。
- **在线发布**：通过 `/admin` 在线编辑、管理和发布文章。
- **评论系统**：集成 Giscus，使用 GitHub Discussions 管理评论。
- **阅读统计**：基于 Upstash Redis 实现文章浏览量统计。
- **GitHub 动态**：展示 GitHub 贡献活动。
- **响应式布局**：适配桌面端与移动端。
- **灵活部署**：支持 Netlify 和 Docker Compose。

## 技术栈

Next.js · TypeScript · Tailwind CSS · MDX · Giscus · Upstash Redis

## 快速开始

**环境要求：** Node.js 24、pnpm（版本以 `package.json` 为准）。

```bash
pnpm install --frozen-lockfile
pnpm dev
```

启动后访问 [http://localhost:3000](http://localhost:3000)。

基础博客功能无需配置环境变量即可运行。

## 环境配置

项目采用按需配置的方式，未启用的功能无需配置对应变量。

在项目根目录创建 `.env.local`，根据需要添加以下配置。

| 功能         | 环境变量                                                                                      |
| ------------ | --------------------------------------------------------------------------------------------- |
| Giscus 评论  | `NEXT_PUBLIC_GISCUS_REPO_ID`、`NEXT_PUBLIC_GISCUS_CATEGORY`、`NEXT_PUBLIC_GISCUS_CATEGORY_ID` |
| 阅读量统计   | `UPSTASH_REDIS_REST_URL`、`UPSTASH_REDIS_REST_TOKEN`                                          |
| GitHub 动态  | `GITHUB_ACTIVITY_TOKEN`                                                                       |
| Spotify 正在播放 | `SPOTIFY_CLIENT_ID`、`SPOTIFY_CLIENT_SECRET`、`SPOTIFY_REFRESH_TOKEN`                         |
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

使用 Upstash Redis 存储文章浏览量。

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

### 4. Spotify 正在播放

关于页的音乐卡片通过 Spotify Web API 显示当前歌曲、专辑封面和播放进度。播放器每 30 秒更新一次。

1. 在 [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) 创建应用。
2. 在应用设置中复制 **Client ID** 和 **Client Secret**。
3. 使用 OAuth Authorization Code 流程授权 Spotify 账号，申请 `user-read-currently-playing` scope，并用返回的 authorization code 换取 refresh token。
4. 将三个值作为服务端环境变量设置：

```dotenv
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
SPOTIFY_REFRESH_TOKEN=
```

Client Secret 和 Refresh Token 是机密，只能放在 `.env.local`、Docker Compose 的 `.env` 或部署平台的服务端环境变量中。不要使用 `NEXT_PUBLIC_` 前缀。Spotify 没有播放歌曲时，卡片显示空闲状态。Docker Compose 部署会把这三个变量传入应用容器。

### 5. 在线文章管理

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

- `src/auth.ts`：GitHub 用户名及用户 ID。
- `src/data/admin-article-server.ts`：文章仓库配置。
- `src/data/siteMetadata.ts`：站点及仓库信息。

## 部署

### Netlify

1. 从 GitHub 导入项目。
2. Build command：`pnpm build`
3. Publish directory：`.next`
4. 在 Build 环境变量中设置 `NODE_VERSION=24`。
5. 添加所需环境变量并部署。

环境变量作用域：

- **Builds**：评论系统相关的 `NEXT_PUBLIC_GISCUS_*` 变量。
- **Functions**：其他服务端变量。

配置完成后重新部署。开启 Git 自动部署后，推送到 `main` 分支即可触发更新。

参考：[Netlify Next.js 部署文档](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)。

### Docker Compose

在项目根目录执行：

```bash
docker compose up --build -d --wait
```

默认访问地址为 `http://localhost:3000`。

可通过项目根目录 `.env` 中的以下变量修改监听地址及端口：

```dotenv
BLOG_BIND_ADDRESS=127.0.0.1
BLOG_PORT=3000
```

更新代码后，重新执行部署命令即可。

## 写作

将 `.mdx` 文件放入 `src/content/blog`。

开发期间新增文章或修改文章元信息后，执行以下命令刷新文章清单：

```bash
pnpm content
```

也可以通过 `/admin` 在线管理草稿和发布文章。使用前需要完成在线文章管理相关配置。

## 许可证

[MIT](LICENSE)
