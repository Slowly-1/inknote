# 墨记 InkNote

**在线预览**：[腾讯云主站](http://119.27.174.152/) · [GitHub Pages 镜像](https://slowly-1.github.io/inknote/)

一个纯手写的个人技术笔记站。没有构建工具、没有框架、没有第三方依赖，把整个目录丢进任意一台装了 Nginx 的服务器就能跑起来，也可以直接双击 `index.html` 在本地浏览。

> 本项目同时是《开发工具与工程实践》课程的期末作品，完整记录了从环境搭建、Git 版本管理到云端部署与交付的全过程。

![首页预览](docs/preview.png)

## 站点速览

| 页面 | 说明 |
| --- | --- |
| 首页 | Hero 介绍、精选笔记、学习轨迹、关于摘要 |
| 笔记列表 | 关键词搜索 + 标签筛选 + 结果计数 |
| 5 篇文章 | Nginx 部署 / Git 分支 / Linux 命令 / CSS 深色模式 / 课程复盘 |
| 关于页 | 个人介绍、技术栈、建站说明 |
| 404 页 | 自定义错误页，状态码仍为 404 |

![笔记列表与搜索](images/show-02.png)

*深色模式：9 个页面共用一套 CSS 变量，切换时重新取值而非简单反色。*

![深色主题](images/show-04.png)

## 项目简介

「墨记」是一个记录 Git、Linux、Nginx 与前端实践的学习笔记站。站点包含 9 个页面（首页、笔记列表、5 篇文章详情、关于页、404 错误页），支持深色模式、站内搜索、标签筛选、文章目录自动生成与代码一键复制；根目录还带 `robots.txt`、`sitemap.xml` 与 `feed.xml`（RSS 2.0 订阅源），页面内嵌 `WebSite` / `Person` / `BlogPosting` 结构化数据，窄屏下会切换为单列布局并把主标题提到首屏最前。

设计上强调「阅读优先」：正文行宽控制在 42em 以内，标题与正文对比明确，配色为一套低饱和的青绿 + 纸白，深色模式重新取值而非反色。无障碍方面做了键盘焦点环、读屏用的实时状态区，并把浅色主题的次要文字压到 5.16:1 对比度（满足 WCAG AA）；另外提供打印样式，`Ctrl+P` 直接输出只含正文、外链附完整地址的干净稿。

## 架构与部署链路

站点本身是纯静态的，复杂性集中在「一次完整更新」的链路上。下图从本地改稿一直到用户浏览器，标出每一环用的工具：

```mermaid
flowchart LR
    A[本地改稿<br/>main 分支] --> B[git commit<br/>+ push]
    B --> C[(GitHub<br/>公开仓库)]
    C -->|SSH 直推<br/>ssh.github.com:443| B
    C -->|SFTP 覆盖| D[腾讯云 Nginx<br/>/var/www/inknote]
    C -->|Actions 自动发布| E[(GitHub Pages<br/>镜像容灾)]
    D --> F[浏览器<br/>119.27.174.152]
    E --> G[浏览器<br/>slowly-1.github.io/inknote]
    F -.gzip + 30天缓存.-> D
```

三条关键链路：

1. **版本管理**：本地 `main` → SSH 直推 GitHub（作者统一为向鑫，24 次提交可追溯）；
2. **主站部署**：`git clone` 后 SFTP 覆盖到服务器（服务器不是 git 检出，不用 `git pull`）；
3. **容灾镜像**：`push` 触发 GitHub Actions，自动发布到 Pages，服务器到期后仍可访问。

## 技术栈

| 层次 | 选型 | 说明 |
| --- | --- | --- |
| 结构 | 原生 HTML5 | 语义化标签，`header / main / article / aside / footer` 划分清晰 |
| 样式 | 原生 CSS3 | 自定义属性管理配色，Grid + Flex 布局，`clamp()` 做流体排版 |
| 交互 | 原生 JavaScript (ES5 写法) | 主题切换、搜索筛选、目录生成、代码复制、阅读进度 |
| 版本管理 | Git + GitHub | 日常在 `main` 分支提交并推送到公开仓库，本地另留历史备份分支 |
| 部署 | Nginx (Ubuntu 22.04) | 静态文件托管，SFTP 覆盖更新；开启 gzip 与静态资源长缓存 |
| 容灾 | GitHub Actions + Pages | 推送即发布镜像，双通道冗余 |

无 npm、无打包、无 CDN 依赖。整站 HTML / CSS / JS 合计约 139 KB，gzip 后约 49 KB；开启压缩与长缓存后，二次访问只需要请求变化的页面。

## 目录结构

```
site/
├── index.html                      首页：Hero、精选笔记、学习轨迹、关于摘要
├── blog.html                       笔记列表：关键词搜索 + 标签筛选
├── about.html                      关于页：个人介绍、技术栈、建站说明
├── 404.html                        自定义错误页（Nginx error_page 指向它）
├── robots.txt                      爬虫规则：屏蔽 404 页、站内文档与预览图
├── sitemap.xml                     8 个可索引页面的站点地图
├── feed.xml                        RSS 2.0 订阅源：5 篇笔记，含 content:encoded 全文
├── posts/
│   ├── course-retrospective.html  课程复盘：命令行、Git 与 AI 辅助
│   ├── nginx-static-site.html      静态站点部署踩坑记录
│   ├── git-branch-workflow.html    Git 分支合并完整复盘
│   ├── linux-daily-commands.html   常用 Linux 命令与坑
│   └── css-variables-darkmode.html CSS 变量实现深色模式
├── css/
│   └── style.css                   全站样式（设计变量、组件、响应式、打印）
├── js/
│   └── main.js                     全站脚本
├── assets/
│   ├── favicon.svg                 站点图标（矢量）
│   ├── apple-touch-icon.png        180×180 主屏图标
│   └── og-cover.png                1200×630 分享卡片图
├── images/
│   ├── show-02.png                 README 用的笔记列表实拍
│   └── show-04.png                 README 用的深色主题实拍
├── .github/
│   └── workflows/
│       └── deploy-pages.yml        GitHub Pages 镜像发布工作流
├── docs/
│   └── preview.png                 仓库首页用的预览图（线上不对外提供）
├── DEPLOY.md                       服务器部署速查与排错顺序
└── README.md
```

## 本地预览

方式一：直接双击 `index.html`，用浏览器打开即可（普通页面资源均为相对路径；`404.html` 例外，它用站点根路径 `/css/…`，因为错误页会在任意层级被触发）。

方式二：起一个本地静态服务器，更接近线上环境。

```bash
# Python 3
python3 -m http.server 8080
# 然后访问 http://localhost:8080
```

## 部署说明

以下命令在 Ubuntu 22.04 上验证通过，假设网站文件位于 `/var/www/inknote`。完整排错顺序见 `DEPLOY.md`。

```bash
# 1. 安装 Nginx
sudo apt update
sudo apt install -y nginx

# 2. 准备站点目录（服务器不是 git 检出，代码从本机上传）
sudo mkdir -p /var/www/inknote
sftp> put -r ./site /tmp/inknote-first
sudo cp -a /tmp/inknote-first/. /var/www/inknote/

# 3. 统一权限（目录 755，文件 644）
sudo find /var/www/inknote -type d -exec chmod 755 {} \;
sudo find /var/www/inknote -type f -exec chmod 644 {} \;

# 4. 写站点配置（含 gzip、30 天缓存、自定义 404、屏蔽内部文档）
#    完整配置见 DEPLOY.md，此处略

# 5. 检查语法并 reload
sudo nginx -t
sudo systemctl reload nginx

# 6. 验证
curl -I http://127.0.0.1/
```

### 更新版本

本地修改并推送后，把改动文件用 SFTP 传上去覆盖即可：静态站点没有构建产物，改哪个文件传哪个文件。

这台服务器**不是** git 检出（早期为了一次性清掉误加的 Deploy Key，把 `.git` 去掉了），所以不要再用 `git pull`；需要整包同步时，本地 `git clone` 一份再 `rsync`/`scp` 上去更省事。

只改 HTML / CSS / JS 时不用 reload Nginx；**改了 Nginx 配置**必须先 `sudo nginx -t` 再 `sudo systemctl reload nginx`。改 CSS / JS 时记得同步改引用上的 `?v=` 版本号（目前是 `?v=1.4.1`），否则浏览器的 30 天缓存会让老用户继续用旧文件。

### 容灾镜像

服务器免费期到 2026-12-28。之后主站若下线，仍可访问 GitHub Pages 镜像 `https://slowly-1.github.io/inknote/`。该镜像由仓库的 `.github/workflows/deploy-pages.yml` 在每次推送时自动发布，无需服务器。

## 版本记录

| 版本 | 主要变化 |
| --- | --- |
| v1.1 | 首版上线，页脚加版本号，方便对照线上是哪一版 |
| v1.2 | 补 404 页、`robots.txt`、`sitemap.xml`、分享卡片与 canonical；主题预置脚本提前到 `<head>`，消除深色模式闪白 |
| v1.3 | 加 `feed.xml`（RSS）、7 个页面内嵌 JSON-LD；资源引用加 `?v=` 版本参数；补 `Esc` / `/` / `Ctrl+K` / 点空白关菜单等交互 |
| v1.3 修订 | 修 4 篇文章页订阅链接被解析成 `/posts/posts/feed.xml` 的 404；文档里「7 个页面 / git pull」改成与实际一致的「8 页 / SFTP」 |
| v1.3 部署层 | 服务器开全类型 gzip 与 30 天资源缓存，屏蔽 `README.md` 等内部文件；实测 CSS 22.4 KB → 5.5 KB、JS 9.6 KB → 3.4 KB、首页 12.0 KB → 4.2 KB |
| v1.4 | 生成 1200×630 分享卡片图与主屏图标，补齐 `og:image` / `twitter:image` / `apple-touch-icon`；浅色主题次要文字提到 5.16:1、深色提到 7.09:1；笔记页加筛选结果计数；新增打印样式；RSS 补全文与 `atom:updated` |
| v1.4 修订 | 手机截图验收时发现 Hero 的装饰渐变盖在文字上，标题被蒙成灰绿色；给装饰层与内容分层（`z-index`），缓存参数升到 `?v=1.4.1` |
| 优化补充 | README 加架构图与站点截图；接入 GitHub Pages 双通道容灾；新增课程关联的元文章 |

## 课程关联

本项目是《开发工具与工程实践》期末作品，课程各实验主题在站点里都能找到落点：

| 实验主题 | 在本项目中的体现 |
| --- | --- |
| 开发环境与命令行 | 全程在 Git Bash / Linux 终端完成，命令与输出沉淀成《常用 Linux 命令与坑》 |
| Markdown 与项目规划 | 站点内容用 Markdown 思路组织，规划文档含页面结构图与配色方案 |
| Git 版本管理与 AI 辅助 | 24 次提交完整可追溯，AI 提示词记录在规划文档，《Git 分支合并复盘》与《这门课教会我的三件事》是实战总结 |
| 服务器部署与交付 | Nginx 上线、gzip/缓存优化、403/404 排错、双通道容灾与交付清单 |

## 浏览器兼容性

Chrome / Edge / Firefox / Safari 最近两个大版本。使用了 `color-mix()` 与 `backdrop-filter`，在旧版浏览器上为渐进增强，不影响内容阅读。

## 许可

代码可自由参考，文章内容版权归作者所有。
