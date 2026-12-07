# 墨记 InkNote

一个纯手写的个人技术笔记站。没有构建工具、没有框架、没有第三方依赖，把整个目录丢进任意一台装了 Nginx 的服务器就能跑起来，也可以直接双击 `index.html` 在本地浏览。

![首页预览](docs/preview.png)

## 项目简介

「墨记」是一个记录 Git、Linux、Nginx 与前端实践的学习笔记站。站点包含 8 个页面（首页、笔记列表、4 篇文章详情、关于页、404 错误页），支持深色模式、站内搜索、标签筛选、文章目录自动生成与代码一键复制；根目录还带 `robots.txt` 与 `sitemap.xml`，窄屏下会切换为单列布局并把主标题提到首屏最前。

设计上强调「阅读优先」：正文行宽控制在 42em 以内，标题与正文对比明确，配色为一套低饱和的青绿 + 纸白，深色模式重新取值而非反色。

## 技术栈

| 层次 | 选型 | 说明 |
| --- | --- | --- |
| 结构 | 原生 HTML5 | 语义化标签，`header / main / article / aside / footer` 划分清晰 |
| 样式 | 原生 CSS3 | 自定义属性管理配色，Grid + Flex 布局，`clamp()` 做流体排版 |
| 交互 | 原生 JavaScript (ES5 写法) | 主题切换、搜索筛选、目录生成、代码复制、阅读进度 |
| 版本管理 | Git + GitHub | 分支开发新页面，合并回主分支 |
| 部署 | Nginx (Ubuntu 22.04) | 静态文件托管，`git pull` 或 SFTP 增量更新 |

无 npm、无打包、无 CDN 依赖，页面体积约 90KB。

## 目录结构

```
site/
├── index.html                      首页：Hero、精选笔记、学习轨迹、关于摘要
├── blog.html                       笔记列表：关键词搜索 + 标签筛选
├── about.html                      关于页：个人介绍、技术栈、建站说明
├── 404.html                        自定义错误页（Nginx error_page 指向它）
├── robots.txt                      爬虫规则，屏蔽 404 页并声明站点地图
├── sitemap.xml                     7 个可索引页面的站点地图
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

    location / {
        try_files $uri $uri/ =404;
    }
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

本地修改并推送后，在服务器上执行：

```bash
cd /var/www/inknote
sudo git pull
# 只替换了 HTML/CSS/JS 时无需重启，刷新浏览器即可看到新内容
# 若改过 nginx 配置（如 error_page），必须 sudo nginx -t && sudo systemctl reload nginx
```

也可以只把改动文件用 SFTP 上传覆盖，不必整包拉取：静态站点没有构建产物，改哪个文件传哪个文件即可。

## 浏览器兼容性

Chrome / Edge / Firefox / Safari 最近两个大版本。使用了 `color-mix()` 与 `backdrop-filter`，在旧版浏览器上为渐进增强，不影响内容阅读。

## 许可

代码可自由参考，文章内容版权归作者所有。
