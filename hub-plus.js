// My Hub 추가 기능: 🔔 내 알림 · 👤 공통 프로필 · 🔎 모든 앱 검색 (AI 요청 없음, 각 앱이 이미 만든 데이터만 읽음)
// 프로필은 이 기기(localStorage "hub.profile")에만 저장. 같은 주소(github.io)의 앱(데일리 브리프·웨일·FX·나들이 등)이 함께 읽습니다.
// Claude 비공개 페이지(PRV·채용·배당 등)는 주소가 달라 직접 못 읽으므로 '복사' 버튼으로 붙여 넣어 씁니다.
(() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const getJson = async (u) => { try { const r = await fetch(u, { cache: "no-store" }); return r.ok ? await r.json() : null; } catch { return null; } };
  const nzDay = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Pacific/Auckland" });
  const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`;
  const dDiff = (d) => Math.round((Date.parse(d) - Date.parse(nzDay())) / 864e5);

  // ---------- 공통 프로필 ----------
  const STAGES = ["한국에서 준비 중", "워크비자(AEWV·PSWV 등)", "거주비자 신청 중", "거주비자(RV)", "영주권(PRV)", "시민권"];
  function getProfile() {
    try { const p = JSON.parse(localStorage.getItem("hub.profile") || "null"); if (p && typeof p === "object") return p; } catch { /* 무시 */ }
    return { v: 1, stage: "", suburb: "", kids: [], tickers: [], dates: [], arrive: "", remit: 0 };
  }
  window.hubProfile = getProfile;
  const parseDates = (txt) => String(txt || "").split(/\n+/).map((l) => l.trim().match(/^(\d{4}-\d{2}-\d{2})\s+(.+)$/)).filter(Boolean).map((m) => ({ d: m[1], label: m[2].slice(0, 40) }));
  function drawProfile() {
    const p = getProfile(), box = document.getElementById("profBox");
    if (!box) return;
    const filled = [p.stage, p.suburb, (p.tickers || []).length, (p.dates || []).length].filter(Boolean).length;
    box.innerHTML = `<summary>👤 내 프로필 <small>${filled ? `${esc(p.stage || "")}${p.suburb ? " · " + esc(p.suburb) : ""}${(p.dates || []).length ? ` · 일정 ${p.dates.length}개` : ""}` : "모든 앱 공통 · 이 기기에만 저장"}</small></summary>
    <form id="profForm" class="prof">
      <label>비자 단계<select name="stage"><option value="">선택 안 함</option>${STAGES.map((s) => `<option${s === p.stage ? " selected" : ""}>${esc(s)}</option>`).join("")}</select></label>
      <label>사는(살 예정) 동네<input name="suburb" value="${esc(p.suburb)}" placeholder="예: Takapuna" autocomplete="off"></label>
      <label>자녀 나이 (쉼표로)<input name="kids" value="${esc((p.kids || []).join(", "))}" placeholder="예: 8, 11" inputmode="numeric"></label>
      <label>보유 종목 티커 (쉼표로)<input name="tickers" value="${esc((p.tickers || []).join(", "))}" placeholder="예: AAPL, MSFT, 005930" autocomplete="off"></label>
      <label>NZ 도착일·세금 거주 시작일<input name="arrive" type="date" value="${esc(p.arrive)}"></label>
      <label>매달 송금 계획 (원, 한국→NZ)<input name="remit" value="${p.remit || ""}" inputmode="numeric" placeholder="예: 3000000"></label>
      <label class="wide">챙길 날짜 (한 줄에 하나: 날짜 공백 이름) — 60일 안이면 🔔 알림에 D-day로 떠요
        <textarea name="dates" rows="4" placeholder="2027-03-01 여권 만료&#10;2027-01-15 경찰 증명서 유효 기간 끝&#10;2027-06-30 휴직 종료">${esc((p.dates || []).map((x) => `${x.d} ${x.label}`).join("\n"))}</textarea></label>
      <div class="pbtn"><button type="submit">저장</button><button type="button" data-copy>다른 앱용 복사</button><span class="pmsg" aria-live="polite"></span></div>
      <small>이 기기 브라우저에만 저장되고 어디에도 보내지 않아요. 같은 주소의 앱(데일리 브리프·웨일 레이더·FX Radar·주말 나들이·NZ Drive)이 이 값을 함께 씁니다.</small>
    </form>`;
    const f = box.querySelector("#profForm"), msg = f.querySelector(".pmsg");
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(f);
      const np = { v: 1, stage: fd.get("stage") || "", suburb: String(fd.get("suburb") || "").trim().slice(0, 40),
        kids: String(fd.get("kids") || "").split(/[,\s]+/).map(Number).filter((n) => Number.isFinite(n) && n >= 0 && n < 30),
        tickers: [...new Set(String(fd.get("tickers") || "").toUpperCase().split(/[,\s]+/).filter((t) => /^[A-Z0-9][A-Z0-9.\-]{0,9}$/.test(t)))],
        arrive: /^\d{4}-\d{2}-\d{2}$/.test(fd.get("arrive")) ? fd.get("arrive") : "",
        remit: Math.max(0, Math.round(Number(String(fd.get("remit") || "").replace(/[^\d]/g, "")) || 0)),
        dates: parseDates(fd.get("dates")), saved: new Date().toISOString() };
      try { localStorage.setItem("hub.profile", JSON.stringify(np)); msg.textContent = "저장됨 ✓"; } catch { msg.textContent = "이 브라우저에서는 저장할 수 없어요"; }
      drawProfile(); document.getElementById("profBox").open = true; refreshBell();
    });
    f.querySelector("[data-copy]").addEventListener("click", async () => {
      const txt = JSON.stringify(getProfile());
      try { await navigator.clipboard.writeText(txt); msg.textContent = "복사됨 — 비공개 도구의 '프로필 붙여넣기'에 넣으세요"; } catch { prompt("아래 내용을 복사하세요", txt); }
    });
  }

  // ---------- 🔔 내 알림 ----------
  const bells = new Map();   // key -> {icon, text, href, sub, order}
  window.hubBell = (key, icon, text, href, sub, order = 5) => { if (text) bells.set(key, { icon, text, href, sub, order }); else bells.delete(key); drawBell(); };
  function drawBell() {
    const box = document.getElementById("bell");
    if (!box) return;
    const xs = [...bells.values()].sort((a, b) => a.order - b.order);
    box.hidden = !xs.length;
    box.innerHTML = xs.length ? `<h2>🔔 내 알림 <small>${xs.length}건</small></h2>${xs.map((x) => `<a href="${esc(x.href || "#")}"${/^https?:/.test(x.href || "") ? ' target="_blank" rel="noopener"' : ""}><span class="bi" aria-hidden="true">${esc(x.icon)}</span><span><b>${esc(x.text)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</span></a>`).join("")}` : "";
  }
  async function refreshBell() {
    // 1) 내 챙길 날짜 D-day (60일 안, 지난 지 7일 이내)
    for (const k of [...bells.keys()]) if (k.startsWith("date:")) bells.delete(k);
    for (const x of getProfile().dates || []) {
      const n = dDiff(x.d);
      if (n <= 60 && n >= -7) window.hubBell(`date:${x.d}:${x.label}`, n < 0 ? "⌛" : n <= 14 ? "⏰" : "📅", `${x.label} ${n === 0 ? "D-day (오늘)" : n > 0 ? `D-${n}` : `${-n}일 지남`}`, "#profBox", `${md(x.d)} · 내 프로필의 챙길 날짜`, n <= 14 ? 1 : 6);
    }
    drawBell();
  }
  async function loadBellSources() {
    const [inz, brief] = await Promise.all([getJson("/News_Summary/data/inz-changes.json"), getJson("/News_Summary/data/latest.json")]);
    const since = new Date(Date.parse(nzDay()) - 7 * 864e5).toISOString().slice(0, 10);
    const entries = (inz?.entries || []).filter((e) => e.date >= since).sort((a, b) => b.date.localeCompare(a.date));
    const shown = new Set();
    entries.slice(0, 4).forEach((e) => {
      const f = (e.facts || [])[0];
      (e.facts || []).forEach((x) => shown.add(x.key));
      window.hubBell(`inz:${e.id}`, "🛂", `INZ 변경 · ${e.label}`, "/News_Summary/#tab=imm",
        `${md(e.date)} · ${f ? `${f.name}: ${f.before} → ${f.after}` : e.summary_ko || "공식 페이지 내용이 바뀜"}`, 2);
    });
    // FX Radar 정기 송금 계획: 예정일 3일 전부터
    try {
      const rp = JSON.parse(localStorage.getItem("fx.remitPlan") || "{}");
      if (rp.next && rp.nextAmt) {
        const n = dDiff(rp.next);
        if (n <= 3 && n >= -2) window.hubBell("fx-remit", "💸", `송금 예정 ${n === 0 ? "오늘" : n > 0 ? `D-${n}` : `${-n}일 지남`}: ${rp.dir === "kr2nz" ? Math.round(rp.nextAmt).toLocaleString("ko-KR") + "원" : "NZ$" + Math.round(rp.nextAmt).toLocaleString("en-NZ")}`, "/FX_Radar/#send", `${md(rp.next)} · ${rp.verdict || "FX Radar 정기 송금 계획"}`, 3);
      }
    } catch { /* 무시 */ }
    // FX Radar 연간 무증빙 송금 한도: 80%·100% (같은 기기의 송금 기록으로 FX Radar 가 계산해 둔 값)
    try {
      const ls = JSON.parse(localStorage.getItem("fx.limitState") || "{}");
      const stale = ls.mode !== "rolling" && ls.to && ls.to < nzDay();   // 해가 바뀌면 초기화
      if (ls.limit && ls.pct >= 80 && !stale) window.hubBell("fx-limit", ls.pct >= 100 ? "⛔" : "⚠️",
        ls.pct >= 100 ? "연간 무증빙 송금 한도를 다 썼어요" : `연간 송금 한도 ${Math.round(ls.pct)}% 사용 · 남은 US$${Math.round(ls.rem).toLocaleString("en-US")}`,
        "/FX_Radar/#send", `${ls.mode === "rolling" ? "최근 12개월" : "1월 1일 기준"} · 넘으면 은행 건당 US$5,000 이하 또는 증빙 송금만`, ls.pct >= 100 ? 1 : 3);
    } catch { /* 무시 */ }
    // 외국환거래규정 변경 감지(30일 안) → 송금 한도 숫자 재확인. 감지 이력이 없으면 최근 14일 안 시행된 개정만 안내
    const rw = await getJson("/FX_Radar/data/rules-watch.json");
    const rwh = rw?.history?.[0];
    if (rwh && dDiff(rwh.detected) >= -30) window.hubBell("fx-rules", "📜", `외국환거래규정 개정 감지 · 제${rwh.to?.no}호`, "/FX_Radar/#send", `${md(rwh.detected)} 감지 · 시행 ${rwh.to?.eff} · 송금 한도 숫자 확인 필요`, 2);
    else if (rw?.current?.eff && rw.reviewed_no !== rw.current.no && dDiff(rw.current.eff) >= -14) window.hubBell("fx-rules", "📜", `외국환거래규정 최근 개정 (시행 ${md(rw.current.eff)})`, "/FX_Radar/#send", `제${rw.current.no}호 · 무증빙 송금 한도가 바뀌었는지 확인 필요`, 6);
    // NZ Drive 면허 전환: 입국 12개월 마감 D-90 안 (전환 완료 전)
    try {
      const cv = JSON.parse(localStorage.getItem("nzdrive.v1") || "{}").convert;
      if (cv?.arrive && !cv.done?.card) {
        const d = new Date(cv.arrive + "T00:00:00Z"); d.setUTCFullYear(d.getUTCFullYear() + 1); d.setUTCDate(d.getUTCDate() - 1);
        const dl = d.toISOString().slice(0, 10), n = dDiff(dl);
        if (n <= 90) window.hubBell("drive-convert", "🪪", n < 0 ? `해외 면허 운전 기간 ${-n}일 지남 — NZ 면허 전환 필요` : `NZ 면허 전환 마감 D-${n}`, "/NZ-Drive/#/convert", `${md(dl)}까지 해외 면허로 운전 가능 · 체크리스트 ${Object.values(cv.done || {}).filter(Boolean).length}/7`, n <= 30 ? 1 : 4);
      }
    } catch { /* 무시 */ }
    // 주말 나들이: 목·금·토에 즐겨찾기·좋았던 곳(★4 이상) 중 예약이 필요한 곳
    const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(new Intl.DateTimeFormat("en-US", { timeZone: "Pacific/Auckland", weekday: "short" }).format(new Date()));
    if (dow >= 4) {
      let fav = [], vis = {};
      try { fav = JSON.parse(localStorage.getItem("daily-brief:leisure-fav") || "[]"); vis = JSON.parse(localStorage.getItem("daily-brief:leisure-visits") || "{}"); } catch { /* 무시 */ }
      const want = new Set([...fav, ...Object.keys(vis).filter((k) => (vis[k]?.s || 0) >= 4)]);
      if (want.size) {
        const lei = await getJson("/News_Summary/data/leisure.json");
        const bk = (lei?.facilities || []).filter((f) => want.has(f.id) && ["required", "recommended"].includes(f.details?.booking));
        if (bk.length) window.hubBell("leisure-book", "📞", `주말 예약 챙기기 ${bk.length}곳: ${bk.slice(0, 3).map((f) => f.name).join(", ")}${bk.length > 3 ? " 외" : ""}`, "/News_Summary/leisure.html", "주말 나들이 · 즐겨찾기·좋았던 곳 중 예약 필요", 4);
      }
    }
    (brief?.meta?.alerts || []).filter((a) => ![...shown].some((k) => a.key && k.includes(a.key))).slice(0, 3).forEach((a, i) =>
      window.hubBell(`alert:${i}`, "🚨", a.text, a.url || "/News_Summary/", "데일리 브리프 이민 알림", 2));
  }

  // ---------- 🔎 모든 앱 검색 ----------
  let index = null;
  async function buildIndex() {
    const [b, inz, lei, cal, gp, wh, ro, sv] = await Promise.all(["/News_Summary/data/latest.json", "/News_Summary/data/inz-changes.json", "/News_Summary/data/leisure.json",
      "/News_Summary/data/calendar.json", "/News_Summary/data/korean-gp.json", "/Whale_Radar/data/dashboard.json", "/Robotics_Radar/data/dashboard.json", "/SDV-Radar/data/dashboard.json"].map(getJson));
    const out = [];
    const add = (app, title, sub, href, text) => out.push({ app, title, sub, href, k: `${title} ${sub} ${text || ""}`.toLowerCase() });
    for (const [sid, s] of Object.entries(b?.sections || {})) for (const it of s.items || [])
      add("📰 데일리 브리프", it.title_ko, `${s.label || sid}${it.published_at ? " · " + md(String(it.published_at).slice(0, 10)) : ""}`, it.sources?.[0]?.url || "/News_Summary/", `${(it.summary_ko || []).join(" ")} ${it.original_title || ""} ${(it.tags || []).join(" ")}`);
    for (const e of inz?.entries || []) add("🛂 INZ 변경", e.label, `${md(e.date)} · ${(e.facts || []).map((f) => `${f.name} ${f.before}→${f.after}`).join(", ").slice(0, 90)}`, e.url || "/News_Summary/#tab=imm", e.summary_ko || "");
    for (const f of lei?.facilities || []) add("🌳 주말 나들이", f.name, `${f.area || ""} · ${f.kind || ""}`, "/News_Summary/leisure.html", (f.fees || []).map((x) => x.label).join(" "));
    for (const e of cal?.events || []) add("📅 행사·방학", e.title, `${md(e.date)}${e.end ? "~" + md(e.end) : ""}${e.place ? " · " + e.place : ""}`, e.url || "/News_Summary/leisure.html", e.note || "");
    for (const c of gp?.clinics || []) add("🩺 한국어 GP", c.name, `${c.status || ""} · ${c.address || ""}`, c.website || c.maps_url || "/News_Summary/", c.doctors || "");
    for (const i of wh?.investors || []) {
      add("🐋 웨일 레이더", i.name, i.firm || "", "/Whale_Radar/", "");
      for (const p of (i.positions || []).filter((x) => x.signal && x.signal !== "HOLD")) add("🐋 웨일 레이더", `${p.ticker || p.issuer} · ${i.name} ${p.label}`, `${p.issuer} · 비중 ${p.weight ?? "—"}%`, "/Whale_Radar/", p.ticker || "");
    }
    for (const n of (ro?.news || []).slice(0, 300)) add("🤖 로봇 레이더", n.title_ko || n.title, `${n.date || ""} · ${n.source || ""}`, n.url || "/Robotics_Radar/", n.summary_ko || "");
    for (const c of ro?.companies || []) add("🤖 로봇 레이더", `${c.name_ko || c.name} (${c.name})`, c.one_liner || "", "/Robotics_Radar/", c.listing?.ticker || "");
    for (const n of (sv?.news || []).slice(0, 300)) add("🚗 SDV 레이더", n.title_ko || n.title, `${n.date || ""} · ${n.source || ""}`, n.url || "/SDV-Radar/", n.summary_ko || "");
    for (const c of sv?.companies || []) add("🚗 SDV 레이더", `${c.name_ko || c.name} (${c.name})`, c.one_liner || "", "/SDV-Radar/", c.listing?.ticker || "");
    return out;
  }
  function search(q) {
    const res = document.getElementById("qres");
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) { res.innerHTML = ""; return; }
    const hits = index.filter((x) => terms.every((t) => x.k.includes(t)));
    const top = hits.slice(0, 40);
    res.innerHTML = hits.length ? `<small>${hits.length}건${hits.length > 40 ? " (앞 40건)" : ""}</small>${top.map((x) => `<a href="${esc(x.href)}"${/^https?:/.test(x.href) ? ' target="_blank" rel="noopener"' : ""}><span class="qa">${esc(x.app)}</span><b>${esc(x.title)}</b><small>${esc(x.sub)}</small></a>`).join("")}` : `<small>'${esc(q)}' 검색 결과가 없어요</small>`;
  }
  function initSearch() {
    const inp = document.getElementById("q");
    if (!inp) return;
    let tm = 0;
    const run = async () => { if (!index) { document.getElementById("qres").innerHTML = "<small>불러오는 중…</small>"; index = await buildIndex(); } search(inp.value); };
    inp.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(run, 200); });
    inp.addEventListener("focus", () => { if (!index) buildIndex().then((x) => { index = x; if (inp.value) search(inp.value); }); }, { once: true });
  }

  window.hubPlusInit = () => {
    document.getElementById("plus").hidden = false;
    drawProfile(); refreshBell(); loadBellSources(); initSearch();
  };
})();
