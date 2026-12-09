# Piggy Blog

使用 pnpm、Next.js App Router、TypeScript 和 Tailwind CSS 4。

[在线预览](https://xiaozhulzq.netlify.app)

[本地启动](#本地启动) · [Docker 部署](#docker-部署) · [Netlify 部署](#netlify-部署) · [可选功能](#可选功能)

## 本地启动

使用 Node.js 24 和 `package.json` 指定的 pnpm 版本，在项目根目录安装依赖并启动开发服务器。

```console
pnpm install --frozen-lockfile
pnpm dev
```

中文首页位于 [http://localhost:3000](http://localhost:3000)，英文首页位于 [http://localhost:3000/en](http://localhost:3000/en)。归档页对应 /archive 和 /en/archive，项目页对应 /projects 和 /en/projects，历程页对应 /career 和 /en/career，关于页对应 /about 和 /en/about。

首页、归档和文章页共用 `src/content/blog` 中的 MDX。开发期间新增文章或修改 frontmatter 后，运行 `pnpm content` 更新文章清单。标签和 RSS 在迁入前继续由现有站点提供。

本地的可选功能配置填在 `.env.local`。提交前可运行代码检查、测试和生产构建。

```console
pnpm lint
pnpm test
pnpm build
```

## Docker 部署

在项目根目录使用 Docker Engine 25+ 和 Docker Compose v2 构建并启动生产容器。

```console
docker compose up --build -d --wait
docker compose ps
```

默认访问 [http://localhost:3000](http://localhost:3000)。需要更换端口或启用[可选功能](#可选功能)时，将 [`.env.example`](.env.example) 复制为 `.env`，填写 `BLOG_PORT` 和需要的环境变量。修改 `.env` 后，运行 `docker compose up -d --wait` 应用配置。

对外部署时，宿主机上的 HTTPS 反向代理可指向 `127.0.0.1:3000`。如果反向代理和博客容器在同一个 Docker 网络，可使用 `blog:3000` 作为上游。

文章在构建时打包进镜像。通过 GitHub 或网页后台发布新文章后，在部署服务器上拉取最新代码并重新构建。

```console
git pull --ff-only
docker compose up --build -d --wait
```

用 `docker compose logs -f blog` 查看运行日志，用 `docker compose down` 停止服务。需要更新 Node 基础镜像时，先执行 `docker compose build --pull`，再执行 `docker compose up -d --wait`。

## Netlify 部署

1. 在 Netlify 新建项目，从 GitHub 导入 `piggy-blog-v2` 仓库，选择 `main` 作为生产分支。
2. 确认构建设置如下。`pnpm build` 会先生成 MDX 文章清单，再构建 Next.js 应用。

   | Netlify 设置 | 值 |
   | --- | --- |
   | Base directory | 留空，使用仓库根目录 |
   | Build command | `pnpm build` |
   | Publish directory | `.next` |
   | Node.js | `24`，可通过 `NODE_VERSION=24` 设置，作用域包含 **Builds** |

3. 如需启用[可选功能](#可选功能)，在 **Project configuration → Environment variables** 添加对应变量。如果界面提供作用域选项，确保这些运行时变量包含 **Functions**。修改后重新部署。
4. 部署完成后访问 Netlify 提供的站点地址。启用 Git 自动部署后，推送到 `main` 会触发生产部署，通过网页后台发文也会触发同一流程。

[Netlify 的 Next.js 部署文档](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/) · [构建与依赖设置](https://docs.netlify.com/build/configure-builds/manage-dependencies/) · [环境变量设置](https://docs.netlify.com/build/environment-variables/get-started/)

如果部署日志提示公开站点地址命中密钥扫描，确认当前部署包含仓库中的 [`netlify.toml`](netlify.toml)。这份配置只将公开地址 `AUTH_URL` 排除在扫描之外。

[Netlify 密钥扫描文档](https://docs.netlify.com/build/environment-variables/secrets-controller/#configure-secrets-scanning)

## 可选功能

变量值填写在对应环境中。本地使用 `.env.local`，Docker Compose 使用 `.env`，Netlify 使用项目环境变量。

| 环境变量 | 用途 |
| --- | --- |
| `GITHUB_ACTIVITY_TOKEN` | 首页 GitHub 热力图使用的只读 Token |
| `UPSTASH_REDIS_REST_URL` | 浏览计数使用的 Upstash Redis REST URL |
| `UPSTASH_REDIS_REST_TOKEN` | 浏览计数使用的 Upstash Redis Standard Token |
| `AUTH_URL` | 网页发文所在站点的访问地址，例如 `https://your-site.example` |
| `AUTH_GITHUB_ID` | GitHub OAuth App 的 Client ID |
| `AUTH_GITHUB_SECRET` | GitHub OAuth App 的 Client secret |
| `AUTH_SECRET` | 登录会话密钥 |
| `BLOG_GITHUB_TOKEN` | 具有文章仓库读写权限的 Token |

### 文章评论

在公开仓库 `XIAOZHUXUEJAVA/piggy-blog-v2` 的 **Settings → General → Features** 开启 Discussions，并为该仓库安装 [Giscus GitHub App](https://github.com/apps/giscus)。在 Discussions 中创建 `Blog Comments` 分类，可使用 Announcements 类型，让 Giscus 为文章创建讨论。

在 [Giscus 配置页](https://giscus.app/zh-CN) 填入仓库并选择分类，把生成代码中的三个公开字段填入对应环境变量。

| Giscus 字段 | 环境变量 |
| --- | --- |
| `data-repo-id` | `NEXT_PUBLIC_GISCUS_REPO_ID` |
| `data-category` | `NEXT_PUBLIC_GISCUS_CATEGORY` |
| `data-category-id` | `NEXT_PUBLIC_GISCUS_CATEGORY_ID` |

本地填入 `.env.local` 后重启开发服务器。Netlify 的变量作用域选择 **Builds**，保存后重新部署。Docker Compose 使用 `.env`，修改后运行 `docker compose up --build -d --wait`。同一篇文章的中英文页面按文章路径共用讨论。

### 浏览计数

文章页显示单篇累计浏览次数。归档页的「写作档案」显示全站累计、今日和本月浏览次数，也会链接到累计浏览次数最多的已发布文章。

1. 在 Upstash 创建 Redis 数据库，在 **Connect → REST** 复制 REST URL 和 Standard Token，分别填入 `UPSTASH_REDIS_REST_URL` 和 `UPSTASH_REDIS_REST_TOKEN`。
2. 本地把这两项填入 `.env.local`，用 `pnpm dev` 启动。开发环境使用独立计数。Docker Compose 部署时填入项目根目录的 `.env`。
3. 在 Netlify 的 **Project configuration → Environment variables** 添加这两项。有作用域选项时包含 **Functions**，部署环境可选 **Production**。保存后重新部署。

同一浏览器打开同一个公开页面，30 分钟内计一次，中英文入口共用计数。今日和本月浏览按北京时间换日、换月。首次启用全站计数时，累计值会接上已有文章浏览数。本月统计启用时会计入本月尚未过期的每日计数。浏览次数并列时优先展示较晚发布的文章。未配置浏览计数或 Redis 不可用时，页面会隐藏浏览数据。

### 首页 GitHub 热力图

首页热力图读取 `src/data/siteMetadata.ts` 里的 GitHub 账号。为它创建一个只读的 fine-grained personal access token，并填入 `GITHUB_ACTIVITY_TOKEN`。

[GitHub 创建 fine-grained Token 的文档](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#creating-a-fine-grained-personal-access-token)

### 网页发文

部署后访问 `/admin`，使用博客仓库所属的 GitHub 账号登录。可以从仓库文件树打开文章，也可以新建文章或导入 `.md` 和 `.mdx` 文件。编辑时可预览文章。各标签页可分别恢复当前编辑内容，其他暂存的改动可以通过「恢复本地草稿」打开。

文件树可按「全部」「已发布」「草稿」筛选。「保存为草稿」和「设为草稿」会写入 MDX 的 `draft: true`，「取消草稿并发布」会写入 `draft: false`。确认「彻底删除」后，文章文件会从 `main` 分支移除。公开站点在部署完成后更新。

#### 1. 创建 GitHub OAuth App

1. 在 GitHub 打开 **Settings → Developer settings → OAuth Apps → New OAuth App**。
2. 填写应用名称和 **Homepage URL**。主页与 `AUTH_URL` 使用同一个站点地址，例如 `https://your-site.example`。
3. 在 **Authorization callback URL** 填同一个站点地址加上 `/api/auth/callback/github`，例如 `https://your-site.example/api/auth/callback/github`。
4. 注册应用后，复制 **Client ID** 到 `AUTH_GITHUB_ID`。点击 **Generate a new client secret**，把生成的值填入 `AUTH_GITHUB_SECRET`。

[GitHub 创建 OAuth App 的文档](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app)

#### 2. 生成登录会话密钥

在本地运行以下命令，把输出填入 `AUTH_SECRET`。

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

#### 3. 创建发文 Token

1. 在 GitHub 打开 **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**。
2. 填写 Token 名称和有效期。**Resource owner** 选择博客仓库的所有者。
3. 在 **Repository access** 选择 **Only select repositories**，勾选 `piggy-blog-v2`。
4. 在 **Repository permissions** 下把 **Contents** 设为 **Read and write**。生成后复制 Token，填入 `BLOG_GITHUB_TOKEN`。

## 许可证

本项目使用 [MIT 许可证](LICENSE)。
