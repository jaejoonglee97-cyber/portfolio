/* 다국어 전환 · 한국어 원문을 미리 번역해 둔 문장으로 바꿔 끼운다
   - 언어: ?lang= → 저장된 값 → 한국어
   - 사전: assets/i18n/<lang>.js 가 window.I18N_DICT = { "한국어 원문": "번역" } 를 채운다
   - 데이터(data.js)는 I18N.applyData() 로 통째로, 화면에 박힌 문구는 DOM 을 훑어 바꾼다 */
(function () {
  var LANGS = [["ko", "한국어"], ["en", "English"], ["ja", "日本語"], ["zh", "中文"], ["es", "Español"]];
  var codes = LANGS.map(function (l) { return l[0]; });
  var q = null;
  try { q = new URLSearchParams(location.search).get("lang"); } catch (e) {}
  var saved = null;
  try { saved = localStorage.getItem("lang"); } catch (e) {}
  var lang = codes.indexOf(q) > -1 ? q : codes.indexOf(saved) > -1 ? saved : "ko";
  if (q && codes.indexOf(q) > -1) { try { localStorage.setItem("lang", q); } catch (e) {} }

  var root = document.documentElement;
  root.lang = lang === "zh" ? "zh-Hans" : lang;

  // 버튼과 언어별 줄바꿈 규칙 (사이트·강점 네트워크 페이지 공통이라 여기서 넣는다)
  var css =
    ".i18n-pending body{visibility:hidden}" +
    ".lang-switch{position:relative;margin-left:8px;flex:none}" +
    ".lang-switch.floating{position:fixed;top:14px;right:14px;z-index:50;margin:0}" +
    ".lang-btn{display:inline-flex;align-items:center;gap:7px;height:38px;padding:0 14px;border-radius:999px;cursor:pointer;" +
    "font:600 .86rem/1 inherit;color:var(--ink,#e6ebe8);background:var(--card,rgba(20,36,30,.72));border:1px solid var(--line,#2f4a40)}" +
    ".lang-btn:hover,.lang-btn[aria-expanded=true]{color:var(--teal,#34d399);border-color:var(--teal,#34d399)}" +
    ".lang-btn svg{width:17px;height:17px}" +
    ".lang-menu{position:absolute;right:0;top:calc(100% + 6px);min-width:132px;list-style:none;margin:0;padding:6px;border-radius:14px;z-index:60;" +
    "background:var(--card,#14241e);border:1px solid var(--line,#2f4a40);box-shadow:0 10px 30px rgba(0,0,0,.14)}" +
    ".lang-menu button{display:block;width:100%;text-align:left;padding:9px 12px;border:0;border-radius:9px;background:none;cursor:pointer;" +
    "font:500 .9rem/1.2 inherit;color:var(--ink,#e6ebe8)}" +
    ".lang-menu button:hover{background:var(--tint,rgba(52,211,153,.14))}" +
    ".lang-menu button[aria-selected=true]{color:var(--teal,#34d399);font-weight:700}" +
    "html:not([lang=ko]) .btn-pdf{display:none}" +
    // 다른 언어는 메뉴 글자가 길어서, 넓은 화면에서만 한 줄로 펴고 그보다 좁으면 모바일처럼 접는다
    "@media (min-width:1181px){html:not([lang=ko]) .site-header .nav{flex-wrap:nowrap;gap:0}html:not([lang=ko]) .nav a{padding:10px 7px;font-size:.82rem;white-space:nowrap}html:not([lang=ko]) .site-header .wrap{gap:10px}}" +
    "@media (min-width:801px) and (max-width:1180px){html:not([lang=ko]) .site-header .wrap{flex-wrap:wrap}" +
    "html:not([lang=ko]) .menu-toggle{display:inline-flex;align-items:center;order:2}" +
    "html:not([lang=ko]) .site-header .lang-switch{order:1;margin-left:auto}" +
    "html:not([lang=ko]) .site-header .nav{display:none;order:3;width:100%;margin-left:0;flex-direction:column;align-items:stretch;gap:0;padding:4px 0 14px}" +
    "html:not([lang=ko]) .site-header .nav.open{display:flex}" +
    "html:not([lang=ko]) .nav a{padding:10px 4px;border-bottom:1px solid var(--line);border-radius:0}" +
    "html:not([lang=ko]) .nav .theme-toggle{margin-top:12px;align-self:flex-start}}" +
    "html:lang(ja) *,html:lang(zh-Hans) *{word-break:normal!important;line-break:strict}" +
    "html:lang(ja) body{font-family:'Pretendard Variable',Pretendard,'Hiragino Sans','Yu Gothic UI',Meiryo,sans-serif}" +
    "html:lang(zh-Hans) body{font-family:'Pretendard Variable',Pretendard,'PingFang SC','Microsoft YaHei','Noto Sans SC',sans-serif}" +
    ".site-header .lang-switch{order:5}.site-header .nav{margin-left:auto}" +
    "@media (max-width:800px){.site-header .lang-switch{order:1;margin-left:auto}.site-header .menu-toggle{order:2}.site-header .nav{order:3;margin-left:0}" +
    ".lang-btn{height:36px;padding:0 12px}.lang-btn span{font-size:.8rem}}" +
    "@media print{.lang-switch{display:none}}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);
  var HANGUL = /[가-힣]/;
  // 꼬리말이 붙은 문구: "프로젝트 이름 + 카드" 처럼 앞은 데이터, 뒤는 고정 말
  var SUFFIX = ["| 이재중 포트폴리오", "대표 사진", "대표 화면", "현장 사진", "카드"];

  var I = (window.I18N = { lang: lang, langs: LANGS, dict: null });

  function norm(s) { return s.replace(/\s+/g, " ").trim(); }
  function look(s) {
    var d = I.dict || window.I18N_DICT;
    if (!d) return null;
    if (Object.prototype.hasOwnProperty.call(d, s)) return d[s];
    var n = norm(s);
    if (n !== s && Object.prototype.hasOwnProperty.call(d, n)) return d[n];
    return null;
  }
  // 숫자 하나만 달라진 문구("전체 27개" → "전체 28개")는 같은 번역에 숫자만 바꿔 쓴다
  var numIndex = null;
  function lookNumber(s) {
    var m = s.match(/\d+/g);
    if (!m || m.length !== 1) return null;
    if (!numIndex) {
      numIndex = {};
      var d = I.dict || window.I18N_DICT || {};
      Object.keys(d).forEach(function (k) {
        var a = k.match(/\d+/g), b = String(d[k]).match(/\d+/g);
        if (a && b && a.length === 1 && b.length === 1 && a[0] === b[0]) numIndex[k.replace(/\d+/, "#")] = d[k].replace(/\d+/, "#");
      });
    }
    var t = numIndex[s.replace(/\d+/, "#")];
    return t ? t.replace("#", m[0]) : null;
  }
  I.t = function (s) {
    if (lang === "ko" || typeof s !== "string" || !HANGUL.test(s)) return s;
    var r = look(s);
    if (r != null) return r;
    var n = norm(s);
    var byNum = lookNumber(n);
    if (byNum != null) return byNum;
    for (var i = 0; i < SUFFIX.length; i++) {
      var suf = SUFFIX[i];
      if (n.length > suf.length && n.slice(-suf.length) === suf) {
        var head = n.slice(0, -suf.length).trim(), tail = look(suf);
        if (tail != null) return I.t(head) + " " + tail;
      }
    }
    return s;
  };

  if (lang === "ko") { I.applyData = function () {}; return; }

  // 번역이 끝나기 전 한국어가 잠깐 보이지 않도록 숨겨 둔다(최대 1.5초)
  root.classList.add("i18n-pending");
  setTimeout(function () { root.classList.remove("i18n-pending"); }, 1500);
  document.write('<script src="assets/i18n/' + lang + '.js?v=4"><\/script>');

  I.applyData = function () {
    I.dict = window.I18N_DICT || {};
    function walk(o) {
      if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) o[i] = rep(o[i]); return o; }
      if (o && typeof o === "object") { for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) o[k] = rep(o[k]); }
      return o;
    }
    function rep(v) { return typeof v === "string" ? I.t(v) : walk(v); }
    ["STATS", "SITE", "PROJECTS", "STRENGTHS", "FLOW", "AI_FLOW", "MEDIA", "ACTIVITY"].forEach(function (name) {
      try { var o = (0, eval)(name); if (o) walk(o); } catch (e) {}
    });
  };

  // 화면에 박힌 문구 바꾸기
  var ATTRS = ["alt", "aria-label", "placeholder", "title", "content"];
  function fixText(node) {
    var v = node.nodeValue;
    if (!v || !HANGUL.test(v)) return;
    var p = node.parentNode;
    if (p && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(p.nodeName)) return;
    var r = I.t(norm(v));
    if (r !== norm(v)) {
      var lead = v.match(/^\s*/)[0], trail = v.match(/\s*$/)[0];
      // 번역문이 U+2060 으로 시작하면 앞말에 붙여 쓴다 (한국어의 띄어쓰기를 없앤다)
      if (r.charAt(0) === "\u2060") { lead = ""; r = r.slice(1); }
      node.nodeValue = lead + r + trail;
    }
  }
  function fixEl(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i], v = el.getAttribute && el.getAttribute(a);
      if (v && HANGUL.test(v)) { var r = I.t(v); if (r !== v) el.setAttribute(a, r); }
    }
  }
  function fixTree(n) {
    if (n.nodeType === 3) return fixText(n);
    if (n.nodeType !== 1) return;
    fixEl(n);
    var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    var c;
    while ((c = w.nextNode())) { if (c.nodeType === 3) fixText(c); else fixEl(c); }
  }
  I.fix = fixTree;

  function start() {
    I.dict = I.dict || window.I18N_DICT || {};
    fixTree(document.documentElement);
    if (HANGUL.test(document.title)) document.title = I.t(document.title);
    root.classList.remove("i18n-pending");
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.type === "characterData") fixText(m.target);
        else if (m.type === "attributes") fixEl(m.target);
        else m.addedNodes.forEach(fixTree);
      });
    }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

