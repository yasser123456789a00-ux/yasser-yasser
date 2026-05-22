/* ===================== App Init ===================== */
let currentStudentId = null;
let mediaRecorder = null;
let recordedChunks = [];
let recType = '';
let recTimer = null;
let recSeconds = 0;
let paymentStudentId = null;
let deleteStudentId = null;
let currentStream = null;

document.addEventListener('DOMContentLoaded', async () => {
  await initDefaultSettings();
  registerSW();
  setupEventListeners();
  loadTheme();
});

function registerSW() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

/* ===================== Navigation ===================== */
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById('page-' + pageId);
  if (page) page.classList.add('active');
}

function setupEventListeners() {
  // Login
  document.getElementById('btn-login').addEventListener('click', handleLogin);
  document.getElementById('login-password').addEventListener('keypress', e => {
    if (e.key === 'Enter') handleLogin();
  });

  // Logout
  document.getElementById('btn-logout').addEventListener('click', () => showPage('login'));

  // Menu buttons
  document.querySelectorAll('[data-page]').forEach(btn => {
    btn.addEventListener('click', () => {
      const page = btn.dataset.page;
      showPage(page);
      if (page === 'student-list') loadStudentList();
      if (page === 'finance') loadFinancePage();
      if (page === 'performance') loadPerformanceStudents();
    });
  });

  // Back buttons
  document.querySelectorAll('[data-back]').forEach(btn => {
    btn.addEventListener('click', () => {
      const page = btn.dataset.back;
      showPage(page);
      if (page === 'student-list') loadStudentList();
    });
  });

  // Theme toggle
  document.getElementById('btn-theme').addEventListener('click', toggleTheme);

  // Settings
  document.getElementById('btn-settings').addEventListener('click', () => showPage('settings'));
  document.getElementById('btn-save-credentials').addEventListener('click', saveCredentials);

  // Add student
  document.getElementById('photo-upload').addEventListener('click', () => {
    document.getElementById('student-photo').click();
  });
  document.getElementById('student-photo').addEventListener('change', handlePhotoUpload);
  document.getElementById('student-level').addEventListener('change', updateYearOptions);
  document.getElementById('btn-save-student').addEventListener('click', saveStudent);

  // Delete student
  document.getElementById('btn-search-delete').addEventListener('click', searchForDelete);
  document.getElementById('search-delete').addEventListener('keypress', e => {
    if (e.key === 'Enter') searchForDelete();
  });

  // Delete modal
  document.getElementById('btn-confirm-delete').addEventListener('click', confirmDeleteStudent);
  document.getElementById('btn-cancel-delete').addEventListener('click', () => {
    document.getElementById('delete-modal').hidden = true;
  });

  // Finance
  document.getElementById('btn-save-fee').addEventListener('click', saveTuitionFee);
  document.getElementById('btn-archive').addEventListener('click', () => showArchive());

  // Payment modal
  document.getElementById('btn-confirm-payment').addEventListener('click', confirmPayment);
  document.getElementById('btn-cancel-payment').addEventListener('click', () => {
    document.getElementById('payment-modal').hidden = true;
  });

  // Performance recording
  document.getElementById('btn-rec-video').addEventListener('click', () => startRecording('video'));
  document.getElementById('btn-rec-audio').addEventListener('click', () => startRecording('audio'));
  document.getElementById('btn-stop-rec').addEventListener('click', stopRecording);
  document.getElementById('btn-save-rec').addEventListener('click', saveRecording);
  document.getElementById('btn-discard-rec').addEventListener('click', discardRecording);

  // Print
  document.getElementById('btn-print-student').addEventListener('click', () => window.print());
}

/* ===================== Login ===================== */
async function handleLogin() {
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value.trim();
  if (!username || !password) {
    alert('الرجاء إدخال إسم المستخدم وكلمة المرور');
    return;
  }
  const creds = await dbGet('settings', 'credentials');
  if (creds && creds.username === username && creds.password === password) {
    showPage('home');
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
    checkMonthlyArchive();
  } else {
    alert('إسم المستخدم أو كلمة المرور غير صحيحة');
  }
}

