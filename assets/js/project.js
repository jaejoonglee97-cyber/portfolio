/* 프로젝트 상세: ?slug= 파라미터로 data.js에서 찾아 렌더 */

(function () {
  "use strict";

  /* ---------- 테마 토글 (홈과 동일) ---------- */
  var toggle = document.getElementById("themeToggle");
  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }
  function applyThemeLabel() {
    if (toggle) toggle.textContent = currentTheme() === "dark" ? "라이트" : "다크";
  }
  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      if (next === "dark") document.documentElement.setAttribute("data-theme", "dark");
      else document.documentElement.removeAttribute("data-theme");
      localStorage.setItem("theme", next);
      applyThemeLabel();
    });
    applyThemeLabel();
  }

  /* ---------- 모바일 메뉴 ---------- */
  var menuToggle = document.getElementById("menuToggle");
  var siteNav = document.getElementById("siteNav");
  if (menuToggle && siteNav) {
    var setMenu = function (open) {
      siteNav.classList.toggle("open", open);
      menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
      menuToggle.textContent = open ? "닫기" : "메뉴";
    };
    menuToggle.addEventListener("click", function () {
      setMenu(!siteNav.classList.contains("open"));
    });
    siteNav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
  }

  /* ---------- 프로젝트 찾기 ---------- */
  // 이전/다음 이동은 홈 아카이브와 같은 순서(업무 비중 → 번호)
  var TIER_RANK = { featured: 0, major: 1, minor: 2, rnd: 3, experiment: 4 };
  function rank(p) {
    return (p.status === "개인 프로젝트" ? 10 : 0) + (TIER_RANK[p.tier] != null ? TIER_RANK[p.tier] : 5);
  }
  var publicProjects = PROJECTS.filter(function (p) { return p.visibility === "public"; })
    .sort(function (a, b) {
      return rank(a) - rank(b) || (a.featuredRank || 99) - (b.featuredRank || 99) || parseInt(a.no, 10) - parseInt(b.no, 10);
    });
  var slug = new URLSearchParams(location.search).get("slug");
  var idx = -1;
  publicProjects.forEach(function (p, i) { if (p.slug === slug) idx = i; });

  // 검색·공유용 메타: 프로젝트마다 제목·설명·대표 이미지·주소를 바꾼다
  // (스크립트를 읽는 검색엔진용. 카카오톡처럼 스크립트를 읽지 않는 곳은 기본 미리보기를 쓴다)
  function setPageMeta(p) {
    var base = (SITE.siteUrl || location.origin + "/").replace(/\/?$/, "/");
    var url = base + "project.html?slug=" + encodeURIComponent(p.slug);
    var img = p.image ? base + p.image.replace(/^\//, "") : null;
    function meta(attr, key, val) {
      if (!val) return;
      var el = document.head.querySelector("meta[" + attr + '="' + key + '"]');
      if (!el) { el = document.createElement("meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
      el.setAttribute("content", val);
    }
    var t = document.title, desc = p.summary || "";
    meta("name", "description", desc);
    meta("property", "og:title", t); meta("property", "og:description", desc); meta("property", "og:url", url);
    meta("name", "twitter:title", t); meta("name", "twitter:description", desc);
    if (img) { meta("property", "og:image", img); meta("name", "twitter:image", img); }
    var can = document.head.querySelector('link[rel="canonical"]');
    if (can) can.setAttribute("href", url);
  }

  var titleEl = document.getElementById("pTitle");
  var summaryEl = document.getElementById("pSummary");
  var metaEl = document.getElementById("pMeta");
  var bodyEl = document.getElementById("pBody");
  var navEl = document.getElementById("pNav");

  if (idx < 0) {
    titleEl.textContent = "프로젝트를 찾을 수 없습니다";
    summaryEl.innerHTML = '주소를 확인하거나 <a href="index.html#archive">아카이브</a>에서 다시 선택해 주세요.';
    document.getElementById("pThumb").style.display = "none";
    return;
  }

  var p = publicProjects[idx];
  var d = p.detail;

  document.title = p.title + " | 이재중 포트폴리오";
  setPageMeta(p);
  titleEl.textContent = p.title;
  summaryEl.textContent = p.summary;

  /* 성과 지표 (있으면 메타 표 아래에 강조 표시) */
  if (p.metrics && p.metrics.length) {
    var metricsBox = document.createElement("div");
    metricsBox.className = "metrics";
    metricsBox.setAttribute("aria-label", "주요 성과");
    metricsBox.innerHTML = p.metrics
      .map(function (m) {
        return (
          '<div class="metric"><span class="metric-value">' + m.value +
          '</span><span class="metric-label">' + m.label + "</span></div>"
        );
      })
      .join("");
    metaEl.parentNode.insertBefore(metricsBox, metaEl.nextSibling);
  }

  /* 라이브/저장소 링크 (메타 표 아래) */
  if (p.links && p.links.length) {
    var linksBox = document.createElement("div");
    linksBox.className = "detail-links";
    linksBox.innerHTML = p.links
      .map(function (l) {
        var cls = l.type === "repo" ? "btn btn-ghost" : "btn btn-primary";
        return '<a class="' + cls + '" href="' + l.url + '" target="_blank" rel="noopener noreferrer">' + l.label + " ↗</a>";
      })
      .join("");
    var anchor = document.querySelector(".metrics") || metaEl;
    anchor.parentNode.insertBefore(linksBox, anchor.nextSibling);
  }

  /* 썸네일: 스크린샷(image)이 있으면 이미지, 없으면 아이콘 */
  var thumbEl = document.getElementById("pThumb");
  // 대표 이미지와 같은 사진은 갤러리에서 빼고, 그 설명을 대표 이미지 아래에 붙임
  var heroShot = null;
  if (p.image && d.gallery) {
    d.gallery.forEach(function (g) { if (g.src === p.image) heroShot = g; });
    d.gallery = d.gallery.filter(function (g) { return g.src !== p.image; });
  }
  if (p.image && thumbEl) {
    thumbEl.classList.add("has-img");
    thumbEl.innerHTML = '<img src="' + p.image + '" alt="' + p.title + ' 대표 화면" />';
    if (heroShot && heroShot.caption) {
      var cap = document.createElement("p");
      cap.className = "thumb-cap";
      cap.textContent = heroShot.caption;
      thumbEl.parentNode.insertBefore(cap, thumbEl.nextSibling);
    }
  } else {
    var iconEl = document.getElementById("pIcon");
    if (iconEl && typeof ICONS !== "undefined" && ICONS[p.icon]) iconEl.innerHTML = ICONS[p.icon];
    // 화면이 없는 프로젝트(Teams 에이전트 등)는 안내 문구를 바꿈
    var noteEl = document.getElementById("pThumbNote");
    if (noteEl && p.thumbNote) noteEl.textContent = p.thumbNote;
  }

  /* ---------- 메타 표 ---------- */
  var metaItems = [
    ["기간", p.period],
    ["상태", p.status],
    ["역할", p.role.join(" · ")],
    ["분야", p.category.join(" · ")],
    ["기술 · AI", p.ai.join(", ") || "—"],
  ];
  metaItems.forEach(function (m) {
    var cell = document.createElement("div");
    cell.className = "meta-cell";
    cell.innerHTML = "<dt>" + m[0] + "</dt><dd>" + m[1] + "</dd>";
    metaEl.appendChild(cell);
  });

  /* ---------- 본문 섹션 (§8.3 구조) ---------- */
  function section(idxLabel, heading, html) {
    if (!html) return "";
    return (
      '<section class="detail-section">' +
      '<h2><span class="idx">' + idxLabel + "</span>" + heading + "</h2>" +
      html +
      "</section>"
    );
  }
  function para(text) { return text ? "<p>" + text + "</p>" : ""; }
  function list(items) {
    if (!items || !items.length) return "";
    return "<ul>" + items.map(function (i) { return "<li>" + i + "</li>"; }).join("") + "</ul>";
  }

  // 소개 영상 한 편 (누를 때만 받는다)
  function film(v) {
    return (
      '<figure class="film-frame"><video controls preload="none" playsinline' +
      (v.poster ? ' poster="' + v.poster + '"' : "") + '><source src="' + v.src + '" type="video/mp4" /></video>' +
      (v.caption ? "<figcaption>" + v.caption + "</figcaption>" : "") + "</figure>"
    );
  }

  // 갤러리 (여러 장 스크린샷)
  function gallery(items) {
    if (!items || !items.length) return "";
    return (
      '<div class="gallery">' +
      items
        .map(function (g) {
          return (
            '<figure><a href="' + g.src + '" target="_blank" rel="noopener" aria-label="원본 크기로 보기"><img src="' + g.src + '" alt="' + (g.caption || p.title + " 화면") +
            '" loading="lazy" /></a>' +
            (g.caption ? "<figcaption>" + g.caption + "</figcaption>" : "") +
            "</figure>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  // 섹션 번호를 있는 것만 세어 자동으로 매김
  var n = 0;
  function sec(heading, html) {
    if (!html) return "";
    n += 1;
    var label = n < 10 ? "0" + n : String(n);
    return section(label, heading, html);
  }

  bodyEl.innerHTML =
    sec("해결하려던 현장 문제", para(d.problem)) +
    sec("대상 사용자", para(d.users)) +
    sec("맡은 역할", para(d.roles)) +
    sec("주요 기능", list(d.features)) +
    sec("제작과 운영 과정", para(d.process)) +
    sec("시행착오와 개선", para(d.trial)) +
    sec("결과와 배운 점", para(d.result)) +
    sec("다른 방법은 없었을까", para(d.alternatives)) +
    sec("다음에 비슷한 일을 만나면", para(d.nextTime)) +
    sec("사용 기술과 AI", para(d.stack)) +
    (d.video ? sec("소개 영상", film(d.video)) : "") +
    (d.gallery && d.gallery.length ? sec("관련 화면", gallery(d.gallery)) : "") +
    (d.note ? '<p class="detail-note">' + d.note + "</p>" : "");

  /* ---------- 이전/다음 ---------- */
  var prev = publicProjects[idx - 1];
  var next = publicProjects[idx + 1];
  navEl.innerHTML =
    (prev
      ? '<a href="project.html?slug=' + prev.slug + '">← ' + prev.title + "</a>"
      : "<span></span>") +
    (next
      ? '<a href="project.html?slug=' + next.slug + '" style="text-align:right">' + next.title + " →</a>"
      : "<span></span>");
})();
