import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  INITIAL_BLOCKS,
  INITIAL_GRAM_PANCHAYATS,
  INITIAL_MONITORING_PARAMETERS,
  INITIAL_ROLES,
  INITIAL_SCHEMES,
  INITIAL_USERS,
  hashPassword,
} from './seedData.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, 'db.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

function loadDb() {
  if (!fs.existsSync(DB_PATH)) {
    const initial = {
      roles: INITIAL_ROLES,
      schemes: INITIAL_SCHEMES,
      blocks: INITIAL_BLOCKS,
      gram_panchayats: INITIAL_GRAM_PANCHAYATS,
      monitoring_parameters: INITIAL_MONITORING_PARAMETERS,
      users: INITIAL_USERS,
      works: [],
      attachments: [],
      progress_logs: [],
      activity_logs: [],
      sessions: {},
      settings: {
        portal_name: 'Zila Panchayat Dantewada – Scheme-wise Data Collection & Work Progress Monitoring Portal',
        district_name: 'Dakshin Bastar Dantewada',
        state_name: 'Chhattisgarh',
        apps_script_url: process.env.VITE_APPS_SCRIPT_URL || '',
      },
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  if (!parsed.schemes) {
    fs.unlinkSync(DB_PATH);
    return loadDb();
  }
  if (!parsed.monitoring_parameters) {
    parsed.monitoring_parameters = INITIAL_MONITORING_PARAMETERS;
    saveDb(parsed);
  }
  return parsed;
}

function saveDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function logActivity(db, user, action, entityType, entityId, details) {
  db.activity_logs.unshift({
    id: `ACT-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    user_id: user ? user.id : 'SYSTEM',
    user_name: user ? user.name : 'System',
    user_role: user ? user.role_id : 'district_admin',
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
    created_at: new Date().toISOString(),
  });
  if (db.activity_logs.length > 2000) db.activity_logs.length = 2000;
}

function sanitizeUser(u) {
  if (!u) return null;
  const { password_hash: _pw, visible_password: _vp, ...rest } = u;
  return rest;
}

function sanitizeUserForAdmin(u) {
  if (!u) return null;
  const { password_hash: _pw, ...rest } = u;
  return rest;
}

function getAuthUser(db, token) {
  if (!token) return null;
  const session = db.sessions[token];
  if (!session) return null;
  return db.users.find((u) => u.id === session.user_id && u.is_active) || null;
}

function scopeWorksForUser(db, user) {
  let works = db.works.filter((w) => !w.is_deleted);
  if (user.role_id === 'block_user' && user.block_id) {
    works = works.filter((w) => w.block_id === user.block_id);
  }
  if (user.role_id === 'gp_user' && user.gram_panchayat_id) {
    works = works.filter((w) => w.gram_panchayat_id === user.gram_panchayat_id);
  }
  return works;
}

function enrichWork(db, w) {
  return {
    ...w,
    attachments: db.attachments.filter((a) => a.work_id === w.id),
    progress_logs: db.progress_logs
      .filter((p) => p.work_id === w.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at)),
  };
}

function generateWorkId(db, schemeId) {
  const year = new Date().getFullYear();
  const cleanCode = schemeId.replace(/[^A-Z0-9]/gi, '');
  const seq = db.works.filter((w) => w.scheme_id === schemeId).length + 1;
  return `ZP-DTW-${cleanCode}-${year}-${String(seq).padStart(4, '0')}`;
}

function computeStats(db, user, schemeFilter) {
  let works = scopeWorksForUser(db, user);
  if (schemeFilter) {
    works = works.filter((w) => w.scheme_id === schemeFilter);
  }

  const totalWorks = works.length;
  const overallProgress = totalWorks
    ? Math.round(works.reduce((s, w) => s + Number(w.progress_percent || 0), 0) / totalWorks)
    : 0;

  const byScheme = db.schemes.map((sch) => {
    const sw = works.filter((w) => w.scheme_id === sch.id);
    const avg = sw.length
      ? Math.round(sw.reduce((s, w) => s + Number(w.progress_percent || 0), 0) / sw.length)
      : 0;
    return {
      scheme_id: sch.id,
      name: sch.name,
      total: sw.length,
      ongoing: sw.filter((w) => w.status === 'Ongoing').length,
      completed: sw.filter((w) => w.status === 'Completed').length,
      avgProgress: avg,
    };
  });

  const visibleBlocks =
    user.role_id === 'block_user' && user.block_id
      ? db.blocks.filter((b) => b.id === user.block_id)
      : db.blocks;

  const byBlock = visibleBlocks.map((b) => {
    const bw = works.filter((w) => w.block_id === b.id);
    const avg = bw.length
      ? Math.round(bw.reduce((s, w) => s + Number(w.progress_percent || 0), 0) / bw.length)
      : 0;
    return {
      block_id: b.id,
      name_en: b.name_en,
      total: bw.length,
      ongoing: bw.filter((w) => w.status === 'Ongoing').length,
      completed: bw.filter((w) => w.status === 'Completed').length,
      avgProgress: avg,
    };
  });

  const visibleGPs =
    user.role_id === 'gp_user' && user.gram_panchayat_id
      ? db.gram_panchayats.filter((g) => g.id === user.gram_panchayat_id)
      : user.role_id === 'block_user' && user.block_id
      ? db.gram_panchayats.filter((g) => g.block_id === user.block_id)
      : db.gram_panchayats;

  const byGP = visibleGPs.map((gp) => {
    const gw = works.filter((w) => w.gram_panchayat_id === gp.id);
    const avg = gw.length
      ? Math.round(gw.reduce((s, w) => s + Number(w.progress_percent || 0), 0) / gw.length)
      : 0;
    return {
      gram_panchayat_id: gp.id,
      name_en: gp.name_en,
      block_id: gp.block_id,
      total: gw.length,
      completed: gw.filter((w) => w.status === 'Completed').length,
      avgProgress: avg,
    };
  });

  const workIds = new Set(works.map((w) => w.id));
  const workTitleMap = new Map(works.map((w) => [w.id, w.work_title]));

  const recentUpdates = db.progress_logs
    .filter((p) => workIds.has(p.work_id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 8);

  const latestPhotos = db.attachments
    .filter((a) => workIds.has(a.work_id) && a.file_type.startsWith('image/'))
    .sort((a, b) => b.uploaded_at.localeCompare(a.uploaded_at))
    .slice(0, 8)
    .map((a) => ({ ...a, work_title: workTitleMap.get(a.work_id) || a.work_id }));

  return {
    totalSchemes: db.schemes.filter((s) => s.is_active).length,
    totalBlocks: visibleBlocks.filter((b) => b.is_active).length,
    totalGramPanchayats: visibleGPs.filter((g) => g.is_active).length,
    totalWorks,
    notStartedWorks: works.filter((w) => w.status === 'Not Started').length,
    ongoingWorks: works.filter((w) => w.status === 'Ongoing').length,
    completedWorks: works.filter((w) => w.status === 'Completed').length,
    onHoldWorks: works.filter((w) => w.status === 'On Hold').length,
    overallProgress,
    byScheme,
    byBlock,
    byGP,
    recentUpdates,
    latestPhotos,
  };
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

app.post('/api/rpc', (req, res) => {
  const { action, token, payload = {} } = req.body || {};
  const db = loadDb();

  try {
    if (action === 'login') {
      const { user_id, password } = payload;
      const normalizedId = String(user_id || '').trim().toLowerCase();
      const user = db.users.find(
        (u) => String(u.user_id || '').trim().toLowerCase() === normalizedId
      );
      if (!user || user.password_hash !== hashPassword(password)) {
        return res.status(401).json({ ok: false, error: 'Invalid User ID or password' });
      }
      if (!user.is_active) {
        return res.status(403).json({ ok: false, error: 'User account is deactivated' });
      }
      const newToken = crypto.randomBytes(24).toString('hex');
      user.last_login_at = new Date().toISOString();
      db.sessions[newToken] = { user_id: user.id, created_at: new Date().toISOString() };
      logActivity(db, user, 'LOGIN', 'user', user.id, `Logged in (${user.role_id})`);
      saveDb(db);
      const safeUser = sanitizeUser(user);
      return res.json({
        ok: true,
        data: {
          token: newToken,
          user: safeUser,
          bootstrap: {
            user: safeUser,
            roles: db.roles,
            schemes: db.schemes,
            blocks: db.blocks,
            gram_panchayats: db.gram_panchayats,
            settings: db.settings,
          },
        },
      });
    }

    if (action === 'logout') {
      const user = getAuthUser(db, token);
      if (token && db.sessions[token]) delete db.sessions[token];
      if (user) logActivity(db, user, 'LOGOUT', 'user', user.id, 'Logged out');
      saveDb(db);
      return res.json({ ok: true });
    }

    const user = getAuthUser(db, token);
    if (!user) {
      return res.status(401).json({ ok: false, error: 'Session expired or invalid. Please log in.' });
    }

    if (action === 'getBootstrap') {
      return res.json({
        ok: true,
        data: {
          user: sanitizeUser(user),
          roles: db.roles,
          schemes: db.schemes,
          blocks: db.blocks,
          gram_panchayats: db.gram_panchayats,
          monitoring_parameters: db.monitoring_parameters || INITIAL_MONITORING_PARAMETERS,
          settings: db.settings,
        },
      });
    }

    if (action === 'getDashboardStats') {
      return res.json({ ok: true, data: computeStats(db, user, payload.scheme_id || null) });
    }

    if (action === 'listWorks') {
      let works = scopeWorksForUser(db, user);
      if (payload.scheme_id) works = works.filter((w) => w.scheme_id === payload.scheme_id);
      if (payload.block_id) works = works.filter((w) => w.block_id === payload.block_id);
      if (payload.gram_panchayat_id) {
        works = works.filter((w) => w.gram_panchayat_id === payload.gram_panchayat_id);
      }
      if (payload.status) works = works.filter((w) => w.status === payload.status);
      if (payload.date_from) works = works.filter((w) => w.created_at.slice(0, 10) >= payload.date_from);
      if (payload.date_to) works = works.filter((w) => w.created_at.slice(0, 10) <= payload.date_to);
      if (payload.min_progress !== undefined && payload.min_progress !== '') {
        works = works.filter((w) => Number(w.progress_percent) >= Number(payload.min_progress));
      }
      if (payload.max_progress !== undefined && payload.max_progress !== '') {
        works = works.filter((w) => Number(w.progress_percent) <= Number(payload.max_progress));
      }
      if (payload.search) {
        const q = String(payload.search).toLowerCase();
        works = works.filter(
          (w) =>
            w.id.toLowerCase().includes(q) ||
            w.work_title.toLowerCase().includes(q) ||
            w.work_code.toLowerCase().includes(q) ||
            JSON.stringify(w.responses).toLowerCase().includes(q)
        );
      }
      return res.json({
        ok: true,
        data: works
          .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
          .map((w) => enrichWork(db, w)),
      });
    }

    if (action === 'saveWork') {
      const {
        id,
        scheme_id,
        block_id,
        gram_panchayat_id,
        work_title,
        work_code,
        status = 'Not Started',
        progress_percent = 0,
        remarks = '',
        responses = {},
      } = payload;

      if (!scheme_id || !block_id || (!gram_panchayat_id && scheme_id !== 'SCH-07') || !String(work_title || '').trim()) {
        return res.status(400).json({
          ok: false,
          error: 'Scheme, Block, Gram Panchayat, and Work Title are required.',
        });
      }

      if (user.role_id === 'block_user' && user.block_id && user.block_id !== block_id) {
        return res.status(403).json({ ok: false, error: 'You can only manage works in your assigned Block.' });
      }
      if (user.role_id === 'gp_user' && user.gram_panchayat_id && user.gram_panchayat_id !== gram_panchayat_id) {
        return res.status(403).json({ ok: false, error: 'You can only manage works in your assigned Gram Panchayat.' });
      }

      const pct = Math.max(0, Math.min(100, Number(progress_percent || 0)));
      const now = new Date().toISOString();

      if (id) {
        const work = db.works.find((w) => w.id === id && !w.is_deleted);
        if (!work) return res.status(404).json({ ok: false, error: 'Work not found' });
        if (user.role_id === 'gp_user' && work.gram_panchayat_id !== user.gram_panchayat_id) {
          return res.status(403).json({ ok: false, error: 'Unauthorized for this Gram Panchayat' });
        }
        work.block_id = block_id;
        work.gram_panchayat_id = gram_panchayat_id;
        work.work_title = String(work_title).trim();
        work.work_code = String(work_code || work.work_code).trim();
        work.status = status;
        work.progress_percent = pct;
        work.responses = responses;
        work.updated_at = now;
        logActivity(db, user, 'UPDATE_WORK', 'work', work.id, `Updated ${work.work_title}`);
        saveDb(db);
        return res.json({ ok: true, data: enrichWork(db, work) });
      }

      // Duplicate check
      const duplicate = db.works.find(
        (w) =>
          !w.is_deleted &&
          w.scheme_id === scheme_id &&
          w.gram_panchayat_id === gram_panchayat_id &&
          w.work_title.toLowerCase() === String(work_title).trim().toLowerCase()
      );
      if (duplicate) {
        return res.status(409).json({
          ok: false,
          error: `Duplicate work detected: "${work_title}" is already registered in this Gram Panchayat under ${scheme_id}.`,
        });
      }

      const newId = generateWorkId(db, scheme_id);
      const work = {
        id: newId,
        scheme_id,
        block_id,
        gram_panchayat_id,
        work_title: String(work_title).trim(),
        work_code: String(work_code || newId).trim(),
        status,
        progress_percent: status === 'Completed' ? 100 : pct,
        responses,
        created_by: user.id,
        created_by_name: user.name,
        is_deleted: false,
        created_at: now,
        updated_at: now,
      };
      db.works.unshift(work);
      db.progress_logs.unshift({
        id: `PRG-${Date.now()}`,
        work_id: work.id,
        status: work.status,
        progress_percent: work.progress_percent,
        remarks: remarks || 'Initial work registration',
        updated_by: user.name,
        updated_by_id: user.id,
        created_at: now,
      });
      logActivity(db, user, 'REGISTER_WORK', 'work', work.id, `Registered "${work.work_title}" under ${scheme_id}`);
      saveDb(db);
      return res.json({ ok: true, data: enrichWork(db, work) });
    }

    if (action === 'updateWorkProgress') {
      const { work_id, status, progress_percent, remarks = '' } = payload;
      const work = db.works.find((w) => w.id === work_id && !w.is_deleted);
      if (!work) return res.status(404).json({ ok: false, error: 'Work not found' });

      if (user.role_id === 'block_user' && user.block_id && user.block_id !== work.block_id) {
        return res.status(403).json({ ok: false, error: 'Unauthorized for this Block' });
      }
      if (user.role_id === 'gp_user' && user.gram_panchayat_id && user.gram_panchayat_id !== work.gram_panchayat_id) {
        return res.status(403).json({ ok: false, error: 'Unauthorized for this Gram Panchayat' });
      }

      const pct = status === 'Completed' ? 100 : Math.max(0, Math.min(100, Number(progress_percent ?? work.progress_percent)));
      const now = new Date().toISOString();
      work.status = status || work.status;
      work.progress_percent = pct;
      work.updated_at = now;

      db.progress_logs.unshift({
        id: `PRG-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        work_id: work.id,
        status: work.status,
        progress_percent: pct,
        remarks: String(remarks || '').trim() || `Updated progress to ${pct}% (${work.status})`,
        updated_by: user.name,
        updated_by_id: user.id,
        created_at: now,
      });

      logActivity(db, user, 'UPDATE_PROGRESS', 'work', work.id, `${work.status} (${pct}%): ${remarks}`);
      saveDb(db);
      return res.json({ ok: true, data: enrichWork(db, work) });
    }

    if (action === 'uploadAttachment') {
      const { work_id, scheme_id, file_name, file_type, base64_data } = payload;
      const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
      if (!allowed.includes(file_type)) {
        return res.status(400).json({ ok: false, error: 'Only JPG, JPEG, PNG, and PDF files are allowed.' });
      }
      const work = db.works.find((w) => w.id === work_id && !w.is_deleted);
      if (!work) return res.status(404).json({ ok: false, error: 'Work not found' });

      const cleanBase64 = String(base64_data || '').replace(/^data:[^;]+;base64,/, '');
      const buffer = Buffer.from(cleanBase64, 'base64');
      if (buffer.length > 10 * 1024 * 1024) {
        return res.status(400).json({ ok: false, error: 'File exceeds 10 MB limit' });
      }

      const schId = scheme_id || work.scheme_id;
      const safeName = `${work_id}_${Date.now()}_${path.basename(file_name).replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const dir = path.join(UPLOADS_DIR, schId);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, safeName), buffer);

      const att = {
        id: `ATT-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        work_id,
        scheme_id: schId,
        file_name,
        file_type,
        file_size: buffer.length,
        url: `/uploads/${schId}/${safeName}`,
        uploaded_by: user.name,
        uploaded_at: new Date().toISOString(),
      };
      db.attachments.push(att);
      logActivity(db, user, 'UPLOAD_PHOTO', 'attachment', att.id, `Uploaded ${file_name} to ${work_id}`);
      saveDb(db);
      return res.json({ ok: true, data: att });
    }

    if (action === 'deleteWork') {
      if (user.role_id !== 'district_admin') {
        return res.status(403).json({ ok: false, error: 'Only District Administrator can delete works' });
      }
      const work = db.works.find((w) => w.id === payload.id);
      if (!work) return res.status(404).json({ ok: false, error: 'Work not found' });
      work.is_deleted = true;
      work.updated_at = new Date().toISOString();
      logActivity(db, user, 'DELETE_WORK', 'work', work.id, `Soft-deleted ${work.work_title}`);
      saveDb(db);
      return res.json({ ok: true });
    }

    if (action === 'deleteAttachment') {
      const attIdx = db.attachments.findIndex((a) => a.id === payload.id);
      if (attIdx === -1) return res.status(404).json({ ok: false, error: 'Attachment not found' });
      const att = db.attachments[attIdx];
      const work = db.works.find((w) => w.id === att.work_id);
      if (work) {
        if (user.role_id === 'block_user' && user.block_id && user.block_id !== work.block_id) {
          return res.status(403).json({ ok: false, error: 'Unauthorized for this Block' });
        }
        if (user.role_id === 'gp_user' && user.gram_panchayat_id && user.gram_panchayat_id !== work.gram_panchayat_id) {
          return res.status(403).json({ ok: false, error: 'Unauthorized for this Gram Panchayat' });
        }
      }
      db.attachments.splice(attIdx, 1);
      if (att.url && att.url.startsWith('/uploads/')) {
        const filePath = path.join(__dirname, att.url.replace(/^\/+/, ''));
        if (fs.existsSync(filePath)) {
          try {
            fs.unlinkSync(filePath);
          } catch {
            // ignore file removal error
          }
        }
      }
      logActivity(db, user, 'DELETE_ATTACHMENT', 'attachment', att.id, `Deleted ${att.file_name} from ${att.work_id}`);
      saveDb(db);
      return res.json({ ok: true });
    }

    if (action === 'deleteProgressLog') {
      const logIdx = db.progress_logs.findIndex((p) => p.id === payload.id);
      if (logIdx === -1) return res.status(404).json({ ok: false, error: 'Progress log not found' });
      const prg = db.progress_logs[logIdx];
      const work = db.works.find((w) => w.id === prg.work_id);
      if (work) {
        if (user.role_id === 'block_user' && user.block_id && user.block_id !== work.block_id) {
          return res.status(403).json({ ok: false, error: 'Unauthorized for this Block' });
        }
        if (user.role_id === 'gp_user' && user.gram_panchayat_id && user.gram_panchayat_id !== work.gram_panchayat_id) {
          return res.status(403).json({ ok: false, error: 'Unauthorized for this Gram Panchayat' });
        }
      }
      db.progress_logs.splice(logIdx, 1);
      logActivity(db, user, 'DELETE_PROGRESS_LOG', 'progress_log', prg.id, `Deleted progress entry from ${prg.work_id}`);
      saveDb(db);
      return res.json({ ok: true });
    }

    if (action === 'saveScheme') {
      if (user.role_id !== 'district_admin') {
        return res.status(403).json({ ok: false, error: 'Only District Administrator can configure schemes' });
      }
      const { id, name, description, color, fields } = payload;
      const sch = db.schemes.find((s) => s.id === id);
      if (sch) {
        if (name) sch.name = name;
        if (description !== undefined) sch.description = description;
        if (color) sch.color = color;
        if (Array.isArray(fields)) {
          sch.fields = fields.map((f, i) => ({ ...f, order_index: i + 1 }));
        }
        logActivity(db, user, 'UPDATE_SCHEME', 'scheme', sch.id, `Updated scheme "${sch.name}"`);
        saveDb(db);
        return res.json({ ok: true, data: sch });
      }
      // Future scalability: add new scheme
      const newSch = {
        id: `SCH-${String(db.schemes.length + 1).padStart(2, '0')}`,
        code: `Scheme ${String(db.schemes.length + 1).padStart(2, '0')}`,
        name: name || `Scheme ${db.schemes.length + 1}`,
        description: description || '',
        color: color || '#1d4ed8',
        is_active: true,
        fields: Array.isArray(fields) ? fields : [],
      };
      db.schemes.push(newSch);
      logActivity(db, user, 'CREATE_SCHEME', 'scheme', newSch.id, `Added scheme "${newSch.name}"`);
      saveDb(db);
      return res.json({ ok: true, data: newSch });
    }

    if (action === 'listUsers') {
      if (user.role_id !== 'district_admin') {
        return res.status(403).json({ ok: false, error: 'Only District Administrator can manage users' });
      }
      return res.json({ ok: true, data: db.users.map(sanitizeUserForAdmin) });
    }

    if (action === 'saveUser') {
      if (user.role_id !== 'district_admin') {
        return res.status(403).json({ ok: false, error: 'Only District Administrator can manage users' });
      }
      const { id, name, user_id, password, role_id, block_id, gram_panchayat_id, is_active } = payload;
      if (id) {
        const u = db.users.find((x) => x.id === id);
        if (!u) return res.status(404).json({ ok: false, error: 'User not found' });
        const nextUserId = user_id ? String(user_id).trim() : u.user_id;
        if (
          nextUserId &&
          db.users.some((x) => x.id !== id && String(x.user_id || '').toLowerCase() === nextUserId.toLowerCase())
        ) {
          return res.status(400).json({ ok: false, error: 'User ID already exists' });
        }
        u.name = name || u.name;
        u.user_id = nextUserId;
        u.role_id = role_id || u.role_id;
        u.block_id = block_id || null;
        u.gram_panchayat_id = gram_panchayat_id || null;
        if (typeof is_active === 'boolean') u.is_active = is_active;
        if (password) {
          u.password_hash = hashPassword(password);
          u.visible_password = String(password);
        }
        logActivity(db, user, 'UPDATE_USER', 'user', u.id, `Updated user ${u.user_id}`);
        saveDb(db);
        return res.json({ ok: true, data: sanitizeUserForAdmin(u) });
      }
      const trimmedUserId = String(user_id || '').trim();
      if (!name || !trimmedUserId || !password || !role_id) {
        return res.status(400).json({ ok: false, error: 'Name, User ID, password, and role are required' });
      }
      if (db.users.some((x) => String(x.user_id || '').toLowerCase() === trimmedUserId.toLowerCase())) {
        return res.status(400).json({ ok: false, error: 'User ID already exists' });
      }
      const newUser = {
        id: `USR-${String(db.users.length + 1).padStart(3, '0')}`,
        name,
        user_id: trimmedUserId,
        password_hash: hashPassword(password),
        visible_password: String(password),
        role_id,
        block_id: block_id || null,
        gram_panchayat_id: gram_panchayat_id || null,
        is_active: true,
        created_at: new Date().toISOString(),
        last_login_at: null,
      };
      db.users.push(newUser);
      logActivity(db, user, 'CREATE_USER', 'user', newUser.id, `Created user ${newUser.user_id}`);
      saveDb(db);
      return res.json({ ok: true, data: sanitizeUserForAdmin(newUser) });
    }

    if (action === 'saveBlock') {
      if (user.role_id !== 'district_admin') return res.status(403).json({ ok: false, error: 'Unauthorized' });
      const newBlock = {
        id: `BLK-${Date.now().toString().slice(-4)}`,
        code: String(payload.code || payload.name_en).toUpperCase().slice(0, 4),
        name_en: payload.name_en,
        name_hi: payload.name_hi || payload.name_en,
        is_active: true,
      };
      db.blocks.push(newBlock);
      logActivity(db, user, 'CREATE_BLOCK', 'block', newBlock.id, `Added block ${newBlock.name_en}`);
      saveDb(db);
      return res.json({ ok: true, data: newBlock });
    }

    if (action === 'saveGramPanchayat') {
      if (user.role_id !== 'district_admin') return res.status(403).json({ ok: false, error: 'Unauthorized' });
      const newGp = {
        id: `GP-${Date.now().toString().slice(-6)}`,
        block_id: payload.block_id,
        name_en: payload.name_en,
        name_hi: payload.name_hi || payload.name_en,
        lgd_code: payload.lgd_code || '',
        is_active: true,
      };
      db.gram_panchayats.push(newGp);
      logActivity(db, user, 'CREATE_GP', 'gram_panchayat', newGp.id, `Added GP ${newGp.name_en}`);
      saveDb(db);
      return res.json({ ok: true, data: newGp });
    }

    if (action === 'importGramPanchayats') {
      if (user.role_id !== 'district_admin') return res.status(403).json({ ok: false, error: 'Unauthorized' });
      const rows = Array.isArray(payload.rows) ? payload.rows : [];
      let added = 0;
      for (const row of rows) {
        const block = db.blocks.find(
          (b) =>
            b.id === row.block_id ||
            b.name_en.toLowerCase() === String(row.block_name || '').trim().toLowerCase()
        );
        if (!block || !row.name_en) continue;
        db.gram_panchayats.push({
          id: `GP-${Date.now().toString().slice(-5)}-${added}`,
          block_id: block.id,
          name_en: String(row.name_en).trim(),
          name_hi: String(row.name_hi || row.name_en).trim(),
          lgd_code: String(row.lgd_code || '').trim(),
          is_active: true,
        });
        added++;
      }
      logActivity(db, user, 'IMPORT_GP_CSV', 'gram_panchayat', 'BULK', `Imported ${added} GPs`);
      saveDb(db);
      return res.json({ ok: true, data: { added } });
    }

    if (action === 'listActivityLogs') {
      if (user.role_id !== 'district_admin') return res.status(403).json({ ok: false, error: 'Unauthorized' });
      return res.json({ ok: true, data: db.activity_logs.slice(0, 200) });
    }

    if (action === 'saveSettings') {
      if (user.role_id !== 'district_admin') return res.status(403).json({ ok: false, error: 'Unauthorized' });
      db.settings = { ...db.settings, ...payload };
      logActivity(db, user, 'UPDATE_SETTINGS', 'settings', 'GLOBAL', 'Updated portal settings');
      saveDb(db);
      return res.json({ ok: true, data: db.settings });
    }

    return res.status(400).json({ ok: false, error: `Unknown action: ${action}` });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Internal server error' });
  }
});

const PORT = Number(process.env.PORT || 4000);
app.listen(PORT, () => {
  console.log(`Zila Panchayat Dantewada API server listening on http://localhost:${PORT}`);
});
