# 部署说明（服务器端速查）

本仓库是纯静态站点，不需要构建，也不需要 Node.js。把文件放到 Nginx 的站点根目录即可。

## 一、环境

- Ubuntu 22.04 LTS
- Nginx 1.18.0（apt 安装）
- 安全组 / 防火墙放行 22、80

## 二、首次部署

```bash
sudo apt update
sudo apt install -y nginx

sudo mkdir -p /var/www/inknote

# 服务器不是 git 检出，首次部署同样从本机上传
sftp> put -r ./site /tmp/inknote-first
sudo cp -a /tmp/inknote-first/. /var/www/inknote/
```

权限：目录 755（可穿越）、文件 644（可读），不要给 `www-data` 写权限。

```bash
sudo find /var/www/inknote -type d -exec chmod 755 {} \;
sudo find /var/www/inknote -type f -exec chmod 644 {} \;
```

## 三、Nginx 站点配置

```bash
sudo rm -f /etc/nginx/sites-enabled/default
sudo vim /etc/nginx/sites-available/inknote
```

```nginx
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
```

```bash
sudo ln -s /etc/nginx/sites-available/inknote /etc/nginx/sites-enabled/inknote
sudo nginx -t
sudo systemctl reload nginx
```

## 四、更新版本

服务器不是 git 检出（`.git` 已移除），更新走 SFTP 覆盖：

```bash
# 本机上传到临时目录，服务器整体覆盖
sftp> put index.html /tmp/deploy/index.html
sudo cp -a /tmp/deploy/. /var/www/inknote/
sudo chmod 644 /var/www/inknote/*.html
```

静态文件无需 reload，刷新浏览器即可生效。改过 Nginx 配置（如 `error_page`、`gzip_types`、缓存段）才需要 `sudo nginx -t && sudo systemctl reload nginx`。

改 CSS / JS 时同步改引用上的 `?v=` 版本号，否则 30 天缓存会让老用户继续用旧文件。

## 五、排错顺序

```bash
sudo tail -n 30 /var/log/nginx/inknote.error.log   # 先看日志
curl -I http://127.0.0.1/                          # 本机是否 200
sudo ss -tunlp | grep nginx                        # 是否监听 0.0.0.0:80
sudo -u www-data test -r /var/www/inknote/index.html && echo readable
```

| 现象 | 常见原因 |
| --- | --- |
| 403 Forbidden | 目录权限不足，`www-data` 无法穿越；或缺少 `index.html` |
| 404 Not Found | URL 少了 `.html` 后缀，静态站点的 URL 就是文件路径 |
| 显示 Nginx 默认页 | `sites-enabled/default` 未被移除，且占用了 `default_server` |
| 外网打不开、本机正常 | 安全组未放行 80，或 Nginx 只监听了 `127.0.0.1` |
