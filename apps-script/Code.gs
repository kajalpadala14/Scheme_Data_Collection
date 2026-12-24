/**
 * Zila Panchayat Dantewada – Scheme-wise Data Collection & Work Progress Monitoring Portal
 * Google Apps Script Backend (Connected to Spreadsheet 1JB9Zzx5Rj3slT1pPOC8Nv5feqqYl7XSbEootFjNEg18 + Google Drive)
 *
 * IMPORTANT: Deploy this script as a Web App while signed in as ceozpdnt@gmail.com:
 *   Execute as: Me (ceozpdnt@gmail.com)
 *   Who has access: Anyone
 */

const TARGET_SPREADSHEET_ID = '1JB9Zzx5Rj3slT1pPOC8Nv5feqqYl7XSbEootFjNEg18';
const DRIVE_FOLDER_PROP = 'ZP_DANTEWADA_DRIVE_FOLDER_ID';
const OWNER_EMAIL = 'ceozpdnt@gmail.com';
const DATA_COLLECTION_SHEET = 'DATA_Collection';

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, service: 'ZP Dantewada Scheme Monitoring API', status: 'running' })
  ).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action;
    const token = body.token;
    const payload = body.payload || {};
    const ss = getOrInitSpreadsheet_();

    if (action === 'login') return jsonOut_(handleLogin_(ss, payload));
    if (action === 'logout') return jsonOut_(handleLogout_(ss, token));

    const user = getAuthUser_(ss, token);
    if (!user) return jsonOut_({ ok: false, error: 'Session expired or invalid.' });

    switch (action) {
      case 'getBootstrap': return jsonOut_(handleBootstrap_(ss, user));
      case 'getDashboardStats': return jsonOut_(handleDashboardStats_(ss, user, payload.scheme_id || null));
      case 'listWorks': return jsonOut_(handleListWorks_(ss, user, payload));
      case 'saveWork': return jsonOut_(handleSaveWork_(ss, user, payload));
      case 'updateWorkProgress': return jsonOut_(handleUpdateProgress_(ss, user, payload));
      case 'uploadAttachment': return jsonOut_(handleUploadAttachment_(ss, user, payload));
      case 'deleteAttachment': return jsonOut_(handleDeleteAttachment_(ss, user, payload));
      case 'deleteProgressLog': return jsonOut_(handleDeleteProgressLog_(ss, user, payload));
      case 'deleteWork': return jsonOut_(handleDeleteWork_(ss, user, payload));
      case 'saveScheme': return jsonOut_(handleSaveScheme_(ss, user, payload));
      case 'listUsers': return jsonOut_(handleListUsers_(ss, user));
      case 'saveUser': return jsonOut_(handleSaveUser_(ss, user, payload));
      case 'saveBlock': return jsonOut_(handleSaveBlock_(ss, user, payload));
      case 'saveGramPanchayat': return jsonOut_(handleSaveGP_(ss, user, payload));
      case 'importGramPanchayats': return jsonOut_(handleImportGPs_(ss, user, payload));
      case 'listActivityLogs': return jsonOut_(handleListLogs_(ss, user));
      case 'saveSettings': return jsonOut_({ ok: true, data: payload });
      default: return jsonOut_({ ok: false, error: 'Unknown action: ' + action });
    }
  } catch (err) {
    return jsonOut_({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function sha256_(text) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text));
  return bytes.map((b) => ('0' + ((b < 0 ? b + 256 : b).toString(16))).slice(-2)).join('');
}

function getOrInitSpreadsheet_() {
  let ss = null;
  try {
    ss = SpreadsheetApp.openById(TARGET_SPREADSHEET_ID);
  } catch (err) {
    ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) throw err;
  }
  if (!ss.getSheetByName('users')) {
    initSchemaAndSeed_(ss);
  } else {
    const props = PropertiesService.getScriptProperties();
    if (!props.getProperty('USERS_MIGRATED_V2')) {
      migrateUsersToUserId_(ss);
      props.setProperty('USERS_MIGRATED_V2', '1');
    }
  }
  return ss;
}

function migrateUsersToUserId_(ss) {
  const userSheet = ss.getSheetByName('users');
  if (!userSheet) return;
  const lastCol = userSheet.getLastColumn();
  if (lastCol < 3) return;
  const headers = userSheet.getRange(1, 1, 1, lastCol).getValues()[0];
  if (headers[2] === 'email') {
    userSheet.clearContents();
    userSheet.appendRow(['id', 'name', 'user_id', 'password_hash', 'role_id', 'block_id', 'gram_panchayat_id', 'is_active', 'created_at', 'last_login_at']);
    const now = new Date().toISOString();
    userSheet.appendRow(['USR-001', 'District Administrator', 'admin', sha256_('DNTadmin@2026'), 'district_admin', '', '', true, now, '']);
    userSheet.appendRow(['USR-002', 'Block Officer – Dantewada', 'block_dantewada', sha256_('Dantewada@123'), 'block_user', 'BLK-DTW', '', true, now, '']);
    userSheet.appendRow(['USR-003', 'Block Officer – Geedam', 'block_geedam', sha256_('Geedam@123'), 'block_user', 'BLK-GDM', '', true, now, '']);
    userSheet.appendRow(['USR-004', 'Block Officer – Katekalyan', 'block_katekalyan', sha256_('Katekalyan@123'), 'block_user', 'BLK-KTK', '', true, now, '']);
    userSheet.appendRow(['USR-005', 'Block Officer – Kuakonda', 'block_kuakonda', sha256_('Kuakonda@123'), 'block_user', 'BLK-KKD', '', true, now, '']);
  }
}

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
  }
  return sheet;
}

