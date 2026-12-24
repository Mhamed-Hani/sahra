{
const D = window.SAHRA, C = D.config, $ = s => document.querySelector(s);
const ar = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const qs = new URLSearchParams(location.search);

/* كود المندوب: أول مندوب جاب الطالب هو اللي بيتحسب */
const clean = s => (s || "").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 16);
function readRef(){ try { const r = JSON.parse(localStorage.getItem("sahra_ref") || "null"); if (r && r.exp > Date.now()) return r.code; } catch(e){} const m = document.cookie.match(/(?:^|; )sahra_ref=([^;]+)/); return m ? decodeURIComponent(m[1]) : ""; }
function saveRef(code){ try { localStorage.setItem("sahra_ref", JSON.stringify({ code, exp: Date.now() + C.refDays * 864e5 })); } catch(e){} document.cookie = `sahra_ref=${encodeURIComponent(code)}; max-age=${C.refDays * 86400}; path=/; SameSite=Lax`; }
let ref = readRef();
const incoming = clean(qs.get("src") || qs.get("ref"));
if (incoming && !ref) { ref = incoming; saveRef(ref); }
/* مصدر الزيارة (utm_source): للإحصاء بس، ملوش أي علاقة بكود المندوب أو الخصم. أول مصدر بيتحفظ ٣٠ يوم */
const cleanSrc = s => (s || "").toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 30);
let utm = ""; try { const u = JSON.parse(localStorage.getItem("sahra_utm") || "null"); if (u && u.exp > Date.now()) utm = u.s; } catch(e){}
{ const inU = cleanSrc(qs.get("utm_source")); if (inU && !utm) { utm = inU; try { localStorage.setItem("sahra_utm", JSON.stringify({ s: utm, exp: Date.now() + 30 * 864e5 })); } catch(e){} } }

