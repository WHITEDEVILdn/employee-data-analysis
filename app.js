"use strict";

/* ---------- Sample data (fictional, generated the same way every time) ---------- */
const DEPTS = {
  "Human Resources":  { roles: ["HR Executive", "Recruiter", "HR Manager"],            pay: [300000, 900000] },
  "Finance":          { roles: ["Accountant", "Financial Analyst", "Finance Manager"], pay: [400000, 1400000] },
  "IT":               { roles: ["Software Developer", "QA Engineer", "System Admin"],  pay: [500000, 2200000] },
  "Sales":            { roles: ["Sales Executive", "Account Manager", "Sales Lead"],   pay: [300000, 1200000] },
  "Marketing":        { roles: ["Content Writer", "SEO Specialist", "Brand Manager"],  pay: [350000, 1100000] },
  "Operations":       { roles: ["Operations Associate", "Logistics Coordinator", "Operations Manager"], pay: [300000, 1000000] },
  "Customer Support": { roles: ["Support Agent", "Team Lead", "Support Analyst"],      pay: [220000, 600000] }
};
const MALE = ["Aarav","Vihaan","Arjun","Rohan","Kabir","Ishaan","Rahul","Karan","Aditya","Nikhil","Siddharth","Manish","Pranav","Yash","Harsh","Dev"];
const FEMALE = ["Ananya","Diya","Priya","Neha","Kavya","Riya","Sneha","Pooja","Isha","Meera","Tanvi","Aditi","Nisha","Shreya","Simran","Anjali"];
const LAST = ["Sharma","Verma","Gupta","Singh","Mehta","Iyer","Nair","Reddy","Patel","Joshi","Kapoor","Malhotra","Chauhan","Bose","Menon","Saxena","Bansal","Tiwari"];
const COLS = [
  ["id","Employee ID"],["name","Employee Name"],["gender","Gender"],["age","Age"],["department","Department"],
  ["role","Job Role"],["joiningDate","Joining Date"],["salary","Salary"],["experience","Experience (Years)"],
  ["attendance","Attendance %"],["rating","Performance Rating"],["status","Employment Status"]
];
const NUMERIC = ["age","salary","experience","attendance","rating"];
const KEY = "hr-dashboard-employees-v1";

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

function makeSample(){
  const r = mulberry32(2026), pick = a => a[Math.floor(r()*a.length)];
  const deptNames = Object.keys(DEPTS), used = new Set(), out = [];
  for (let i = 1; i <= 120; i++){
    const gender = r() < 0.55 ? "Male" : "Female";
    let name; do { name = pick(gender === "Male" ? MALE : FEMALE) + " " + pick(LAST); } while (used.has(name));
    used.add(name);
    const dept = pick(deptNames), d = DEPTS[dept];
    const exp = Math.round(r()*30)/2;                       // 0 to 15 years
    const salary = Math.round((d.pay[0] + (d.pay[1]-d.pay[0]) * Math.min(exp/15,1) * (0.55 + r()*0.45)) / 5000) * 5000;
    const jd = new Date(2016, 0, 1 + Math.floor(r()*3600)); // 2016 to 2025
    const x = r(), rating = x < .05 ? 1 : x < .17 ? 2 : x < .52 ? 3 : x < .85 ? 4 : 5;
    out.push({
      id: "E" + String(1000 + i), name, gender, age: 22 + Math.floor(exp) + Math.floor(r()*5),
      department: dept, role: pick(d.roles), joiningDate: jd.toISOString().slice(0,10),
      salary, experience: exp, attendance: Math.round((78 + r()*21)*10)/10, rating,
      status: r() < 0.18 ? "Resigned" : "Active"
    });
  }
  return out;
}

/* ---------- State ---------- */
let rows = load();
let sort = { key: "id", dir: 1 };
const charts = {};
const $ = id => document.getElementById(id);

function load(){
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(s) && s.length) return s; } catch (e) {}
  return makeSample();
}
function save(){ try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch (e) {} }

