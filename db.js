const DB_NAME = 'QuranSchoolDB';
const DB_VERSION = 1;
let db = null;

function openDB() {
  return new Promise((resolve, reject) => {
    if (db) return resolve(db);
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = e => {
      const d = e.target.result;
      if (!d.objectStoreNames.contains('students')) {
        const s = d.createObjectStore('students', { keyPath: 'id', autoIncrement: true });
        s.createIndex('name', 'name', { unique: false });
        s.createIndex('lastName', 'lastName', { unique: false });
        s.createIndex('fatherName', 'fatherName', { unique: false });
        s.createIndex('phone', 'phone', { unique: false });
        s.createIndex('birthPlace', 'birthPlace', { unique: false });
        s.createIndex('registrationDate', 'registrationDate', { unique: false });
      }
      if (!d.objectStoreNames.contains('payments')) {
        const p = d.createObjectStore('payments', { keyPath: 'id', autoIncrement: true });
        p.createIndex('studentId', 'studentId', { unique: false });
        p.createIndex('month', 'month', { unique: false });
      }
      if (!d.objectStoreNames.contains('archives')) {
        const a = d.createObjectStore('archives', { keyPath: 'id', autoIncrement: true });
        a.createIndex('month', 'month', { unique: false });
      }
      if (!d.objectStoreNames.contains('recordings')) {
        const r = d.createObjectStore('recordings', { keyPath: 'id', autoIncrement: true });
        r.createIndex('studentId', 'studentId', { unique: false });
      }
      if (!d.objectStoreNames.contains('settings')) {
        d.createObjectStore('settings', { keyPath: 'key' });
      }
    };
    req.onsuccess = e => { db = e.target.result; resolve(db); };
    req.onerror = e => reject(e.target.error);
  });
}

async function dbAdd(store, data) {
  const d = await openDB();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(store, 'readwrite');
    const s = tx.objectStore(store);
    const r = s.add(data);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function dbPut(store, data) {
  const d = await openDB();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(store, 'readwrite');
    const s = tx.objectStore(store);
    const r = s.put(data);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function dbGet(store, id) {
  const d = await openDB();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(store, 'readonly');
    const s = tx.objectStore(store);
    const r = s.get(id);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function dbGetAll(store) {
  const d = await openDB();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(store, 'readonly');
    const s = tx.objectStore(store);
    const r = s.getAll();
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function dbDelete(store, id) {
  const d = await openDB();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(store, 'readwrite');
    const s = tx.objectStore(store);
    const r = s.delete(id);
    r.onsuccess = () => resolve();
    r.onerror = () => reject(r.error);
  });
}

async function dbGetByIndex(store, indexName, value) {
  const d = await openDB();
  return new Promise((resolve, reject) => {
    const tx = d.transaction(store, 'readonly');
    const s = tx.objectStore(store);
    const idx = s.index(indexName);
    const r = idx.getAll(value);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function initDefaultSettings() {
  const d = await openDB();
  const tx = d.transaction('settings', 'readonly');
  const s = tx.objectStore('settings');
  const r = s.get('credentials');
  r.onsuccess = async () => {
    if (!r.result) {
      await dbPut('settings', { key: 'credentials', username: 'admin', password: 'admin' });
    }
  };
  const r2 = s.get('tuitionFee');
  r2.onsuccess = async () => {
    if (!r2.result) {
      await dbPut('settings', { key: 'tuitionFee', amount: 500 });
    }
  };
}
