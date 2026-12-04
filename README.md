# Piggy Blog

使用 pnpm、Next.js App Router、TypeScript 和 Tailwind CSS 4。

[在线预览](https://xiaozhulzq.netlify.app)

## 本地运行

```powershell
pnpm install
pnpm dev
```

中文首页位于 [http://localhost:3000](http://localhost:3000)，英文首页位于 [http://localhost:3000/en](http://localhost:3000/en)。归档页对应 /archive 和 /en/archive，项目页对应 /projects 和 /en/projects，历程页对应 /career 和 /en/career，关于页对应 /about 和 /en/about。

首页、归档和文章页共用 src/content/blog 中的 MDX。新建文章或修改 frontmatter 后，可以在开发服务器运行期间执行 pnpm content 来更新文章清单。标签和 RSS 在迁入前继续由现有站点提供。

```powershell
pnpm lint
pnpm test
pnpm build
```

## 首页 GitHub 活动

首页卡片读取 `src/data/siteMetadata.ts` 里的 GitHub 账号。创建一个只读的 GitHub fine-grained personal access token，本地将它设为 `.env.local` 中的 `GITHUB_ACTIVITY_TOKEN`。部署时在 Netlify 的 **Project configuration → Environment variables** 添加同名变量，范围包含 **Functions**，然后重新部署。

[GitHub 创建 fine-grained Token 的文档](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#creating-a-fine-grained-personal-access-token)

## 网页发文

部署后访问 `/admin`，使用博客仓库所属的 GitHub 账号登录。可以从仓库文件树打开文章，也可以新建文章或导入 `.md` 和 `.mdx` 文件。编辑时可预览文章。各标签页可分别恢复当前编辑内容，其他暂存的改动可以通过「恢复本地草稿」打开。

文件树可按「全部」「已发布」「草稿」筛选。「保存为草稿」和「设为草稿」会写入 MDX 的 `draft: true`，「取消草稿并发布」会写入 `draft: false`。确认「彻底删除」后，文章文件会从 `main` 分支移除。后台会显示 GitHub 提交和 Netlify 部署状态，公开站点在部署完成后更新。

### 1. 创建 GitHub OAuth App

1. 在 GitHub 打开 **Settings → Developer settings → OAuth Apps → New OAuth App**。
2. 填写应用名称和 **Homepage URL**。主页地址填你的正式站点地址，例如 `https://your-site.example`。
3. 在 **Authorization callback URL** 填同一个站点地址加上 `/api/auth/callback/github`，例如 `https://your-site.example/api/auth/callback/github`。
4. 注册应用后，复制 **Client ID** 到 `AUTH_GITHUB_ID`。点击 **Generate a new client secret**，把生成的值填入 `AUTH_GITHUB_SECRET`。

[GitHub 创建 OAuth App 的文档](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app)

### 2. 生成登录会话密钥

在本地运行以下命令，把输出填入 `AUTH_SECRET`。

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

### 3. 创建发文 Token

1. 在 GitHub 打开 **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**。
2. 填写 Token 名称和有效期。**Resource owner** 选择博客仓库的所有者。
3. 在 **Repository access** 选择 **Only select repositories**，勾选 `piggy-blog-v2`。
4. 在 **Repository permissions** 下把 **Contents** 设为 **Read and write**。生成后复制 Token，填入 `BLOG_GITHUB_TOKEN`。

[GitHub 创建 fine-grained Token 的文档](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#creating-a-fine-grained-personal-access-token)

### 4. 配置 Netlify 环境变量

在 Netlify 项目里打开 **Project configuration → Environment variables**，为正式部署添加以下变量。若界面提供变量范围选项，确保包含 **Functions**。配置完成后重新部署，再访问 `/admin`。

| 变量 | 填写内容 |
| --- | --- |
| `AUTH_URL` | 正式站点的协议和域名，例如 `https://your-site.example`。使用和 OAuth 回调相同的域名。 |
| `AUTH_GITHUB_ID` | GitHub OAuth App 的 Client ID |
| `AUTH_GITHUB_SECRET` | GitHub OAuth App 的 Client secret |
| `AUTH_SECRET` | 第 2 步生成的随机值 |
| `BLOG_GITHUB_TOKEN` | 第 3 步生成的 fine-grained Token |

`AUTH_URL` 是公开的站点地址，可以按普通配置值保存。Client secret、会话密钥和发文 Token 只填写到 Netlify 的环境变量里。

[Netlify 环境变量文档](https://docs.netlify.com/build/environment-variables/get-started/)

### Netlify 扫描命中 `AUTH_URL`

在线预览链接会公开站点地址，因此仓库里的 [Netlify 配置](netlify.toml) 将 `AUTH_URL` 单独排除在密钥值扫描之外。登录密钥和发文 Token 仍由 Netlify 扫描。如果旧部署的日志报告预览链接命中 `AUTH_URL`，请部署包含这份配置的提交。

[Netlify 密钥扫描文档](https://docs.netlify.com/build/environment-variables/secrets-controller/#configure-secrets-scanning)

## 许可证

本项目使用 [MIT 许可证](LICENSE)。
