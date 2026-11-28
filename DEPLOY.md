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

sudo mkdir -p /var/www
cd /var/www
sudo git clone https://github.com/Slowly-1/inknote.git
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
    index index.html;
    charset utf-8;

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

```bash
cd /var/www/inknote
sudo git pull
```

静态文件无需 reload，刷新浏览器即可生效（必要时 `Ctrl + F5` 清缓存）。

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