function initSchemaAndSeed_(ss) {
  const schemas = {
    users: ['id', 'name', 'user_id', 'password_hash', 'visible_password', 'role_id', 'block_id', 'gram_panchayat_id', 'is_active', 'created_at', 'last_login_at'],
    roles: ['id', 'label_en', 'label_hi'],
    schemes: ['id', 'code', 'name', 'description', 'color', 'is_active', 'fields_json'],
    blocks: ['id', 'code', 'name_en', 'name_hi', 'is_active'],
    gram_panchayats: ['id', 'block_id', 'name_en', 'name_hi', 'lgd_code', 'is_active'],
    monitoring_parameters: ['key', 'label_hi', 'label_en'],
    works: ['id', 'scheme_id', 'block_id', 'gram_panchayat_id', 'work_title', 'work_code', 'status', 'progress_percent', 'responses_json', 'created_by', 'created_by_name', 'is_deleted', 'created_at', 'updated_at'],
    progress_logs: ['id', 'work_id', 'status', 'progress_percent', 'remarks', 'updated_by', 'updated_by_id', 'created_at'],
    attachments: ['id', 'work_id', 'scheme_id', 'file_name', 'file_type', 'file_size', 'url', 'drive_file_id', 'uploaded_by', 'uploaded_at'],
    activity_logs: ['id', 'user_id', 'user_name', 'user_role', 'action', 'entity_type', 'entity_id', 'details', 'created_at'],
    sessions: ['token', 'user_id', 'created_at'],
  };
  Object.keys(schemas).forEach((name) => ensureSheet_(ss, name, schemas[name]));

  const rolesSheet = ss.getSheetByName('roles');
  if (rolesSheet.getLastRow() < 2) {
    rolesSheet.appendRow(['district_admin', 'District Administrator', 'जिला प्रशासक']);
    rolesSheet.appendRow(['block_user', 'Block-level User', 'विकासखंड स्तरीय उपयोगकर्ता']);
    rolesSheet.appendRow(['gp_user', 'Gram Panchayat-level User', 'ग्राम पंचायत स्तरीय उपयोगकर्ता']);
  }

  const schemesSheet = ss.getSheetByName('schemes');
  const existingSchemeIds = new Set(readTable_(ss, 'schemes').map((s) => String(s.id || '')));
  const schemeList = [
    ['SCH-01', 'Scheme 01', 'अटल डिजिटल सुविधा केंद्र', 'अटल डिजिटल सुविधा केंद्र निर्माण एवं कार्य प्रगति निगरानी मॉड्यूल।', '#1d4ed8'],
    ['SCH-02', 'Scheme 02', 'नवीन ग्राम पंचायत भवन', 'नवीन ग्राम पंचायत भवन निर्माण एवं प्रगति निगरानी मॉड्यूल।', '#0f766e'],
    ['SCH-03', 'Scheme 03', 'महतारी सदन', 'महतारी सदन निर्माण एवं कार्य प्रगति निगरानी मॉड्यूल।', '#7c3aed'],
    ['SCH-04', 'Scheme 04', 'मुख्यमंत्री समग्र ग्रामीण विकास योजना', 'मुख्यमंत्री समग्र ग्रामीण विकास योजना के अंतर्गत स्वीकृत कार्यों की निगरानी।', '#b45309'],
    ['SCH-05', 'Scheme 05', 'क्षमता विकास योजना', 'क्षमता विकास योजना के अंतर्गत गतिविधियों एवं कार्यों की प्रगति निगरानी।', '#be123c'],
    ['SCH-06', 'Scheme 06', 'जिला पंचायत विकास निधि', 'जिला पंचायत विकास निधि के अंतर्गत स्वीकृत एवं प्रगतिरत कार्यों की निगरानी।', '#0369a1'],
    ['SCH-07', 'Scheme 07', 'बस्तर विकास प्राधिकरण', 'बस्तर विकास प्राधिकरण के अंतर्गत स्वीकृत एवं प्रगतिरत कार्यों की निगरानी।', '#15803d'],
    ['SCH-08', 'Scheme 08', 'नियद नेल्लानार योजना', 'नियद नेल्लानार योजना के अंतर्गत स्वीकृत एवं प्रगतिरत कार्यों की निगरानी।', '#c2410c'],
  ];
  schemeList.forEach((s) => {
    if (!existingSchemeIds.has(s[0])) {
      schemesSheet.appendRow([s[0], s[1], s[2], s[3], s[4], true, '[]']);
    }
  });

  const blockSheet = ss.getSheetByName('blocks');
  if (blockSheet.getLastRow() < 2) {
    blockSheet.appendRow(['BLK-DTW', 'DTW', 'Dantewada', 'दंतेवाड़ा', true]);
    blockSheet.appendRow(['BLK-GDM', 'GDM', 'Geedam', 'गीदम', true]);
    blockSheet.appendRow(['BLK-KTK', 'KTK', 'Katekalyan', 'कटेकल्याण', true]);
    blockSheet.appendRow(['BLK-KKD', 'KKD', 'Kuakonda', 'कुआकोंडा', true]);
  }

  const mpSheet = ss.getSheetByName('monitoring_parameters');
  if (mpSheet.getLastRow() < 2) {
    mpSheet.appendRow(['work_progress_evaluation', 'कार्य प्रगति मूल्यांकन (भौतिक सत्यापन)', 'Work Progress Evaluation (Physical Verification)']);
    mpSheet.appendRow(['quality_evaluation', 'गुणवत्ता मूल्यांकन (तकनीकी एवं गुणवत्ता परीक्षण)', 'Quality Evaluation (Technical & Quality Testing)']);
    mpSheet.appendRow(['final_evaluation', 'अंतिम मूल्यांकन (कार्य पूर्णता एवं अंतिम सत्यापन)', 'Final Evaluation (Work Completion & Final Verification)']);
  }

  const userSheet = ss.getSheetByName('users');
  if (userSheet.getLastRow() < 2) {
    const now = new Date().toISOString();
    userSheet.appendRow(['USR-001', 'District Administrator', 'admin', sha256_('DNTadmin@2026'), 'DNTadmin@2026', 'district_admin', '', '', true, now, '']);
    userSheet.appendRow(['USR-002', 'Block Officer – Dantewada', 'block_dantewada', sha256_('Dantewada@123'), 'Dantewada@123', 'block_user', 'BLK-DTW', '', true, now, '']);
    userSheet.appendRow(['USR-003', 'Block Officer – Geedam', 'block_geedam', sha256_('Geedam@123'), 'Geedam@123', 'block_user', 'BLK-GDM', '', true, now, '']);
    userSheet.appendRow(['USR-004', 'Block Officer – Katekalyan', 'block_katekalyan', sha256_('Katekalyan@123'), 'Katekalyan@123', 'block_user', 'BLK-KTK', '', true, now, '']);
    userSheet.appendRow(['USR-005', 'Block Officer – Kuakonda', 'block_kuakonda', sha256_('Kuakonda@123'), 'Kuakonda@123', 'block_user', 'BLK-KKD', '', true, now, '']);
  }
}