/* ===================== Theme ===================== */
function toggleTheme() {
  const body = document.documentElement;
  const isDark = body.getAttribute('data-theme') === 'dark';
  if (isDark) {
    body.removeAttribute('data-theme');
    document.getElementById('btn-theme').textContent = '🌙';
    localStorage.setItem('theme', 'light');
  } else {
    body.setAttribute('data-theme', 'dark');
    document.getElementById('btn-theme').textContent = '☀';
    localStorage.setItem('theme', 'dark');
  }
}

function loadTheme() {
  const theme = localStorage.getItem('theme');
  if (theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.getElementById('btn-theme').textContent = '☀';
  }
}

/* ===================== Settings ===================== */
async function saveCredentials() {
  const username = document.getElementById('new-username').value.trim();
  const password = document.getElementById('new-password').value.trim();
  const confirm = document.getElementById('confirm-password').value.trim();
  if (!username || !password) {
    alert('الرجاء إدخال جميع البيانات');
    return;
  }
  if (password !== confirm) {
    alert('كلمة المرور غير متطابقة');
    return;
  }
  await dbPut('settings', { key: 'credentials', username, password });
  alert('تم حفظ بيانات الدخول بنجاح');
  document.getElementById('new-username').value = '';
  document.getElementById('new-password').value = '';
  document.getElementById('confirm-password').value = '';
}

/* ===================== Photo ===================== */
function handlePhotoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const img = document.getElementById('student-photo-preview');
    img.src = ev.target.result;
    img.classList.add('has-photo');
  };
  reader.readAsDataURL(file);
}

/* ===================== Year Options ===================== */
function updateYearOptions() {
  const level = document.getElementById('student-level').value;
  const yearSelect = document.getElementById('student-year');
  yearSelect.innerHTML = '<option value="">-- إختر السنة --</option>';
  const years = {
    'ابتدائي': ['السنة الأولى', 'السنة الثانية', 'السنة الثالثة', 'السنة الرابعة', 'السنة الخامسة'],
    'متوسط': ['السنة الأولى', 'السنة الثانية', 'السنة الثالثة', 'السنة الرابعة'],
    'ثانوي': ['السنة الأولى', 'السنة الثانية', 'السنة الثالثة'],
    'جامعي': ['جامعي'],
    'بدون مستوى': ['////']
  };
  if (years[level]) {
    years[level].forEach(y => {
      const opt = document.createElement('option');
      opt.value = y;
      opt.textContent = y;
      yearSelect.appendChild(opt);
    });
  }
}

/* ===================== Save Student ===================== */
async function saveStudent() {
  const lastName = document.getElementById('student-lastname').value.trim();
  const name = document.getElementById('student-name').value.trim();
  const dob = document.getElementById('student-dob').value;
  const birthPlace = document.getElementById('student-birthplace').value.trim();
  const birthCert = document.getElementById('student-birth-cert').value.trim();
  const level = document.getElementById('student-level').value;
  const year = document.getElementById('student-year').value;
  const fatherName = document.getElementById('student-father').value.trim();
  const phone = document.getElementById('student-phone').value.trim();
  const address = document.getElementById('student-address').value.trim();
  const quran = document.getElementById('student-quran').value.trim();
  const extra = document.getElementById('student-extra').value.trim();
  const notes = document.getElementById('student-notes').value.trim();
  const photo = document.getElementById('student-photo-preview').src || '';

  if (!lastName || !name || !fatherName) {
    alert('الرجاء إدخال لقب الطالب وإسمه وإسم الوالد');
    return;
  }

  const allStudents = await dbGetAll('students');
  const duplicate = allStudents.find(s =>
    s.name === name && s.lastName === lastName && s.fatherName === fatherName && s.dob === dob
  );
  if (duplicate) {
    alert('هذا الطالب مسجل مسبقاً');
    return;
  }

  const student = {
    lastName, name, dob, birthPlace, birthCert,
    level, year, fatherName, phone, address,
    quran, extra, notes, photo,
    registrationDate: new Date().toLocaleDateString('ar-DZ')
  };

  await dbAdd('students', student);
  alert('تم حفظ الطالب بنجاح');
  clearStudentForm();
  showPage('home');
}

