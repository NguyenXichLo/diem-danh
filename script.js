import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.1/firebase-app.js";
import {
  getFirestore, doc, setDoc, getDoc, collection, getDocs, query, orderBy, deleteDoc
} from "https://www.gstatic.com/firebasejs/9.22.1/firebase-firestore.js";

/* ---------- FIREBASE CONFIG ---------- */
const firebaseConfig = {
  apiKey: "AIzaSyBqjXm4Wf6iTGRVfNwh-MdsODzpA5dle0w",
  authDomain: "attendance-4f1ba.firebaseapp.com",
  projectId: "attendance-4f1ba",
  storageBucket: "attendance-4f1ba.appspot.com",
  messagingSenderId: "882289101357",
  appId: "1:882289101357:web:baa9072b64f97c0bf786a4",
  measurementId: "G-ZT7L08RG9Q"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

/* ---------- STUDENTS ---------- */
const STUDENTS = [
  { stt: 1, thanh: "Isave", ho: "Huỳnh Trâm", ten: "Anh" },
  { stt: 2, thanh: "VinhSơn", ho: "Vũ Ngọc Minh", ten: "Duy" },
  { stt: 3, thanh: "Maria", ho: "Nguyễn Ngọc", ten: "Hân" },
  { stt: 4, thanh: "Teresa", ho: "Trần Ngân", ten: "Khánh" },
  { stt: 5, thanh: "Phero", ho: "Phan Anh", ten: "Khoa" },
  { stt: 6, thanh: "Giuse Maria", ho: "Phạm Đăng", ten: "Khoa" },
  { stt: 7, thanh: "Đa Minh", ho: "Đỗ Tùng", ten: "Lâm" },
  { stt: 8, thanh: "Maria", ho: "Bùi Nguyễn Khánh", ten: "Linh" },
  { stt: 9, thanh: "Maria", ho: "Đặng Ngọc Thảo", ten: "My" },
  { stt: 10, thanh: "Đa Minh", ho: "Phạm Hoàng", ten: "Nguyên" },
  { stt: 11, thanh: "Teresa", ho: "Lê Trần Quỳnh", ten: "Như" },
  { stt: 12, thanh: "Giuse", ho: "Bùi Hồng", ten: "Phúc" },
  { stt: 13, thanh: "Giuse", ho: "Trần Hoàng", ten: "Phúc" },
  { stt: 14, thanh: "Gioan Baotixita", ho: "Nguyễn Đỗ Minh", ten: "Quân" },
  { stt: 15, thanh: "Giuse", ho: "Nguyễn Hữu", ten: "Thiện" },
  { stt: 16, thanh: "Teresa", ho: "Trần Bảo", ten: "Trân" },
  { stt: 17, thanh: "Phaolo", ho: "Nguyễn Cao", ten: "Trí" },
  { stt: 18, thanh: "VinhSơn", ho: "Hoàng Tiến", ten: "Triển" }
];

/* ---------- UTILITIES ---------- */
function qsel(sel, ctx = document) { return ctx.querySelector(sel); }
function qselAll(sel, ctx = document) { return Array.from(ctx.querySelectorAll(sel)); }
function isoToday() { return new Date().toISOString().slice(0,10); }

function getLastSundayISO(){
  const today = new Date();
  const day = today.getDay();
  const diff = day === 0 ? 0 : -day;
  const target = new Date(today);
  target.setDate(today.getDate() + diff);
  return target.toISOString().slice(0,10);
}

/* ---------- ATTENDANCE PAGE ---------- */
if (document.body.dataset.page === "attendance") {
  const dateInput = qsel("#attendance-date");
  const historyDates = qsel("#history-dates");
  const searchInput = qsel("#search-input");
  const tbody = qsel("#attendance-body");
  const saveBtn = qsel("#saveBtn");
  const clearBtn = qsel("#clearBtn");
  const deleteBtn = qsel("#deleteBtn");
  const toggleColumnsBtn = qsel("#toggle-columns");
  const msg = qsel("#msg");
  let showOptionalColumns = window.innerWidth > 600; // Default: hide on mobile

  function showMsg(text, ok = true){
    if (!msg) return;
    msg.textContent = text;
    msg.style.color = ok ? "green" : "crimson";
    setTimeout(() => { if (msg.textContent === text) msg.textContent = ""; }, 3000);
  }

  // load available dates
  async function loadHistoryDates(){
    try {
      const q = query(collection(db, "attendance"), orderBy("updatedAt", "desc"));
      const snaps = await getDocs(q);
      historyDates.innerHTML = '<option value="">Chọn ngày đã điểm danh</option>';
      snaps.forEach(doc => {
        const opt = document.createElement("option");
        opt.value = doc.id;
        opt.textContent = doc.id;
        historyDates.appendChild(opt);
      });
    } catch (err) {
      console.error("loadHistoryDates error", err);
      showMsg("Lỗi tải lịch sử ngày", false);
    }
  }

  // toggle optional columns
  function toggleOptionalColumns(){
    showOptionalColumns = !showOptionalColumns;
    qselAll(".optional").forEach(el => {
      el.style.display = showOptionalColumns ? "" : "none";
    });
    toggleColumnsBtn.textContent = showOptionalColumns ? "👁 Ẩn cột phụ" : "👁 Hiện cột phụ";
  }

  // render rows with optional filter and column visibility
  function renderRows(data = {}, filter = "") {
    tbody.innerHTML = "";
    const filteredStudents = filter
      ? STUDENTS.filter(s =>
          `${s.thanh} ${s.ho} ${s.ten}`.toLowerCase().includes(filter.toLowerCase()))
      : STUDENTS;
    
    if (filteredStudents.length === 0) {
      tbody.innerHTML = '<tr><td colspan="10">Không tìm thấy học sinh</td></tr>';
      return;
    }

    filteredStudents.forEach(s => {
      const key = String(s.stt);
      const rec = data[key] || {};
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${s.stt}</td>
        <td class="optional" ${!showOptionalColumns ? 'style="display:none;"' : ''}>${escapeHtml(s.thanh)}</td>
        <td class="optional" ${!showOptionalColumns ? 'style="display:none;"' : ''}>${escapeHtml(s.ho)}</td>
        <td>${escapeHtml(s.ten)}</td>
        <td><input type="radio" name="mass-${key}" value="Sớm" ${rec.mass === "Sớm" ? "checked": ""}></td>
        <td><input type="radio" name="mass-${key}" value="Có mặt" ${rec.mass === "Có mặt" ? "checked": ""}></td>
        <td><input type="radio" name="mass-${key}" value="Trễ" ${rec.mass === "Trễ" ? "checked": ""}></td>
        <td><input type="radio" name="class-${key}" value="Có mặt" ${rec.class === "Có mặt" ? "checked": ""}></td>
        <td><input type="radio" name="class-${key}" value="Vắng" ${rec.class === "Vắng" ? "checked": ""}></td>
        <td>
          <select name="note-${key}">
            <option value="" ${!rec.note ? "selected" : ""}></option>
            <option value="Vắng học có phép" ${rec.note === "Vắng học có phép" ? "selected" : ""}>Vắng học có phép</option>
            <option value="Vắng học không phép" ${rec.note === "Vắng học không phép" ? "selected" : ""}>Vắng học không phép</option>
          </select>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  // load attendance for a date
  async function loadForDate(date){
    if (!date) return renderRows({}, searchInput.value);
    try {
      const dref = doc(db, "attendance", date);
      const snap = await getDoc(dref);
      if (snap.exists()){
        renderRows(snap.data().records || {}, searchInput.value);
        showMsg(`Đã tải dữ liệu cho ${date}`);
      } else {
        renderRows({}, searchInput.value);
        showMsg(`Chưa có dữ liệu cho ${date} — bạn có thể nhập mới`);
      }
    } catch (err) {
      console.error("loadForDate error", err);
      showMsg("Lỗi tải dữ liệu (xem console)", false);
      renderRows({}, searchInput.value);
    }
  }

  // show confirm dialog before saving
  async function confirmSave(){
    const date = dateInput.value;
    if (!date) {
      showMsg("Vui lòng chọn ngày!", false);
      return;
    }

    const records = {};
    STUDENTS.forEach(s => {
      const k = String(s.stt);
      const massVal = qsel(`input[name="mass-${k}"]:checked`)?.value || "Vắng";
      const classVal = qsel(`input[name="class-${k}"]:checked`)?.value || "Vắng";
      const noteVal = qsel(`select[name="note-${k}"]`)?.value || "";
      records[k] = {
        stt: s.stt, thanh: s.thanh, ho: s.ho, ten: s.ten,
        mass: massVal, class: classVal, note: noteVal
      };
    });

    const dref = doc(db, "attendance", date);
    const snap = await getDoc(dref);
    const exists = snap.exists();

    const confirmTable = qsel("#confirm-table");
    confirmTable.innerHTML = `
      <table style="width:100%; border-collapse:collapse;">
        <thead>
          <tr>
            <th>STT</th>
            <th>Tên</th>
            <th>Đi lễ</th>
            <th>Đi học</th>
            <th>Ghi chú</th>
          </tr>
        </thead>
        <tbody>
          ${Object.values(records).map(r => `
            <tr>
              <td>${r.stt}</td>
              <td>${escapeHtml(r.thanh + ' ' + r.ho + ' ' + r.ten)}</td>
              <td>${escapeHtml(r.mass)}</td>
              <td>${escapeHtml(r.class)}</td>
              <td>${escapeHtml(r.note || "")}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    confirmTable.style.display = "block";
    qsel("#confirm-buttons").style.display = "block";
    showPopup(exists ? `Dữ liệu cho ${date} đã tồn tại. Lưu sẽ ghi đè. Xác nhận?` : `Xác nhận lưu điểm danh cho ${date}?`, "confirm");

    const confirmBtn = qsel("#confirm-save");
    const cancelBtn = qsel("#cancel-save");
    const saveHandler = async () => {
      try {
        await setDoc(doc(db, "attendance", date), { records, updatedAt: new Date().toISOString() });
        showPopup("Đã lưu điểm danh thành công!", "success");
        confirmTable.style.display = "none";
        qsel("#confirm-buttons").style.display = "none";
        loadHistoryDates();
      } catch (err) {
        console.error("saveForDate error", err);
        showPopup("Có lỗi khi lưu điểm danh!", "error");
      }
      confirmBtn.removeEventListener("click", saveHandler);
      cancelBtn.removeEventListener("click", cancelHandler);
    };
    const cancelHandler = () => {
      confirmTable.style.display = "none";
      qsel("#confirm-buttons").style.display = "none";
      showPopup("Đã hủy lưu!", "error");
      confirmBtn.removeEventListener("click", saveHandler);
      cancelBtn.removeEventListener("click", cancelHandler);
    };
    confirmBtn.addEventListener("click", saveHandler);
    cancelBtn.addEventListener("click", cancelHandler);
  }

  // delete attendance for date
  async function deleteForDate(){
    const date = dateInput.value;
    if (!date) {
      showMsg("Vui lòng chọn ngày!", false);
      return;
    }

    if (!confirm(`Bạn có chắc muốn xóa dữ liệu điểm danh cho ngày ${date}?`)) return;

    try {
      await deleteDoc(doc(db, "attendance", date));
      renderRows();
      showPopup("Đã xóa dữ liệu điểm danh thành công!", "success");
      loadHistoryDates();
    } catch (err) {
      console.error("deleteForDate error", err);
      showPopup("Có lỗi khi xóa dữ liệu!", "error");
    }
  }

  function clearUI(){
    qselAll('input[type="radio"]').forEach(r => r.checked = false);
    qselAll('select[name^="note-"]').forEach(s => s.value = "");
    showMsg("Đã xóa chọn (chỉ UI)");
  }

  // init
  (async function initAttendance(){
    dateInput.value = getLastSundayISO();
    dateInput.addEventListener("change", e => loadForDate(e.target.value));
    historyDates.addEventListener("change", e => {
      if (e.target.value) dateInput.value = e.target.value;
      loadForDate(e.target.value);
    });
    searchInput.addEventListener("input", e => loadForDate(dateInput.value));
    saveBtn.addEventListener("click", confirmSave);
    clearBtn.addEventListener("click", clearUI);
    if (deleteBtn) deleteBtn.addEventListener("click", deleteForDate);
    if (toggleColumnsBtn) toggleColumnsBtn.addEventListener("click", toggleOptionalColumns);
    await loadForDate(dateInput.value);
    await loadHistoryDates();
    toggleOptionalColumns(); // initialize column visibility
  })();
}

/* ---------- STATISTICS PAGE ---------- */
if (document.body.dataset.page === "statistics") {
  const summaryBody = qsel("#summary-body");
  const refreshBtn = qsel("#refreshStats");
  const exportSummaryBtn = qsel("#exportSummary");
  const detailSection = qsel("#detail-section");
  const detailNameEl = qsel("#detail-name");
  const detailsBody = qsel("#details-body");
  const exportDetailsBtn = qsel("#exportDetails");
  const closeDetailsBtn = qsel("#closeDetails");
  const statMsg = qsel("#stat-msg");

  function showStatMsg(t, ok = true){
    if (!statMsg) return;
    statMsg.textContent = t;
    statMsg.style.color = ok ? "green" : "crimson";
    setTimeout(() => { if (statMsg.textContent === t) statMsg.textContent = ""; }, 3000);
  }

  async function loadSummary(){
    try {
      const q = query(collection(db, "attendance"), orderBy("updatedAt","asc"));
      const snaps = await getDocs(q);

      const summary = {};
      STUDENTS.forEach(s => {
        const key = String(s.stt);
        summary[key] = {
          stt: s.stt, thanh: s.thanh, ho: s.ho, ten: s.ten,
          mass: { "Sớm":0, "Có mặt":0, "Trễ":0, "Vắng":0 },
          class: { "Có mặt":0, "Vắng":0 },
          note: { "Vắng học có phép":0, "Vắng học không phép":0 },
          massPercent: { "Sớm": 0, "Có mặt": 0, "Trễ": 0 }, // New field for percentages
          details: []
        };
      });

      snaps.forEach(docSnap => {
        const data = docSnap.data();
        if (!data || !data.records) return;
        const date = docSnap.id;
        const records = data.records;
        Object.keys(records).forEach(k => {
          const r = records[k];
          if (!r) return;
          if (summary[k]) {
            const massVal = r.mass || "Vắng";
            const classVal = r.class || "Vắng";
            const noteVal = r.note || "";
            if (summary[k].mass.hasOwnProperty(massVal)) summary[k].mass[massVal]++;
            else summary[k].mass["Vắng"]++;
            if (summary[k].class.hasOwnProperty(classVal)) summary[k].class[classVal]++;
            else summary[k].class["Vắng"]++;
            if (noteVal && summary[k].note.hasOwnProperty(noteVal)) summary[k].note[noteVal]++;
            summary[k].details.push({ date, mass: massVal, class: classVal, note: noteVal });
          }
        });
      });

      // Calculate percentages for mass attendance
      Object.keys(summary).forEach(k => {
        const totalMass = summary[k].mass["Sớm"] + summary[k].mass["Có mặt"] + summary[k].mass["Trễ"] + summary[k].mass["Vắng"];
        if (totalMass > 0) {
          summary[k].massPercent["Sớm"] = ((summary[k].mass["Sớm"] / totalMass) * 100).toFixed(1);
          summary[k].massPercent["Có mặt"] = ((summary[k].mass["Có mặt"] / totalMass) * 100).toFixed(1);
          summary[k].massPercent["Trễ"] = ((summary[k].mass["Trễ"] / totalMass) * 100).toFixed(1);
        }
      });

      summaryBody.innerHTML = "";
      Object.values(summary).forEach(s => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${s.stt}</td>
          <td>${escapeHtml(s.thanh)}</td>
          <td>${escapeHtml(s.ho)}</td>
          <td>${escapeHtml(s.ten)}</td>
          <td>${s.mass["Sớm"]}</td>
          <td>${s.mass["Có mặt"]}</td>
          <td>${s.mass["Trễ"]}</td>
          <td>${s.class["Có mặt"]}</td>
          <td>${s.class["Vắng"]}</td>
          <td>${s.note["Vắng học có phép"]}</td>
          <td>${s.note["Vắng học không phép"]}</td>
          <td>${s.massPercent["Sớm"]}%</td>
          <td>${s.massPercent["Có mặt"]}%</td>
          <td>${s.massPercent["Trễ"]}%</td>
          <td><button class="detail-btn" data-key="${s.stt}">Xem</button></td>
        `;
        summaryBody.appendChild(tr);
      });

      qselAll(".detail-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
          const stt = btn.dataset.key;
          showDetailsFor(stt);
        });
      });

      showStatMsg("✅ Đã tải thống kê");
      return summary;
    } catch (err) {
      console.error("loadSummary error", err);
      showStatMsg("❌ Lỗi tải thống kê", false);
    }
  }

  async function showDetailsFor(sttKey){
    try {
      const snaps = await getDocs(query(collection(db, "attendance"), orderBy("updatedAt","asc")));
      const rows = [];
      snaps.forEach(docSnap => {
        const d = docSnap.data();
        if (!d || !d.records) return;
        const rec = d.records[String(sttKey)];
        if (rec) rows.push({ date: docSnap.id, mass: rec.mass || "Vắng", class: rec.class || "Vắng", note: rec.note || "" });
      });

      detailNameEl.textContent = `STT ${sttKey}`;
      detailsBody.innerHTML = "";
      rows.forEach(r => {
        const tr = document.createElement("tr");
        tr.innerHTML = `<td>${r.date}</td><td>${escapeHtml(r.mass)}</td><td>${escapeHtml(r.class)}</td><td>${escapeHtml(r.note)}</td>`;
        detailsBody.appendChild(tr);
      });
      detailSection.style.display = "block";

      exportDetailsBtn.onclick = () => {
        exportDetailsCSV(sttKey, rows);
      };
      closeDetailsBtn.onclick = () => { detailSection.style.display = "none"; };
    } catch (err) {
      console.error("showDetailsFor error", err);
      showStatMsg("❌ Lỗi khi tải chi tiết", false);
    }
  }

  function exportSummaryCSV(summaryMap){
    const rows = [];
    rows.push(["STT","Tên Thánh","Họ","Tên","Lễ-Sớm","Lễ-Có mặt","Lễ-Trễ","Học-Có mặt","Học-Vắng","Ghi chú-Có phép","Ghi chú-Không phép","% Sớm","% Có mặt","% Trễ"].join(","));
    qselAll("#summary-body tr").forEach(tr => {
      const cols = Array.from(tr.querySelectorAll("td")).slice(0,14).map(td => `"${td.innerText.replace(/"/g,'""')}"`);
      rows.push(cols.join(","));
    });
    const csv = rows.join("\n");
    downloadCSV(csv, "summary_attendance.csv");
  }

  function exportDetailsCSV(stt, rows){
    const out = [];
    out.push(["STT","Ngày","Đi lễ","Đi học","Ghi chú"].join(","));
    rows.forEach(r => {
      out.push([stt, r.date, r.mass, r.class, r.note].map(v => `"${String(v).replace(/"/g,'""')}"`).join(","));
    });
    downloadCSV(out.join("\n"), `details_${stt}.csv`);
  }

  function downloadCSV(text, filename){
    const blob = new Blob([text], {type: "text/csv;charset=utf-8;"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  (function initStats(){
    loadSummary();
    refreshBtn.addEventListener("click", loadSummary);
    exportSummaryBtn.addEventListener("click", () => exportSummaryCSV());
  })();
}

/* ---------- small helpers ---------- */
function escapeHtml(str){
  if (!str && str !== 0) return "";
  return String(str).replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
}

function showPopup(message, type = "success") {
  const popup = qsel("#popup");
  const title = qsel("#popup-title");
  const msg = qsel("#popup-message");

  if (type === "success") {
    title.textContent = "✅ Thành công";
    popup.className = "success";
  } else if (type === "error") {
    title.textContent = "❌ Lỗi";
    popup.className = "error";
  } else if (type === "confirm") {
    title.textContent = "⚠ Xác nhận";
    popup.className = "confirm";
  }

  msg.textContent = message;
  popup.classList.add("show");

  if (type !== "confirm") {
    setTimeout(() => {
      popup.classList.remove("show");
    }, 2000);
  }
}