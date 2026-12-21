/* Chế độ sửa chữ cho trang H&LITGame.
   Mở trang kèm "?sua" (ví dụ index.html?sua): mọi đoạn chữ bấm vào là sửa được ngay trên giao diện.
   Bản nháp tự lưu trong trình duyệt; bấm "Lưu vào tệp" để ghi đè index.html (Chrome, Edge),
   hoặc "Tải về" để lấy tệp index.html mới. Tệp xuất ra sạch: không còn dấu vết của chế độ sửa. */
(function () {
  "use strict";
  var CHON = [
    ".hieu > span:last-child", ".thanh nav a", ".an-nho", ".nho-hoa", "h1", "h2", "h3", "h4",
    ".loi-dau", ".so-lieu b", ".so-lieu span", "figcaption", ".nut", ".phu", ".mua-dau .so",
    ".chi-tiet p", ".muc-dau p", ".buoc p", ".chu-lit li", ".lit p", ".meo p", ".cuoi span"
  ].join(",");
  var KHOA = "hlit-sua:" + location.pathname;
  var ds = [], goc = [], tepMo = null;

  // Chỉ lấy phần tử ngoài cùng, không để ô sửa lồng trong ô sửa
  document.querySelectorAll(CHON).forEach(function (e) {
    if (e.closest("#sua-thanh")) return;
    for (var p = e.parentElement; p; p = p.parentElement) if (p.matches && p.matches(CHON)) return;
    ds.push(e);
  });
  ds.forEach(function (e, i) {
    goc[i] = e.innerHTML;
    e.setAttribute("contenteditable", "true");
    e.setAttribute("spellcheck", "false");
    e.setAttribute("data-sua", "");
  });

  // Kiểu dáng của chế độ sửa (bị xóa khi xuất tệp)
  var kieu = document.createElement("style");
  kieu.id = "sua-kieu";
  kieu.textContent =
    "[data-sua]{cursor:text;border-radius:6px;transition:outline-color .15s}" +
    "[data-sua]:hover{outline:2px dashed #7a5cf0;outline-offset:3px}" +
    "[data-sua]:focus{outline:2px solid #7a5cf0;outline-offset:3px}" +
    "[data-sua='doi']{background-color:rgba(255,200,61,.35)}" +
    "#sua-thanh{position:fixed;left:50%;bottom:14px;translate:-50% 0;z-index:9999;display:flex;flex-wrap:wrap;align-items:center;gap:8px;" +
    "max-width:calc(100vw - 20px);padding:10px 12px;border-radius:18px;background:#1f2a5c;color:#fff;font:600 14px/1.3 'Segoe UI',system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25)}" +
    "#sua-thanh b{color:#ffc83d}#sua-thanh .tt{padding:0 6px;min-width:150px}" +
    "#sua-thanh button{font:inherit;cursor:pointer;border:0;border-radius:999px;padding:9px 14px;min-height:40px;background:#fff;color:#1f2a5c}" +
    "#sua-thanh button.chinh{background:#ffc83d}#sua-thanh button.mo{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.4)}" +
    "#sua-thanh button:disabled{opacity:.45;cursor:default}";
  document.head.appendChild(kieu);

  // Thanh công cụ
  var thanh = document.createElement("div");
  thanh.id = "sua-thanh";
  thanh.innerHTML =
    '<span class="tt"></span>' +
    '<button type="button" class="chinh" data-lam="luu">Lưu vào tệp</button>' +
    '<button type="button" data-lam="tai">Tải về</button>' +
    '<button type="button" class="mo" data-lam="bo">Bỏ hết bản sửa</button>' +
    '<button type="button" class="mo" data-lam="thoat">Thoát</button>';
  document.body.appendChild(thanh);
  var tt = thanh.querySelector(".tt");
  if (!window.showSaveFilePicker) thanh.querySelector('[data-lam="luu"]').hidden = true;

  function soDoi() {
    var n = 0;
    ds.forEach(function (e, i) {
      var doi = e.innerHTML !== goc[i];
      e.setAttribute("data-sua", doi ? "doi" : "");
      if (doi) n++;
    });
    return n;
  }
  function baoTin(chu) {
    var n = soDoi();
    tt.innerHTML = chu || (n ? "Đã sửa <b>" + n + "</b> chỗ · chưa lưu vào tệp" : "Chế độ sửa chữ · bấm vào chữ để sửa");
  }

  // Bản nháp: lưu mỗi lần gõ, khôi phục khi mở lại (chỉ khi chữ gốc chưa đổi)
  function luuNhap() {
    var nhap = [];
    ds.forEach(function (e, i) { if (e.innerHTML !== goc[i]) nhap.push({ i: i, goc: goc[i], moi: e.innerHTML }); });
    try { nhap.length ? localStorage.setItem(KHOA, JSON.stringify(nhap)) : localStorage.removeItem(KHOA); } catch (_) {}
  }
  try {
    (JSON.parse(localStorage.getItem(KHOA) || "[]")).forEach(function (m) {
      if (ds[m.i] && goc[m.i] === m.goc) ds[m.i].innerHTML = m.moi;
    });
  } catch (_) {}

  document.addEventListener("input", function (ev) {
    if (ev.target.closest && ev.target.closest("[data-sua]")) { luuNhap(); baoTin(); }
  });
  // Dán vào chỉ lấy chữ trơn, không mang định dạng từ nơi khác
  document.addEventListener("paste", function (ev) {
    if (!ev.target.closest || !ev.target.closest("[data-sua]")) return;
    ev.preventDefault();
    document.execCommand("insertText", false, (ev.clipboardData || window.clipboardData).getData("text/plain").replace(/\s*\n\s*/g, " "));
  });
  // Enter xuống dòng bằng <br>, không sinh thẻ div lạ
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && ev.target.closest && ev.target.closest("[data-sua]")) {
      ev.preventDefault();
      document.execCommand("insertLineBreak");
    }
    if (ev.key === "Escape" && document.activeElement) document.activeElement.blur();
  });
  // Đang sửa thì bấm vào liên kết không chuyển trang
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest("a");
    if (a && !a.closest("#sua-thanh")) ev.preventDefault();
  }, true);

  // Xuất tệp sạch: bỏ thanh công cụ, kiểu sửa, thuộc tính sửa, thẻ nạp tệp này
  function xuat() {
    var g = document.documentElement.cloneNode(true);
    ["#sua-thanh", "#sua-kieu", "#sua-tai"].forEach(function (s) { var x = g.querySelector(s); if (x) x.remove(); });
    g.querySelectorAll("[data-sua]").forEach(function (e) {
      e.removeAttribute("contenteditable"); e.removeAttribute("spellcheck"); e.removeAttribute("data-sua");
    });
    var html = "<!DOCTYPE html>\n" + g.outerHTML + "\n";
    // Trình duyệt dồn khoảng trắng cuối trang vào body; trả lại đúng dạng của tệp gốc
    return html.replace(/^(<!DOCTYPE html>\n<html[^>]*>)<head>/, "$1\n<head>")
      // Hình SVG trong tệp gốc viết dạng tự đóng <path .../>
      .replace(/<(path|rect|circle|line|polyline|polygon|ellipse)(\s[^>]*)?><\/\1>/g, "<$1$2/>")
      .replace(/\s*<\/body><\/html>\n$/, "\n</body>\n</html>\n");
  }
  function daLuu(chu) {
    ds.forEach(function (e, i) { goc[i] = e.innerHTML; });
    luuNhap();
    baoTin(chu);
  }

  thanh.addEventListener("click", function (ev) {
    var lam = ev.target.getAttribute && ev.target.getAttribute("data-lam");
    if (lam === "luu") {
      (tepMo ? Promise.resolve(tepMo) : window.showSaveFilePicker({
        suggestedName: "index.html", types: [{ description: "Trang HTML", accept: { "text/html": [".html"] } }]
      })).then(function (t) {
        tepMo = t;
        return t.createWritable().then(function (w) { return w.write(xuat()).then(function () { return w.close(); }); });
      }).then(function () {
        daLuu("Đã lưu vào tệp <b>" + tepMo.name + "</b>. Nhắn Claude “đẩy trang lên” để cập nhật web.");
      }).catch(function (e) { if (e && e.name !== "AbortError") baoTin("Không lưu được: " + e.message); });
    } else if (lam === "tai") {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([xuat()], { type: "text/html" }));
      a.download = "index.html";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      baoTin("Đã tải về <b>index.html</b>. Thay tệp cũ trong thư mục TRANG-CHU bằng tệp này.");
    } else if (lam === "bo") {
      if (!confirm("Bỏ hết các chỗ đã sửa chưa lưu, quay về chữ gốc?")) return;
      try { localStorage.removeItem(KHOA); } catch (_) {}
      location.reload();
    } else if (lam === "thoat") {
      location.href = location.pathname + location.hash;
    }
  });
  window.addEventListener("beforeunload", function (ev) { if (soDoi()) { ev.preventDefault(); ev.returnValue = ""; } });

  window.SuaChu = { xuat: xuat, soDoi: soDoi, ds: ds };
  baoTin();
})();
