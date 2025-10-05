/* ===== Utilities & Constants ===== */
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

const SUBJECTS = {
  g89: ["Maths","Natural Sciences"],
  gFET: ["Maths","Maths Lit","Economics","Business","Physical Sciences","Life Sciences","Accounting"]
};
const PRICES = { maths: 300, other: 200, combo: 500 };
const TUTOR_DEMO = { email: "tutor@ums.co.za", password: "password123" };

const storage = {
  get(k, fallback){ try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } },
  set(k, v){ localStorage.setItem(k, JSON.stringify(v)); }
};

// seed if missing
if (!storage.get("reviews")) storage.set("reviews", [
  {name:"Naledi M.", rating:5, comment:"Improved from 55% to 78% in Maths!", ts:Date.now()},
  {name:"Parent of Thabo", rating:5, comment:"Clear explanations and exam focus.", ts:Date.now()}
]);
if (!storage.get("contents")) storage.set("contents", []); // {id, grade, subject, type, title, url?, note?, fileName?}
if (!storage.get("students")) storage.set("students", []); // {email,name,phone,grade,subjects,fees}

/* ===== Common Header Behaviors ===== */
document.addEventListener("DOMContentLoaded", () => {
  // Year
  const y = $("#year"); if (y) y.textContent = new Date().getFullYear();

  // Mobile nav
  const menuBtn = $("#menuBtn");
  if (menuBtn) {
    menuBtn.addEventListener("click", () => {
      $(".nav").classList.toggle("open");
    });
    // simple style for open
    const style = document.createElement("style");
    style.textContent = .nav.open{position:absolute;right:1rem;top:3.2rem;background:#0b1022;border:1px solid var(--border);padding:.6rem;border-radius:.6rem;display:flex;flex-direction:column};
    document.head.appendChild(style);
    // show button on small screens
    const css = document.createElement("style");
    css.textContent = @media (max-width:800px){.menu-btn{display:block}.nav{display:none}.nav.open{display:flex}}@media (min-width:801px){.nav{display:flex}};
    document.head.appendChild(css);
  }

  // Page routers
  if (location.pathname.endsWith("index.html") || location.pathname.endsWith("/") ) homePage();
  if (location.pathname.endsWith("reviews.html")) reviewsPage();
  if (location.pathname.endsWith("register.html")) registerPage();
  if (location.pathname.endsWith("gallery.html")) galleryPage();
  if (location.pathname.endsWith("dashboard.html")) dashboardPage();
});

/* ===== Home Page ===== */
function homePage(){ /* currently static */ }

/* ===== Reviews Page ===== */
function reviewsPage(){
  const list = $("#reviewsList");
  const data = storage.get("reviews", []);
  list.innerHTML = data.map(r => `
    <div class="review">
      <strong>${escapeHTML(r.name)}</strong> — ${"★".repeat(r.rating)}${"☆".repeat(5-r.rating)}
      <p>${escapeHTML(r.comment)}</p>
    </div>`).join("");

  $("#reviewForm").addEventListener("submit", (e)=>{
    e.preventDefault();
    const fd = new FormData(e.target);
    const review = {
      name: fd.get("name").trim(),
      rating: Number(fd.get("rating")),
      comment: fd.get("comment").trim(),
      ts: Date.now()
    };
    const arr = storage.get("reviews", []);
    arr.unshift(review);
    storage.set("reviews", arr);
    e.target.reset();
    location.reload();
  });
}

/* ===== Registration Page ===== */
function registerPage(){
  const subjectsContainer = $("#subjectsContainer");
  const gradeSelect = $("#gradeSelect");
  const feesBreakdown = $("#feesBreakdown");
  const totalFee = $("#totalFee");
  let selected = new Set();

  function renderChips(grade){
    subjectsContainer.innerHTML = "";
    selected.clear();
    const options = (grade==="8" || grade==="9") ? SUBJECTS.g89 : SUBJECTS.gFET;
    options.forEach(sub=>{
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.textContent = sub;
      chip.addEventListener("click", ()=>{
        if (selected.has(sub)) selected.delete(sub); else selected.add(sub);
        chip.classList.toggle("selected");
        updateFees();
      });
      subjectsContainer.appendChild(chip);
    });
    updateFees();
  }

  gradeSelect.addEventListener("change", (e)=> renderChips(e.target.value));

  function priceCalc(subjects){
    // count maths & others
    const hasMaths = subjects.includes("Maths");
    const othersCount = subjects.filter(s => s !== "Maths").length;
    const normal = subjects.reduce((sum,s)=> sum + (s==="Maths" ? PRICES.maths : PRICES.other), 0);
    let withCombo = normal;
    // Apply at most one combo if qualifies and cheaper
    if (hasMaths && othersCount >= 2){
      // remove one maths + two others from billing and add combo
      // choose two cheapest others (all others are same price)
      const remaining = [...subjects];
      // remove one Maths
      const mIdx = remaining.indexOf("Maths"); if (mIdx>-1) remaining.splice(mIdx,1);
      // remove two others
      let removed = 0;
      for (let i=remaining.length-1; i>=0 && removed<2; i--){
        if (remaining[i] !== "Maths"){ remaining.splice(i,1); removed++; }
      }
      const remainingCost = remaining.reduce((sum,s)=> sum + (s==="Maths" ? PRICES.maths : PRICES.other), 0);
      withCombo = PRICES.combo + remainingCost;
    }
    return Math.min(normal, withCombo);
  }

  function updateFees(){
    const subs = Array.from(selected);
    if (!subs.length){ feesBreakdown.textContent = "Select subjects to see pricing…"; totalFee.textContent = "Total: R0 / month"; return; }
    const normal = subs.reduce((sum,s)=> sum + (s==="Maths" ? PRICES.maths : PRICES.other), 0);
    const total = priceCalc(subs);
    const usedCombo = total < normal;
    feesBreakdown.innerHTML = `
      Normal: <strong>R${normal}</strong> ${usedCombo ? → With combo: <strong>R${total}</strong> : ""}`;
    totalFee.textContent = Total: R${total} / month;
  }

  $("#registrationForm").addEventListener("submit", (e)=>{
    e.preventDefault();
    const fd = new FormData(e.target);
    const student = {
      name: fd.get("name").trim(),
      email: fd.get("email").trim().toLowerCase(),
      phone: fd.get("phone").trim(),
      grade: fd.get("grade"),
      subjects: Array.from(selected),
      fees: 0
    };
    if (!student.subjects.length) return alert("Please choose at least one subject.");
    student.fees = (student.grade==="8" || student.grade==="9")
      ? student.subjects.reduce((s,sub)=> s + (sub==="Maths"?PRICES.maths:PRICES.other), 0)
      : priceCalc(student.subjects);

    const students = storage.get("students", []);
    const exists = students.find(s=> s.email===student.email);
    if (exists){
      // update
      Object.assign(exists, student);
      storage.set("students", students);
    } else {
      students.push(student);
      storage.set("students", students);
    }
    // auto-login this student
    storage.set("session", { role:"student", email: student.email });
    alert("Registration successful! Redirecting to dashboard…");
    location.href = "dashboard.html";
  });
}

/* ===== Gallery Page ===== */
function galleryPage(){
  const imgs = [
    "https://images.unsplash.com/photo-1559757175-08d3d38d3d43?q=80&w=1200&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=1200&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1523580846011-d3a5bc25702b?q=80&w=1200&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1523580846011-8bc88b0f5273?q=80&w=1200&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1513258496099-48168024aec0?q=80&w=1200&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1523580846012-3e38c7a59adb?q=80&w=1200&auto=format&fit=crop"
  ];
  const grid = $("#galleryGrid");
  grid.innerHTML = imgs.map(src=> <img src="${src}" alt="Tutoring session photo" loading="lazy">).join("");
}

/* ===== Dashboard Page ===== */
function dashboardPage(){
  // auth forms
  const studentLogin = $("#studentLogin");
  const tutorLogin = $("#tutorLogin");
  const whoami = $("#whoami");
  const studentArea = $("#studentArea");
  const tutorArea = $("#tutorArea");
  const allContent = $("#allContent");
  const studentContent = $("#studentContent");

  // If already logged in, display
  const session = storage.get("session");
  if (session) showRole(session);

  studentLogin.addEventListener("submit", (e)=>{
    e.preventDefault();
    const email = new FormData(e.target).get("email").trim().toLowerCase();
    const student = storage.get("students", []).find(s=> s.email===email);
    if (!student) return alert("No student found with that email. Please register first.");
    storage.set("session", { role:"student", email });
    showRole({ role:"student", email });
  });

  tutorLogin.addEventListener("submit", (e)=>{
    e.preventDefault();
    const fd = new FormData(e.target);
    const email = fd.get("email").trim().toLowerCase();
    const pass = fd.get("password");
    if (email===TUTOR_DEMO.email && pass===TUTOR_DEMO.password){
      storage.set("session", { role:"tutor", email });
      showRole({ role:"tutor", email });
    } else alert("Invalid tutor credentials");
  });

  function showRole(ses){
    $("#authBox").classList.remove("hidden");
    whoami.classList.remove("hidden");
    whoami.innerHTML = `
      <div class="card">
        Logged in as <strong>${ses.email}</strong> (${ses.role})
        <div style="margin-top:.5rem">
          <button class="btn" id="logoutBtn">Logout</button>
        </div>
      </div>`;
    $("#logoutBtn").onclick = ()=>{
      localStorage.removeItem("session");
      location.reload();
    };

    if (ses.role==="student"){
      tutorArea.classList.add("hidden");
      renderStudentArea(ses.email);
    } else {
      studentArea.classList.add("hidden");
      renderTutorArea();
    }
  }

  function renderStudentArea(email){
    studentArea.classList.remove("hidden");
    const s = storage.get("students", []).find(x=> x.email===email);
    if (!s){ studentArea.innerHTML = "<p>Please register first.</p>"; return; }
    $("#studentName").textContent = s.name;
    $("#studentGrade").textContent = s.grade === "rewrite" ? "Matric Rewrite" : s.grade;
    $("#studentSubjects").textContent = s.subjects.join(", ");
    $("#studentTotal").textContent = R${s.fees} / month;

    // filter content by grade & subject intersection
    const contents = storage.get("contents", [])
      .filter(c => c.grade === s.grade)
      .filter(c => s.subjects.includes(c.subject));
    studentContent.innerHTML = contents.length ? contents.map(toContentCard).join("") : "<p>No content yet.</p>";
  }

  function renderTutorArea(){
    tutorArea.classList.remove("hidden");
    // Subject dropdown should react to grade selection in tutor form
    const contentForm = $("#contentForm");
    const subjectSelect = $("#tutorSubject");
    const gradeSelect = contentForm.grade;

    function setSubjectsForGrade(g){
      const opts = (g==="8"||g==="9") ? SUBJECTS.g89 : SUBJECTS.gFET;
      subjectSelect.innerHTML = <option value="">Select…</option> + opts.map(s=> <option>${s}</option>).join("");
    }
    gradeSelect.addEventListener("change", e => setSubjectsForGrade(e.target.value));
    // Initialize if grade preset
    if (gradeSelect.value) setSubjectsForGrade(gradeSelect.value);

    contentForm.addEventListener("submit", async (e)=>{
      e.preventDefault();
      const fd = new FormData(contentForm);
      const item = {
        id: crypto.randomUUID(),
        grade: fd.get("grade"),
        subject: fd.get("subject"),
        type: fd.get("type"),
        title: fd.get("title").trim(),
        url: null,
        note: null,
        fileName: null,
        ts: Date.now()
      };
      const payload = fd.get("payload")?.toString().trim();
      if (item.type==="Link"){
        if (!payload || !/^https?:\/\//i.test(payload)) return alert("Please enter a valid URL starting with http(s)://");
        item.url = payload;
      } else if (item.type==="Note"){
        if (!payload) return alert("Please enter some note text.");
        item.note = payload;
      } else if (item.type==="File"){
        const file = fd.get("file");
        if (!file || !file.name) return alert("Please attach a file.");
        // In pure front-end we can’t persist the actual file; store the name only.
        item.fileName = file.name;
      }

      const list = storage.get("contents", []);
      list.unshift(item);
      storage.set("contents", list);
      contentForm.reset();
      setSubjectsForGrade(""); // clear subject menu
      renderAllContent();
      alert("Content uploaded!");
    });

    renderAllContent();
  }

  function renderAllContent(){
    const list = storage.get("contents", []);
    allContent.innerHTML = list.length ? list.map(toContentCard).join("") : "<p>No uploads yet.</p>";
  }

  function toContentCard(c){
    const meta = ${c.grade==="rewrite" ? "Matric Rewrite" : "Grade "+c.grade} • ${c.subject} • ${new Date(c.ts).toLocaleString()};
    let body = "";
    if (c.type==="Link") body = <a href="${escapeAttr(c.url)}" target="_blank" rel="noopener">Open Link</a>;
    if (c.type==="Note") body = <p>${escapeHTML(c.note)}</p>;
    if (c.type==="File") body = <p>File: ${escapeHTML(c.fileName)} (stored name)</p>;
    return `
      <div class="content-item">
        <div class="meta">${meta}</div>
        <h5>${escapeHTML(c.title)}</h5>
        ${body}
      </div>`;
  }
}

/* ===== Helpers ===== */
function escapeHTML(s){ return s.replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }
function escapeAttr(s){ return s.replace(/"/g,'&quot;'); }