const st = {
  u: D.unis.some(x => x.id === qs.get("u")) ? qs.get("u") : "taibah",
  c: D.order.includes(qs.get("c")) ? qs.get("c") : "math1",
  d: [1,2,3,6,14].includes(+qs.get("d")) ? +qs.get("d") : 6,
  pkg: null, auto: true,
  uSet: true  // سهرة لطلاب طيبة بس (٢١ ديسمبر)
};
/* الميتنجات بالساعة: السعر الأصلي، وسعر العرض لو شغال */
const M = C.meetings || { private: { full: 60 }, group: { full: 40, max: 6 } };
const rate = k => M.offerOn ? M[k].offer : M[k].full;
const SVC = [
  ["recorded", "شرح مسجّل جاهز (باقة)"],
  ["private", "ميتنج خاص لك لحالك (بالساعة)"],
  ["custom", "نسجّلك الجزء اللي عليك شرح"],
  ["group", `ميتنج جماعي (${ar(M.group.max || 6)} بحد أقصى · بالساعة)`]
];
const svcName = k => (SVC.find(x => x[0] === k) || SVC[0])[1];
const cl = k => { const c = D.courses[k]; return c ? `${c.name}${c.code ? " · " + c.code : ""}` : "مقرر ثاني (اكتبه في المنهج)"; };
const allCourses = [...D.order, ...(D.soon || []), "other"];
const uni = () => D.unis.find(x => x.id === st.u), course = () => D.courses[st.c];
const pkg = () => D.packages.find(x => x.id === st.pkg);
const off = () => ref ? C.refDiscount : 0;
const has = p => (course().has || {})[p.id] || p.has;
const price = id => course().prices[id];
const wa = t => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(t)}`;
const letters = ["أ","ب","ج"];
const ring = "M18 30C10 8 120 2 300 6c160 3 260 6 262 24 2 20-150 26-300 24C120 52 20 50 14 34";
const dayTxt = d => ({1:"بكرة",2:"بعد يومين",3:"بعد ٣ أيام",6:"بعد أسبوع تقريبًا",14:"بعد أكثر من أسبوع"})[d];

/* لأقرب نص ساعة، وأقل من كده بالدقائق */
function hm(m){ if (m < 25) { const k = Math.max(5, Math.round(m / 5) * 5); return `${ar(k)} ${k > 10 ? "دقيقة" : "دقائق"}`; } const q = Math.round(m/30), h = Math.floor(q/2), half = q % 2 === 1; const H = h===0?"":h===1?"ساعة":h===2?"ساعتين":`${ar(h)} ساعات`; return half ? (H ? H+" ونص" : "نص ساعة") : (H||"ساعة"); }
function chapters(){ const g = uni().g; return course().chapters.filter(ch => !ch.only || ch.only === g); }

/* ثابت */
const sel = (el, items) => el.innerHTML = items.map(([v,t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("");
sel($("#uni"), D.unis.map(u => [u.id, u.name])); sel($("#fUni"), [["", "اختر جامعتك"], ...D.unis.map(u => [u.id, u.name])]);
sel($("#subj"), D.order.map(k => [k, cl(k)])); sel($("#fSvc"), SVC);
{ const s0 = qs.get("s"); if (SVC.some(x => x[0] === s0)) $("#fSvc").value = s0; }
const fillSubj = () => { const was = $("#fSubj").value, ks = $("#fSvc").value === "recorded" ? D.order : allCourses; sel($("#fSubj"), ks.map(k => [k, cl(k)])); if (ks.includes(was)) $("#fSubj").value = was; };
fillSubj();
sel($("#fPkg"), D.packages.map(p => [p.id, p.name]));
/* تاريخ الاختبار: من النهارده لحد ٦ شهور */
{ const iso = n => { const d = new Date(Date.now() + n * 864e5); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }; $("#fExamDate").min = iso(0); $("#fExamDate").max = iso(180); }
$("#cRate").textContent = ar(rate("private"));
$("#offerbar").innerHTML = M.offerOn ? `🔥 <b>${esc(M.offerName || "عرض الفاينل")}: خصم ${ar(M.offerPct || 50)}٪ على الميتنجات.</b> خاص ${ar(M.private.offer)} ر.س للساعة بدل ${ar(M.private.full)}، وجماعي ${ar(M.group.offer)} ر.س للساعة للطالب بدل ${ar(M.group.full)}.` : "";
if (!M.offerOn) $("#offerbar").classList.remove("on");
const prTag = k => `${ar(rate(k))} <small>ر.س للساعة${k === "group" ? " للطالب" : ""}</small>${M.offerOn ? `<s>${ar(M[k].full)}</s>` : ""}`;
const minRec = Math.min(...D.order.map(k => D.courses[k].prices.final));
$("#offList").innerHTML = [
  { t: "شرح مسجّل جاهز", n: "ذاكر في الوقت اللي يناسبك", pr: `من ${ar(minRec)} <small>ر.س للمقرر</small>`,
    has: D.order.map(k => cl(k)).concat(["دروس مجانية كاملة تجربها قبل ما تدفع"]), go: "#pk", b: "شوف الباقات" },
  { t: "منهجك أنت", n: "ارفع الجزء اللي عليك ونشرحه لك", pr: prTag("private"), badge: "ميتنج خاص",
    has: ["ارفع المنهج أو الفصول اللي عليك (PDF أو صورة)", "نسجّله لك شرح، أو نسوي معك ميتنج خاص أو أكثر لين تخلّصه", `أي مقرر رياضيات في طيبة، زي ${D.courses.business ? D.courses.business.code + " " + D.courses.business.name : "رياضيات الأعمال"}`], go: "#book", s: "private", b: "ارفع منهجك واحجز" },
  { t: "ميتنج جماعي", n: `${ar(M.group.max || 6)} طلاب بحد أقصى من نفس المقرر`, pr: prTag("group"), badge: "أرخص من الخاص",
    has: ["مكالمة فيديو لطلاب نفس المقرر", "سؤالك ينجاوب لأن العدد صغير", "مراجعة الفاينل على منهجكم"], go: "#book", s: "group", b: "احجز مكانك" }
].map((o, i) => `<div class="paper ${i % 2 ? "tilt2" : "tilt"}${i === 1 ? " reco" : ""}">${i === 1 ? '<span class="rec">الأنسب للفاينل</span>' : ""}
  <h4>${esc(o.t)}</h4><p style="margin:0;color:var(--muted)">${esc(o.n)}</p>${o.badge ? `<span class="badge">${esc(o.badge)}</span>` : ""}
  <div class="pr">${o.pr}</div><ul>${o.has.map(h => `<li>${esc(h)}</li>`).join("")}</ul>
  <div class="foot"><a class="go" href="${o.go}"${o.s ? ` data-svc="${o.s}"` : ""}>${esc(o.b)}</a></div></div>`).join("");
$("#offList").addEventListener("click", e => { const a = e.target.closest("[data-svc]"); if (!a) return; $("#fSvc").value = a.dataset.svc; svcChange(); });
$("#meetNote").innerHTML = `أو احجز ميتنج على منهجك: خاص <b>${ar(rate("private"))} ر.س</b> للساعة، وجماعي <b>${ar(rate("group"))} ر.س</b> للساعة للطالب${M.offerOn ? ` (${esc(M.offerName || "عرض الفاينل")})` : ""}.`;
$("#tKick").textContent = D.teacher.kick || "فريق سهرة";
$("#sign").textContent = D.teacher.name;
$("#tName").textContent = D.teacher.name; $("#tLine").textContent = D.teacher.line;
$("#facts").innerHTML = D.teacher.facts.map(([a,b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join("");
$("#faqList").innerHTML = D.faq.map(([q,a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
if (!C.api) { const fl = $("#fFile"); if (fl) { fl.hidden = true; const lb = document.querySelector('label[for="fFile"]'); if (lb) lb.hidden = true; } }
/* الدروس المجانية: نفس بوستات قناة تليجرام */
const chan = C.telegram || "sahra_math";
$("#tgAll").href = `https://t.me/${chan}`;
const freeOk = (C.freeLessons || []).filter(l => l.tg || l.local);
document.querySelectorAll(".freeN").forEach(el => el.textContent = ar(freeOk.length));
{ const cs = [...new Set(freeOk.map(l => (D.courses[l.c] || {}).name).filter(Boolean))]; const fs = $("#freeSubj"); if (fs && cs.length) fs.textContent = "من " + (cs.length > 1 ? cs.slice(0, -1).join("، ") + " و" + cs[cs.length - 1] : cs[0]); }
$("#freeList").innerHTML = freeOk.map((l, i) => {
  const cn = (D.courses[l.c] || {}).name || "";
  const play = l.local ? `<a class="free" href="#taste" data-play="1">شغّله هنا</a>` : "";
  return `<div class="fl-c"><span class="fl-n">${ar(i + 1)}</span><div><b>${esc(l.t)}</b><span>${esc(cn)}</span></div>`
    + `<div class="fl-a">${play}${l.tg ? `<a class="free" href="https://t.me/${chan}/${l.tg}" target="_blank" rel="noopener">شوفه على تليجرام</a>` : `<span class="fl-soon">ينزل على تليجرام قريب</span>`}</div></div>`;
}).join("");
$("#freeList").addEventListener("click", e => { if (!e.target.dataset.play) return; e.preventDefault(); const v = $("#freeVid"); if (v) { v.scrollIntoView({behavior:"smooth", block:"center"}); v.play().catch(()=>{}); } });
if (C.whatsapp) { const w = $("#waFoot"); w.href = `https://wa.me/${C.whatsapp}`; w.hidden = false; $("#waBook").href = wa("السلام عليكم، أنا طالب في جامعة طيبة، مقرر MATH "); }
$("#extras").textContent = (D.extras || []).length ? "إضافات: " + D.extras.map(([t,p]) => `${t} بـ ${ar(p)} ر.س`).join(" · ") : `تحتاج جزء مو في الباقات؟ ميتنج خاص ${ar(rate("private"))} ر.س للساعة، أو جماعي ${ar(rate("group"))} ر.س للطالب.`;
const order = (() => { const d = new Date(), p = n => String(n).padStart(2,"0"); return `SH-${p(d.getMonth()+1)}${p(d.getDate())}-${Math.random().toString(36).slice(2,6).toUpperCase()}`; })();
$("#oid").textContent = order; $("#fOrder").value = order;

