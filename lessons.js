/* ===== DANH SÁCH BÀI HỌC (dùng chung cho index.html, english.html, math.html) =====
   Thêm bài mới: thêm 1 dòng vào VH_LESSONS.
   subject: "english" | "math"
   unit/title/desc/icon/color: hiển thị trên trang danh sách bài
   file: trang game của bài
   saveKey: khoá localStorage mà game lưu điểm ({stars:{<idTrò>: số sao}})
   games: số trò chơi trong bài (mỗi trò tối đa 3 sao) — trò "hoàn thành" khi đạt ≥ 1 sao */
window.VH_LESSONS = [
  { subject: "english", unit: 5, title: "Theme Park", desc: "Nghề nghiệp, nơi ở, quốc tịch · was/were",
    icon: "🎡", color: "#ff5a5f", file: "unit5.html", saveKey: "u5park.v1", games: 7 },
  { subject: "english", unit: 6, title: "My School", desc: "Phòng học, chỉ đường, lớp tiếng Anh · Where is…?",
    icon: "🏫", color: "#2f80ed", file: "unit6.html", saveKey: "u6school.v1", games: 9 },
  { subject: "english", unit: 7, title: "Free Time", desc: "Hoạt động lúc rảnh, How often…? · Hiện tại đơn (V-s/es)",
    icon: "🧺", color: "#2bb673", file: "unit7.html", saveKey: "u7free.v1", games: 10 },
  { subject: "english", unit: 8, title: "Science Class", desc: "Hoạt động trong lớp, bảo tàng khoa học · don't/doesn't, Do/Does…?",
    icon: "🚀", color: "#8e5cf7", file: "unit8.html", saveKey: "u8class.v1", games: 9 },
  // { subject: "math", unit: 1, title: "xyz", desc: "…", icon: "➕", color: "#2f80ed", file: "math1.html", saveKey: "m1.v1", games: 5 },
];

/* Link về trang chọn môn dùng href="./" (để app/GitHub Pages không lấy bản index cũ trong bộ nhớ đệm).
   Khi mở file trực tiếp trên máy (file:///…), "./" sẽ mở thư mục → đổi sang index.html. */
if (location.protocol === "file:") {
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href="./"]') : null;
    if (a) { e.preventDefault(); location.href = "index.html"; }
  }, true);
}

/* Tiến độ 1 bài: { done: số trò đã có sao, total, stars, maxStars } */
window.VH_progress = function (lesson) {
  var stars = {}, total = lesson.games || 0;
  try {
    var s = JSON.parse(localStorage.getItem(lesson.saveKey) || "null");
    if (s && s.stars) stars = s.stars;
  } catch (e) {}
  var done = 0, sum = 0;
  for (var k in stars) {
    var v = +stars[k] || 0;
    if (v > 0) done++;
    sum += v;
  }
  return { done: Math.min(done, total), total: total, stars: sum, maxStars: total * 3 };
};

/* ===== LUẬT MỞ KHOÁ APP =====
   App Android ghim màn hình (không cho thoát) khi còn "trò chưa xong", số này lấy từ reportProgress bên dưới.
   Luật hiện tại: phải xong ≥ VH_UNLOCK_PCT số trò của BÀI MỚI NHẤT (dòng cuối VH_LESSONS) — các bài cũ không chặn.
   Vd bài mới có 9 trò → cần 5 trò có ≥ 1⭐. */
window.VH_UNLOCK_PCT = 0.5;
window.VH_lockLesson = function () { return window.VH_LESSONS[window.VH_LESSONS.length - 1]; };
/* {need: số trò cần xong, done, left: còn thiếu} của bài mới nhất */
window.VH_unlockInfo = function () {
  var l = window.VH_lockLesson(), p = window.VH_progress(l);
  var need = Math.min(p.total, Math.ceil(p.total * window.VH_UNLOCK_PCT));
  return { lesson: l, need: need, done: Math.min(p.done, need), left: Math.max(0, need - p.done) };
};
/* Báo cho app Android (chấm báo trên avatar + ghim màn hình): bài mới nhất báo "đã xong / cần xong",
   các bài khác báo 1/1 (đã đủ) → app chỉ còn đếm số trò thiếu để mở khoá. */
