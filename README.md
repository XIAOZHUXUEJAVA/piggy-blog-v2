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