{ const s = qs.get("c"); if ((D.soon || []).includes(s)) { const b = $("#soonbar"); b.textContent = `${D.courses[s].name} تنزل قريب. علّم عليها في الاستمارة تحت ونبلغك أول ما تجهز. اللي قدامك الحين ${course().name}.`; b.classList.add("on"); } }

function render(){
  const c = course(), d = st.d, chs = chapters();
  if (st.auto) st.pkg = d <= 3 ? "final" : "full";
  const ready = chs.filter(ch => ch.status === "ready");
  const all = ready.reduce((s,ch) => s + ch.m, 0), fin = ready.filter(ch => ch.final).reduce((s,ch) => s + ch.m, 0);
  const hrs = Math.floor(all / 30) / 2; // تقريب لتحت: منكتبش ساعات أكثر من الموجود
  $("#title").textContent = `اختبار نهائي · ${c.name}`;
  $("#cHours").textContent = ar(hrs);
  const per = Math.ceil((st.pkg === "final" ? fin : all) / d);
  const nights = d === 1 ? "ليلة واحدة" : d === 2 ? "ليلتين" : `${ar(d)} ${d > 10 ? "ليلة" : "ليالي"}`;
  $("#a1").textContent = st.pkg === "final"
    ? `أيوه. ركّز على ${course().has ? "حل الاختبارات" : "بنوك الأسئلة ومراجعة الفاينل"}: ${hm(per)} فيديو كل ليلة، وخلّ وقت للحل.`
    : per > 240 ? `صعب تلحق الكل في ${nights}. خذ باقة الفاينل وركّز على حل الاختبارات.`
    : `أيوه. ${ar(hrs)} ساعة متقسّمة على ${nights}: ${hm(per)} فيديو كل ليلة، وخلّ وقت للحل.`;
  $("#pTime").textContent = nights;
  $("#opts").innerHTML = D.packages.map((p,i) => { const pr = price(p.id), o = off();
    return `<li><button type="button" data-id="${p.id}" aria-pressed="${p.id === st.pkg}">
    <span class="l">${letters[i]}</span><span class="n">${esc(p.name)}<small>${esc(p.note)}</small></span>
    <span class="p">${o ? `<s>${ar(pr)}</s>` : ""}${ar(pr - o)} <small>ر.س</small></span>
    <svg viewBox="0 0 580 60" preserveAspectRatio="none" aria-hidden="true"><path d="${ring}"/></svg>
    ${p.id === st.pkg && st.auto ? '<span class="tip">الأنسب لك</span>' : ""}</button></li>`; }).join("");
  $("#inc").innerHTML = `<ul>${has(pkg()).map(h => `<li>${esc(h)}</li>`).join("")}</ul>`;
  $("#gNum").textContent = ar(price(st.pkg) - off());
  $("#goTop").textContent = `سلّم الورقة واحجز ${pkg().name}`;

  /* المنهج */
  const max = Math.max(...chs.map(ch => ch.m), 1);
  $("#sylSub").textContent = `${c.name} (${c.code || c.en}) لطلاب ${uni().name}. ${c.tag}. ولو دكتورك ماشي في جزء مختلف، ارفع منهجك ونشرحه لك.` + ((D.soon||[]).length ? ` (${(D.soon||[]).map(k => cl(k)).join("، ")}: الشرح المسجّل نازل قريب، ولين ما ينزل ارفع منهجها واحجز ميتنج)` : "");
  $("#sylList").innerHTML = chs.map((ch,i) => `<div class="ch${ch.final ? " fin" : ""}">
    <span class="num">${ar(i+1)}</span>
    <div><h4>${esc(ch.t)}</h4><p>${ch.l.map(esc).join(" · ")}</p></div>
    ${ch.status === "ready" ? `<span class="t">${hm(ch.m)}</span>` : `<span class="t soon">ينزل ${esc(ch.when || "قريب")}</span>`}
    ${ch.status === "ready" ? `<div class="bar"><i style="width:${Math.round(ch.m / max * 100)}%"></i></div>` : ""}
  </div>`).join("");

  /* الباقات */
  $("#pkSub").textContent = d <= 3 ? `اختبارك ${dayTxt(d)}، فباقة الفاينل هي اللي تلحقك.` : `اختبارك ${dayTxt(d)}، يعني لسه فيه وقت تفهم من الأول.`;
  $("#pkList").innerHTML = D.packages.map((p,i) => { const pr = price(p.id), o = off();
    const dif = p.id === "gold" ? `<p class="diff">بفرق ${ar(pr - price("full"))} ر.س بس عن الكورس كامل: لايف زيادة + أحد تسأله لين الاختبار</p>` : "";
    return `<div class="paper ${i % 2 ? "tilt2" : "tilt"}${p.id === st.pkg ? " reco" : ""}">${p.id === st.pkg ? '<span class="rec">اختيارك</span>' : ""}
    <h4>${letters[i]}) ${esc(p.name)}</h4><p style="margin:0;color:var(--muted)">${esc(p.note)}</p>
    <div class="pr">${ar(pr - o)} <small>ر.س${o ? ` بدل ${ar(pr)}` : ""}</small></div>
    <ul>${has(p).map(h => `<li>${esc(h)}</li>`).join("")}</ul>${dif}
    <div class="foot"><a class="go" href="#book" data-pick="${p.id}">احجز دي</a></div></div>`; }).join("");

  /* الدرس المجاني */
  const t = $("#trialBtn"), link = (C.trials || {})[st.c];
  if (st.c === "math1" && $("#freeVid")) { t.href = "#taste"; t.removeAttribute("target"); t.textContent = "شغّل الدرس المجاني"; t.onclick = e => { e.preventDefault(); const v = $("#freeVid"); v.scrollIntoView({behavior:"smooth", block:"center"}); v.play().catch(()=>{}); }; t.removeAttribute("aria-disabled"); }
  else if (link) { t.onclick = null; t.href = link; t.target = "_blank"; t.rel = "noopener"; t.textContent = "شوف الدرس المجاني"; t.removeAttribute("aria-disabled"); }
  else if (freeOk.some(l => l.c === st.c)) { t.href = "#freeList"; t.removeAttribute("target"); t.textContent = "شوف الدرس المجاني"; t.onclick = e => { e.preventDefault(); const f = $("#freeList"); if (f) f.scrollIntoView({behavior:"smooth", block:"center"}); }; t.removeAttribute("aria-disabled"); }
  else if (C.whatsapp) { t.onclick = null; t.href = wa(`السلام عليكم، أبغى الدرس المجاني لمادة ${c.name} (${uni().short})`); t.target = "_blank"; t.textContent = "اطلب الدرس المجاني"; t.removeAttribute("aria-disabled"); }
  else if (C.contactTg) { t.href = `https://t.me/${C.contactTg}`; t.target = "_blank"; t.rel = "noopener"; t.textContent = "اطلب الدرس المجاني على تليجرام"; t.removeAttribute("aria-disabled"); }
  else { t.href = "#taste"; t.setAttribute("aria-disabled", "true"); t.textContent = "الدرس المجاني ينزل هنا قريب"; }

  /* الاستمارة */
  $("#fUni").value = st.u; if ([...$("#fSubj").options].some(o => o.value === st.c)) $("#fSubj").value = st.c; $("#fPkg").value = st.pkg; $("#fExam").value = dayTxt(d);
  formSum();
  $("#dPkg").textContent = pkg().name; $("#dPr").textContent = `${ar(price(st.pkg) - off())} ر.س`;
  try { history.replaceState(null, "", `?${st.uSet ? `u=${st.u}&` : ""}c=${st.c}${d !== 6 ? "&d=" + d : ""}${location.hash}`); } catch(e){}
}