function clearStudentForm() {
  ['student-lastname', 'student-name', 'student-dob', 'student-birthplace',
   'student-birth-cert', 'student-father', 'student-phone', 'student-address',
   'student-quran', 'student-extra', 'student-notes'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('student-level').value = '';
  document.getElementById('student-year').innerHTML = '<option value="">-- إختر السنة --</option>';
  const img = document.getElementById('student-photo-preview');
  img.src = '';
  img.classList.remove('has-photo');
}

/* ===================== Delete Student ===================== */
async function searchForDelete() {
  const query = document.getElementById('search-delete').value.trim().toLowerCase();
  if (!query) {
    alert('الرجاء إدخال كلمة البحث');
    return;
  }
  const students = await dbGetAll('students');
  const results = students.filter(s =>
    s.name.toLowerCase().includes(query) ||
    s.lastName.toLowerCase().includes(query) ||
    (s.phone && s.phone.includes(query)) ||
    s.fatherName.toLowerCase().includes(query) ||
    (s.birthPlace && s.birthPlace.toLowerCase().includes(query))
  );

  const container = document.getElementById('delete-results');
  if (results.length === 0) {
    container.innerHTML = '<p style="text-align:center;color:var(--text-light)">لا توجد نتائج</p>';
    return;
  }

  container.innerHTML = results.map(s => `
    <div class="result-item">
      <div class="result-info">
        <div class="result-name">${s.name} ${s.lastName}</div>
        <div class="result-detail">والد: ${s.fatherName} | هاتف: ${s.phone || '-'}</div>
      </div>
      <div class="result-actions">
        <button class="action-btn action-view" onclick="viewStudentFromSearch(${s.id})">عرض</button>
        <button class="action-btn action-delete" onclick="showDeleteModal(${s.id}, '${s.name} ${s.lastName}')">حذف</button>
      </div>
    </div>
  `).join('');
}

function showDeleteModal(id, name) {
  deleteStudentId = id;
  document.getElementById('delete-student-name').textContent = name;
  document.getElementById('delete-modal').hidden = false;
}

async function confirmDeleteStudent() {
  if (deleteStudentId) {
    await dbDelete('students', deleteStudentId);
    // Delete related payments and recordings
    const payments = await dbGetAll('payments');
    for (const p of payments.filter(p => p.studentId === deleteStudentId)) {
      await dbDelete('payments', p.id);
    }
    const recordings = await dbGetAll('recordings');
    for (const r of recordings.filter(r => r.studentId === deleteStudentId)) {
      await dbDelete('recordings', r.id);
    }
    document.getElementById('delete-modal').hidden = true;
    alert('تم حذف الطالب بنجاح');
    searchForDelete();
    deleteStudentId = null;
  }
}

function viewStudentFromSearch(id) {
  showStudentCard(id);
}

/* ===================== Student List ===================== */
async function loadStudentList() {
  const students = await dbGetAll('students');
  const tbody = document.getElementById('students-tbody');
  if (students.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6">لا يوجد طلاب مسجلين</td></tr>';
    return;
  }
  tbody.innerHTML = students.map(s => `
    <tr>
      <td>${s.name} ${s.lastName}</td>
      <td>${s.fatherName}</td>
      <td>${s.phone || '-'}</td>
      <td>${s.level || '-'}</td>
      <td>${s.registrationDate || '-'}</td>
      <td>
        <button class="action-btn action-view" onclick="showStudentCard(${s.id})">عرض</button>
        <button class="action-btn action-edit" onclick="editStudent(${s.id})">تعديل</button>
        <button class="action-btn action-rec" onclick="showStudentRecordings(${s.id})">التسجيلات</button>
      </td>
    </tr>
  `).join('');
}

/* ===================== View Student Card ===================== */
async function showStudentCard(id) {
  const s = await dbGet('students', id);
  if (!s) return;
  currentStudentId = id;

  const photoHtml = s.photo && s.photo !== '' ?
    `<img class="card-photo" src="${s.photo}" alt="صورة الطالب">` :
    '<div style="width:100px;height:100px;border-radius:50%;background:var(--border);margin:0 auto 15px;display:flex;align-items:center;justify-content:center;font-size:2em">👤</div>';

  document.getElementById('student-card-view').innerHTML = `
    ${photoHtml}
    <div class="card-row"><span class="card-label">اللقب:</span><span class="card-value">${s.lastName}</span></div>
    <div class="card-row"><span class="card-label">الإسم:</span><span class="card-value">${s.name}</span></div>
    <div class="card-row"><span class="card-label">تاريخ الميلاد:</span><span class="card-value">${s.dob || '-'}</span></div>
    <div class="card-row"><span class="card-label">مكان الميلاد:</span><span class="card-value">${s.birthPlace || '-'}</span></div>
    <div class="card-row"><span class="card-label">رقم شهادة الميلاد:</span><span class="card-value">${s.birthCert || '-'}</span></div>
    <div class="card-row"><span class="card-label">المستوى الدراسي:</span><span class="card-value">${s.level || '-'}</span></div>
    <div class="card-row"><span class="card-label">السنة الدراسية:</span><span class="card-value">${s.year || '-'}</span></div>
    <div class="card-row"><span class="card-label">إسم الوالد:</span><span class="card-value">${s.fatherName}</span></div>
    <div class="card-row"><span class="card-label">رقم الهاتف:</span><span class="card-value">${s.phone || '-'}</span></div>
    <div class="card-row"><span class="card-label">العنوان:</span><span class="card-value">${s.address || '-'}</span></div>
    <div class="card-row"><span class="card-label">حفظ القرآن:</span><span class="card-value">${s.quran || '-'}</span></div>
    <div class="card-row"><span class="card-label">معلومات تكميلية:</span><span class="card-value">${s.extra || '-'}</span></div>
    <div class="card-row"><span class="card-label">ملاحظات الشيخ:</span><span class="card-value">${s.notes || '-'}</span></div>
    <div class="card-row"><span class="card-label">تاريخ التسجيل:</span><span class="card-value">${s.registrationDate || '-'}</span></div>
  `;
  showPage('view-student');
}

/* ===================== Edit Student ===================== */
async function editStudent(id) {
  const s = await dbGet('students', id);
  if (!s) return;
  currentStudentId = id;

  const levelOptions = ['', 'ابتدائي', 'متوسط', 'ثانوي', 'جامعي', 'بدون مستوى'];
  const levelLabels = ['-- إختر المستوى --', 'الإبتدائي', 'المتوسط', 'الثانوي', 'الجامعي', 'بدون مستوى'];
  const levelOptionsHtml = levelOptions.map((v, i) =>
    `<option value="${v}" ${v === s.level ? 'selected' : ''}>${levelLabels[i]}</option>`
  ).join('');

  const yearsMap = {
    'ابتدائي': ['السنة الأولى', 'السنة الثانية', 'السنة الثالثة', 'السنة الرابعة', 'السنة الخامسة'],
    'متوسط': ['السنة الأولى', 'السنة الثانية', 'السنة الثالثة', 'السنة الرابعة'],
    'ثانوي': ['السنة الأولى', 'السنة الثانية', 'السنة الثالثة'],
    'جامعي': ['جامعي'],
    'بدون مستوى': ['////']
  };
  const yearsList = yearsMap[s.level] || [];
  const yearOptionsHtml = '<option value="">-- إختر السنة --</option>' +
    yearsList.map(y => `<option value="${y}" ${y === s.year ? 'selected' : ''}>${y}</option>`).join('');

  const photoSrc = s.photo && s.photo !== '' ? s.photo : '';
  const hasPhotoClass = photoSrc ? 'has-photo' : '';

  document.getElementById('edit-student-form').innerHTML = `
    <div class="photo-upload" onclick="document.getElementById('edit-photo').click()">
      <img id="edit-photo-preview" src="${photoSrc}" alt="صورة الطالب" class="${hasPhotoClass}">
      <span>📷 تغيير صورة الطالب</span>
      <input type="file" id="edit-photo" accept="image/*" capture="environment" hidden>
    </div>
    <div class="form-group"><label>لقب الطالب</label><input type="text" id="edit-lastname" value="${s.lastName}"></div>
    <div class="form-group"><label>إسم الطالب</label><input type="text" id="edit-name" value="${s.name}"></div>
    <div class="form-group"><label>تاريخ الميلاد</label><input type="date" id="edit-dob" value="${s.dob || ''}"></div>
    <div class="form-group"><label>مكان الميلاد</label><input type="text" id="edit-birthplace" value="${s.birthPlace || ''}"></div>
    <div class="form-group"><label>رقم شهادة الميلاد</label><input type="text" id="edit-birthcert" value="${s.birthCert || ''}"></div>
    <div class="form-group"><label>المستوى الدراسي</label><select id="edit-level" onchange="updateEditYearOptions()">${levelOptionsHtml}</select></div>
    <div class="form-group"><label>السنة الدراسية</label><select id="edit-year">${yearOptionsHtml}</select></div>
    <div class="form-group"><label>إسم الوالد</label><input type="text" id="edit-father" value="${s.fatherName}"></div>
    <div class="form-group"><label>رقم الهاتف</label><input type="tel" id="edit-phone" value="${s.phone || ''}"></div>
    <div class="form-group"><label>العنوان الكامل</label><input type="text" id="edit-address" value="${s.address || ''}"></div>
    <div class="form-group"><label>ما يحفظه من القرآن</label><textarea id="edit-quran" rows="3">${s.quran || ''}</textarea></div>
    <div class="form-group"><label>المعلومات التكميلية</label><textarea id="edit-extra" rows="3">${s.extra || ''}</textarea></div>
    <div class="form-group"><label>ملاحظات الشيخ المدرس</label><textarea id="edit-notes" rows="3">${s.notes || ''}</textarea></div>
    <div class="btn-row">
      <button class="btn btn-primary" onclick="saveEditStudent()">حفظ التعديلات</button>
      <button class="btn btn-secondary" onclick="showPage('student-list');loadStudentList()">الرجوع</button>
    </div>
  `;

  document.getElementById('edit-photo').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const img = document.getElementById('edit-photo-preview');
      img.src = ev.target.result;
      img.classList.add('has-photo');
    };
    reader.readAsDataURL(file);
  });

  showPage('edit-student');
}