window.VH_reportAll = function () {
  try {
    if (!window.AndroidApp || typeof AndroidApp.reportProgress !== "function") return;
    var u = window.VH_unlockInfo();
    window.VH_LESSONS.forEach(function (l) {
      if (l === u.lesson) AndroidApp.reportProgress(l.saveKey, u.need ? u.done : 1, Math.max(1, u.need));
      else AndroidApp.reportProgress(l.saveKey, 1, 1);
    });
  } catch (e) {}
};
window.VH_reportAll();

/* ===== BẢNG XẾP HẠNG =====
   Dán đường link Ứng dụng web (Google Apps Script, kết thúc bằng /exec) vào giữa hai dấu "" */
window.VH_LEADERBOARD_URL = "https://script.google.com/macros/s/AKfycbwnqyJ2q-vdbgmswwKLqzAJeA0zdGU3fH5qYunxAvSH-F3n-dO4pCm-my-6-1gUBz05/exec";

/* Tổng sao của bé: sao ở tất cả bài học + sao thưởng (Thử thách hằng ngày, mốc chuỗi ngày) */
window.VH_totalStars = function () {
  return window.VH_LESSONS.reduce(function (s, l) { return s + window.VH_progress(l).stars; }, 0) + window.VH_daily().bonus;
};

/* ===== THỬ THÁCH HẰNG NGÀY + CHUỖI NGÀY 🔥 =====
   Mỗi ngày làm Thử thách (daily.html) lần đầu: được sao ×2 (1–3⭐ → 2–6⭐) và giữ lửa 🔥.
   Làm lại trong ngày chỉ để luyện tập, không cộng thêm sao.
   Lưu localStorage "vh.daily": {days:["2026-12-04",…], count, perfect, bonus, early, sunday, again, last:{date,score,total,stars,bonus}} */
window.VH_DAILY_MULT = 2;                                   // sao thưởng = số sao × 2
window.VH_STREAK_BONUS = { 3: 5, 7: 10, 14: 20, 30: 50 };   // mốc chuỗi ngày: thưởng thêm sao
window.VH_today = function (d) {
  d = d || new Date();
  return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
};
window.VH_daily = function () {
  var d = null;
  try { d = JSON.parse(localStorage.getItem("vh.daily") || "null"); } catch (e) {}
  d = d || {};
  return { days: d.days || [], count: d.count || 0, perfect: d.perfect || 0, bonus: d.bonus || 0, best: d.best || 0,
           early: d.early || 0, sunday: d.sunday || 0, again: d.again || 0, last: d.last || null };
};
/* Chuỗi ngày: {cur, best, doneToday}. Hôm nay chưa làm thì lửa vẫn còn nếu hôm qua có làm. */
window.VH_streak = function (data) {
  data = data || window.VH_daily();
  var set = {}; data.days.forEach(function (x) { set[x] = 1; });
  var d = new Date(), today = window.VH_today(d), doneToday = !!set[today];
  if (!doneToday) d.setDate(d.getDate() - 1);
  var cur = 0;
  while (set[window.VH_today(d)]) { cur++; d.setDate(d.getDate() - 1); }
  return { cur: cur, best: Math.max(data.best, cur), doneToday: doneToday };
};
/* Ghi kết quả Thử thách. Trả về {first, stars, bonus, streak, milestone} */
window.VH_saveDaily = function (score, total) {
  var data = window.VH_daily(), now = new Date(), today = window.VH_today(now);
  var pct = total ? score / total : 0, stars = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : 1;
  var first = data.days.indexOf(today) < 0, bonus = 0, milestone = 0;
  if (first) {
    data.days.push(today);
    if (data.days.length > 400) data.days = data.days.slice(-400);
    data.count++;
    bonus = stars * window.VH_DAILY_MULT;
    var st = window.VH_streak(data);
    if (window.VH_STREAK_BONUS[st.cur]) { milestone = st.cur; bonus += window.VH_STREAK_BONUS[st.cur]; }
    data.bonus += bonus;
    data.best = st.best;
    if (now.getHours() < 7) data.early++;
    if (now.getDay() === 0) data.sunday++;
    data.last = { date: today, score: score, total: total, stars: stars, bonus: bonus };
  } else {
    data.again++;
  }
  if (score === total) data.perfect++;
  try { localStorage.setItem("vh.daily", JSON.stringify(data)); } catch (e) {}
  return { first: first, stars: stars, bonus: bonus, streak: window.VH_streak(data), milestone: milestone };
};