function formSum(){
  const svc = $("#fSvc").value, rec = svc === "recorded", meet = svc === "private" || svc === "group";
  const k = $("#fSubj").value, c = D.courses[k], p = D.packages.find(x => x.id === $("#fPkg").value);
  $("#pkgBox").hidden = !rec; $("#hBox").hidden = !rec; $("#mhBox").hidden = !meet;
  const mh = +$("#fMH").value;
  let rows = `<li><span>العرض</span><b>${esc(svcName(svc))}</b></li><li><span>المقرر</span><b>${esc(cl(k))}</b></li>`, tot = "", pr = "";
  if (rec) { pr = c.prices[p.id]; rows += `<li><span>الباقة</span><b>${esc(p.name)}</b></li>`; tot = `${ar(pr)} ر.س`; }
  else if (meet) { const r = rate(svc); rows += `<li><span>السعر</span><b>${ar(r)} ر.س للساعة${svc === "group" ? " للطالب" : ""}${M.offerOn ? ` بدل ${ar(M[svc].full)}` : ""}</b></li>`;
    pr = mh ? r * mh : ""; tot = mh ? `حوالي ${ar(r * mh)} ر.س (${ar(mh)} × ${ar(r)})` : `${ar(r)} ر.س للساعة، والساعات بنقدّرها معك`; }
  else { tot = "نقول لك السعر بعد ما نشوف الجزء، وقبل ما تدفع"; }
  $("#fPrice").value = pr;
  $("#sum").innerHTML = rows + `<li class="tot"><span>المطلوب</span><b>${tot}</b></li>`;
  $("#send").textContent = C.api ? "أرسل الطلب" : "كمّل التسجيل في الفورم";
  const cur = k, box = $("#fMore"), was = new Set([...box.querySelectorAll("input:checked")].map(x => x.value));
  box.innerHTML = [...D.order, ...(D.soon || [])].filter(x => x !== cur && D.courses[x]).map(x => `<label class="chk"><input type="checkbox" name="more" value="${x}"${was.has(x) ? " checked" : ""}> ${esc(cl(x))}</label>`).join("");
  $("#fMoreBox").hidden = !rec;
  $("#next").hidden = true;
  $("#hint").textContent = `الرد ${C.replyPromise}.`;
}
function svcChange(){ fillSubj(); formSum(); }

