# Piggy Blog

使用 pnpm、Next.js App Router、TypeScript 和 Tailwind CSS 4。

## 本地运行

```powershell
pnpm install
pnpm dev
```

中文首页位于 [http://localhost:3000](http://localhost:3000)，英文首页位于 [http://localhost:3000/en](http://localhost:3000/en)。归档页对应 /archive 和 /en/archive，项目页对应 /projects 和 /en/projects，历程页对应 /career 和 /en/career，关于页对应 /about 和 /en/about。

首页、归档和文章页共用 src/content/blog 中的 MDX。新建文章或修改 frontmatter 后，可以在开发服务器运行期间执行 pnpm content 来更新文章清单。标签和 RSS 在迁入前继续由现有站点提供。

```powershell
pnpm lint
pnpm build
```

## 网页发文

部署后访问 /admin，使用博客仓库所属的 GitHub 账号登录。可以上传 .md 或 .mdx、在网页上写和预览 Markdown、修改仓库里的文章。草稿保存在当前浏览器。发布会提交到 `piggy-blog-v2` 的 `main` 分支，页面会检查新版本是否已经部署。

在现有 Netlify 站点的 Environment variables 中配置以下变量。若站点可选变量范围，包含 Functions 范围。配置后重新部署。

| 变量 | 值 |
| --- | --- |
| `AUTH_URL` | `https://xiaozhulzq.netlify.app` |
| `AUTH_GITHUB_ID` | GitHub OAuth App 的 Client ID |
| `AUTH_GITHUB_SECRET` | GitHub OAuth App 的 Client secret |
| `AUTH_SECRET` | 运行下面命令生成的随机值 |
| `BLOG_GITHUB_TOKEN` | 仅能读写 `piggy-blog-v2` 仓库 Contents 的 fine-grained Token |

GitHub OAuth App 的 Redirect URI 填 `https://xiaozhulzq.netlify.app/api/auth/callback/github`。

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```
