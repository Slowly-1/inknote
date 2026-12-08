# 墨记 InkNote

一个纯手写的个人技术笔记站。没有构建工具、没有框架、没有第三方依赖，把整个目录丢进任意一台装了 Nginx 的服务器就能跑起来，也可以直接双击 `index.html` 在本地浏览。

![首页预览](docs/preview.png)

## 项目简介

「墨记」是一个记录 Git、Linux、Nginx 与前端实践的学习笔记站。站点包含 8 个页面（首页、笔记列表、4 篇文章详情、关于页、404 错误页），支持深色模式、站内搜索、标签筛选、文章目录自动生成与代码一键复制；根目录还带 `robots.txt`、`sitemap.xml` 与 `feed.xml`（RSS 2.0 订阅源），页面内嵌 `WebSite` / `Person` / `BlogPosting` 结构化数据，窄屏下会切换为单列布局并把主标题提到首屏最前。

设计上强调「阅读优先」：正文行宽控制在 42em 以内，标题与正文对比明确，配色为一套低饱和的青绿 + 纸白，深色模式重新取值而非反色。

## 技术栈

| 层次 | 选型 | 说明 |
| --- | --- | --- |
| 结构 | 原生 HTML5 | 语义化标签，`header / main / article / aside / footer` 划分清晰 |
| 样式 | 原生 CSS3 | 自定义属性管理配色，Grid + Flex 布局，`clamp()` 做流体排版 |
| 交互 | 原生 JavaScript (ES5 写法) | 主题切换、搜索筛选、目录生成、代码复制、阅读进度 |
| 版本管理 | Git + GitHub | 分支开发新页面，合并回主分支 |
| 部署 | Nginx (Ubuntu 22.04) | 静态文件托管，SFTP 覆盖更新；开启 gzip 与静态资源长缓存 |

无 npm、无打包、无 CDN 依赖。整站 HTML / CSS / JS 合计约 121 KB，gzip 后约 42 KB；开启压缩与长缓存后，二次访问只需要请求变化的页面。

## 目录结构

```
site/
├── index.html                      首页：Hero、精选笔记、学习轨迹、关于摘要
├── blog.html                       笔记列表：关键词搜索 + 标签筛选
├── about.html                      关于页：个人介绍、技术栈、建站说明
├── 404.html                        自定义错误页（Nginx error_page 指向它）
├── robots.txt                      爬虫规则：屏蔽 404 页、站内文档与预览图
├── sitemap.xml                     7 个可索引页面的站点地图
├── feed.xml                        RSS 2.0 订阅源，收录 4 篇笔记
├── posts/
│   ├── nginx-static-site.html      静态站点部署踩坑记录
│   ├── git-branch-workflow.html    Git 分支合并完整复盘
│   ├── linux-daily-commands.html   常用 Linux 命令与坑
│   └── css-variables-darkmode.html CSS 变量实现深色模式
├── css/
│   └── style.css                   全站样式（含设计变量、组件、响应式）
├── js/
│   └── main.js                     全站脚本
├── assets/
│   └── favicon.svg                 站点图标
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

以下命令在 Ubuntu 22.04 上验证通过，假设网站文件位于 `/var/www/inknote`。

```bash
# 1. 安装 Nginx
sudo apt update
sudo apt install -y nginx

# 2. 拉取代码
sudo mkdir -p /var/www
sudo git clone https://github.com/Slowly-1/inknote.git /var/www/inknote

# 3. 设置可读权限（目录 755，文件 644）
sudo find /var/www/inknote -type d -exec chmod 755 {} \;
sudo find /var/www/inknote -type f -exec chmod 644 {} \;

# 4. 写入站点配置
sudo tee /etc/nginx/sites-available/inknote > /dev/null <<'EOF'
server {
    listen 80 default_server;
    server_name _;

    root /var/www/inknote;
    error_page 404 /404.html;
    index index.html;
    charset utf-8;

    # 压缩：Ubuntu 默认只压 text/html，这里把文本类资源全部加上
    gzip on;
    gzip_comp_level 5;
    gzip_min_length 256;
    gzip_vary on;
    gzip_proxied any;
    gzip_types text/plain text/css application/javascript application/json
               text/xml application/xml application/rss+xml image/svg+xml;

    # 缓存：静态资源引用都带 ?v= 版本参数，可以放心长缓存
    location ~* \.(css|js|svg)$ {
        expires 30d;
        try_files $uri =404;
    }

    # 站内文档与预览图不对外提供（只服务于仓库页面）
    location ~ ^/(README\.md|DEPLOY\.md|\.gitignore)$ {
        return 404;
    }

    location ^~ /docs/ {
        return 404;
    }

    location / {
        try_files $uri $uri/ =404;
    }

    access_log /var/log/nginx/inknote.access.log;
    error_log  /var/log/nginx/inknote.error.log;
}
EOF

# 5. 启用配置并检查语法
sudo rm -f /etc/nginx/sites-enabled/default
sudo ln -s /etc/nginx/sites-available/inknote /etc/nginx/sites-enabled/inknote
sudo nginx -t
sudo systemctl reload nginx

# 6. 验证
curl -I http://127.0.0.1/
```

### 更新版本

本地修改并推送后，把改动文件用 SFTP 传上去覆盖即可：静态站点没有构建产物，改哪个文件传哪个文件。

```bash
# 本机：按相对路径传到临时目录
sftp> put index.html /tmp/deploy/index.html
sftp> put css/style.css /tmp/deploy/css/style.css

# 服务器：整体覆盖并统一权限
sudo cp -a /tmp/deploy/. /var/www/inknote/
sudo chmod 644 /var/www/inknote/*.html
```

这台服务器**不是** git 检出（早期为了一次性清掉误加的 Deploy Key，把 `.git` 去掉了），所以不要再用 `git pull`；需要整包同步时，本地 `git clone` 一份再 `rsync`/`scp` 上去更省事。

只改了 HTML / CSS / JS 时不用 reload Nginx，刷新即可见；**改了 Nginx 配置**必须先 `sudo nginx -t` 再 `sudo systemctl reload nginx`。

改 CSS / JS 时记得同步改引用上的 `?v=` 版本号（目前是 `?v=1.3`），否则浏览器的 30 天缓存会让老用户继续用旧文件。

## 浏览器兼容性

Chrome / Edge / Firefox / Safari 最近两个大版本。使用了 `color-mix()` 与 `backdrop-filter`，在旧版浏览器上为渐进增强，不影响内容阅读。

## 许可

代码可自由参考，文章内容版权归作者所有。