$("#opts").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; st.pkg = b.dataset.id; st.auto = false; render(); });
$("#pkList").addEventListener("click", e => { const a = e.target.closest("[data-pick]"); if (!a) return; st.pkg = a.dataset.pick; st.auto = false; render(); });
$("#uni").value = st.u; $("#subj").value = st.c; $("#days").value = String(st.d);
$("#uni").onchange = e => { st.u = e.target.value; st.uSet = true; render(); };
$("#subj").onchange = e => { st.c = e.target.value; render(); };
$("#days").onchange = e => { st.d = +e.target.value; st.auto = true; render(); };
["#fUni","#fSubj","#fPkg","#fMH"].forEach(s => $(s).addEventListener("change", formSum));
$("#fSvc").addEventListener("change", svcChange);
$("#trialBtn").addEventListener("click", e => { if (e.currentTarget.getAttribute("aria-disabled")) e.preventDefault(); });

/* الحجز: الموقع بيجهّز الطلب، والتسجيل الفعلي بيحصل في فورم جوجل.
   السعر والخصم هنا للعرض بس: المراجعة والتأكيد بيحصلوا في الشيت (الكود لازم يكون في قايمة المناديب، والإيصال لازم يطابق السعر). */
const F = C.form || {}, E = F.entries || {};
const phoneOk = v => /^(\+?9665\d{8}|05\d{8}|5\d{8}|\+?\d{10,15})$/.test(v.replace(/[\s-]/g, ""));
/* نفس حدود السيرفر (Code.gs). ملف أكبر أو نوع تاني: الطلب يتسجل عادي والملف ييجي على واتساب */
const MAX_FILE = 8 * 1024 * 1024, OK_FILE = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic"];
const fileOk = x => x.size <= MAX_FILE && OK_FILE.includes(x.type);
const cut = (v, n) => String(v || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
$("#bookForm").addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target, data = new FormData(f), err = $("#err");
  err.textContent = "";
  if (data.get("bot")) return;
  const name = cut(data.get("name"), 60), phone = cut(data.get("phone"), 16);
  if (name.length < 2) { err.textContent = "اكتب اسمك."; $("#fName").focus(); return; }
  const svc = data.get("service") || "recorded", file0 = f.file && f.file.files[0];
  if (!file0 && cut(data.get("note"), 1000).length < 4) { err.textContent = "ارفع المنهج أو اكتب الفصول اللي عليك، عشان نعرف وش نشرح."; $("#fNote").focus(); return; }
  if (data.get("course") === "other" && cut(data.get("note"), 1000).length < 4) { err.textContent = "اكتب اسم المقرر وكوده في خانة المنهج."; $("#fNote").focus(); return; }
  if (!phoneOk(phone)) { err.textContent = "اكتب رقم جوال صحيح، مثلًا 05xxxxxxxx."; $("#fPhone").focus(); return; }
  const c = D.courses[data.get("course")], u = D.unis.find(x => x.id === data.get("uni")) || D.unis[0], p = D.packages.find(x => x.id === data.get("package"));
  const meet = svc === "private" || svc === "group", mh = +data.get("meetHours") || 0;
  /* السيرفر بيقص الباقة على ٤٠ حرف، ورسايل الدفع في الشيت بتعرف العرض من أول كلمة ("ميتنج" / "نسجّلك"): ما تغيّرهاش */
  const pkgTxt = svc === "recorded" ? p.name : meet ? (svc === "group" ? "ميتنج جماعي" : "ميتنج خاص") + (mh ? ` · ${$("#fMH").selectedOptions[0].text} × ${rate(svc)} ر.س` : ` · ${rate(svc)} ر.س للساعة`) : svcName(svc);
  const v = {
    order: data.get("order"), name, phone, tg: cut(data.get("tg"), 33).replace(/^@?/, "@").replace(/^@$/, ""),
    uni: u.name, college: cut(data.get("college"), 60), course: c ? `${c.name} (${c.code || c.en})` : "مقرر ثاني", package: pkgTxt, service: svc, meetHours: mh || "",
    code: clean(data.get("code")), price: data.get("price"), exam: (data.get("examDate") ? data.get("examDate") + " · " : "") + data.get("exam"),
    note: cut([file0 && !fileOk(file0) ? "[ملفه ما انرفع، يرسله واتساب: " + cut(file0.name, 60) + "]" : "", svc !== "recorded" ? "[" + svcName(svc) + "]" : "", cut(data.get("note"), 300), C.api || svc !== "recorded" ? "" : "ساعات في اليوم: " + cut(data.get("hours"), 2), C.api || !data.getAll("more").length ? "" : "مواد ثانية: " + data.getAll("more").map(k => (D.courses[k] || {}).name).join("، "), utm ? "[المصدر: " + utm + "]" : ""].filter(Boolean).join("\n"), 400),
    needs: cut(data.get("note"), 1000), hours: +data.get("hours") || "", examIso: /^\d{4}-\d{2}-\d{2}$/.test(data.get("examDate") || "") ? data.get("examDate") : "", contact: data.get("contact") === "whatsapp" || !cut(data.get("tg"), 33).replace(/^@/, "") ? "whatsapp" : "telegram",
    more: data.getAll("more").map(k => (D.courses[k] || {}).name).filter(Boolean).join("، "), src: utm || (ref ? "distributor" : "direct")
  };
  try { localStorage.setItem("sahra_last_order", JSON.stringify(v)); } catch(x) {}
  const tgUser = C.contactTg || "";
  $("#oid2").textContent = v.order; const t = $("#waPay");
  t.href = wa(`إيصال التحويل لطلب رقم ${v.order}`); t.textContent = "+" + C.whatsapp;
  const U = C.upload || {}, up = $("#upForm");
  if (U.url) { up.href = `${U.url}?usp=pp_url&${U.order}=${encodeURIComponent(v.order)}`; up.hidden = false; } else up.hidden = true;
  const g = $("#gform");
  if (C.api) { sendApi(v, f, g, tgUser); return; }
  if (F.url) {
    const q = new URLSearchParams({ usp: "pp_url" });
    for (const k in E) if (v[k]) q.set(E[k], v[k]);
    g.href = `${F.url}?${q}`; g.textContent = "افتح الفورم واضغط إرسال";
    $("#nextTxt").innerHTML = "<b>خطوة أخيرة:</b> اضغط هالزر، يفتح لك نموذج جوجل معبّى ببياناتك. راجعها واضغط <b>إرسال</b> هناك عشان ينسجل طلبك.";
  } else {
    const msg = `السلام عليكم، أبغى أحجز:\nرقم الطلب: ${v.order}\nالاسم: ${v.name}\nالجوال: ${v.phone}\n${v.course}\n${v.uni}${v.college ? " · " + v.college : ""}\n${v.package}${v.price ? ": " + v.price + " ريال" : ""}\nكود: ${v.code || "-"}\n${v.note}`;
    g.href = wa(msg); g.textContent = "أرسل الطلب على واتساب";
    $("#nextTxt").innerHTML = "<b>خطوة أخيرة:</b> طلبك انتسخ. اضغط الزر وأرسله في رسالة (الصق) عشان ينسجل.";
    try { navigator.clipboard && navigator.clipboard.writeText(msg); } catch(x) {}
  }
  $("#next").hidden = false; $("#send").textContent = "طلبك جاهز ✓";
  $("#next").scrollIntoView({ behavior: "smooth", block: "center" });
});

