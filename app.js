/* MekeFlow AI v3 — Hikâye Odaklı Dijital İkiz Arayüzü
   Tüm sayısal veriler data/data.js dosyasından okunur (mekeflow_v4 çıktıları). */
(function () {
  const D = window.DATA;
  const isStatic = /[?&]static/.test(location.search);
  if (isStatic) document.documentElement.classList.add("static");

  const $ = (id) => document.getElementById(id);
  const tr = (v, n = 3) => Number(v).toLocaleString("tr-TR", { minimumFractionDigits: n, maximumFractionDigits: n });
  const int = (v) => Number(v).toLocaleString("tr-TR", { maximumFractionDigits: 0 });
  const pct = (v, n = 0) => "%" + Number(v).toLocaleString("tr-TR", { minimumFractionDigits: n, maximumFractionDigits: n });
  const sgn = (v, n = 0) => (v > 0 ? "+" : v < 0 ? "−" : "") + pct(Math.abs(v), n);
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

  const POL = {
    B0: { n: "B0 seviye aç/kapa", c: "#f97316" },
    B1: { n: "B1 sabit debi", c: "#94a3b8" },
    B2: { n: "B2 basit kural", c: "#10b981" },
    "B2+": { n: "B2+ güçlü kural", c: "#009c82" },
    MekeFlow: { n: "MekeFlow AI", c: "#38bdf8" },
  };
  const STATE = { "İZİN": "#10b981", "DİKKAT": "#f59e0b", "BEKLET": "#f97316", "DURDUR": "#f43f5e" };
  const NS = "http://www.w3.org/2000/svg";

  /* ---------- Tema, Video Modu & Scroll ---------- */
  const themeBtn = $("themeToggle");
  function setTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    themeBtn.textContent = t === "dark" ? "☀️" : "🌙";
    try { localStorage.setItem("mekeflow_theme", t); } catch (e) {}
  }
  let savedTheme = null; try { savedTheme = localStorage.getItem("mekeflow_theme"); } catch (e) {}
  if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
  themeBtn.onclick = () => setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");

  $("videoModeBtn").onclick = () => {
    const on_ = document.body.classList.toggle("video-mode");
    $("videoModeBtn").textContent = on_ ? "⏹ Video Modu: AÇIK" : "🎬 Video Modu";
  };

  window.addEventListener("scroll", () => {
    const h = document.documentElement;
    $("scrollProgress").style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight || 1)) * 100 + "%";
  }, { passive: true });

  const revObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("in"); });
  }, { threshold: 0.08 });
  document.querySelectorAll(".reveal").forEach((el_) => revObs.observe(el_));

  const navLinks = [...document.querySelectorAll("#mainNav a")];
  const secObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
    });
  }, { rootMargin: "-35% 0px -55% 0px" });
  document.querySelectorAll("main section[id]").forEach((s) => secObs.observe(s));

  /* ---------- Yardımcılar ---------- */
  const tip = $("tip");
  function showTip(ev, html) {
    tip.innerHTML = html; tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = ev.clientX + 14, y = ev.clientY + 14;
    if (x + w > innerWidth - 10) x = ev.clientX - w - 14;
    if (y + h > innerHeight - 10) y = ev.clientY - h - 14;
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  const hideTip = () => (tip.hidden = true);

  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function countUp(node, target, fmt) {
    if (!node) return;
    if (isStatic) { node.textContent = fmt(target); return; }
    const start = performance.now(), dur = 700;
    function tick(now) {
      const p = Math.min(1, (now - start) / dur);
      node.textContent = fmt(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function barRows(host, rows, max) {
    host.innerHTML = "";
    rows.forEach((r) => {
      const d = document.createElement("div");
      d.className = "bar-row";
      d.innerHTML = `<span class="nm">${r.name}</span><span class="tr"><span class="fi" style="display:block;width:${isStatic ? (100 * r.value) / max : 0}%;background:${r.color}"></span></span><span class="vl">${r.label}</span>`;
      host.appendChild(d);
      if (!isStatic) requestAnimationFrame(() => requestAnimationFrame(() => { d.querySelector(".fi").style.width = Math.max(1.5, (100 * r.value) / max) + "%"; }));
    });
  }

  function seg(host, items, onPick, firstOn = 0) {
    host.innerHTML = "";
    items.forEach((it, i) => {
      const b = document.createElement("button");
      b.textContent = it.label; if (i === firstOn) b.className = "on";
      b.onclick = () => { host.querySelectorAll("button").forEach((x) => x.classList.remove("on")); b.classList.add("on"); onPick(it.key); };
      host.appendChild(b);
    });
  }

  /* ---------- 1. HİKÂYE / HERO ---------- */
  let heroFlow = "bugun_4500_E", heroForecast = "persistence";
  function renderHero() {
    const y = D.yillik[`${heroFlow}|${heroForecast}`];
    const vsB1 = (1 - y.MekeFlow.tl_m3 / y.B1.tl_m3) * 100;
    const refK = y["B2+"] ? "B2+" : "B2";
    const add = (1 - y.MekeFlow.tl_m3 / y[refK].tl_m3) * 100;
    const bypassRed = (1 - D.guardrail.baypas.MekeFlow / D.guardrail.baypas.B0) * 100;

    countUp($("storyPct"), vsB1, (v) => pct(v, 0));
    countUp($("stMF"), vsB1, (v) => pct(v, 0));
    countUp($("stAdd"), add, (v) => pct(v, 1));
    $("stBypass").textContent = "−" + pct(bypassRed, 1);

    const polKeys = ["B0", "B1", "B2", ...(y["B2+"] ? ["B2+"] : []), "MekeFlow"];
    const max = Math.max(...polKeys.map((k) => y[k].tl_m3));
    barRows($("heroBars"), polKeys.map((k) => ({
      name: POL[k].n, color: POL[k].c, value: y[k].tl_m3, label: tr(y[k].tl_m3) + " TL",
    })), max * 1.04);

    $("heroMetricsStrip").innerHTML = [
      `Yıllık aktarım: <b>${tr(y.MekeFlow.aktarilan_m3 / 1e6, 2)} milyon m³</b>`,
      `Şebeke enerjisi: <b>${tr(y.B1.sebeke_kwh_m3)} → ${tr(y.MekeFlow.sebeke_kwh_m3)} kWh/m³</b>`,
      `Toplam enerji: <b>${tr(y[refK].kwh_m3)} (${refK}) → ${tr(y.MekeFlow.kwh_m3)} kWh/m³</b>`,
      `Güneş tahmini: <b>${heroForecast === "persistence" ? "Dünün aynı saati (gerçekçi)" : "Mükemmel tahmin (üst sınır)"}</b>`,
    ].map((t) => `<span class="hm-pill">${t}</span>`).join("");

    $("heroNote").textContent = `v4.1 2025 saatlik simülasyonu. Sabit işletmeye (B1) göre ${pct(vsB1, 1)}, güçlü ön boşaltmalı kurala (${refK}) göre ${pct(add, 1)} maliyet farkı.`;
  }
  seg($("segSenaryo"), [
    { key: "bugun_4500_E", label: "Bugünkü akış · 4.500 m³/gün" },
    { key: "tasarim_6937_B", label: "Tasarım akışı · 6.937 m³/gün" },
  ], (k) => { heroFlow = k; renderHero(); });
  seg($("segTahmin"), [
    { key: "persistence", label: "Gerçekçi tahmin" },
    { key: "perfect", label: "Üst sınır" },
  ], (k) => { heroForecast = k; renderHero(); });
  renderHero();

  /* ---------- 2. PATLATILMIŞ ÇÖZÜM ŞEMASI (EXPLODED VIEW) ---------- */
  const LAYERS = [
    {
      badge: "KATMAN 1 · TEMEL VERİ & FİZİK",
      title: "Gerçek Meteoroloji + Hidrolik Fizik",
      desc: "Simülasyon sentetik hava uydurmaz. 2015–2025 saatlik ERA5/ERA5-Land verisi, EPDK 2026 üç zamanlı tarifesi ve Darcy–Weisbach sürtünme kaybı fiziği üzerine kuruludur. Eksik veri varsa sistem durur.",
      inp: "ERA5 ışınım/yağış/sıcaklık, EPDK tarife saatleri, DN400 8,6 km boru fiziği",
      out: "Saatlik güneş gücü (kW), enerji yoğunluğu (kWh/m³) ve şebeke fiyatı",
      metric: "Parametrik çekirdek: pompa eğrisi ve depo hacmi değiştiğinde başka bir şehrin hattına anında uyarlanır.",
    },
    {
      badge: "KATMAN 2 · YAPAY ZEKÂ (OPTİMİZASYON)",
      title: "24 Saat Kayan Ufuklu Pompa Planlama",
      desc: "Her saat önündeki 24 saati doğrusal programlamayla çözer: 0, 1 veya 2 paralel pompadan hangisinin çalışacağına güneş üretimi, tarife, depo bandı (%10–%90) ve sulama penceresini birlikte görerek karar verir.",
      inp: "Depo seviyesi, güneş tahmini, 3 zamanlı tarife, sulama penceresi, guardrail izni",
      out: "Saatlik pompa modu (0 / 1 / 2 pompa) ve minimum maliyetli çalışma çizelgesi",
      metric: "v4.1 dürüst kıyas: Sabit işletmeye (B1) göre %16, güçlü B2+ kuralına göre %1,3–5,1 ek kazanç. Asıl belirleyici depo hacmi; toolkit.py ile her hatta saatler içinde uygulanır.",
    },
    {
      badge: "KATMAN 3 · SABİT GÜVENLİK KALKANI (AI DEĞİL)",
      title: "Kalite Guardrail'i (Değiştirilemez Kural)",
      desc: "Su kalitesi asla yapay zekânın takdirine bırakılmaz. TP, TN, EC ve sensör sağlığı sınır dışındaysa aktarım otomatik bekletilir veya durdurulur; optimizasyon sadece izin verilen pencerede çalışır.",
      inp: "TP (2 mg/L), TN (15 mg/L), EC ve sensör kopma/donma kontrolleri",
      out: "İZİN / DİKKAT / BEKLET / DURDUR durumu ve mevcut deşarj hattına güvenli baypas",
      metric: "Kontrollü 4 olay haftasında MekeFlow, B0'a göre 536 m³ (%22,5) daha az su baypas eder.",
    },
    {
      badge: "KATMAN 4 · YAPAY ZEKÂ (ERKEN UYARI)",
      title: "CUSUM ile Pompa & Sensör Arıza Ayrımı",
      desc: "Enerji artığı yükselip kütle dengesi bozulmuyorsa pompa aşınması; kütle dengesi de bozuluyorsa debimetre hatasıdır. Böylece operatör sağlam pompayı yanlışlıkla durdurmaz.",
      inp: "Pompa gücü (kW), debimetre (m³/sa) ve depo seviyesi (%) zaman serileri",
      out: "Erken alarm, arıza ailesi (pompa vs sensör) ve yedek pompaya geçiş önerisi",
      metric: "Seviye sensörü donmasında %60 yakalama (basit kural %2). AR1 gürültüdeki yanlış alarm açık sorun olarak raporlanır.",
    },
  ];
  function renderLayer(idx) {
    const L = LAYERS[idx];
    document.querySelectorAll(".ex-layer").forEach((b, i) => b.classList.toggle("active", i === idx));
    $("explodedDetail").innerHTML = `
      <span class="ed-badge">${L.badge}</span>
      <h3 class="ed-title">${L.title}</h3>
      <p class="muted" style="margin:0;font-size:14.5px;color:var(--ink2)">${L.desc}</p>
      <div class="ed-io">
        <div class="ed-box"><b>Girdi</b>${L.inp}</div>
        <div class="ed-box"><b>Çıktı</b>${L.out}</div>
      </div>
      <div class="ed-metric"><b>Meke Vakası Etkisi:</b> ${L.metric}</div>
    `;
  }
  document.querySelectorAll(".ex-layer").forEach((b) => { b.onclick = () => renderLayer(Number(b.dataset.layer)); });
  renderLayer(1); // Default highlight: AI Optimizasyon

  /* ---------- HİDROLİK & TAMPON GRAFİKLERİ ---------- */
  (function drawHydraulic() {
    const host = $("chHydraulic");
    const Wd = 480, Ht = 210, L = 50, R = 20, T = 20, B = 38;
    const svg = el("svg", { viewBox: `0 0 ${Wd} ${Ht}` }, host);
    const items = [
      { lbl: "1 Pompa (216 m³/sa)", friction: 4.5, sec: 0.158, c: "#10b981" },
      { lbl: "2 Paralel (432 m³/sa)", friction: D.surtunme[1], sec: 0.174, c: "#f97316" },
    ];
    const maxF = 20, yy = (v) => Ht - B - ((Ht - T - B) * v) / maxF, g = el("g", { class: "axis" }, svg);
    for (let t = 0; t <= 4; t++) {
      const v = (maxF * t) / 4;
      el("line", { x1: L, x2: Wd - R, y1: yy(v), y2: yy(v), class: "grid-line" }, g);
      el("text", { x: L - 8, y: yy(v) + 4, "text-anchor": "end" }, g).textContent = v + " m";
    }
    items.forEach((it, idx) => {
      const cx = L + 95 + idx * 195, h = Ht - B - yy(it.friction);
      const r = el("rect", { x: cx - 38, y: yy(it.friction), width: 76, height: h, rx: 8, fill: it.c, opacity: 0.9 }, svg);
      el("text", { x: cx, y: yy(it.friction) - 7, "text-anchor": "middle", fill: it.c, "font-size": 13, "font-weight": 700 }, svg).textContent = `~${tr(it.friction, 1)} m kayıp`;
      el("text", { x: cx, y: Ht - 18, "text-anchor": "middle" }, g).textContent = it.lbl;
      el("text", { x: cx, y: Ht - 4, "text-anchor": "middle", fill: "#94a3b8", "font-size": 10.5 }, svg).textContent = `Özgül enerji ~${tr(it.sec, 3)} kWh/m³`;
      r.addEventListener("mousemove", (ev) => showTip(ev, `<b>${it.lbl}</b><br>Sürtünme kaybı: <b>${tr(it.friction, 1)} m</b><br>Özgül enerji: <b>${tr(it.sec, 3)} kWh/m³</b>`));
      r.addEventListener("mouseleave", hideTip);
    });
  })();

  (function drawBuffer() {
    const host = $("chBuffer"), vols = ["250 m³", "500 m³", "1000 m³", "2000 m³", "5000 m³"];
    const dToday = vols.map((v) => D.tampon_saat[`${v} | 4500 m³/gün`]);
    const dDesign = vols.map((v) => D.tampon_saat[`${v} | 6937 m³/gün`]);
    const Wd = 480, Ht = 210, L = 44, R = 16, T = 22, B = 32, maxV = 24;
    const svg = el("svg", { viewBox: `0 0 ${Wd} ${Ht}` }, host);
    const yy = (v) => Ht - B - ((Ht - T - B) * v) / maxV, g = el("g", { class: "axis" }, svg);
    for (let t = 0; t <= 4; t++) {
      const v = (maxV * t) / 4;
      el("line", { x1: L, x2: Wd - R, y1: yy(v), y2: yy(v), class: "grid-line" }, g);
      el("text", { x: L - 6, y: yy(v) + 4, "text-anchor": "end" }, g).textContent = v + " sa";
    }
    const bw = (Wd - L - R) / vols.length;
    vols.forEach((v, i) => {
      const x0 = L + i * bw + 12, w = (bw - 28) / 2;
      const r1 = el("rect", { x: x0, y: yy(dToday[i]), width: w, height: Ht - B - yy(dToday[i]), rx: 4, fill: "#38bdf8" }, svg);
      const r2 = el("rect", { x: x0 + w + 4, y: yy(dDesign[i]), width: w, height: Ht - B - yy(dDesign[i]), rx: 4, fill: "#009c82" }, svg);
      el("text", { x: x0 + w + 2, y: Ht - 10, "text-anchor": "middle" }, g).textContent = v;
      [r1, r2].forEach((r) => {
        r.addEventListener("mousemove", (ev) => showTip(ev, `<b>Depo: ${v}</b><br><span style="color:#38bdf8">●</span> 4.500 m³/gün: <b>${tr(dToday[i], 1)} sa</b><br><span style="color:#009c82">●</span> 6.937 m³/gün: <b>${tr(dDesign[i], 1)} sa</b>`));
        r.addEventListener("mouseleave", hideTip);
      });
    });
    el("rect", { x: L + 8, y: 4, width: 10, height: 10, rx: 2, fill: "#38bdf8" }, svg);
    el("text", { x: L + 22, y: 13, fill: "#94a3b8", "font-size": 11 }, svg).textContent = "4.500 m³/gün";
    el("rect", { x: L + 115, y: 4, width: 10, height: 10, rx: 2, fill: "#009c82" }, svg);
    el("text", { x: L + 129, y: 13, fill: "#94a3b8", "font-size": 11 }, svg).textContent = "6.937 m³/gün";
  })();

  /* ---------- 3. CANLI DİJİTAL İKİZ SİMÜLATÖRÜ ---------- */
  const W = D.hafta, N = W.saat.length;
  let simPol = "MekeFlow", simIdx = 12, simPlaying = false, simTimer = null, simSpeed = 1;
  const speeds = [1, 2, 4];

  function updateTwin(i) {
    simIdx = ((i % N) + N) % N;
    $("simSlider").value = simIdx;
    const polData = W.politikalar[simPol];
    const q = polData.pompalanan[simIdx], lvl = polData.seviye[simIdx], sol = W.gunes_kw[simIdx], pr = W.fiyat[simIdx], irr = W.sulama_penceresi[simIdx];

    const fillH = Math.max(4, (lvl / 100) * 114), fillY = 244 - fillH;
    $("twTankFill").setAttribute("y", fillY); $("twTankFill").setAttribute("height", fillH);
    $("twTankWave").setAttribute("d", `M170 ${fillY} Q195 ${fillY - 5} 220 ${fillY} T278 ${fillY} L278 250 L170 250 Z`);
    $("twTankPct").textContent = `%${Math.round(lvl)}`;

    const solNorm = Math.min(1, sol / 1000);
    $("twSolarTxt").textContent = `${int(sol)} kW`;
    $("twSunGlow").setAttribute("opacity", (0.08 + solNorm * 0.45).toFixed(2));
    $("twSunGlow").setAttribute("r", (14 + solNorm * 14).toFixed(1));
    $("twSunRays").setAttribute("opacity", sol > 10 ? "1" : "0.15");
    $("twWireSolar").classList.toggle("active-solar", sol > 20 && q > 5);

    $("twTariffTxt").textContent = `${tr(pr, 2)} TL/kWh`;
    const isPeak = pr >= 5.0, isMid = pr >= 3.2 && pr < 5.0;
    $("twTariffBadge").setAttribute("fill", isPeak ? "#f43f5e" : isMid ? "#f59e0b" : "#10b981");
    $("twTariffTag").textContent = isPeak ? "PUANT" : isMid ? "GÜNDÜZ" : "GECE";
    $("twWireGrid").classList.toggle("active-grid", q > 5 && sol < 80);

    const p1On = q > 10, p2On = q > 300;
    $("twPump1").classList.toggle("pump-on", p1On); $("twPump2").classList.toggle("pump-on", p2On);
    const flowClass = p2On ? "p2" : p1On ? "p1" : "";
    ["twPipePre", "twPipeMain", "twPipeLake"].forEach((id) => { const n_ = $(id); n_.classList.remove("p1", "p2"); if (flowClass) n_.classList.add(flowClass); });
    $("twFlowTxt").textContent = `${int(q)} m³/sa`;
    $("twPipeIrr").classList.toggle("on", irr); $("twIrrTxt").textContent = irr ? "Açık (pencere)" : "Kapalı";

    $("simClock").textContent = W.saat[simIdx];
    $("telFlow").textContent = `${int(q)} m³/sa`;
    $("telLevel").textContent = `%${tr(lvl, 1)}`;
    $("telSolar").textContent = `${int(sol)} kW`;
    $("telPrice").textContent = `${tr(pr, 2)} TL/kWh`;
    $("telMode").textContent = p2On ? "2 Pompa (Paralel)" : p1On ? "1 Pompa (Tekil)" : "Beklemede (0)";

    let msg = "";
    if (simPol === "MekeFlow") {
      if (p2On && sol > 200) msg = "Güneş zirvede · MekeFlow 2 pompayla bedava/ucuz enerjiyi değerlendiriyor.";
      else if (!p1On && isPeak) msg = "Puant tarife · MekeFlow pompaları durdurdu, suyu depoda bekletiyor.";
      else if (p1On && !isPeak) msg = "Uygun saat · Tek pompa düşük sürtünme kaybıyla çalışıyor.";
      else msg = "Depo bandı (%10–%90) korunarak saatlik optimum plan uygulanıyor.";
    } else {
      msg = p1On ? "B0 kuralı: Depo üst eşikte, saat/fiyat gözetmeden pompalıyor." : "B0 kuralı: Depo alt eşikte, dolmasını bekliyor.";
    }
    $("simStatusMsg").textContent = msg;
  }

  function startSim() { if (simTimer) clearInterval(simTimer); simPlaying = true; $("btnSimPlay").textContent = "⏸ Duraklat"; simTimer = setInterval(() => updateTwin(simIdx + 1), Math.round(520 / simSpeed)); }
  function stopSim() { simPlaying = false; if (simTimer) clearInterval(simTimer); $("btnSimPlay").textContent = "▶ Oynat"; }
  $("btnSimPlay").onclick = () => (simPlaying ? stopSim() : startSim());
  $("btnSimSpeed").onclick = () => { simSpeed = speeds[(speeds.indexOf(simSpeed) + 1) % speeds.length]; $("btnSimSpeed").textContent = simSpeed + "x"; if (simPlaying) startSim(); };
  $("simSlider").oninput = (e) => updateTwin(Number(e.target.value));
  seg($("segSimPol"), [{ key: "MekeFlow", label: "MekeFlow AI" }, { key: "B0", label: "B0 Seviye Aç/Kapa" }], (k) => { simPol = k; updateTwin(simIdx); });
  updateTwin(12);

  /* ---------- ÇİZGİ GRAFİK MOTORU ---------- */
  const syncGroups = {};
  function lineChart(host, o) {
    host.innerHTML = "";
    const Wd = 960, Ht = o.h || 220, L = 48, R = o.right ? 48 : 12, T = 12, B = 28;
    const svg = el("svg", { viewBox: `0 0 ${Wd} ${Ht}`, role: "img" }, host);
    const n = o.n, x = (i) => L + ((Wd - L - R) * i) / (n - 1);
    const sc = (a, v) => Ht - B - ((Ht - T - B) * (v - a.min)) / (a.max - a.min || 1);
    const g = el("g", { class: "axis" }, svg);

    for (let t = 0; t <= 4; t++) {
      const v = o.l.min + ((o.l.max - o.l.min) * t) / 4, yy = sc(o.l, v);
      el("line", { x1: L, x2: Wd - R, y1: yy, y2: yy, class: "grid-line" }, g);
      el("text", { x: L - 7, y: yy + 4, "text-anchor": "end" }, g).textContent = int(v);
      if (o.right) el("text", { x: Wd - R + 7, y: yy + 4 }, g).textContent = int(o.r.min + ((o.r.max - o.r.min) * t) / 4);
    }
    (o.ticks || []).forEach((tk) => {
      el("line", { x1: x(tk.i), x2: x(tk.i), y1: T, y2: Ht - B, class: "grid-line" }, g);
      el("text", { x: x(tk.i) + 3, y: Ht - 8 }, g).textContent = tk.t;
    });
    (o.hMarks || []).forEach((hm) => {
      const yy = sc(o.l, hm.v);
      el("line", { x1: L, x2: Wd - R, y1: yy, y2: yy, stroke: hm.c || "#f59e0b", "stroke-dasharray": "5 4", "stroke-width": 1.2, opacity: 0.7 }, svg);
    });
    (o.bands || []).forEach((b) => el("rect", { x: x(b[0]), y: T, width: Math.max(2, x(b[1]) - x(b[0])), height: Ht - T - B, fill: b[2] || o.bandColor || "#f43f5e", opacity: b[3] || 0.16 }, svg));
    (o.marks || []).forEach((m) => {
      el("line", { x1: x(m.i), x2: x(m.i), y1: T, y2: Ht - B, stroke: "#94a3b8", "stroke-dasharray": "5 4", "stroke-width": 1.5 }, svg);
      el("text", { x: x(m.i) + 5, y: T + 13, fill: "#cbd5e1", "font-size": 11, "font-weight": 600 }, svg).textContent = m.t;
    });

    o.series.forEach((s) => {
      const a = s.axis === "r" ? o.r : o.l;
      let d = "";
      s.vals.forEach((v, i) => {
        const X = x(i), Y = sc(a, Math.max(a.min, Math.min(a.max, v)));
        if (s.step) d += (i ? `H${X}V${Y}` : `M${X} ${Y}`); else d += (i ? "L" : "M") + X + " " + Y;
      });
      if (s.area) el("path", { d: d + `V${Ht - B}H${L}Z`, fill: s.color, opacity: s.areaOpacity || 0.24 }, svg);
      if (!s.area || s.stroke) el("path", {
        d, fill: "none", stroke: s.color, "stroke-width": s.w || 2.1, "stroke-linejoin": "round",
        "stroke-dasharray": s.dash || "", opacity: s.opacity || 1, class: o.animate && !isStatic ? "draw-anim" : "",
      }, svg);
    });

    const vline = el("line", { y1: T, y2: Ht - B, stroke: "#38bdf8", "stroke-width": 1.4, opacity: 0 }, svg);
    const cap = el("rect", { x: L, y: T, width: Wd - L - R, height: Ht - T - B, fill: "transparent", style: "cursor:crosshair" }, svg);
    const setCursor = (i) => { if (i === null) { vline.setAttribute("opacity", 0); return; } vline.setAttribute("x1", x(i)); vline.setAttribute("x2", x(i)); vline.setAttribute("opacity", 0.75); };
    if (o.sync) { syncGroups[o.sync] = syncGroups[o.sync] || []; syncGroups[o.sync].push(setCursor); }

    cap.addEventListener("mousemove", (ev) => {
      const r = svg.getBoundingClientRect(), px = ((ev.clientX - r.left) / r.width) * Wd;
      const i = Math.max(0, Math.min(n - 1, Math.round(((px - L) / (Wd - L - R)) * (n - 1))));
      if (o.sync) syncGroups[o.sync].forEach((fn) => fn(i)); else setCursor(i);
      showTip(ev, `<b>${o.label(i)}</b><br>` + o.series.map((s) => `<span style="color:${s.color}">●</span> ${s.name}: <b>${s.fmt ? s.fmt(s.vals[i]) : tr(s.vals[i], 1)}</b>`).join("<br>"));
    });
    cap.addEventListener("mouseleave", () => { hideTip(); if (o.sync) syncGroups[o.sync].forEach((fn) => fn(null)); else setCursor(null); });
  }

  /* ---------- 4. HAFTALIK SENKRONİZE ÇİZELGE ---------- */
  const availPols = Object.keys(POL).filter((k) => W.politikalar[k]);
  const on = { B0: true, B1: false, B2: false, "B2+": true, MekeFlow: true };
  let weekHours = 48;
  const legend = $("legendPol");
  availPols.forEach((k) => {
    const l = document.createElement("label");
    l.innerHTML = `<input type="checkbox" ${on[k] ? "checked" : ""}><span class="sw" style="background:${POL[k].c}"></span>${POL[k].n}`;
    l.querySelector("input").onchange = (e) => { on[k] = e.target.checked; drawWeek(); };
    legend.appendChild(l);
  });
  const dayTicks = [];
  W.saat.forEach((s, i) => { if (i % 24 === 0) dayTicks.push({ i, t: s.slice(0, 5) }); });

  function buildWeekView(hours) {
    const nW = Math.min(N, hours), ticks = [], step = hours <= 24 ? 3 : hours <= 48 ? 6 : 24;
    for (let i = 0; i < nW; i += step) ticks.push({ i, t: hours <= 48 ? W.saat[i].slice(6) + (i % 24 === 0 ? ` (${W.saat[i].slice(0, 5)})` : "") : W.saat[i].slice(0, 5) });
    const irrB = []; let s0 = null;
    for (let i = 0; i < nW; i++) { const v = W.sulama_penceresi[i]; if (v && s0 === null) s0 = i; if ((!v || i === nW - 1) && s0 !== null) { irrB.push([s0, i, "#10b981", 0.13]); s0 = null; } }
    return { nW, ticks, irrB };
  }

  function drawWeek() {
    syncGroups["week"] = [];
    const keys = availPols.filter((k) => on[k]), { nW, ticks, irrB } = buildWeekView(weekHours);
    lineChart($("chPump"), {
      n: nW, l: { min: 0, max: 450 }, ticks, bands: irrB, sync: "week", label: (i) => W.saat[i] + (W.sulama_penceresi[i] ? " · 🌿 Sulama" : ""),
      series: keys.map((k) => ({
        name: POL[k].n, color: POL[k].c, vals: W.politikalar[k].pompalanan.slice(0, nW), step: true,
        area: k === "MekeFlow", areaOpacity: 0.16, stroke: true, w: k === "MekeFlow" ? 2.8 : 1.6, dash: k === "B0" ? "5 3" : "", opacity: k === "MekeFlow" ? 1 : 0.78,
        fmt: (v) => tr(v, 0) + " m³/sa",
      })),
    });
    lineChart($("chLevel"), {
      n: nW, l: { min: 0, max: 100 }, ticks, sync: "week", h: 195, hMarks: [{ v: 10 }, { v: 90 }], label: (i) => W.saat[i],
      series: keys.map((k) => ({ name: POL[k].n, color: POL[k].c, vals: W.politikalar[k].seviye.slice(0, nW), w: k === "MekeFlow" ? 2.8 : 1.7, opacity: k === "MekeFlow" ? 1 : 0.8, fmt: (v) => tr(v, 1) + " %" })),
    });
    lineChart($("chPrice"), {
      n: nW, l: { min: 0, max: 8 }, r: { min: 0, max: Math.ceil(Math.max(...W.gunes_kw) / 100) * 100 }, right: true, ticks, sync: "week", h: 190, label: (i) => W.saat[i],
      series: [
        { name: "Pompalara kalan güneş", color: "#f59e0b", vals: W.gunes_kw.slice(0, nW), axis: "r", area: true, step: true, fmt: (v) => int(v) + " kW" },
        { name: "Şebeke fiyatı", color: "#e2e8f0", vals: W.fiyat.slice(0, nW), step: true, w: 1.9, fmt: (v) => tr(v, 2) + " TL/kWh" },
      ],
    });
    const rows = availPols.map((k) => ({ k, m: W.politikalar[k].metrik })), base = W.politikalar.B1.metrik;
    $("tblWeek").innerHTML = `<tr><th>Politika</th><th class="r">Aktarılan (m³)</th><th class="r">Şebeke kWh/m³</th><th class="r">TL/m³</th><th class="r">B1'e göre TL/m³</th></tr>` +
      rows.map(({ k, m }) => `<tr class="${k === "MekeFlow" ? "hi" : ""}"><td><span class="sw" style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${POL[k].c};margin-right:7px"></span>${POL[k].n}</td><td class="r">${int(m.aktarilan_m3)}</td><td class="r">${tr(m.sebeke_kwh_m3)}</td><td class="r">${tr(m.tl_m3)}</td><td class="r">${k === "B1" ? "—" : `<span class="${m.tl_m3 < base.tl_m3 ? "pos" : "neg"}">${sgn(((m.tl_m3 / base.tl_m3) - 1) * 100, 1)}</span>`}</td></tr>`).join("");
  }
  seg($("segWeekRange"), [{ key: 24, label: "24 Saat" }, { key: 48, label: "48 Saat (Net)" }, { key: 168, label: "Tüm Hafta (7 Gün)" }], (k) => { weekHours = k; drawWeek(); }, 1);
  drawWeek();

  /* ---------- 5. 36 SENARYO ISI HARİTASI ---------- */
  const M = D.matris, uniq = (k) => [...new Set(M.map((r) => r[k]))];
  const MF = [
    { k: "depo", t: "Tesis tarafı depo hacmi", def: "1.000 m³" },
    { k: "yuk", t: "Santralin pompalara kalan payı", def: "kısmi (2.000 kW)" },
    { k: "fazla", t: "Fazla güneşin değeri", def: "abone grubu tek zamanlı enerji bedeli" },
    { k: "tarife", t: "Tarife grubu", def: "OG tek terim kamu, üç zamanlı" },
  ];
  const sel = {};
  MF.forEach((f) => {
    const lab = document.createElement("label"); lab.textContent = f.t;
    const s = document.createElement("select");
    uniq(f.k).sort((a, b) => parseFloat(a) - parseFloat(b) || a.localeCompare(b, "tr")).forEach((v) => {
      const o = document.createElement("option"); o.value = v; o.textContent = v; if (v === f.def) o.selected = true; s.appendChild(o);
    });
    s.onchange = drawMatrix; sel[f.k] = s; lab.appendChild(s); $("filtMat").appendChild(lab);
  });

  const depos = uniq("depo").sort((a, b) => parseFloat(a) - parseFloat(b)), yuks = uniq("yuk"), fazlas = uniq("fazla"), tarifes = uniq("tarife");
  const shortY = (s) => s.includes("tamamı") ? "Güneş: Tamamı" : "Güneş: Kısmi";
  const shortF = (s) => s.includes("değersiz") ? "Fazla: Değersiz" : s.includes("tek zamanlı") ? "Fazla: Tek Zam." : "Fazla: Perakende";
  const shortT = (s) => s.includes("üç zamanlı") ? "3 Zamanlı" : "Tek Zamanlı";
  function heatColor(v) {
    const mag = Math.min(1, Math.abs(v) / 95);
    if (mag < 0.02) return "rgba(100, 116, 139, 0.35)";
    return `rgba(${Math.round(14 + 2 * mag)}, ${Math.round(116 + 69 * mag)}, ${Math.round(160 - 31 * mag)}, ${0.38 + mag * 0.62})`;
  }
  (function buildHeatmap() {
    const cols = []; fazlas.forEach((f) => tarifes.forEach((t) => cols.push({ f, t })));
    let html = `<table class="hm-table"><tr><th class="row-h">Depo · Güneş Payı</th>` + cols.map((c) => `<th>${shortF(c.f)}<br><span class="muted" style="font-weight:500">${shortT(c.t)}</span></th>`).join("") + `</tr>`;
    depos.forEach((d) => yuks.forEach((y) => {
      html += `<tr><th class="row-h">${d} · ${shortY(y)}</th>`;
      cols.forEach((c) => {
        const r = M.find((x) => x.depo === d && x.yuk === y && x.fazla === c.f && x.tarife === c.t);
        if (!r) { html += `<td>—</td>`; return; }
        html += `<td><div class="hm-cell" data-idx="${M.indexOf(r)}" style="background:${heatColor(r.mf_b0)}">${r.mf_b0 === 0 ? "%0" : sgn(r.mf_b0, 0)}</div></td>`;
      });
      html += `</tr>`;
    }));
    $("heatmapHost").innerHTML = html + `</table>`;
    $("heatmapHost").querySelectorAll(".hm-cell").forEach((cell) => {
      const r = M[Number(cell.dataset.idx)];
      cell.onclick = () => { sel.depo.value = r.depo; sel.yuk.value = r.yuk; sel.fazla.value = r.fazla; sel.tarife.value = r.tarife; drawMatrix(); };
      cell.addEventListener("mousemove", (ev) => showTip(ev, `<b>${r.depo} · ${shortY(r.yuk)}</b><br>${shortF(r.fazla)} · ${shortT(r.tarife)}<br>MekeFlow vs B0: <b>${sgn(r.mf_b0, 1)}</b><br>MekeFlow vs B2: <b>${sgn(r.mf_b2, 1)}</b>`));
      cell.addEventListener("mouseleave", hideTip);
    });
  })();

  function drawMatrix() {
    const r = M.find((x) => MF.every((f) => x[f.k] === sel[f.k].value));
    if (!r) return;
    $("heatmapHost").querySelectorAll(".hm-cell").forEach((c) => c.classList.toggle("selected", Number(c.dataset.idx) === M.indexOf(r)));
    const pairs = [["B0", r.B0], ["B1", r.B1], ["B2", r.B2], ...(r["B2+"] != null ? [["B2+", r["B2+"]]] : []), ["MekeFlow", r.MF]];
    const max = Math.max(...pairs.map((p) => p[1]));
    barRows($("matBars"), pairs.map(([k, v]) => ({ name: POL[k].n, color: POL[k].c, value: v, label: tr(v) + " TL" })), max * 1.04);
    const b2p = r.mf_b2p != null ? r.mf_b2p : r.mf_b2;
    $("mxB0").textContent = r.mf_b0 === 0 ? "%0" : sgn(r.mf_b0, 1);
    $("mxB2").textContent = b2p === 0 ? "%0" : sgn(b2p, 1);
    const a = M.map((x) => x.mf_b0), b = M.map((x) => (x.mf_b2p != null ? x.mf_b2p : x.mf_b2));
    const kwhNote = r.mf_b2p_kwh != null ? ` (Seçili senaryoda kWh/m³ farkı: ${sgn(r.mf_b2p_kwh, 1)})` : "";
    $("matRange").textContent = `36 senaryoda MekeFlow'un B0'a göre farkı ${sgn(Math.min(...a), 0)} ile ${pct(Math.abs(Math.max(...a)))} arasında; güçlü B2+ kuralına göre ${sgn(Math.min(...b), 1)} ile ${sgn(Math.max(...b), 1)} arasında.${kwhNote}`;
  }
  drawMatrix();

  /* ---------- 6. KALİTE GUARDRAIL'İ ---------- */
  const G = D.guardrail, strip = $("strip");
  G.durum.forEach((s, i) => {
    const b = document.createElement("i"); b.style.background = STATE[s] || "#999";
    b.addEventListener("mouseenter", () => { $("stripInfo").innerHTML = `<b>${G.saat[i]}</b> — <b style="color:${STATE[s]}">${s}</b> · ${G.neden[i]}`; });
    b.addEventListener("mousemove", (ev) => showTip(ev, `<b>${G.saat[i]}</b><br><span style="color:${STATE[s]}">● ${s}</span><br>${G.neden[i]}`));
    b.addEventListener("mouseleave", hideTip);
    strip.appendChild(b);
  });
  $("legendState").innerHTML = Object.keys(STATE).map((k) => `<span class="lg"><span class="sw" style="background:${STATE[k]}"></span>${k}</span>`).join("") +
    `<span class="lg muted">Olaylar: ${G.olaylar.map((o) => `${o.ad.replace(/ \(.*\)/, "")} (${G.saat[o.baslangic].slice(0, 5)}, ${o.sure} sa)`).join(" · ")}</span>`;

  const gBands = G.olaylar.map((o) => [o.baslangic, o.baslangic + o.sure, o.ad.includes("aş") ? "#f43f5e" : o.ad.includes("yak") ? "#f59e0b" : "#f97316", 0.18]);
  lineChart($("chGuardLevel"), {
    n: G.saat.length, l: { min: 0, max: 100 }, ticks: dayTicks, bands: gBands, h: 205, hMarks: [{ v: 10 }, { v: 90 }],
    label: (i) => `${G.saat[i]} — ${G.durum[i]}`,
    series: [
      { name: "B0 depo seviyesi", color: POL.B0.c, vals: G.seviye.B0, w: 1.7, dash: "5 3", fmt: (v) => tr(v, 1) + " %" },
      { name: "MekeFlow depo seviyesi", color: POL.MekeFlow.c, vals: G.seviye.MekeFlow, w: 2.8, fmt: (v) => tr(v, 1) + " %" },
    ],
  });

  const totalG = Object.values(G.sayim).reduce((a, b) => a + b, 0);
  (function drawDonut() {
    const svg = el("svg", { viewBox: "0 0 120 120" }, $("stateDonut")), R = 44, C = 2 * Math.PI * R;
    let offset = 0;
    Object.keys(STATE).forEach((k) => {
      const len = ((G.sayim[k] || 0) / totalG) * C;
      el("circle", { cx: 60, cy: 60, r: R, fill: "none", stroke: STATE[k], "stroke-width": 16, "stroke-dasharray": `${len} ${C - len}`, "stroke-dashoffset": -offset, transform: "rotate(-90 60 60)" }, svg);
      offset += len;
    });
    el("text", { x: 60, y: 58, "text-anchor": "middle", fill: "currentColor", "font-size": 18, "font-weight": 800 }, svg).textContent = totalG;
    el("text", { x: 60, y: 73, "text-anchor": "middle", fill: "#94a3b8", "font-size": 10 }, svg).textContent = "saat";
  })();
  barRows($("stateBars"), Object.keys(STATE).map((k) => ({ name: k, color: STATE[k], value: G.sayim[k] || 0, label: (G.sayim[k] || 0) + " sa" })), totalG);
  barRows($("bypassBars"), ["B0", "MekeFlow"].map((k) => ({ name: POL[k].n, color: POL[k].c, value: G.baypas[k], label: int(G.baypas[k]) + " m³" })), Math.max(G.baypas.B0, G.baypas.MekeFlow) * 1.08);

  /* ---------- 7. ARIZA İZLEME ---------- */
  const A = D.anomali, arizaNames = { pompa_asinma: "Pompa verim kaybı", debimetre_sapma: "Debimetre sapması", seviye_donma: "Seviye sensörü donması" };
  function drawAnom(key) {
    const e = A.ornekler[key], n = e.zE.length;
    ["zE", "zQ", "zM"].forEach((k) => (e[k] = e[k].map((v) => (Number.isFinite(v) ? v : 0))));
    const days = []; for (let i = 0; i < n; i += 120) days.push({ i, t: `${(i / 24) | 0}. gün` });
    const bands = []; let s0 = null;
    e.alarm.forEach((a, i) => { if (a && s0 === null) s0 = i; if ((!a || i === n - 1) && s0 !== null) { bands.push([s0, i, "#f43f5e", 0.17]); s0 = null; } });
    for (let i = bands.length - 1; i > 0; i--) if (bands[i][0] - bands[i - 1][1] < 12) { bands[i - 1][1] = bands[i][1]; bands.splice(i, 1); }
    lineChart($("chAnom"), {
      n, l: { min: -4, max: Math.min(16, Math.ceil(Math.max(...e.zE, ...e.zQ, ...e.zM))) }, ticks: days, bands, h: 240, animate: true,
      marks: [{ i: e.baslangic_saat, t: "arıza başlıyor" }], label: (i) => `${(i / 24) | 0}. gün, ${i % 24}:00` + (e.alarm[i] ? " — 🚨 ALARM" : ""),
      series: [
        { name: "Enerji artığı (z)", color: "#f97316", vals: e.zE, w: 1.6, fmt: (v) => tr(v, 1) },
        { name: "Debi artığı (z)", color: "#38bdf8", vals: e.zQ, w: 1.6, fmt: (v) => tr(v, 1) },
        { name: "Kütle dengesi artığı (z)", color: "#10b981", vals: e.zM, w: 1.6, fmt: (v) => tr(v, 1) },
      ],
    });
    $("legendAnom").innerHTML = [["#f97316", "Enerji artığı"], ["#38bdf8", "Debi artığı"], ["#10b981", "Kütle dengesi artığı"]].map(([c, t]) => `<span class="lg"><span class="sw" style="background:${c}"></span>${t}</span>`).join("") + `<span class="lg"><span class="sw" style="background:#f43f5e;opacity:.45"></span>Alarm bölgesi</span>`;
    const first = e.alarm.findIndex((a, i) => a && i >= e.baslangic_saat), before = e.alarm.slice(0, e.baslangic_saat).filter(Boolean).length;
    const types = {}; e.tur.forEach((t, i) => { if (e.alarm[i] && i >= e.baslangic_saat && t) types[t] = (types[t] || 0) + 1; });
    const top = Object.entries(types).sort((a, b) => b[1] - a[1])[0];
    $("anomInfo").innerHTML = first < 0 ? `<b>${arizaNames[key]}</b>: alarm üretilmedi.` :
      `<b>${arizaNames[key]}</b> · ilk alarm <b>${first - e.baslangic_saat} saat</b> sonra · arıza öncesi yanlış alarm: <b>${before} sa</b> · tespit edilen tür: <b>${top ? (A.etiket[top[0]] || top[0]) : "—"}</b>`;
  }
  seg($("segAriza"), Object.keys(arizaNames).map((k) => ({ key: k, label: arizaNames[k] })), drawAnom);
  drawAnom("pompa_asinma");

  const R = A.dayaniklilik, byAr = {};
  R.filter((r) => r.ariza !== "yok").forEach((r) => { (byAr[r.ariza] = byAr[r.ariza] || []).push(r); });
  const arKeys = Object.keys(byAr);
  $("tblRob").innerHTML = `<tr><th>Arıza Türü</th><th class="r">CUSUM Yakalama</th><th class="r">Doğru Arıza Ailesi</th><th class="r">Kural Tabanlı</th></tr>` +
    arKeys.map((k) => { const a = byAr[k]; return `<tr><td>${A.etiket[k] || k}</td><td class="r pos">${pct(mean(a.map((r) => r.cusum)) * 100)}</td><td class="r">${pct(mean(a.map((r) => r.aile)) * 100)}</td><td class="r">${pct(mean(a.map((r) => r.kural)) * 100)}</td></tr>`; }).join("");

  (function drawRobBar() {
    const host = $("chRobBar"), Wd = 480, Ht = 220, L = 138, R_ = 28, T = 20, B = 16;
    const svg = el("svg", { viewBox: `0 0 ${Wd} ${Ht}` }, host), rowH = (Ht - T - B) / arKeys.length, x = (v) => L + ((Wd - L - R_) * v) / 100;
    arKeys.forEach((k, i) => {
      const a = byAr[k], cVal = mean(a.map((r) => r.cusum)) * 100, kVal = mean(a.map((r) => r.kural)) * 100, y0 = T + i * rowH;
      const nm = (A.etiket[k] || k).replace(/ \(.*\)/, "");
      el("text", { x: L - 8, y: y0 + rowH * 0.55, "text-anchor": "end", fill: "#94a3b8", "font-size": 10.5 }, svg).textContent = nm.length > 21 ? nm.slice(0, 20) + "…" : nm;
      const r1 = el("rect", { x: L, y: y0 + 2, width: Math.max(2, x(cVal) - L), height: rowH * 0.36, rx: 3, fill: "#38bdf8" }, svg);
      const r2 = el("rect", { x: L, y: y0 + rowH * 0.44, width: Math.max(2, x(kVal) - L), height: rowH * 0.36, rx: 3, fill: "#94a3b8" }, svg);
      [r1, r2].forEach((r) => { r.addEventListener("mousemove", (ev) => showTip(ev, `<b>${A.etiket[k] || k}</b><br><span style="color:#38bdf8">●</span> CUSUM: <b>${pct(cVal, 0)}</b><br><span style="color:#94a3b8">●</span> Kural: <b>${pct(kVal, 0)}</b>`)); r.addEventListener("mouseleave", hideTip); });
    });
    el("rect", { x: L, y: 2, width: 10, height: 10, rx: 2, fill: "#38bdf8" }, svg);
    el("text", { x: L + 14, y: 11, fill: "#94a3b8", "font-size": 10.5 }, svg).textContent = "CUSUM (AI)";
    el("rect", { x: L + 92, y: 2, width: 10, height: 10, rx: 2, fill: "#94a3b8" }, svg);
    el("text", { x: L + 106, y: 11, fill: "#94a3b8", "font-size": 10.5 }, svg).textContent = "Kural Tabanlı";
  })();

  const fa = R.filter((r) => r.ariza === "yok");
  $("tblFa").innerHTML = `<tr><th>Gürültü Modeli</th><th class="r">CUSUM</th><th class="r">Kural (gün)</th></tr>` +
    fa.map((r) => `<tr><td>${r.gurultu}</td><td class="r ${r.cusum_yanlis > 50 ? "neg" : ""}">${int(r.cusum_yanlis)}</td><td class="r">${int(r.kural_yanlis)}</td></tr>`).join("");

  /* ---------- 8. SU BÜTÇESİ & METEOROLOJİ ---------- */
  const S = D.butce, sU = (k) => [...new Set(S.map((r) => r[k]))];
  const SF = [{ k: "alan", t: "Göl yüzey alanı" }, { k: "giris", t: "Giriş" }, { k: "buharlasma", t: "Buharlaşma değeri" }, { k: "sulama", t: "Sulamaya ayrılan pay" }];
  const ss = {};
  SF.forEach((f) => {
    const lab = document.createElement("label"); lab.textContent = f.t;
    const s = document.createElement("select");
    sU(f.k).forEach((v, i) => { const o = document.createElement("option"); o.value = v; o.textContent = f.k === "sulama" ? (v ? "%" + v * 100 : "Sulama yok") : v; if ((f.k === "alan" && v.startsWith("0,50")) || (f.k !== "alan" && i === 0)) o.selected = true; s.appendChild(o); });
    s.onchange = drawSu; ss[f.k] = s; lab.appendChild(s); $("filtSu").appendChild(lab);
  });
  function drawSu() {
    const r = S.find((x) => SF.every((f) => String(x[f.k]) === ss[f.k].value));
    if (!r) return;
    const gir = r.net_kayip + r.kapanmayan + (r.giris.startsWith("tasarım") ? 2532000 : 1642500) * r.sulama, sul = gir - r.net_kayip - r.kapanmayan;
    const seg_ = [["Net yüzey kaybı", r.net_kayip, "#f97316"], ["Sulama", sul, "#10b981"], ["Kalan terim", r.kapanmayan, "#0891b2"]];
    $("suBar").innerHTML = seg_.map(([n, v, c]) => `<div style="width:${(100 * v) / gir}%;background:${c}" title="${n}: ${int(v)} m³">${v / gir > 0.09 ? pct((100 * v) / gir) : ""}</div>`).join("");
    $("legendSu").innerHTML = seg_.map(([n, v, c]) => `<span class="lg"><span class="sw" style="background:${c}"></span>${n}: <b>${int(v)} m³/yıl</b></span>`).join("");
    $("suInfo").innerHTML = `Yıllık giriş <b>${int(gir)} m³</b>. Net yüzey kaybı girişin <b>${pct(r.oran, 1)}</b>'i. Kalan terim hedef göl hacminin <b>${tr(r.kat, 1)} katı</b>; bu tek başına sızma değil, ölçülmeyen tüm terimlerdir.`;
  }
  drawSu();

  const MY = D.meteo.yillik, mgm = D.meteo.fark.yagis_yillik_mgm_konya_mm;
  (function drawMeteo() {
    const host = $("chMeteo"), Wd = 480, Ht = 215, L = 40, B = 28, T = 14, max = Math.ceil(Math.max(...MY.map((y) => y.p), mgm) / 100) * 100;
    const svg = el("svg", { viewBox: `0 0 ${Wd} ${Ht}` }, host), g = el("g", { class: "axis" }, svg);
    const yy = (v) => Ht - B - ((Ht - T - B) * v) / max, bw = (Wd - L - 10) / MY.length;
    for (let t = 0; t <= 4; t++) { const v = (max * t) / 4; el("line", { x1: L, x2: Wd - 10, y1: yy(v), y2: yy(v), class: "grid-line" }, g); el("text", { x: L - 6, y: yy(v) + 4, "text-anchor": "end" }, g).textContent = int(v); }
    MY.forEach((y, i) => {
      const r = el("rect", { x: L + i * bw + 4, y: yy(y.p), width: bw - 8, height: Ht - B - yy(y.p), fill: "#38bdf8", rx: 4, opacity: 0.9 }, svg);
      el("text", { x: L + i * bw + bw / 2, y: Ht - 8, "text-anchor": "middle" }, g).textContent = String(y.yil).slice(2);
      r.addEventListener("mousemove", (ev) => showTip(ev, `<b>${y.yil}</b><br>Yağış: <b>${tr(y.p, 0)} mm</b><br>ET₀: <b>${tr(y.et0, 0)} mm</b><br>Sıcaklık: <b>${tr(y.t, 1)} °C</b>`));
      r.addEventListener("mouseleave", hideTip);
    });
    el("line", { x1: L, x2: Wd - 10, y1: yy(mgm), y2: yy(mgm), stroke: "#f43f5e", "stroke-dasharray": "6 4", "stroke-width": 1.6 }, svg);
    el("text", { x: Wd - 12, y: yy(mgm) - 5, "text-anchor": "end", fill: "#f43f5e", "font-size": 10.5, "font-weight": 600 }, svg).textContent = `MGM Konya ort. ${tr(mgm, 0)} mm`;
    $("meteoNote").textContent = `ERA5 Meke ortalaması ${tr(mean(MY.map((y) => y.p)), 0)} mm/yıl (MGM Konya merkez ile sıcaklık farkı ${tr(D.meteo.fark.sicaklik_ort_fark_C, 1)} °C).`;
  })();

  (function drawMgmMonthly() {
    const host = $("chMgmMonthly"), MM = D.meteo.mgm, months = ["O", "Ş", "M", "N", "M", "H", "T", "A", "E", "E", "K", "A"];
    const Wd = 480, Ht = 215, L = 36, R_ = 36, B = 28, T = 18;
    const svg = el("svg", { viewBox: `0 0 ${Wd} ${Ht}` }, host), g = el("g", { class: "axis" }, svg);
    const yP = (v) => Ht - B - ((Ht - T - B) * v) / 50, yT = (v) => Ht - B - ((Ht - T - B) * (v + 5)) / 35, bw = (Wd - L - R_) / 12;
    for (let t = 0; t <= 4; t++) {
      const vp = (50 * t) / 4, vt = -5 + (35 * t) / 4;
      el("line", { x1: L, x2: Wd - R_, y1: yP(vp), y2: yP(vp), class: "grid-line" }, g);
      el("text", { x: L - 5, y: yP(vp) + 4, "text-anchor": "end" }, g).textContent = int(vp);
      el("text", { x: Wd - R_ + 5, y: yP(vp) + 4 }, g).textContent = int(vt) + "°";
    }
    let dEraT = "", dMgmT = "";
    MM.forEach((m, i) => {
      const x0 = L + i * bw + 3, w = (bw - 8) / 2, cx = L + i * bw + bw / 2;
      const r1 = el("rect", { x: x0, y: yP(m.era5_p), width: w, height: Ht - B - yP(m.era5_p), rx: 2, fill: "#38bdf8", opacity: 0.75 }, svg);
      const r2 = el("rect", { x: x0 + w + 2, y: yP(m.mgm_p), width: w, height: Ht - B - yP(m.mgm_p), rx: 2, fill: "#94a3b8", opacity: 0.55 }, svg);
      el("text", { x: cx, y: Ht - 8, "text-anchor": "middle" }, g).textContent = months[i];
      dEraT += (i ? "L" : "M") + cx + " " + yT(m.era5_t); dMgmT += (i ? "L" : "M") + cx + " " + yT(m.mgm_t);
      [r1, r2].forEach((r) => { r.addEventListener("mousemove", (ev) => showTip(ev, `<b>${m.index}. Ay</b><br>Yağış: ERA5 <b>${tr(m.era5_p, 1)}</b> · MGM <b>${tr(m.mgm_p, 1)} mm</b><br>Sıcaklık: ERA5 <b>${tr(m.era5_t, 1)}°C</b> · MGM <b>${tr(m.mgm_t, 1)}°C</b>`)); r.addEventListener("mouseleave", hideTip); });
    });
    el("path", { d: dEraT, fill: "none", stroke: "#f59e0b", "stroke-width": 2.2 }, svg);
    el("path", { d: dMgmT, fill: "none", stroke: "#f43f5e", "stroke-width": 1.8, "stroke-dasharray": "4 3" }, svg);
  })();

  /* ---------- 9. VARSAYIMLAR ---------- */
  const VN = {
    pipe_roughness_mm: "Boru pürüzlülüğü", minor_loss_k: "Yerel kayıp katsayısı", static_head_m: "Statik basma yüksekliği", design_head_m: "Tasarım basma yüksekliği",
    pump_q_design_m3h: "Pompa başına debi", n_duty_pumps: "Çalışan pompa sayısı", shutoff_ratio: "Kapama/tasarım basma oranı", eta_pump_bep: "Pompa en iyi verimi",
    tank_volume_m3: "Tesis deposu hacmi", tank_band: "Depo işletme bandı", daily_volume_today: "Bugünkü günlük giriş", inflow_shape: "Giriş debisinin gün içi şekli",
    pv_kwp_total: "Güneş santrali gücü", plant_other_load_kw: "Pompa dışı tesis yükü", tariff_group: "Tarife grubu", export_value: "Fazla güneşin değeri",
    irrigation_share: "Sulama payı", irrigation_window: "Sulama penceresi", caution_ratio: "Guardrail dikkat oranı", lake_area_m2: "Göl yüzey alanı",
    target_volume_m3: "Hedef göl hacmi", lp_bypass_penalty: "Optimizasyon baypas cezası", lp_terminal_penalty: "Optimizasyon ufuk sonu cezası",
    b0_thresholds: "B0 seviye eşikleri", cusum: "CUSUM ayarı",
  };
  $("tblVars").innerHTML = `<tr><th>Parametre</th><th>Seçili Senaryo</th></tr>` + Object.entries(D.varsayilan).map(([k, v]) => `<tr><td>${VN[k] || k}</td><td>${v}</td></tr>`).join("");
  $("toggleVarsBtn").onclick = () => { const w = $("varsWrap"); w.hidden = !w.hidden; $("toggleVarsBtn").textContent = w.hidden ? "Tabloyu Göster (25 parametre)" : "Tabloyu Gizle"; };
  $("ftDate").textContent = D.uretim;
})();