/* ===== HUY HIỆU 🏅 =====
   Mỗi huy hiệu: {id, icon, name, how (cách đạt), got, hidden (bí ẩn: chưa đạt thì hiện ???)}.
   Huy hiệu theo bài (Xong / Siêu sao Unit N) tự sinh từ VH_LESSONS. */
window.VH_badges = function () {
  var data = window.VH_daily(), st = window.VH_streak(data), best = st.best;
  var lessonStars = 0, list = [];
  var gifts = 0;
  try { gifts = ((JSON.parse(localStorage.getItem("vh.rewards") || "null") || {}).history || []).length; } catch (e) {}
  window.VH_LESSONS.forEach(function (l) { lessonStars += window.VH_progress(l).stars; });
  var total = lessonStars + data.bonus;
  function b(id, icon, name, how, got, hidden) { list.push({ id: id, icon: icon, name: name, how: how, got: !!got, hidden: !!hidden }); }
  b("first", "🌱", "Bước đầu tiên", "Nhận ngôi sao đầu tiên", total > 0);
  window.VH_LESSONS.forEach(function (l) {
    var p = window.VH_progress(l), name = (l.subject === "math" ? "Toán " : "Unit ") + l.unit;
    b("done-" + l.saveKey, l.icon, "Xong " + name, "Chơi hết " + p.total + " trò của " + name + " (mỗi trò ≥ 1⭐)", p.total && p.done >= p.total);
    b("full-" + l.saveKey, "👑", "Siêu sao " + name, "Đạt 3⭐ ở tất cả trò của " + name, p.total && p.stars >= p.maxStars);
  });
  b("streak3", "🔥", "Đốm lửa", "Làm Thử thách 3 ngày liên tiếp", best >= 3);
  b("streak7", "☄️", "Lửa 1 tuần", "Làm Thử thách 7 ngày liên tiếp", best >= 7);
  b("streak14", "🌋", "Núi lửa", "Làm Thử thách 14 ngày liên tiếp", best >= 14);
  b("streak30", "🐉", "Rồng lửa", "Làm Thử thách 30 ngày liên tiếp", best >= 30);
  b("daily1", "🎯", "Thử thách đầu tiên", "Hoàn thành Thử thách hằng ngày lần đầu", data.count >= 1);
  b("daily10", "🏹", "Cung thủ", "Hoàn thành Thử thách 10 ngày", data.count >= 10);
  b("daily30", "🏆", "Nhà vô địch", "Hoàn thành Thử thách 30 ngày", data.count >= 30);
  b("perfect", "💯", "Tuyệt đối", "Đúng hết 10/10 câu Thử thách", data.perfect >= 1);
  b("stars50", "⭐", "50 ngôi sao", "Gom đủ 50⭐", total >= 50);
  b("stars100", "🌟", "100 ngôi sao", "Gom đủ 100⭐", total >= 100);
  b("stars200", "💫", "200 ngôi sao", "Gom đủ 200⭐", total >= 200);
  b("early", "🌅", "Chim sớm", "Làm Thử thách trước 7 giờ sáng", data.early >= 1, true);
  b("sunday", "🏖️", "Chủ nhật chăm chỉ", "Làm Thử thách vào Chủ nhật", data.sunday >= 1, true);
  b("again", "🦸", "Không bỏ cuộc", "Làm lại Thử thách thêm 1 lần trong ngày để luyện tập", data.again >= 1, true);
  b("gift", "🎁", "Món quà đầu tiên", "Đổi quà lần đầu", gifts >= 1, true);
  return list;
};
/* Huy hiệu vừa đạt mà bé chưa xem (để hiện thông báo). markSeen = true → đánh dấu đã xem. */
window.VH_newBadges = function (markSeen) {
  var seen = {};
  try { (JSON.parse(localStorage.getItem("vh.badges") || "[]") || []).forEach(function (id) { seen[id] = 1; }); } catch (e) {}
  var all = window.VH_badges(), fresh = all.filter(function (x) { return x.got && !seen[x.id]; });
  if (markSeen) {
    try { localStorage.setItem("vh.badges", JSON.stringify(all.filter(function (x) { return x.got; }).map(function (x) { return x.id; }))); } catch (e) {}
  }
  return fresh;
};
/* Mã ngẫu nhiên của máy này (để cập nhật đúng dòng của bé, không tạo trùng) */
window.VH_deviceId = function () {
  try {
    var id = localStorage.getItem("vh.id");
    if (!id) {
      id = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      localStorage.setItem("vh.id", id);
    }
    return id;
  } catch (e) { return ""; }
};
/* Tên bé (nhập trong app Android); trên trình duyệt không có tên → chỉ xem bảng */
window.VH_myName = function () {
  try { return (window.AndroidApp && AndroidApp.getName && AndroidApp.getName()) || ""; } catch (e) { return ""; }
};
window.VH_myAvatar = function () {
  try { return (window.AndroidApp && AndroidApp.getAvatar && AndroidApp.getAvatar()) || ""; } catch (e) { return ""; }
};
/* Gửi tổng sao lên bảng xếp hạng (chỉ gửi khi tên/sao thay đổi, trừ khi force) */
window.VH_submitScore = function (force) {
  var url = window.VH_LEADERBOARD_URL, name = window.VH_myName(), id = window.VH_deviceId();
  if (!url || !name || !id || !window.fetch) return Promise.resolve(null);
  var stars = window.VH_totalStars(), avatar = window.VH_myAvatar();
  if (!stars) return Promise.resolve(null);   // chưa có sao → chưa lên bảng (tránh dòng 0⭐ trùng tên khi cài lại app)
  var sig = name + "|" + stars + "|" + avatar;
  try { if (!force && localStorage.getItem("vh.sent") === sig) return Promise.resolve(null); } catch (e) {}
  var q = "action=submit&id=" + encodeURIComponent(id) + "&name=" + encodeURIComponent(name) +
          "&stars=" + stars + "&avatar=" + encodeURIComponent(avatar);
  return fetch(url + (url.indexOf("?") < 0 ? "?" : "&") + q)
    .then(function (r) { return r.json(); })
    .then(function (j) { if (j && j.ok) { try { localStorage.setItem("vh.sent", sig); } catch (e) {} } return j; })
    .catch(function () { return null; });
};
/* Lấy danh sách xếp hạng */
window.VH_fetchLeaderboard = function () {
  var url = window.VH_LEADERBOARD_URL;
  if (!url || !window.fetch) return Promise.reject(new Error("no-url"));
  return fetch(url + (url.indexOf("?") < 0 ? "?" : "&") + "action=list").then(function (r) { return r.json(); });
};
/* ===== MÃ KHÔI PHỤC ☁️ =====
   Tiến độ (sao từng bài, Thử thách/chuỗi ngày, huy hiệu, quà đã đổi) được tự sao lưu lên Google Sheets
   (trang tính "Backup", cùng máy chủ bảng xếp hạng) theo mã 6 ký tự lưu ở localStorage "vh.code".
   Cài lại app / máy mới: nhập mã ở backup.html → VH_restore() gộp dữ liệu cũ vào máy này. */