/**
 * Sync all active works into the user-facing 17-column DATA_Collection tab.
 */
function syncDataCollectionTab_(ss) {
  const sheet = ss.getSheetByName(DATA_COLLECTION_SHEET);
  if (!sheet) return;

  const works = readTable_(ss, 'works').filter((w) => !(w.is_deleted === true || w.is_deleted === 'true'));
  const atts = readTable_(ss, 'attachments');

  // Preserve Row 1 header, clear rows 2+ (17 columns: A to Q)
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, 17).clearContent();
  }

  works.forEach((w, idx) => {
    let resp = {};
    try { resp = JSON.parse(w.responses_json || '{}'); } catch (_) {}
    const workPhotos = atts.filter((a) => a.work_id === w.id).map((a) => a.url);
    const gpDisplay = resp.gp_name || resp.gram_panchayat_name || w.gram_panchayat_id;

    sheet.getRange(idx + 2, 1, 1, 17).setValues([[
      idx + 1,
      gpDisplay,
      w.work_title,
      resp.work_site || '',
      resp.admin_sanction_no || '',
      resp.admin_sanction_date || resp.admin_sanction_no_date || '',
      resp.work_start_date || '',
      w.status || '',
      resp.physical_progress_15_days || '',
      resp.delay_reason || '',
      resp.work_progress_evaluation || '',
      resp.quality_evaluation || '',
      resp.final_evaluation || '',
      resp.required_action_officer || '',
      resp.target_completion_date || '',
      workPhotos.length ? workPhotos.join('\n') : 'नहीं',
      resp.agency || '',
    ]]);
  });
}

function readTable_(ss, name) {
  const sheet = ss.getSheetByName(name);
  if (!sheet) return [];
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0];
  return values.slice(1).map((row) => {
    const obj = {};
    headers.forEach((h, i) => { obj[h] = row[i]; });
    return obj;
  });
}