function updateEditYearOptions() {
  const level = document.getElementById('edit-level').value;
  const yearSelect = document.getElementById('edit-year');
  yearSelect.innerHTML = '<option value="">-- إختر السنة --</option>';
  const years = {
    'ابتدائي': ['السنة الأولى', 'السنة الثانية', 'السنة الثالثة', 'السنة الرابعة', 'السنة الخامسة'],
    'متوسط': ['السنة الأولى', 'السنة الثانية', 'السنة الثالثة', 'السنة الرابعة'],
    'ثانوي': ['السنة الأولى', 'السنة الثانية', 'السنة الثالثة'],
    'جامعي': ['جامعي'],
    'بدون مستوى': ['////']
  };
  if (years[level]) {
    years[level].forEach(y => {
      const opt = document.createElement('option');
      opt.value = y;
      opt.textContent = y;
      yearSelect.appendChild(opt);
    });
  }
}

async function saveEditStudent() {
  const s = await dbGet('students', currentStudentId);
  if (!s) return;

  s.lastName = document.getElementById('edit-lastname').value.trim();
  s.name = document.getElementById('edit-name').value.trim();
  s.dob = document.getElementById('edit-dob').value;
  s.birthPlace = document.getElementById('edit-birthplace').value.trim();
  s.birthCert = document.getElementById('edit-birthcert').value.trim();
  s.level = document.getElementById('edit-level').value;
  s.year = document.getElementById('edit-year').value;
  s.fatherName = document.getElementById('edit-father').value.trim();
  s.phone = document.getElementById('edit-phone').value.trim();
  s.address = document.getElementById('edit-address').value.trim();
  s.quran = document.getElementById('edit-quran').value.trim();
  s.extra = document.getElementById('edit-extra').value.trim();
  s.notes = document.getElementById('edit-notes').value.trim();

  const editPhoto = document.getElementById('edit-photo-preview');
  if (editPhoto && editPhoto.src && editPhoto.classList.contains('has-photo')) {
    s.photo = editPhoto.src;
  }

  if (!s.lastName || !s.name || !s.fatherName) {
    alert('الرجاء إدخال لقب الطالب وإسمه وإسم الوالد');
    return;
  }

  await dbPut('students', s);
  alert('تم حفظ التعديلات بنجاح');
  showPage('student-list');
  loadStudentList();
}

