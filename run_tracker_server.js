const http = require('http');
const fs = require('fs');
const path = require('path');

const root = __dirname;
const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || '0.0.0.0';
const defaultSupabaseUrl = 'https://keqybfnrdgeinlhntzid.supabase.co';

loadEnvFile(path.join(root, '.env'));

const supabaseUrl = (process.env.SUPABASE_URL || defaultSupabaseUrl).replace(/\/+$/, '');
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabaseUserId = process.env.FITNESS_USER_ID || 'nikhil';

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || `${host}:${port}`}`);

    if (req.method === 'OPTIONS') {
      writeJson(res, 204, null);
      return;
    }

    if (url.pathname === '/api/health') {
      writeJson(res, 200, {
        ok: true,
        supabaseUrl,
        supabaseConfigured: Boolean(supabaseServiceKey),
        userId: supabaseUserId,
      });
      return;
    }

    if (url.pathname === '/api/logs' && req.method === 'GET') {
      await handleGetLogs(res);
      return;
    }

    if (url.pathname === '/api/logs' && req.method === 'POST') {
      await handleSaveLog(req, res);
      return;
    }

    if (url.pathname === '/api/logs' && req.method === 'DELETE') {
      await handleClearLogs(res);
      return;
    }

    if (url.pathname.startsWith('/api/logs/') && req.method === 'DELETE') {
      const date = decodeURIComponent(url.pathname.slice('/api/logs/'.length));
      await handleDeleteLog(res, date);
      return;
    }

    serveStatic(url.pathname, res);
  } catch (error) {
    writeJson(res, 500, { error: error.message || 'Internal server error' });
  }
});

server.listen(port, host, () => {
  console.log(`FitSTEM tracker running at http://${host}:${port}/Nikhil_Fitness_August_Report.html`);
  console.log(supabaseServiceKey ? 'Supabase backend: configured' : 'Supabase backend: missing SUPABASE_SERVICE_ROLE_KEY');
});

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  lines.forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const eq = trimmed.indexOf('=');
    if (eq === -1) return;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  });
}

function requireSupabaseConfig() {
  if (!supabaseServiceKey) {
    const error = new Error('Backend is missing SUPABASE_SERVICE_ROLE_KEY in .env');
    error.status = 503;
    throw error;
  }
}

function supabaseHeaders(extra = {}) {
  return {
    apikey: supabaseServiceKey,
    Authorization: `Bearer ${supabaseServiceKey}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

async function handleGetLogs(res) {
  requireSupabaseConfig();
  const endpoint = `${supabaseUrl}/rest/v1/fitness_logs?user_id=eq.${encodeURIComponent(supabaseUserId)}&select=log_date,payload&order=log_date.asc`;
  const response = await fetch(endpoint, { headers: supabaseHeaders() });
  const body = await response.text();
  if (!response.ok) {
    writeJson(res, response.status, { error: body });
    return;
  }
  const rows = JSON.parse(body);
  const logs = rows
    .filter(row => row.payload)
    .map(row => ({ ...row.payload, date: row.payload.date || row.log_date }))
    .sort((a, b) => a.date.localeCompare(b.date));
  writeJson(res, 200, logs);
}

async function handleSaveLog(req, res) {
  requireSupabaseConfig();
  const log = await readJsonBody(req);
  if (!log || !log.date) {
    writeJson(res, 400, { error: 'Log must include a date field.' });
    return;
  }

  const row = {
    user_id: supabaseUserId,
    log_date: log.date,
    payload: log,
    updated_at: new Date().toISOString(),
  };

  const endpoint = `${supabaseUrl}/rest/v1/fitness_logs?on_conflict=user_id,log_date`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: supabaseHeaders({ Prefer: 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify(row),
  });

  if (!response.ok) {
    writeJson(res, response.status, { error: await response.text() });
    return;
  }
  writeJson(res, 200, { ok: true });
}

async function handleDeleteLog(res, date) {
  requireSupabaseConfig();
  if (!date) {
    writeJson(res, 400, { error: 'Date is required.' });
    return;
  }
  const endpoint = `${supabaseUrl}/rest/v1/fitness_logs?user_id=eq.${encodeURIComponent(supabaseUserId)}&log_date=eq.${encodeURIComponent(date)}`;
  const response = await fetch(endpoint, {
    method: 'DELETE',
    headers: supabaseHeaders({ Prefer: 'return=minimal' }),
  });
  if (!response.ok) {
    writeJson(res, response.status, { error: await response.text() });
    return;
  }
  writeJson(res, 200, { ok: true });
}

async function handleClearLogs(res) {
  requireSupabaseConfig();
  const endpoint = `${supabaseUrl}/rest/v1/fitness_logs?user_id=eq.${encodeURIComponent(supabaseUserId)}`;
  const response = await fetch(endpoint, {
    method: 'DELETE',
    headers: supabaseHeaders({ Prefer: 'return=minimal' }),
  });
  if (!response.ok) {
    writeJson(res, response.status, { error: await response.text() });
    return;
  }
  writeJson(res, 200, { ok: true });
}

function serveStatic(pathname, res) {
  const route = pathname === '/' ? '/Nikhil_Fitness_August_Report.html' : pathname;
  const filePath = path.normalize(path.join(root, route));

  if (!filePath.startsWith(root)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const contentType = mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1_000_000) {
        req.destroy();
        reject(new Error('Request body is too large.'));
      }
    });
    req.on('end', () => {
      if (!body) {
        resolve(null);
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('Invalid JSON body.'));
      }
    });
    req.on('error', reject);
  });
}

function writeJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  });
  if (status === 204 || data === null) {
    res.end();
    return;
  }
  res.end(JSON.stringify(data));
}