/* الإرسال لسيرفر سهرة (Apps Script) بدل فورم جوجل */
const b64 = file => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = no; r.readAsDataURL(file); });
async function sendApi(v, f, g, tgUser){
  const err = $("#err"), btn = $("#send"), file = f.file && f.file.files[0], late = file && !fileOk(file);
  btn.disabled = true; btn.textContent = "جاري الإرسال...";
  try {
    const body = Object.assign({}, v, { bot: f.bot ? f.bot.value : "", exam: v.examIso || v.exam });
    if (file && !late) body.file = { name: file.name, type: file.type, data: await b64(file) };
    const r = await fetch(C.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.err || "x");
    try { localStorage.removeItem("sahra_last_order"); } catch(x) {}
    $("#nextTxt").innerHTML = `<b>وصلنا طلبك ✓ رقم ${esc(v.order)}</b><br>نكلمك على ${v.contact === "whatsapp" ? "واتساب" : "تليجرام"} ${esc(C.replyPromise)}، بالخطة والسعر وبيانات التحويل البنكي.${late ? `<br><b>باقي ملفك:</b> ${file.size > MAX_FILE ? "أكبر من ٨ ميجا" : "مو PDF ولا صورة"}، فما انرفع مع الطلب. أرسله لنا على واتساب من هالزر.` : ""}`;
    g.href = wa(`السلام عليكم، أرسلت طلب رقم ${v.order} من الموقع${late ? "، وهذا ملف المنهج:" : ""}`); g.textContent = late ? "أرسل الملف على واتساب" : "تبغى أسرع؟ كلّمنا واتساب";
    $("#upForm").hidden = true; const ph = $("#payHint"); ph.innerHTML = ph.innerHTML.replace(/، أو ارفعه من هنا:$/, ".");
    $("#next").hidden = false; btn.textContent = "انرسل ✓";
    $("#next").scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (x) {
    btn.disabled = false; btn.textContent = "أرسل الطلب";
    err.textContent = "صارت مشكلة في الإرسال. جرّب مرة ثانية، أو أرسل لنا رقم الطلب " + v.order + " على واتساب سهرة +" + C.whatsapp + ".";
  }
}

/* الشريط السفلي على الموبايل يظهر بعد أول شاشة */
const dock = $("#dock"), book = $("#book");
const io = new IntersectionObserver(es => { const top = window.scrollY > innerHeight * .8; const atBook = es.some(x => x.target === book && x.isIntersecting); dock.classList.toggle("on", top && !atBook); }, { threshold: 0 });
io.observe(book);
addEventListener("scroll", () => { const r = book.getBoundingClientRect(); dock.classList.toggle("on", scrollY > innerHeight * .8 && !(r.top < innerHeight && r.bottom > 0)); }, { passive: true });

render();

/* عدّاد زيارات بسيط من غير كوكيز ولا بيانات شخصية: زيارة واحدة لكل جلسة، بتتسجل في تاب «الزيارات» */
if (C.api && window.fetch) { try { if (!sessionStorage.getItem("sahra_v")) { sessionStorage.setItem("sahra_v", "1");
  fetch(C.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ type: "visit", src: cleanSrc(qs.get("utm_source")) || utm || (ref ? "distributor" : "direct"), c: st.c, u: st.uSet ? st.u : "", p: location.pathname.replace(/^.*\/sahra/, "") }) }).catch(() => {}); } } catch(e){} }

/* إبهار خفيف: أرقام بتعد، وكارت المدرس بيتكتب */
(function(){
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const countUp = el => { const raw = el.textContent, n = +raw.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\d]/g, ""); if (!n || calm) return;
    const pre = raw.startsWith("+") ? "+" : "", t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 1200), v = Math.round(n * (1 - Math.pow(1 - k, 3))); el.textContent = pre + ar(v); if (k < 1) requestAnimationFrame(step); else el.textContent = raw; };
    requestAnimationFrame(step); };
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target);
    if (e.target.id === "facts") e.target.querySelectorAll("b").forEach(countUp); else e.target.classList.add("on"); }), { threshold: .35 });
  [$("#facts"), $(".idcard")].forEach(el => el && io.observe(el));
  const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in-view"); rv.unobserve(e.target); } }), { threshold: .15 });
  const watch = () => document.querySelectorAll("main .paper:not(.idcard):not(.rv), main .sec-t:not(.rv)").forEach(el => { el.classList.add("rv"); rv.observe(el); });
  watch(); new MutationObserver(watch).observe($("#pkList"), { childList: true });
})();
}
