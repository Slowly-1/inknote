/* =========================================================
   墨记 InkNote —— 交互脚本
   功能：主题切换、移动端导航、阅读进度、代码复制、搜索快捷键、
         文章目录自动生成与高亮、笔记筛选、返回顶部
   说明：原生 JS，无任何依赖，兼容以 file:// 直接打开
   ========================================================= */

(function () {
  "use strict";

  /* ---------- 1. 主题切换（记忆到 localStorage） ---------- */
  var THEME_KEY = "inknote-theme";
  var root = document.documentElement;

  function getPreferredTheme() {
    // 支持用 ?theme=dark / ?theme=light 临时指定主题（便于分享特定样式的链接）
    var param = null;
    try {
      param = new URLSearchParams(window.location.search).get("theme");
    } catch (err) {
      param = null;
    }
    if (param === "light" || param === "dark") return param;

    var saved = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch (err) {
      saved = null;
    }
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#121517" : "#fbfaf7");
    var btn = document.querySelector("[data-theme-toggle]");
    if (btn) {
      btn.setAttribute(
        "aria-label",
        theme === "dark" ? "切换到浅色模式" : "切换到深色模式"
      );
      btn.innerHTML =
        theme === "dark"
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>'
          : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>';
    }
  }

  applyTheme(getPreferredTheme());

  document.addEventListener("click", function (e) {
    var toggle = e.target.closest("[data-theme-toggle]");
    if (!toggle) return;
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (err) {
      /* 隐私模式下写入失败，忽略即可 */
    }
  });

  /* ---------- 2. 移动端导航 ---------- */
  var navToggle = document.querySelector("[data-nav-toggle]");
  var nav = document.querySelector(".nav");

  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });

    // Esc 关闭菜单，并把焦点还给按钮；点菜单外部也收起
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !nav.classList.contains("is-open")) return;
      nav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.focus();
    });

    document.addEventListener("click", function (e) {
      if (!nav.classList.contains("is-open")) return;
      if (nav.contains(e.target) || navToggle.contains(e.target)) return;
      nav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  }

  /* ---------- 3. 阅读进度条 ---------- */
  var progress = document.querySelector("[data-progress]");
  if (progress) {
    var updateProgress = function () {
      var doc = document.documentElement;
      var max = doc.scrollHeight - doc.clientHeight;
      var ratio = max > 0 ? doc.scrollTop / max : 0;
      progress.style.width = Math.min(100, Math.max(0, ratio * 100)) + "%";
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
  }

  /* ---------- 4. 返回顶部 ---------- */
  var toTop = document.querySelector("[data-to-top]");
  if (toTop) {
    window.addEventListener(
      "scroll",
      function () {
        toTop.classList.toggle("is-visible", window.scrollY > 600);
      },
      { passive: true }
    );
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------- 5. 代码块复制 ---------- */
  document.querySelectorAll(".code-block").forEach(function (block) {
    var btn = block.querySelector(".copy-btn");
    var code = block.querySelector("code");
    if (!btn || !code) return;

    btn.addEventListener("click", function () {
      var text = code.innerText;
      var done = function () {
        btn.textContent = "已复制";
        setTimeout(function () {
          btn.textContent = "复制";
        }, 1600);
      };

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else {
        fallback();
      }

      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand("copy");
          done();
        } catch (err) {
          btn.textContent = "复制失败";
        }
        document.body.removeChild(ta);
      }
    });
  });

  /* ---------- 6. 文章目录：按正文标题自动生成 + 滚动高亮 ---------- */
  var article = document.querySelector(".article");
  var tocList = document.querySelector("[data-toc]");

  if (article && tocList) {
    var heads = article.querySelectorAll("h2, h3");
    var entries = [];

    heads.forEach(function (head, i) {
      if (!head.id) head.id = "section-" + (i + 1);
      var li = document.createElement("li");
      li.className = head.tagName === "H3" ? "lvl-3" : "lvl-2";
      var link = document.createElement("a");
      link.href = "#" + head.id;
      link.textContent = head.textContent;
      li.appendChild(link);
      tocList.appendChild(li);
      entries.push({ head: head, link: link });
    });

    if (!entries.length) {
      var tocBox = tocList.closest(".toc");
      if (tocBox) tocBox.style.display = "none";
    }

    var highlight = function () {
      var offset = 120;
      var current = entries[0];
      entries.forEach(function (item) {
        if (item.head.getBoundingClientRect().top <= offset) current = item;
      });
      entries.forEach(function (item) {
        item.link.classList.toggle("is-current", item === current);
      });
    };

    highlight();
    window.addEventListener("scroll", highlight, { passive: true });
  }

  /* ---------- 7. 笔记列表：关键词搜索 + 标签筛选 ---------- */
  var list = document.querySelector("[data-post-list]");
  if (list) {
    var input = document.querySelector("[data-search]");
    var tagButtons = document.querySelectorAll("[data-filter]");
    var cards = Array.prototype.slice.call(list.querySelectorAll(".card"));
    var empty = document.querySelector("[data-empty]");
    var count = document.querySelector("[data-count]");
    var activeTag = "全部";

    var render = function () {
      var raw = input ? input.value.trim() : "";
      var keyword = raw.toLowerCase();
      var shown = 0;

      cards.forEach(function (card) {
        var tags = (card.dataset.tags || "").split(",");
        var text = (card.dataset.keywords || "") + card.textContent;
        var matchTag = activeTag === "全部" || tags.indexOf(activeTag) > -1;
        var matchText = !keyword || text.toLowerCase().indexOf(keyword) > -1;
        var visible = matchTag && matchText;
        card.style.display = visible ? "" : "none";
        if (visible) shown++;
      });

      // 当前生效的筛选条件，用来拼一句人话播报给读屏
      var conds = [];
      if (activeTag !== "全部") conds.push("标签「" + activeTag + "」");
      if (raw) conds.push("关键词「" + raw + "」");
      var condText = conds.length ? "（" + conds.join(" · ") + "）" : "";

      if (count) {
        if (shown === 0) {
          count.textContent = conds.length
            ? "没有符合条件的笔记" + condText
            : "暂时还没有笔记";
        } else {
          count.textContent = conds.length
            ? "找到 " + shown + " 篇笔记" + condText
            : "共 " + shown + " 篇笔记";
        }
      }

      if (empty) {
        empty.style.display = shown ? "none" : "block";
        empty.textContent = raw
          ? "没有匹配「" + raw + "」的笔记，换个关键词试试。"
          : "这个标签下暂时还没有笔记。";
      }
    };

    if (input) input.addEventListener("input", render);

    // 按 / 或 Ctrl(⌘)+K 直接聚焦搜索框，输入框里不拦截
    document.addEventListener("keydown", function (e) {
      if (!input) return;
      var tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || e.target.isContentEditable) return;
      var isSlash = e.key === "/";
      var isCmdK = (e.ctrlKey || e.metaKey) && (e.key || "").toLowerCase() === "k";
      if (!isSlash && !isCmdK) return;
      e.preventDefault();
      input.focus();
      input.select();
    });

    tagButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        tagButtons.forEach(function (b) {
          b.classList.remove("is-active");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("is-active");
        btn.setAttribute("aria-pressed", "true");
        activeTag = btn.dataset.filter;
        render();
      });
    });

    render();
  }

  /* ---------- 8. 页脚年份 ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