/* ---------- Filtering and sorting ---------- */
function filtered(){
  const q = $("fSearch").value.trim().toLowerCase(), d = $("fDept").value, s = $("fStatus").value, g = $("fGender").value;
  return rows.filter(e =>
    (!q || [e.id, e.name, e.role].some(v => String(v).toLowerCase().includes(q))) &&
    (!d || e.department === d) && (!s || e.status === s) && (!g || e.gender === g)
  ).sort((a,b) => {
    const x = a[sort.key], y = b[sort.key];
    return (NUMERIC.includes(sort.key) ? x - y : String(x).localeCompare(String(y), undefined, {numeric:true})) * sort.dir;
  });
}

/* ---------- Rendering ---------- */
const fmt = n => Math.round(n).toLocaleString("en-IN");
const avg = a => a.length ? a.reduce((s,v) => s + v, 0) / a.length : 0;
const countBy = (list, key) => list.reduce((m,e) => (m[e[key]] = (m[e[key]]||0) + 1, m), {});

function renderKpis(){
  const resigned = rows.filter(e => e.status === "Resigned").length;
  $("kTotal").textContent = rows.length;
  $("kActive").textContent = rows.length - resigned;
  $("kResigned").textContent = resigned;
  $("kSalary").textContent = fmt(avg(rows.map(e => e.salary)));
  $("kAttr").textContent = (rows.length ? resigned / rows.length * 100 : 0).toFixed(1) + "%";
  $("kAtt").textContent = avg(rows.map(e => e.attendance)).toFixed(1) + "%";
}

function drawChart(id, type, labels, data, colors, extra = {}){
  if (charts[id]) charts[id].destroy();
  charts[id] = new Chart($(id), {
    type, data: { labels, datasets: [{ data, backgroundColor: colors, borderWidth: 0 }] },
    options: Object.assign({ responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: type === "doughnut", position: "bottom" } } }, extra)
  });
}

function renderCharts(){
  if (typeof Chart === "undefined") return;
  const blue = "#1d4f91", axis = { beginAtZero: true, ticks: { precision: 0 } };
  const byDept = countBy(rows, "department");
  drawChart("cDept", "bar", Object.keys(byDept), Object.values(byDept), blue, { indexAxis: "y", scales: { x: axis } });

  const byG = countBy(rows, "gender");
  drawChart("cGender", "doughnut", Object.keys(byG), Object.values(byG), ["#1d4f91", "#e08a1e"]);

  const byR = countBy(rows, "rating");
  drawChart("cRating", "bar", ["1","2","3","4","5"], [1,2,3,4,5].map(n => byR[n] || 0), blue, { scales: { y: axis } });

  const names = Object.keys(DEPTS);
  const pct = names.map(n => { const g = rows.filter(e => e.department === n); return g.length ? +(g.filter(e => e.status === "Resigned").length / g.length * 100).toFixed(1) : 0; });
  drawChart("cAttr", "bar", names, pct, "#b3362b", { scales: { y: { beginAtZero: true, ticks: { callback: v => v + "%" } } } });
}

function renderTable(){
  const list = filtered();
  $("count").textContent = "Showing " + list.length + " of " + rows.length + " employees";
  $("empty").hidden = list.length > 0;
  $("body").innerHTML = list.map(e => "<tr>" + COLS.map(([k]) => {
    let v = e[k];
    if (k === "salary") v = fmt(v);
    if (k === "status") v = '<span class="tag ' + e.status + '">' + e.status + "</span>";
    else v = String(v).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
    return '<td class="' + (NUMERIC.includes(k) ? "num" : "") + '">' + v + "</td>";
  }).join("") + '<td><div class="rowbtns"><button data-edit="' + e.id + '">Edit</button><button class="danger" data-del="' + e.id + '">Delete</button></div></td></tr>').join("");
  $("head").innerHTML = COLS.map(([k,l]) =>
    '<th data-sort="' + k + '"' + (sort.key === k ? ' aria-sort="' + (sort.dir > 0 ? "ascending" : "descending") + '"' : "") + ">" + l + "</th>").join("") + "<th>Actions</th>";
}