function normalizeBlockId_(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.indexOf('BLK-') === 0) return s;
  const lower = s.toLowerCase();
  if (
    lower.indexOf('dantewada') !== -1 ||
    s.indexOf('दंतेवाड़ा') !== -1 ||
    s.indexOf('दन्तेवाड़ा') !== -1 ||
    s.indexOf('दंतेवाडा') !== -1 ||
    s.indexOf('दन्तेवाडा') !== -1 ||
    lower === 'dtw'
  ) return 'BLK-DTW';
  if (
    lower.indexOf('geedam') !== -1 ||
    s.indexOf('गीदम') !== -1 ||
    lower === 'gdm'
  ) return 'BLK-GDM';
  if (
    lower.indexOf('katekalyan') !== -1 ||
    s.indexOf('कटेकल्याण') !== -1 ||
    lower === 'ktk'
  ) return 'BLK-KTK';
  if (
    lower.indexOf('kuakonda') !== -1 ||
    s.indexOf('कुआकोंडा') !== -1 ||
    s.indexOf('कुआकोण्डा') !== -1 ||
    s.indexOf('कुआकोंड़ा') !== -1 ||
    lower === 'kkd'
  ) return 'BLK-KKD';
  return s;
}

function findGpListSheet_(ss) {
  const exact =
    ss.getSheetByName('GP List') ||
    ss.getSheetByName('gp_list') ||
    ss.getSheetByName('GP_List');
  if (exact) return exact;
  const sheets = ss.getSheets();
  for (let i = 0; i < sheets.length; i++) {
    const n = String(sheets[i].getName() || '').trim().toLowerCase();
    if (n === 'gp list' || n === 'gp_list' || n === 'gram panchayat list' || n === 'janpad') {
      return sheets[i];
    }
  }
  return null;
}

function readGramPanchayats_(ss) {
  const primary = readTable_(ss, 'gram_panchayats');
  if (primary.length > 0) return primary;
  const gpListSheet = findGpListSheet_(ss);
  if (!gpListSheet || gpListSheet.getLastRow() < 2) return [];
  const rawRows = readTable_(ss, gpListSheet.getName());
  const blockCounters = {};
  return rawRows
    .map((r) => {
      const keys = Object.keys(r);
      const pick = (candidates) => {
        for (let i = 0; i < candidates.length; i++) {
          const target = candidates[i].toLowerCase();
          const k = keys.find((key) => String(key).trim().toLowerCase() === target);
          if (k && String(r[k] || '').trim()) return String(r[k]).trim();
        }
        return '';
      };
      const nameHi = pick([
        'name_hi',
        'gp_name_hi',
        'ग्राम पंचायत',
        'ग्राम पंचायत का नाम',
        'ग्राम का नाम',
        'gp name',
        'gram panchayat',
        'name',
      ]);
      const nameEn =
        pick(['name_en', 'gp_name_en', 'gram_panchayat_en', 'gp name', 'gram panchayat', 'name']) ||
        nameHi;
      if (!nameHi && !nameEn) return null;
      const blockRaw = pick([
        'block_id',
        'block',
        'block_name',
        'विकासखंड',
        'ब्लॉक',
        'जनपद का नाम',
        'जनपद पंचायत',
        'जनपद',
      ]);
      const blockId = normalizeBlockId_(blockRaw);
      const lgd = pick(['lgd_code', 'lgd', 'code']);
      const prefix = blockId ? blockId.replace('BLK-', '') : 'LIST';
      blockCounters[prefix] = (blockCounters[prefix] || 0) + 1;
      const seq = ('0' + blockCounters[prefix]).slice(-2);
      const id = pick(['id', 'gp_id']) || ('GP-' + prefix + '-' + seq);
      return {
        id,
        block_id: blockId,
        name_en: nameEn,
        name_hi: nameHi || nameEn,
        lgd_code: lgd,
        is_active: true,
      };
    })
    .filter(Boolean);
}

function appendObj_(ss, name, obj) {
  const sheet = ss.getSheetByName(name);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  sheet.appendRow(headers.map((h) => (obj[h] !== undefined && obj[h] !== null ? obj[h] : '')));
}

function updateObjById_(ss, name, idCol, idVal, updates) {
  const sheet = ss.getSheetByName(name);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const idIdx = headers.indexOf(idCol);
  for (let r = 1; r < values.length; r++) {
    if (String(values[r][idIdx]) === String(idVal)) {
      headers.forEach((h, c) => {
        if (updates[h] !== undefined) sheet.getRange(r + 1, c + 1).setValue(updates[h]);
      });
      return true;
    }
  }
  return false;
}

function isActiveFlag_(val) {
  return val === true || String(val || '').trim().toLowerCase() === 'true';
}

function getAuthUser_(ss, token) {
  if (!token) return null;
  const normalizedToken = String(token).trim();
  const session = readTable_(ss, 'sessions').find(
    (s) => String(s.token || '').trim() === normalizedToken
  );
  if (!session) return null;
  return (
    readTable_(ss, 'users').find(
      (u) => String(u.id) === String(session.user_id) && isActiveFlag_(u.is_active)
    ) || null
  );
}