/* ===================== Student Recordings ===================== */
async function showStudentRecordings(id) {
  const recordings = await dbGetAll('recordings');
  const studentRecs = recordings.filter(r => r.studentId === id);
  const s = await dbGet('students', id);
  const container = document.getElementById('recordings-list');

  if (studentRecs.length === 0) {
    container.innerHTML = `<p style="text-align:center;color:var(--text-light)">لا توجد تسجيلات لـ ${s ? s.name + ' ' + s.lastName : 'هذا الطالب'}</p>`;
  } else {
    container.innerHTML = studentRecs.map(r => {
      const mediaEl = r.type === 'video' ?
        `<video controls src="${r.data}" style="width:100%;max-width:400px;border-radius:8px"></video>` :
        `<audio controls src="${r.data}" style="width:100%;max-width:400px"></audio>`;
      return `
        <div class="result-item" style="flex-direction:column;align-items:stretch">
          <div class="result-info">
            <div class="result-name">${r.type === 'video' ? '🎥 فيديو' : '🎤 صوت'} - ${r.date}</div>
          </div>
          ${mediaEl}
        </div>
      `;
    }).join('');
  }
  showPage('student-recordings');
}

/* ===================== Finance ===================== */
async function loadFinancePage() {
  const feeSetting = await dbGet('settings', 'tuitionFee');
  const fee = feeSetting ? feeSetting.amount : 0;
  document.getElementById('tuition-fee').value = fee;

  const students = await dbGetAll('students');
  const payments = await dbGetAll('payments');
  const currentMonth = getCurrentMonth();

  let totalPaid = 0;
  let totalRemaining = 0;

  const tbody = document.getElementById('finance-tbody');
  if (students.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5">لا يوجد طلاب</td></tr>';
    document.getElementById('total-paid').textContent = '0';
    document.getElementById('total-remaining').textContent = '0';
    return;
  }

  tbody.innerHTML = students.map(s => {
    const studentPayments = payments.filter(p => p.studentId === s.id && p.month === currentMonth);
    const paid = studentPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    // Check for carried-over debt
    const debtRecord = payments.find(p => p.studentId === s.id && p.month === currentMonth && p.isDebt);
    const debt = debtRecord ? debtRecord.amount : 0;
    const totalDue = fee + debt;
    const remaining = Math.max(0, totalDue - paid);
    const isPaid = remaining <= 0;

    totalPaid += paid;
    totalRemaining += remaining;

    return `
      <tr>
        <td>${s.name} ${s.lastName}</td>
        <td>${paid}</td>
        <td>${remaining}</td>
        <td><button class="action-btn action-view" onclick="showPaymentModal(${s.id}, '${s.name} ${s.lastName}')">إضافة دفعة</button></td>
        <td><span class="status-light ${isPaid ? 'status-paid' : 'status-unpaid'}"></span></td>
      </tr>
    `;
  }).join('');

  document.getElementById('total-paid').textContent = totalPaid;
  document.getElementById('total-remaining').textContent = totalRemaining;
}