function renderAll(){ renderKpis(); renderCharts(); renderTable(); }

/* ---------- Add / edit / delete ---------- */
const dlg = $("dlg"), form = $("form");
let editingId = null;

function openForm(id){
  editingId = id || null; $("err").textContent = ""; form.reset();
  $("dlgTitle").textContent = id ? "Edit employee" : "Add employee";
  const e = id ? rows.find(r => r.id === id) : { id: nextId(), gender: "Male", status: "Active", rating: 3, joiningDate: new Date().toISOString().slice(0,10), department: Object.keys(DEPTS)[0] };
  for (const el of form.elements) if (el.name && e[el.name] !== undefined) el.value = e[el.name];
  dlg.showModal();
}
const nextId = () => "E" + (Math.max(1000, ...rows.map(r => +r.id.slice(1) || 0)) + 1);

function readForm(){
  const o = {}; for (const el of form.elements) if (el.name) o[el.name] = el.value.trim();
  NUMERIC.forEach(k => o[k] = Number(o[k]));
  return o;
}
function validate(o){
  if (o.name.length < 2) return "Enter the employee name.";
  if (!o.role) return "Enter the job role.";
  if (!(o.age >= 18 && o.age <= 65)) return "Age must be between 18 and 65.";
  if (!o.joiningDate) return "Choose the joining date.";
  if (!(o.salary >= 100000)) return "Salary must be a number of at least 100000.";
  if (!(o.experience >= 0 && o.experience <= 45)) return "Experience must be between 0 and 45 years.";
  if (!(o.attendance >= 0 && o.attendance <= 100)) return "Attendance must be between 0 and 100.";
  const dup = rows.some(r => r.name.toLowerCase() === o.name.toLowerCase() && r.id !== editingId);
  if (dup) return "An employee with this name already exists. Check for a duplicate record.";
  return "";
}

form.addEventListener("submit", ev => {
  ev.preventDefault();
  const o = readForm(), msg = validate(o);
  if (msg) { $("err").textContent = msg; return; }
  if (editingId) rows = rows.map(r => r.id === editingId ? o : r); else rows.push(o);
  save(); dlg.close(); renderAll();
});
$("cancelBtn").onclick = () => dlg.close();
$("addBtn").onclick = () => openForm();

$("body").addEventListener("click", ev => {
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.edit) openForm(b.dataset.edit);
  if (b.dataset.del) {
    const e = rows.find(r => r.id === b.dataset.del);
    if (confirm("Delete " + e.name + " (" + e.id + ")? This cannot be undone.")) { rows = rows.filter(r => r.id !== e.id); save(); renderAll(); }
  }
});
$("head").addEventListener("click", ev => {
  const th = ev.target.closest("th[data-sort]"); if (!th) return;
  sort = { key: th.dataset.sort, dir: sort.key === th.dataset.sort ? -sort.dir : 1 };
  renderTable();
});

/* ---------- Filters, export, reset ---------- */
const deptOptions = Object.keys(DEPTS).map(d => "<option>" + d + "</option>").join("");
$("fDept").insertAdjacentHTML("beforeend", deptOptions);
form.elements.department.innerHTML = deptOptions;
["fSearch","fDept","fStatus","fGender"].forEach(id => $(id).addEventListener("input", renderTable));
$("clearBtn").onclick = () => { ["fSearch","fDept","fStatus","fGender"].forEach(id => $(id).value = ""); renderTable(); };

$("exportBtn").onclick = () => {
  const list = filtered();
  const q = v => '"' + String(v).replace(/"/g, '""') + '"';
  const csv = [COLS.map(c => q(c[1])).join(",")].concat(list.map(e => COLS.map(([k]) => q(e[k])).join(","))).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "employees.csv" });
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
};
$("resetBtn").onclick = () => {
  if (confirm("Replace all records with the original 120 sample employees?")) { rows = makeSample(); save(); renderAll(); }
};

renderAll();