function logActivity_(ss, user, action, entityType, entityId, details) {
  appendObj_(ss, 'activity_logs', {
    id: 'ACT-' + Date.now(),
    user_id: user ? user.id : 'SYSTEM',
    user_name: user ? user.name : 'System',
    user_role: user ? user.role_id : 'district_admin',
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
    created_at: new Date().toISOString(),
  });
}

function handleLogin_(ss, payload) {
  const userId = String(payload.user_id || '').trim().toLowerCase();
  const hash = sha256_(payload.password || '');
  const user = readTable_(ss, 'users').find((u) => String(u.user_id || '').trim().toLowerCase() === userId);
  if (!user || user.password_hash !== hash) return { ok: false, error: 'Invalid User ID or password' };
  if (!isActiveFlag_(user.is_active)) return { ok: false, error: 'User account is deactivated' };
  ensureSheet_(ss, 'sessions', ['token', 'user_id', 'created_at']);
  const token = Utilities.getUuid();
  const now = new Date().toISOString();
  appendObj_(ss, 'sessions', { token, user_id: user.id, created_at: now });
  updateObjById_(ss, 'users', 'id', user.id, { last_login_at: now });
  const bootstrap = handleBootstrap_(ss, user).data;
  return { ok: true, data: { token, user: bootstrap.user, bootstrap } };
}

function handleLogout_(ss, token) {
  const sheet = ss.getSheetByName('sessions');
  const values = sheet.getDataRange().getValues();
  for (let r = values.length - 1; r >= 1; r--) {
    if (values[r][0] === token) sheet.deleteRow(r + 1);
  }
  return { ok: true };
}

function handleBootstrap_(ss, user) {
  const safeUser = Object.assign({}, user);
  delete safeUser.password_hash;
  delete safeUser.visible_password;
  return {
    ok: true,
    data: {
      user: safeUser,
      roles: readTable_(ss, 'roles'),
      schemes: readTable_(ss, 'schemes').map((s) => Object.assign({}, s, { fields: JSON.parse(s.fields_json || '[]') })),
      blocks: readTable_(ss, 'blocks'),
      gram_panchayats: readGramPanchayats_(ss),
      monitoring_parameters: readTable_(ss, 'monitoring_parameters'),
      settings: { portal_name: 'Zila Panchayat Dantewada – Scheme-wise Data Collection & Work Progress Monitoring Portal' },
    },
  };
}

function handleListWorks_(ss, user, payload) {
  let works = readTable_(ss, 'works').filter((w) => !(w.is_deleted === true || w.is_deleted === 'true'));
  if (user.role_id === 'block_user' && user.block_id) works = works.filter((w) => w.block_id === user.block_id);
  if (user.role_id === 'gp_user' && user.gram_panchayat_id) works = works.filter((w) => w.gram_panchayat_id === user.gram_panchayat_id);
  if (payload.scheme_id) works = works.filter((w) => w.scheme_id === payload.scheme_id);
  if (payload.block_id) works = works.filter((w) => w.block_id === payload.block_id);
  if (payload.gram_panchayat_id) works = works.filter((w) => w.gram_panchayat_id === payload.gram_panchayat_id);
  if (payload.status) works = works.filter((w) => w.status === payload.status);

  const atts = readTable_(ss, 'attachments');
  const prgs = readTable_(ss, 'progress_logs');
  return {
    ok: true,
    data: works.map((w) => Object.assign({}, w, {
      progress_percent: Number(w.progress_percent || 0),
      responses: JSON.parse(w.responses_json || '{}'),
      attachments: atts.filter((a) => a.work_id === w.id),
      progress_logs: prgs.filter((p) => p.work_id === w.id).reverse(),
    })),
  };
}