async function saveTuitionFee() {
  const fee = parseInt(document.getElementById('tuition-fee').value) || 0;
  await dbPut('settings', { key: 'tuitionFee', amount: fee });
  alert('تم حفظ رسوم التدريس');
  loadFinancePage();
}

function showPaymentModal(studentId, name) {
  paymentStudentId = studentId;
  document.getElementById('payment-student-name').textContent = name;
  document.getElementById('payment-amount').value = '';
  document.getElementById('payment-modal').hidden = false;
}

async function confirmPayment() {
  const amount = parseInt(document.getElementById('payment-amount').value) || 0;
  if (amount <= 0) {
    alert('الرجاء إدخال مبلغ صحيح');
    return;
  }
  await dbAdd('payments', {
    studentId: paymentStudentId,
    amount: amount,
    month: getCurrentMonth(),
    date: new Date().toLocaleDateString('ar-DZ'),
    isDebt: false
  });
  document.getElementById('payment-modal').hidden = true;
  alert('تم تسجيل الدفعة بنجاح');
  loadFinancePage();
}

function getCurrentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

async function checkMonthlyArchive() {
  const lastArchive = localStorage.getItem('lastArchiveMonth');
  const currentMonth = getCurrentMonth();
  if (lastArchive && lastArchive !== currentMonth) {
    await archiveMonth(lastArchive);
  }
  localStorage.setItem('lastArchiveMonth', currentMonth);
}