/* 언어 고르기 버튼 · 머리말(.site-header .wrap)이 있으면 그 안에, 없으면 오른쪽 위에 띄운다 */
(function () {
  var I = window.I18N;
  if (!I) return;
  function build() {
    var cur = I.langs.filter(function (l) { return l[0] === I.lang; })[0];
    var box = document.createElement("div");
    box.className = "lang-switch";
    box.setAttribute("data-i18n-skip", "");
    var globe = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3Z"/></svg>';
    box.innerHTML =
      '<button type="button" class="lang-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="Language">' + globe +
      "<span>" + cur[1] + "</span></button>" +
      '<ul class="lang-menu" role="listbox" hidden>' +
      I.langs.map(function (l) {
        return '<li><button type="button" role="option" data-lang="' + l[0] + '"' + (l[0] === I.lang ? ' aria-selected="true"' : "") + ">" + l[1] + "</button></li>";
      }).join("") + "</ul>";
    var host = document.querySelector(".site-header .wrap");
    if (host) {
      var menu = host.querySelector(".menu-toggle");
      host.insertBefore(box, menu || null);
    } else {
      box.classList.add("floating");
      document.body.appendChild(box);
    }
    var btn = box.querySelector(".lang-btn"), list = box.querySelector(".lang-menu");
    function open(v) { list.hidden = !v; btn.setAttribute("aria-expanded", v ? "true" : "false"); }
    btn.addEventListener("click", function (e) { e.stopPropagation(); open(list.hidden); });
    document.addEventListener("click", function () { open(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") open(false); });
    list.addEventListener("click", function (e) {
      var b = e.target.closest("[data-lang]");
      if (!b) return;
      var to = b.getAttribute("data-lang");
      try { localStorage.setItem("lang", to); } catch (x) {}
      // 지금 보고 있는 구역을 기억해 두고, 주소 끝의 #구역(예: #archive)은 뗀다
      // (그대로 두면 새 언어로 열 때마다 그 구역으로 뛰어간다)
      var here = "";
      document.querySelectorAll("section[id], [id].section").forEach(function (s) {
        if (s.getBoundingClientRect().top <= 120) here = s.id;
      });
      try { sessionStorage.setItem("langKeep", JSON.stringify({ id: here, path: location.pathname })); } catch (x) {}
      var u = new URL(location.href);
      if (to === "ko") u.searchParams.delete("lang"); else u.searchParams.set("lang", to);
      u.hash = "";
      location.href = u.toString();
    });
  }
  // 언어를 바꾼 뒤 열렸다면, 보던 구역으로 돌려놓는다
  function restore() {
    var keep = null;
    try { keep = JSON.parse(sessionStorage.getItem("langKeep") || "null"); sessionStorage.removeItem("langKeep"); } catch (x) {}
    if (!keep || keep.path !== location.pathname || !keep.id) return;
    var el = document.getElementById(keep.id);
    if (el) requestAnimationFrame(function () { el.scrollIntoView({ block: "start", behavior: "instant" }); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", restore);
  else restore();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