function handleDashboardStats_(ss, user, schemeFilter) {
  let works = readTable_(ss, 'works').filter((w) => !(w.is_deleted === true || w.is_deleted === 'true'));
  if (user.role_id === 'block_user' && user.block_id) works = works.filter((w) => w.block_id === user.block_id);
  if (user.role_id === 'gp_user' && user.gram_panchayat_id) works = works.filter((w) => w.gram_panchayat_id === user.gram_panchayat_id);
  if (schemeFilter) works = works.filter((w) => w.scheme_id === schemeFilter);

  const schemes = readTable_(ss, 'schemes');
  const blocks = readTable_(ss, 'blocks');
  const gps = readGramPanchayats_(ss);
  const progressLogs = readTable_(ss, 'progress_logs');
  const attachments = readTable_(ss, 'attachments');

  const totalWorks = works.length;
  let progressSum = 0;
  let notStartedWorks = 0;
  let ongoingWorks = 0;
  let completedWorks = 0;
  let onHoldWorks = 0;
  const workMap = {};

  works.forEach((w) => {
    const p = Number(w.progress_percent || 0);
    w._progress = p;
    progressSum += p;
    workMap[w.id] = w;
    if (w.status === 'Not Started') notStartedWorks++;
    else if (w.status === 'Ongoing') ongoingWorks++;
    else if (w.status === 'Completed') completedWorks++;
    else if (w.status === 'On Hold') onHoldWorks++;
  });

  const overallProgress = totalWorks ? Math.round(progressSum / totalWorks) : 0;

  return {
    ok: true,
    data: {
      totalSchemes: schemes.length,
      totalBlocks: blocks.length,
      totalGramPanchayats: gps.length,
      totalWorks,
      notStartedWorks,
      ongoingWorks,
      completedWorks,
      onHoldWorks,
      overallProgress,
      byScheme: schemes.map((sch) => {
        const sw = works.filter((w) => w.scheme_id === sch.id);
        return { scheme_id: sch.id, name: sch.name, total: sw.length, ongoing: sw.filter((w) => w.status === 'Ongoing').length, completed: sw.filter((w) => w.status === 'Completed').length, avgProgress: sw.length ? Math.round(sw.reduce((a, b) => a + b._progress, 0) / sw.length) : 0 };
      }),
      byBlock: blocks.map((b) => {
        const bw = works.filter((w) => w.block_id === b.id);
        return { block_id: b.id, name_en: b.name_en, total: bw.length, ongoing: bw.filter((w) => w.status === 'Ongoing').length, completed: bw.filter((w) => w.status === 'Completed').length, avgProgress: bw.length ? Math.round(bw.reduce((a, b) => a + b._progress, 0) / bw.length) : 0 };
      }),
      byGP: (function () {
        const gpMap = {};
        works.forEach((w) => {
          const gid = w.gram_panchayat_id;
          if (!gid) return;
          if (!gpMap[gid]) gpMap[gid] = { total: 0, completed: 0, sum: 0, block_id: w.block_id };
          gpMap[gid].total++;
          if (w.status === 'Completed') gpMap[gid].completed++;
          gpMap[gid].sum += w._progress;
        });
        return Object.keys(gpMap).map((gid) => ({
          gram_panchayat_id: gid,
          name_en: gid,
          block_id: gpMap[gid].block_id,
          total: gpMap[gid].total,
          completed: gpMap[gid].completed,
          avgProgress: gpMap[gid].total ? Math.round(gpMap[gid].sum / gpMap[gid].total) : 0,
        }));
      })(),
      recentUpdates: progressLogs.slice(-8).reverse(),
      latestPhotos: attachments
        .filter((a) => String(a.file_type).indexOf('image/') === 0)
        .slice(-8)
        .reverse()
        .map((a) => {
          const w = workMap[a.work_id];
          return Object.assign({}, a, { work_title: w ? w.work_title : a.work_id });
        }),
    },
  };
}

function handleSaveWork_(ss, user, payload) {
  const now = new Date().toISOString();
  const id = payload.id || 'ZP-DTW-' + payload.scheme_id.replace(/[^A-Z0-9]/g, '') + '-' + new Date().getFullYear() + '-' + ('0000' + (readTable_(ss, 'works').length + 1)).slice(-4);
  if (!payload.id) {
    const rec = {
      id,
      scheme_id: payload.scheme_id,
      block_id: payload.block_id,
      gram_panchayat_id: payload.gram_panchayat_id,
      work_title: payload.work_title,
      work_code: payload.work_code || id,
      status: payload.status || 'Not Started',
      progress_percent: Number(payload.progress_percent || 0),
      responses_json: JSON.stringify(payload.responses || {}),
      created_by: user.id,
      created_by_name: user.name,
      is_deleted: false,
      created_at: now,
      updated_at: now,
    };
    appendObj_(ss, 'works', rec);
    appendObj_(ss, 'progress_logs', { id: 'PRG-' + Date.now(), work_id: id, status: rec.status, progress_percent: rec.progress_percent, remarks: payload.remarks || 'Initial registration', updated_by: user.name, updated_by_id: user.id, created_at: now });
    logActivity_(ss, user, 'REGISTER_WORK', 'work', id, payload.work_title);
    syncDataCollectionTab_(ss);
    return { ok: true, data: Object.assign({}, rec, { responses: payload.responses || {}, attachments: [], progress_logs: [] }) };
  }
  updateObjById_(ss, 'works', 'id', id, { work_title: payload.work_title, status: payload.status, progress_percent: payload.progress_percent, responses_json: JSON.stringify(payload.responses || {}), updated_at: now });
  syncDataCollectionTab_(ss);
  return { ok: true, data: { id } };
}