async function archiveMonth(month) {
  const students = await dbGetAll('students');
  const payments = await dbGetAll('payments');
  const feeSetting = await dbGet('settings', 'tuitionFee');
  const fee = feeSetting ? feeSetting.amount : 0;

  const archiveData = students.map(s => {
    const studentPayments = payments.filter(p => p.studentId === s.id && p.month === month && !p.isDebt);
    const paid = studentPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const remaining = Math.max(0, fee - paid);
    return {
      studentId: s.id,
      name: s.name + ' ' + s.lastName,
      paid,
      remaining,
      fee
    };
  });

  await dbAdd('archives', {
    month,
    data: archiveData,
    date: new Date().toLocaleDateString('ar-DZ')
  });

  // Carry over debts to new month
  const currentMonth = getCurrentMonth();
  for (const item of archiveData) {
    if (item.remaining > 0) {
      await dbAdd('payments', {
        studentId: item.studentId,
        amount: item.remaining,
        month: currentMonth,
        date: new Date().toLocaleDateString('ar-DZ'),
        isDebt: true
      });
    }
  }
}

async function showArchive() {
  const archives = await dbGetAll('archives');
  const container = document.getElementById('archive-list');

  if (archives.length === 0) {
    container.innerHTML = '<p style="text-align:center;color:var(--text-light)">لا يوجد أرشيف</p>';
  } else {
    container.innerHTML = archives.map(a => `
      <div class="archive-month">
        <h4>شهر: ${a.month} - ${a.date || ''}</h4>
        <table>
          <thead>
            <tr><th>الإسم</th><th>المدفوع</th><th>المتبقي</th><th>الرسوم</th></tr>
          </thead>
          <tbody>
            ${a.data.map(d => `
              <tr>
                <td>${d.name}</td>
                <td>${d.paid}</td>
                <td>${d.remaining}</td>
                <td>${d.fee}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <button class="btn btn-small" onclick="window.print()" style="margin-top:10px">طباعة</button>
      </div>
    `).join('');
  }
  showPage('archive');
}

/* ===================== Performance Recording ===================== */
async function loadPerformanceStudents() {
  const students = await dbGetAll('students');
  const select = document.getElementById('perf-student-select');
  select.innerHTML = '<option value="">-- إختر الطالب --</option>';
  students.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.name + ' ' + s.lastName;
    select.appendChild(opt);
  });
  document.getElementById('rec-status').hidden = true;
  document.getElementById('rec-preview').hidden = true;
}

async function startRecording(type) {
  const studentId = document.getElementById('perf-student-select').value;
  if (!studentId) {
    alert('الرجاء إختيار الطالب أولاً');
    return;
  }

  recType = type;
  recordedChunks = [];

  try {
    const constraints = type === 'video'
      ? { video: { facingMode: 'user' }, audio: true }
      : { audio: true };

    currentStream = await navigator.mediaDevices.getUserMedia(constraints);
    mediaRecorder = new MediaRecorder(currentStream);

    mediaRecorder.ondataavailable = e => {
      if (e.data.size > 0) recordedChunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      if (currentStream) {
        currentStream.getTracks().forEach(t => t.stop());
        currentStream = null;
      }
      const blob = new Blob(recordedChunks, {
        type: type === 'video' ? 'video/webm' : 'audio/webm'
      });
      const url = URL.createObjectURL(blob);
      document.getElementById('rec-preview').hidden = false;
      if (type === 'video') {
        document.getElementById('preview-video').src = url;
        document.getElementById('preview-video').hidden = false;
        document.getElementById('preview-audio').hidden = true;
      } else {
        document.getElementById('preview-audio').src = url;
        document.getElementById('preview-audio').hidden = false;
        document.getElementById('preview-video').hidden = true;
      }
    };

    mediaRecorder.start();
    recSeconds = 0;
    document.getElementById('rec-status').hidden = false;
    document.getElementById('rec-preview').hidden = true;
    updateRecTimer();
    recTimer = setInterval(() => {
      recSeconds++;
      updateRecTimer();
      if (recSeconds >= 60) stopRecording();
    }, 1000);

  } catch (err) {
    alert('لا يمكن الوصول إلى الكاميرا أو الميكروفون. الرجاء السماح بالإذونات.');
  }
}

function updateRecTimer() {
  const m = Math.floor(recSeconds / 60);
  const s = recSeconds % 60;
  document.getElementById('rec-timer').textContent =
    `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function stopRecording() {
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
  }
  clearInterval(recTimer);
  document.getElementById('rec-status').hidden = true;
}

async function saveRecording() {
  const studentId = parseInt(document.getElementById('perf-student-select').value);
  if (!studentId || recordedChunks.length === 0) return;

  const blob = new Blob(recordedChunks, {
    type: recType === 'video' ? 'video/webm' : 'audio/webm'
  });

  const reader = new FileReader();
  reader.onload = async () => {
    await dbAdd('recordings', {
      studentId,
      type: recType,
      data: reader.result,
      date: new Date().toLocaleDateString('ar-DZ'),
      duration: recSeconds
    });
    alert('تم حفظ التسجيل بنجاح');
    discardRecording();
  };
  reader.readAsDataURL(blob);
}

function discardRecording() {
  recordedChunks = [];
  document.getElementById('rec-preview').hidden = true;
  document.getElementById('preview-video').src = '';
  document.getElementById('preview-audio').src = '';
  if (currentStream) {
    currentStream.getTracks().forEach(t => t.stop());
    currentStream = null;
  }
}

/* ===================== Permissions Request ===================== */
async function requestPermissions() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    stream.getTracks().forEach(t => t.stop());
    return true;
  } catch (e) {
    return false;
  }
}