window.VH_code = function (renew) {
  try {
    var c = localStorage.getItem("vh.code");
    if (!c || renew) {
      var A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; c = "";   // bỏ I, L, O, 0, 1 cho khỏi nhầm
      for (var i = 0; i < 6; i++) c += A.charAt(Math.floor(Math.random() * A.length));
      localStorage.setItem("vh.code", c);
    }
    return c;
  } catch (e) { return ""; }
};
window.VH_codeText = function (c) { c = c || window.VH_code(); return c.slice(0, 3) + "-" + c.slice(3); };
function vhGet(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
function vhSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
/* Dữ liệu cần sao lưu (chuỗi JSON gọn) */
window.VH_backupData = function () {
  var d = { v: 1, lessons: {} };
  window.VH_LESSONS.forEach(function (l) { var s = vhGet(l.saveKey); if (s && s.stars) d.lessons[l.saveKey] = s.stars; });
  var daily = vhGet("vh.daily"); if (daily) { if (daily.days) daily.days = daily.days.slice(-60); d.daily = daily; }
  var rw = vhGet("vh.rewards"); if (rw) d.rewards = rw;
  var bd = vhGet("vh.badges"); if (bd) d.badges = bd;
  return JSON.stringify(d);
};
/* Gửi bản sao lưu (chỉ khi dữ liệu thay đổi, trừ khi force). Trả về Promise<true|false|null> */
window.VH_backup = function (force) {
  var url = window.VH_LEADERBOARD_URL, id = window.VH_deviceId();
  if (!url || !id || !window.fetch) return Promise.resolve(null);
  var data = window.VH_backupData(), code = window.VH_code();
  if (data.indexOf('"lessons":{}') >= 0 && !vhGet("vh.daily")) return Promise.resolve(null);  // chưa học gì
  var sig = code + "|" + data;
  try { if (!force && localStorage.getItem("vh.bsent") === sig) return Promise.resolve(null); } catch (e) {}
  var q = "action=backup&id=" + encodeURIComponent(id) + "&code=" + code + "&data=" + encodeURIComponent(data);
  return fetch(url + (url.indexOf("?") < 0 ? "?" : "&") + q)
    .then(function (r) { return r.json(); })
    .then(function (j) {
      if (j && j.backup) {
        try { localStorage.setItem("vh.bsent", sig); localStorage.setItem("vh.btime", String(Date.now())); } catch (e) {}
        return true;
      }
      if (j && j.error === "code-taken") { window.VH_code(true); return window.VH_backup(true); }  // trùng mã (rất hiếm) → đổi mã
      return false;
    })
    .catch(function () { return false; });
};
/* Khôi phục từ mã: gộp với dữ liệu đang có (lấy phần cao hơn), dùng lại mã máy cũ để bảng xếp hạng không bị trùng.
   Trả về Promise<{ok, error?, before, after}> */
window.VH_restore = function (codeInput) {
  var url = window.VH_LEADERBOARD_URL;
  var code = String(codeInput || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length !== 6) return Promise.resolve({ ok: false, error: "bad-code" });
  if (!url || !window.fetch) return Promise.resolve({ ok: false, error: "no-server" });
  var before = window.VH_totalStars();
  return fetch(url + (url.indexOf("?") < 0 ? "?" : "&") + "action=restore&code=" + code + "&drop=" + encodeURIComponent(window.VH_deviceId()))
    .then(function (r) { return r.json(); })
    .then(function (j) {
      if (!j || !j.restore) return { ok: false, error: (j && j.error) || "old-server" };
      var d = JSON.parse(j.data);
      // 1) sao từng bài: lấy số sao cao hơn của từng trò
      Object.keys(d.lessons || {}).forEach(function (k) {
        var cur = vhGet(k) || {}; cur.stars = cur.stars || {};
        var old = d.lessons[k];
        for (var g in old) cur.stars[g] = Math.max(+cur.stars[g] || 0, +old[g] || 0);
        vhSet(k, cur);
      });
      // 2) Thử thách / chuỗi ngày: gộp ngày, lấy số lớn hơn
      if (d.daily) {
        var a = vhGet("vh.daily") || {}, b = d.daily, days = {};
        (a.days || []).concat(b.days || []).forEach(function (x) { days[x] = 1; });
        var m = { days: Object.keys(days).sort().slice(-400) };
        ["count", "perfect", "bonus", "best", "early", "sunday", "again"].forEach(function (k) { m[k] = Math.max(+a[k] || 0, +b[k] || 0); });
        m.last = (a.last && b.last) ? (a.last.date >= b.last.date ? a.last : b.last) : (a.last || b.last || null);
        vhSet("vh.daily", m);
      }
      // 3) quà đã đổi: giữ bản đã tiêu nhiều sao hơn
      if (d.rewards) { var r = vhGet("vh.rewards"); if (!r || (+d.rewards.spent || 0) > (+r.spent || 0)) vhSet("vh.rewards", d.rewards); }
      // 4) huy hiệu đã xem
      if (d.badges) { var s = {}; (vhGet("vh.badges") || []).concat(d.badges).forEach(function (x) { s[x] = 1; }); vhSet("vh.badges", Object.keys(s)); }
      // 5) dùng lại mã máy + mã khôi phục cũ → bảng xếp hạng & sao lưu tiếp tục đúng dòng cũ
      try {
        if (/^[a-z0-9]{8,40}$/i.test(j.id)) localStorage.setItem("vh.id", j.id);
        localStorage.setItem("vh.code", code);
        localStorage.removeItem("vh.sent"); localStorage.removeItem("vh.bsent");
      } catch (e) {}
      window.VH_reportAll();
      return window.VH_backup(true).then(function () { window.VH_submitScore(true); return { ok: true, before: before, after: window.VH_totalStars() }; });
    })
    .catch(function () { return { ok: false, error: "network" }; });
};

// Tự gửi điểm + sao lưu mỗi khi mở trang (nếu có thay đổi)
window.VH_submitScore();
window.VH_backup();