function handleUpdateProgress_(ss, user, payload) {
  const now = new Date().toISOString();
  const pct = payload.status === 'Completed' ? 100 : Number(payload.progress_percent || 0);
  updateObjById_(ss, 'works', 'id', payload.work_id, { status: payload.status, progress_percent: pct, updated_at: now });
  appendObj_(ss, 'progress_logs', { id: 'PRG-' + Date.now(), work_id: payload.work_id, status: payload.status, progress_percent: pct, remarks: payload.remarks || '', updated_by: user.name, updated_by_id: user.id, created_at: now });
  logActivity_(ss, user, 'UPDATE_PROGRESS', 'work', payload.work_id, payload.status);
  syncDataCollectionTab_(ss);
  const updatedList = handleListWorks_(ss, user, {}).data || [];
  const updatedWork = updatedList.find((w) => w.id === payload.work_id) || { id: payload.work_id };
  return { ok: true, data: updatedWork };
}

function handleUploadAttachment_(ss, user, payload) {
  const props = PropertiesService.getScriptProperties();
  let folderId = props.getProperty(DRIVE_FOLDER_PROP);
  const rootFolder = folderId ? DriveApp.getFolderById(folderId) : DriveApp.createFolder('ZP_Dantewada_Work_Photos');
  if (!folderId) {
    props.setProperty(DRIVE_FOLDER_PROP, rootFolder.getId());
    try { rootFolder.addEditor(OWNER_EMAIL); } catch (_) {}
  }
  const base64 = String(payload.base64_data || '').replace(/^data:[^;]+;base64,/, '');
  const blob = Utilities.newBlob(Utilities.base64Decode(base64), payload.file_type, payload.file_name);
  const file = rootFolder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  const isImage = String(payload.file_type || '').indexOf('image/') === 0;
  const publicUrl = isImage ? 'https://lh3.googleusercontent.com/d/' + file.getId() : file.getUrl();
  const att = { id: 'ATT-' + Date.now(), work_id: payload.work_id, scheme_id: payload.scheme_id, file_name: payload.file_name, file_type: payload.file_type, file_size: blob.getBytes().length, url: publicUrl, drive_file_id: file.getId(), uploaded_by: user.name, uploaded_at: new Date().toISOString() };
  appendObj_(ss, 'attachments', att);
  syncDataCollectionTab_(ss);
  return { ok: true, data: att };
}

function handleDeleteWork_(ss, user, payload) {
  if (user.role_id !== 'district_admin') return { ok: false, error: 'Unauthorized' };
  updateObjById_(ss, 'works', 'id', payload.id, { is_deleted: true, updated_at: new Date().toISOString() });
  syncDataCollectionTab_(ss);
  return { ok: true };
}

function deleteRowById_(ss, name, idCol, idVal) {
  const sheet = ss.getSheetByName(name);
  if (!sheet || sheet.getLastRow() < 2) return false;
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const idx = headers.indexOf(idCol);
  if (idx === -1) return false;
  const values = sheet.getDataRange().getValues();
  for (let r = values.length - 1; r >= 1; r--) {
    if (values[r][idx] === idVal) {
      sheet.deleteRow(r + 1);
      return true;
    }
  }
  return false;
}

function handleDeleteAttachment_(ss, user, payload) {
  const atts = readTable_(ss, 'attachments');
  const att = atts.find((a) => a.id === payload.id);
  if (!att) return { ok: false, error: 'Attachment not found' };
  const works = readTable_(ss, 'works');
  const work = works.find((w) => w.id === att.work_id);
  if (work) {
    if (user.role_id === 'block_user' && user.block_id && user.block_id !== work.block_id) {
      return { ok: false, error: 'Unauthorized for this Block' };
    }
    if (user.role_id === 'gp_user' && user.gram_panchayat_id && user.gram_panchayat_id !== work.gram_panchayat_id) {
      return { ok: false, error: 'Unauthorized for this Gram Panchayat' };
    }
  }
  deleteRowById_(ss, 'attachments', 'id', payload.id);
  if (att.drive_file_id) {
    try { DriveApp.getFileById(att.drive_file_id).setTrashed(true); } catch (_) {}
  }
  logActivity_(ss, user, 'DELETE_ATTACHMENT', 'attachment', att.id, 'Deleted ' + att.file_name);
  syncDataCollectionTab_(ss);
  return { ok: true };
}

function handleDeleteProgressLog_(ss, user, payload) {
  const prgs = readTable_(ss, 'progress_logs');
  const prg = prgs.find((p) => p.id === payload.id);
  if (!prg) return { ok: false, error: 'Progress log not found' };
  const works = readTable_(ss, 'works');
  const work = works.find((w) => w.id === prg.work_id);
  if (work) {
    if (user.role_id === 'block_user' && user.block_id && user.block_id !== work.block_id) {
      return { ok: false, error: 'Unauthorized for this Block' };
    }
    if (user.role_id === 'gp_user' && user.gram_panchayat_id && user.gram_panchayat_id !== work.gram_panchayat_id) {
      return { ok: false, error: 'Unauthorized for this Gram Panchayat' };
    }
  }
  deleteRowById_(ss, 'progress_logs', 'id', payload.id);
  logActivity_(ss, user, 'DELETE_PROGRESS_LOG', 'progress_log', prg.id, 'Deleted progress log from ' + prg.work_id);
  syncDataCollectionTab_(ss);
  return { ok: true };
}

function handleSaveScheme_(ss, user, payload) {
  if (user.role_id !== 'district_admin') return { ok: false, error: 'Unauthorized' };
  const existing = readTable_(ss, 'schemes').find((s) => s.id === payload.id);
  if (existing) {
    updateObjById_(ss, 'schemes', 'id', payload.id, { name: payload.name, description: payload.description, color: payload.color, fields_json: JSON.stringify(payload.fields || []) });
  } else {
    appendObj_(ss, 'schemes', {
      id: payload.id,
      code: payload.code || payload.id,
      name: payload.name,
      description: payload.description || '',
      color: payload.color || '#1d4ed8',
      is_active: true,
      fields_json: JSON.stringify(payload.fields || []),
    });
  }
  return { ok: true };
}

function ensureVisiblePasswordCol_(ss) {
  const sheet = ss.getSheetByName('users');
  if (!sheet || sheet.getLastColumn() < 1) return;
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  if (headers.indexOf('visible_password') === -1) {
    sheet.getRange(1, sheet.getLastColumn() + 1).setValue('visible_password');
  }
}

function handleListUsers_(ss, user) {
  if (user.role_id !== 'district_admin') return { ok: false, error: 'Unauthorized' };
  ensureVisiblePasswordCol_(ss);
  const defaultPasswords = ['DNTadmin@2026', 'Dantewada@123', 'Geedam@123', 'Katekalyan@123', 'Kuakonda@123'];
  const hashToPass = {};
  defaultPasswords.forEach((p) => { hashToPass[sha256_(p)] = p; });
  return {
    ok: true,
    data: readTable_(ss, 'users').map((u) => {
      const c = Object.assign({}, u);
      if (!c.visible_password && c.password_hash && hashToPass[c.password_hash]) {
        c.visible_password = hashToPass[c.password_hash];
        updateObjById_(ss, 'users', 'id', c.id, { visible_password: c.visible_password });
      }
      delete c.password_hash;
      return c;
    }),
  };
}

function handleSaveUser_(ss, user, payload) {
  if (user.role_id !== 'district_admin') return { ok: false, error: 'Unauthorized' };
  ensureVisiblePasswordCol_(ss);
  if (payload.id) {
    const upd = { name: payload.name, user_id: payload.user_id, role_id: payload.role_id, block_id: payload.block_id || '', gram_panchayat_id: payload.gram_panchayat_id || '', is_active: payload.is_active };
    if (payload.password) {
      upd.password_hash = sha256_(payload.password);
      upd.visible_password = String(payload.password);
    }
    updateObjById_(ss, 'users', 'id', payload.id, upd);
    return { ok: true };
  }
  const id = 'USR-' + Date.now();
  appendObj_(ss, 'users', { id, name: payload.name, user_id: payload.user_id, password_hash: sha256_(payload.password), visible_password: String(payload.password || ''), role_id: payload.role_id, block_id: payload.block_id || '', gram_panchayat_id: payload.gram_panchayat_id || '', is_active: true, created_at: new Date().toISOString(), last_login_at: '' });
  return { ok: true, data: { id } };
}

function handleSaveBlock_(ss, user, payload) {
  if (user.role_id !== 'district_admin') return { ok: false, error: 'Unauthorized' };
  const b = { id: 'BLK-' + Date.now(), code: payload.code, name_en: payload.name_en, name_hi: payload.name_hi, is_active: true };
  appendObj_(ss, 'blocks', b);
  return { ok: true, data: b };
}

function handleSaveGP_(ss, user, payload) {
  if (user.role_id !== 'district_admin') return { ok: false, error: 'Unauthorized' };
  const gp = { id: 'GP-' + Date.now(), block_id: payload.block_id, name_en: payload.name_en, name_hi: payload.name_hi, lgd_code: payload.lgd_code || '', is_active: true };
  appendObj_(ss, 'gram_panchayats', gp);
  return { ok: true, data: gp };
}

function handleImportGPs_(ss, user, payload) {
  if (user.role_id !== 'district_admin') return { ok: false, error: 'Unauthorized' };
  (payload.rows || []).forEach((r, i) => appendObj_(ss, 'gram_panchayats', { id: 'GP-' + Date.now() + '-' + i, block_id: r.block_id, name_en: r.name_en, name_hi: r.name_hi || r.name_en, lgd_code: r.lgd_code || '', is_active: true }));
  return { ok: true, data: { added: (payload.rows || []).length } };
}

function handleListLogs_(ss, user) {
  if (user.role_id !== 'district_admin') return { ok: false, error: 'Unauthorized' };
  return { ok: true, data: readTable_(ss, 'activity_logs').reverse().slice(0, 200) };
}
