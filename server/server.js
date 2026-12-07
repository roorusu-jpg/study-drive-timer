import express from 'express';
import cors from 'cors';
import pg from 'pg';
import { createHash, randomUUID } from 'node:crypto';

const app = express();
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 5 });
const allowed = (process.env.ALLOWED_ORIGIN || '').split(',').map(x => x.trim()).filter(Boolean);
app.use(cors({ origin(origin, cb) { if (!origin || !allowed.length || allowed.includes(origin)) return cb(null, true); cb(new Error('Origin not allowed')); } }));
app.use(express.json({ limit: '8kb' }));

const nominatimCache = new Map();
let rateLimitTableReady;
async function ensureRateLimitTable() {
  if (!rateLimitTableReady) {
    rateLimitTableReady = Promise.all([
      pool.query(`
        CREATE TABLE IF NOT EXISTS external_api_rate_limits (
          service TEXT PRIMARY KEY,
          last_request_at TIMESTAMPTZ NOT NULL
        )
      `),
      pool.query(`
        CREATE TABLE IF NOT EXISTS valhalla_response_cache (
          cache_key TEXT PRIMARY KEY,
          response JSONB NOT NULL,
          expires_at TIMESTAMPTZ NOT NULL
        )
      `),
      pool.query(`
        CREATE TABLE IF NOT EXISTS valhalla_daily_metrics (
          metric_date DATE NOT NULL,
          kind TEXT NOT NULL,
          requests BIGINT NOT NULL DEFAULT 0,
          cache_hits BIGINT NOT NULL DEFAULT 0,
          upstream_calls BIGINT NOT NULL DEFAULT 0,
          errors BIGINT NOT NULL DEFAULT 0,
          last_request_at TIMESTAMPTZ,
          PRIMARY KEY (metric_date, kind)
        )
      `)
    ]);
  }
  return rateLimitTableReady;
}
// A PostgreSQL advisory lock coordinates the limit across every API instance.
async function withGlobalNominatimLimit(task) {
  await ensureRateLimitTable();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(730001)');
    const previous = await client.query(
      "SELECT last_request_at FROM external_api_rate_limits WHERE service = 'nominatim'"
    );
    if (previous.rowCount) {
      const elapsed = Date.now() - new Date(previous.rows[0].last_request_at).getTime();
      const wait = Math.max(0, 1100 - elapsed);
      if (wait) await new Promise(resolve => setTimeout(resolve, wait));
    }
    await client.query(`
      INSERT INTO external_api_rate_limits (service, last_request_at)
      VALUES ('nominatim', clock_timestamp())
      ON CONFLICT (service) DO UPDATE SET last_request_at = EXCLUDED.last_request_at
    `);
    const result = await task();
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    throw error;
  } finally {
    client.release();
  }
}


// Store aggregate counters only; route coordinates and destinations are never logged.
async function recordValhallaMetric(kind, metric) {
  try {
    await pool.query(`
      INSERT INTO valhalla_daily_metrics
        (metric_date, kind, requests, cache_hits, upstream_calls, errors, last_request_at)
      VALUES ((now() AT TIME ZONE 'Asia/Tokyo')::date, $1, 1,
        $2, $3, $4, now())
      ON CONFLICT (metric_date, kind) DO UPDATE SET
        requests = valhalla_daily_metrics.requests + 1,
        cache_hits = valhalla_daily_metrics.cache_hits + EXCLUDED.cache_hits,
        upstream_calls = valhalla_daily_metrics.upstream_calls + EXCLUDED.upstream_calls,
        errors = valhalla_daily_metrics.errors + EXCLUDED.errors,
        last_request_at = now()
    `, [kind, metric === 'cache_hit' ? 1 : 0, metric === 'upstream' ? 1 : 0, metric === 'error' ? 1 : 0]);
  } catch (error) {
    console.error('Valhalla metrics write failed:', error.message);
  }
}

// Reserve a request slot in PostgreSQL so all Render instances share one Valhalla limit.
async function withGlobalValhallaInterval(task) {
  await ensureRateLimitTable();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(730002)');
    const previous = await client.query(
      "SELECT last_request_at FROM external_api_rate_limits WHERE service = 'valhalla'"
    );
    if (previous.rowCount) {
      const elapsed = Date.now() - new Date(previous.rows[0].last_request_at).getTime();
      const wait = Math.max(0, 1100 - elapsed);
      if (wait) await new Promise(resolve => setTimeout(resolve, wait));
    }
    await client.query(`
      INSERT INTO external_api_rate_limits (service, last_request_at)
      VALUES ('valhalla', clock_timestamp())
      ON CONFLICT (service) DO UPDATE SET last_request_at = EXCLUDED.last_request_at
    `);
    await client.query('COMMIT');
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    throw error;
  } finally {
    client.release();
  }
  return task();
}

function validJapanPoint(point) {
  return point && Number.isFinite(Number(point.lat)) && Number.isFinite(Number(point.lon)) &&
    Number(point.lat) >= 20 && Number(point.lat) <= 50 &&
    Number(point.lon) >= 120 && Number(point.lon) <= 155;
}

function validateValhallaRequest(kind, request) {
  if (!request || typeof request !== 'object' || Array.isArray(request) || request.costing !== 'auto') return false;
  if (kind === 'route') {
    return Array.isArray(request.locations) && request.locations.length >= 2 &&
      request.locations.length <= 5 && request.locations.every(validJapanPoint);
  }
  return Array.isArray(request.sources) && request.sources.length >= 1 && request.sources.length <= 5 &&
    Array.isArray(request.targets) && request.targets.length >= 1 && request.targets.length <= 30 &&
    request.sources.every(validJapanPoint) && request.targets.every(validJapanPoint);
}

async function handleValhallaRequest(kind, req, res) {
  const request = req.body?.request;
  if (!validateValhallaRequest(kind, request)) {
    return res.status(400).json({ error: 'invalid_valhalla_request' });
  }
  const serialized = JSON.stringify(request);
  if (Buffer.byteLength(serialized, 'utf8') > 7000) {
    return res.status(413).json({ error: 'valhalla_request_too_large' });
  }
  const cacheKey = createHash('sha256').update(kind + ':' + serialized).digest('hex');
  try {
    await ensureRateLimitTable();
    const cached = await pool.query(
      'SELECT response FROM valhalla_response_cache WHERE cache_key=$1 AND expires_at > now()',
      [cacheKey]
    );
    if (cached.rowCount) {
      await recordValhallaMetric(kind, 'cache_hit');
      res.set('Cache-Control', 'public, max-age=300');
      return res.json(cached.rows[0].response);
    }
    const data = await withGlobalValhallaInterval(async () => {
      // Recheck after waiting for the shared slot in case another instance filled the cache.
      const secondCheck = await pool.query(
        'SELECT response FROM valhalla_response_cache WHERE cache_key=$1 AND expires_at > now()',
        [cacheKey]
      );
      if (secondCheck.rowCount) return secondCheck.rows[0].response;
      const upstream = new URL('https://valhalla1.openstreetmap.de/' + (kind === 'route' ? 'route' : 'sources_to_targets'));
      upstream.searchParams.set('json', serialized);
      const response = await fetch(upstream, {
        headers: { 'X-Client-Id': 'study-drive-timer', 'Accept': 'application/json' },
        signal: AbortSignal.timeout(25000)
      });
      if (!response.ok) throw new Error('Valhalla returned ' + response.status);
      const result = await response.json();
      await recordValhallaMetric(kind, 'upstream');
      if (result?.error || (kind === 'route' && !result?.trip?.legs?.length) ||
          (kind === 'matrix' && !Array.isArray(result?.sources_to_targets))) {
        throw new Error('Valhalla returned an invalid route response');
      }
      const ttlHours = kind === 'route' ? 24 : 6;
      await pool.query(
        'INSERT INTO valhalla_response_cache(cache_key,response,expires_at) VALUES($1,$2::jsonb,now()+($3 * interval \'1 hour\')) ON CONFLICT(cache_key) DO UPDATE SET response=EXCLUDED.response, expires_at=EXCLUDED.expires_at',
        [cacheKey, JSON.stringify(result), ttlHours]
      );
      return result;
    });
    res.set('Cache-Control', 'public, max-age=300').json(data);
  } catch (error) {
    await recordValhallaMetric(kind, 'error');
    console.error('Valhalla proxy error:', error.message);
    res.status(502).json({ error: 'routing_unavailable' });
  }
}

app.post('/api/valhalla/route', (req, res) => handleValhallaRequest('route', req, res));
app.post('/api/valhalla/matrix', (req, res) => handleValhallaRequest('matrix', req, res));

app.get('/health', (_req, res) => res.json({ ok: true }));
app.get('/api/geocode', async (req, res) => {
  const query = String(req.query.q || '').trim();
  const limit = Math.max(1, Math.min(8, Number(req.query.limit) || 5));
  const extraTags = req.query.extratags === '1';
  if (!query || query.length > 200) return res.status(400).json({ error: 'invalid_query' });
  const cacheKey = query.toLocaleLowerCase('ja-JP') + ':' + limit + ':' + (extraTags ? '1' : '0');
  const cached = nominatimCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return res.json(cached.data);
  try {
    const params = new URLSearchParams({
      q: query, format: 'jsonv2', limit: String(limit),
      countrycodes: 'jp', 'accept-language': 'ja'
    });
    if (extraTags) params.set('extratags', '1');
    const data = await withGlobalNominatimLimit(async () => {
      const response = await fetch('https://nominatim.openstreetmap.org/search?' + params.toString(), {
        headers: {
          'User-Agent': 'StudyDriveTimer/1.0 (+https://github.com/roorusu-jpg/study-drive-timer)',
          'Accept-Language': 'ja'
        }
      });
      if (!response.ok) throw new Error('Nominatim returned ' + response.status);
      return response.json();
    });
    nominatimCache.set(cacheKey, { data, expiresAt: Date.now() + 12 * 60 * 60 * 1000 });
    if (nominatimCache.size > 500) {
      for (const [key, value] of nominatimCache) if (value.expiresAt <= Date.now()) nominatimCache.delete(key);
      while (nominatimCache.size > 500) nominatimCache.delete(nominatimCache.keys().next().value);
    }
    res.set('Cache-Control', 'public, max-age=300').json(data);
  } catch (error) {
    console.error('Nominatim proxy error:', error);
    res.status(502).json({ error: 'geocoding_unavailable' });
  }
});
app.get('/api/presence', async (_req, res) => {
  try {
    // Keep the last shared position for a day after a browser is closed or navigated away.
    // A separate online flag lets clients distinguish a live heartbeat from a saved last position.
    await pool.query("DELETE FROM drive_presence WHERE updated_at < now() - interval '24 hours'");
    const result = await pool.query("SELECT session_id AS id, nickname, lat, lon, running, destination, customization, updated_at, (updated_at >= now() - interval '90 seconds') AS is_online FROM drive_presence WHERE updated_at >= now() - interval '24 hours' ORDER BY updated_at DESC LIMIT 100");
    res.json({ users: result.rows });
  } catch (error) { console.error(error); res.status(503).json({ error: 'presence_unavailable' }); }
});
app.post('/api/presence', async (req, res) => {
  const { sessionId, nickname, lat, lon, running, destination, customization } = req.body || {};
  if (typeof sessionId !== 'string' || !/^[a-f0-9-]{20,40}$/i.test(sessionId)) return res.status(400).json({ error: 'invalid_session' });
  const cleanName = String(nickname || '').trim().replace(/[<>]/g, '').slice(0, 16);
  if (!cleanName || !Number.isFinite(lat) || !Number.isFinite(lon) || lat < 20 || lat > 50 || lon < 120 || lon > 155) return res.status(400).json({ error: 'invalid_presence' });
  try {
    const raw = customization && typeof customization === 'object' ? customization : {};
    const carColor = /^#[0-9a-f]{6}$/i.test(raw.carColor || '') ? raw.carColor : '#55a9e8';
    const carModel = ['compact','sedan','suv','sports'].includes(raw.carModel) ? raw.carModel : 'sedan';
    const equippedItems = raw.equippedItems && typeof raw.equippedItems === 'object' ? {
      frame: String(raw.equippedItems.frame || '').slice(0,40),
      aura: String(raw.equippedItems.aura || '').slice(0,40),
      trail: String(raw.equippedItems.trail || '').slice(0,40),
      car: String(raw.equippedItems.car || '').slice(0,40)
    } : {};
    const footprints = Array.isArray(raw.footprints) ? raw.footprints.slice(-12).filter(mark =>
      mark && Number.isFinite(mark.lat) && Number.isFinite(mark.lon) &&
      mark.lat >= 20 && mark.lat <= 50 && mark.lon >= 120 && mark.lon <= 155 &&
      /^#[0-9a-f]{6}$/i.test(mark.color || '')
    ).map(mark=>({
      lat:mark.lat,lon:mark.lon,color:mark.color,
      mark:String(mark.mark || '•').replace(/[<>]/g,'').slice(0,3),
      rarity:['N','R','SR','SSR','UR'].includes(String(mark.rarity||'').toUpperCase())?String(mark.rarity).toUpperCase():'N',
      trailId:/^trail-[a-z0-9-]{1,32}$/.test(mark.trailId || '')?mark.trailId:'',
      markerId:Number.isFinite(mark.markerId)?mark.markerId:Date.now(),
      createdAt:Number.isFinite(mark.createdAt)?mark.createdAt:Date.now()
    })) : [];
    const studyDate = /^\d{4}-\d{2}-\d{2}$/.test(raw.studyDate || '') ? raw.studyDate : '';
    const studySecondsToday = Number.isFinite(Number(raw.studySecondsToday)) ? Math.max(0, Math.min(86400, Math.floor(Number(raw.studySecondsToday)))) : 0;
    const totalDistanceKm = Number.isFinite(Number(raw.totalDistanceKm)) ? Math.max(0, Math.min(10000000, Number(raw.totalDistanceKm))) : 0;
    const heading = Number.isFinite(Number(raw.heading)) ? ((Number(raw.heading) % 360) + 360) % 360 : 0;
    const safeCustomization = { carColor, carModel, equippedItems, footprints, heading, studyDate, studySecondsToday, totalDistanceKm };
    await pool.query("INSERT INTO drive_presence(session_id,nickname,lat,lon,running,destination,customization,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7::jsonb,now()) ON CONFLICT(session_id) DO UPDATE SET nickname=EXCLUDED.nickname,lat=EXCLUDED.lat,lon=EXCLUDED.lon,running=EXCLUDED.running,destination=EXCLUDED.destination,customization=EXCLUDED.customization,updated_at=now()", [sessionId, cleanName, lat, lon, running === true, String(destination || '').slice(0, 60), JSON.stringify(safeCustomization)]);
    res.json({ ok: true });
  } catch (error) { console.error(error); res.status(503).json({ error: 'presence_unavailable' }); }
});
app.post('/api/convoy/gather', async (_req, res) => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS convoy_commands (
        id BIGSERIAL PRIMARY KEY,
        target_sessions JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    const existing = await pool.query('SELECT id, target_sessions FROM convoy_commands ORDER BY id DESC LIMIT 1');
    if (existing.rows.length) {
      const previous = existing.rows[0];
      return res.json({ ok: true, commandId: previous.id, targetCount: Array.isArray(previous.target_sessions) ? previous.target_sessions.length : 0, alreadyTriggered: true });
    }
    const active = await pool.query(
      "SELECT COALESCE(json_agg(session_id), '[]'::json) AS ids FROM drive_presence WHERE updated_at >= now() - interval '90 seconds'"
    );
    const targetIds = active.rows[0]?.ids || [];
    if (!targetIds.length) return res.json({ ok: true, commandId: null, targetCount: 0 });
    const inserted = await pool.query(
      'INSERT INTO convoy_commands(target_sessions) VALUES($1::jsonb) RETURNING id',
      [JSON.stringify(targetIds)]
    );
    res.json({ ok: true, commandId: inserted.rows[0].id, targetCount: targetIds.length });
  } catch (error) {
    console.error('Convoy gather command error:', error);
    res.status(503).json({ error: 'convoy_gather_unavailable' });
  }
});
app.get('/api/convoy/command/:sessionId', async (req, res) => {
  const sessionId = String(req.params.sessionId || '');
  if (!/^[a-f0-9-]{20,40}$/i.test(sessionId)) return res.status(400).json({ error: 'invalid_session' });
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS convoy_commands (
        id BIGSERIAL PRIMARY KEY,
        target_sessions JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    const result = await pool.query(
      "SELECT id, created_at AS \"createdAt\" FROM convoy_commands WHERE target_sessions @> jsonb_build_array($1::text) ORDER BY id DESC LIMIT 1",
      [sessionId]
    );
    res.json({ command: result.rows[0] || null });
  } catch (error) {
    console.error('Convoy command lookup error:', error);
    res.status(503).json({ error: 'convoy_command_unavailable' });
  }
});
app.delete('/api/presence/:sessionId', async (req, res) => {
  if (!/^[a-f0-9-]{20,40}$/i.test(req.params.sessionId)) return res.status(400).json({ error: 'invalid_session' });
  try { await pool.query('DELETE FROM drive_presence WHERE session_id=$1', [req.params.sessionId]); res.json({ ok: true }); }
  catch (error) { console.error(error); res.status(503).json({ error: 'presence_unavailable' }); }
});

app.get('/api/study-records', async (req, res) => {
  const ownerId = String(req.query.ownerId || '');
  if (!/^[a-f0-9-]{20,40}$/i.test(ownerId)) return res.status(400).json({ error: 'invalid_owner' });
  try {
    const result = await pool.query(
      'SELECT record_id AS id, duration_seconds AS "durationSeconds", subject, location, note, from_name AS "fromName", to_name AS "toName", distance_km AS "distanceKm", ended_at AS "endedAt" FROM study_records WHERE owner_id=$1 ORDER BY ended_at DESC LIMIT 500',
      [ownerId]
    );
    res.json({ records: result.rows });
  } catch (error) { console.error(error); res.status(503).json({ error: 'records_unavailable' }); }
});
app.post('/api/study-records/nickname', async (req, res) => {
  const body = req.body || {};
  const ownerId = String(body.ownerId || '');
  if (!/^[a-f0-9-]{20,40}$/i.test(ownerId)) return res.status(400).json({ error: 'invalid_owner' });
  const nickname = String(body.nickname || '').trim().replace(/[<>]/g, '').slice(0, 16);
  if (!nickname) return res.status(400).json({ error: 'invalid_nickname' });
  try {
    const result = await pool.query(
      'UPDATE study_records SET nickname=$2 WHERE owner_id=$1',
      [ownerId, nickname]
    );
    res.json({ updated: result.rowCount });
  } catch (error) { console.error(error); res.status(503).json({ error: 'nickname_update_failed' }); }
});

app.get('/api/leaderboard', async (req, res) => {
  const period = String(req.query.period || 'day');
  if (!['day', 'week', 'month', 'total'].includes(period)) return res.status(400).json({ error: 'invalid_period' });
  let rangeSql = '';
  if (period === 'day') rangeSql = "AND ended_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Tokyo') AT TIME ZONE 'Asia/Tokyo' AND ended_at < (date_trunc('day', now() AT TIME ZONE 'Asia/Tokyo') + interval '1 day') AT TIME ZONE 'Asia/Tokyo'";
  if (period === 'week') rangeSql = "AND ended_at >= date_trunc('week', now() AT TIME ZONE 'Asia/Tokyo') AT TIME ZONE 'Asia/Tokyo' AND ended_at < (date_trunc('week', now() AT TIME ZONE 'Asia/Tokyo') + interval '1 week') AT TIME ZONE 'Asia/Tokyo'";
  if (period === 'month') rangeSql = "AND ended_at >= date_trunc('month', now() AT TIME ZONE 'Asia/Tokyo') AT TIME ZONE 'Asia/Tokyo' AND ended_at < (date_trunc('month', now() AT TIME ZONE 'Asia/Tokyo') + interval '1 month') AT TIME ZONE 'Asia/Tokyo'";
  try {
    const result = await pool.query(
      `SELECT owner_id AS "ownerId",
        COALESCE(MAX(NULLIF(nickname, '')), 'ゲスト-' || LEFT(owner_id, 4)) AS nickname,
        SUM(duration_seconds)::bigint AS "studySeconds",
        COUNT(*)::integer AS "sessionCount"
       FROM study_records
       WHERE duration_seconds > 0 ${rangeSql}
       GROUP BY owner_id
       ORDER BY SUM(duration_seconds) DESC, MAX(ended_at) ASC
       LIMIT 100`
    );
    res.json({ period, rows: result.rows });
  } catch (error) { console.error(error); res.status(503).json({ error: 'leaderboard_unavailable' }); }
});


app.get('/api/leaderboard/:ownerId', async (req, res) => {
  const ownerId = String(req.params.ownerId || '');
  const period = String(req.query.period || 'day');
  if (!/^[a-f0-9-]{20,40}$/i.test(ownerId)) return res.status(400).json({ error: 'invalid_owner' });
  if (!['day', 'week', 'month', 'total'].includes(period)) return res.status(400).json({ error: 'invalid_period' });
  let rangeSql = '';
  if (period === 'day') rangeSql = "AND ended_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Tokyo') AT TIME ZONE 'Asia/Tokyo' AND ended_at < (date_trunc('day', now() AT TIME ZONE 'Asia/Tokyo') + interval '1 day') AT TIME ZONE 'Asia/Tokyo'";
  if (period === 'week') rangeSql = "AND ended_at >= date_trunc('week', now() AT TIME ZONE 'Asia/Tokyo') AT TIME ZONE 'Asia/Tokyo' AND ended_at < (date_trunc('week', now() AT TIME ZONE 'Asia/Tokyo') + interval '1 week') AT TIME ZONE 'Asia/Tokyo'";
  if (period === 'month') rangeSql = "AND ended_at >= date_trunc('month', now() AT TIME ZONE 'Asia/Tokyo') AT TIME ZONE 'Asia/Tokyo' AND ended_at < (date_trunc('month', now() AT TIME ZONE 'Asia/Tokyo') + interval '1 month') AT TIME ZONE 'Asia/Tokyo'";
  try {
    const summary = await pool.query(
      `SELECT COALESCE(MAX(NULLIF(nickname, '')), 'ゲスト-' || LEFT($1, 4)) AS nickname,
        COALESCE(SUM(duration_seconds),0)::bigint AS "studySeconds",
        COUNT(*)::integer AS "sessionCount",
        COALESCE(SUM(distance_km),0)::numeric(12,1) AS "distanceKm"
       FROM study_records WHERE owner_id=$1 AND duration_seconds > 0 ${rangeSql}`,
      [ownerId]
    );
    const subjects = await pool.query(
      `SELECT COALESCE(NULLIF(subject,''),'内容未入力') AS subject,
        SUM(duration_seconds)::bigint AS "studySeconds",
        COUNT(*)::integer AS "sessionCount"
       FROM study_records WHERE owner_id=$1 AND duration_seconds > 0 ${rangeSql}
       GROUP BY COALESCE(NULLIF(subject,''),'内容未入力')
       ORDER BY SUM(duration_seconds) DESC`,
      [ownerId]
    );
    const recent = await pool.query(
      `SELECT COALESCE(NULLIF(subject,''),'内容未入力') AS subject,
        duration_seconds AS "durationSeconds", ended_at AS "endedAt"
       FROM study_records WHERE owner_id=$1 AND duration_seconds > 0 ${rangeSql}
       ORDER BY ended_at DESC LIMIT 8`,
      [ownerId]
    );
    res.json({ period, profile: { ...summary.rows[0], subjects: subjects.rows, recentRecords: recent.rows } });
  } catch (error) { console.error(error); res.status(503).json({ error: 'leaderboard_profile_unavailable' }); }
});

app.post('/api/study-records', async (req, res) => {
  const body = req.body || {};
  const ownerId = String(body.ownerId || '');
  if (!/^[a-f0-9-]{20,40}$/i.test(ownerId)) return res.status(400).json({ error: 'invalid_owner' });
  const durationSeconds = Math.max(0, Math.min(604800, Math.floor(Number(body.durationSeconds) || 0)));
  const clean = value => String(value || '').trim().replace(/[<>]/g, '').slice(0, 500);
  const subject = clean(body.subject);
  const location = clean(body.location);
  const note = clean(body.note);
  const fromName = clean(body.fromName).slice(0, 100);
  const toName = clean(body.toName).slice(0, 100);
  const nickname = clean(body.nickname).slice(0, 16) || ('ゲスト-' + ownerId.slice(0,4));
  const distanceKm = Math.max(0, Math.min(50000, Number(body.distanceKm) || 0));
  const endedAt = body.endedAt ? new Date(body.endedAt) : new Date();
  if (!Number.isFinite(endedAt.getTime()) || endedAt.getTime() > Date.now() + 60000) return res.status(400).json({ error: 'invalid_ended_at' });
  if (subject.length > 300 || location.length > 200 || note.length > 500) return res.status(400).json({ error: 'field_too_long' });
  try {
    const result = await pool.query(
      'INSERT INTO study_records(owner_id,duration_seconds,subject,location,note,from_name,to_name,distance_km,nickname,ended_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING record_id AS id, duration_seconds AS "durationSeconds", subject, location, note, from_name AS "fromName", to_name AS "toName", distance_km AS "distanceKm", nickname, ended_at AS "endedAt"',
      [ownerId, durationSeconds, subject, location, note, fromName, toName, distanceKm, nickname, endedAt.toISOString()]
    );
    res.status(201).json({ record: result.rows[0] });
  } catch (error) { console.error(error); res.status(503).json({ error: 'record_save_failed' }); }
});


app.post('/api/radio/refresh-playlist', async (req, res) => {
  const queue = Array.isArray(req.body?.queue)
    ? req.body.queue.filter(id => /^[a-zA-Z0-9_-]{6,20}$/.test(String(id))).slice(0, 300)
    : [];
  if (!queue.length) return res.status(400).json({ error: 'empty_playlist' });
  try {
    const result = await pool.query(`
      UPDATE radio_state SET
        queue = $1::jsonb,
        current_index = COALESCE((
          SELECT ordinality - 1
          FROM jsonb_array_elements_text($1::jsonb) WITH ORDINALITY AS item(value, ordinality)
          WHERE item.value = radio_state.current_video_id
          LIMIT 1
        ), 0),
        current_video_id = CASE
          WHEN $1::jsonb ? radio_state.current_video_id THEN radio_state.current_video_id
          ELSE $2
        END,
        position_seconds = CASE WHEN $1::jsonb ? radio_state.current_video_id THEN position_seconds ELSE 0 END,
        updated_at = now()
      WHERE id = 1
      RETURNING current_index AS "currentIndex", current_video_id AS "currentVideoId", queue
    `, [JSON.stringify(queue), queue[0]]);
    res.json({ ok: result.rowCount > 0, state: result.rows[0] || null });
  } catch (error) { console.error(error); res.status(503).json({ error: 'radio_playlist_refresh_failed' }); }
});

app.get('/api/radio/state', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT playlist_id AS "playlistId", queue, current_index AS "currentIndex",
        current_video_id AS "currentVideoId",
        position_seconds AS "positionSeconds",
        playing, leader_id AS "leaderId", (lease_until > now()) AS "leaderActive",
        updated_at AS "updatedAt"
      FROM radio_state WHERE id=1
    `);
    res.json({ state: result.rows[0] || null });
  } catch (error) { console.error(error); res.status(503).json({ error: 'radio_unavailable' }); }
});
app.post('/api/radio/claim', async (req, res) => {
  const body = req.body || {};
  const sessionId = String(body.sessionId || '');
  if (!/^[a-f0-9-]{20,40}$/i.test(sessionId)) return res.status(400).json({ error: 'invalid_session' });
  const queue = Array.isArray(body.queue) ? body.queue.filter(id => /^[a-zA-Z0-9_-]{6,20}$/.test(String(id))).slice(0, 300) : [];
  try {
    const result = await pool.query(`
      UPDATE radio_state SET
        queue = CASE WHEN jsonb_array_length(queue)=0 AND $2::jsonb <> '[]'::jsonb THEN $2::jsonb ELSE queue END,
        current_index = CASE WHEN current_video_id='' AND jsonb_array_length($2::jsonb)>0 THEN 0 ELSE current_index END,
        current_video_id = CASE WHEN current_video_id='' AND jsonb_array_length($2::jsonb)>0 THEN $3 ELSE current_video_id END,
        leader_id=$1, lease_until=now()+interval '12 seconds', updated_at=now()
      WHERE id=1 AND (lease_until < now() OR leader_id=$1)
      RETURNING leader_id AS "leaderId", queue, current_index AS "currentIndex", current_video_id AS "currentVideoId"
    `, [sessionId, JSON.stringify(queue), queue[0] || '']);
    res.json({ leader: result.rowCount > 0, state: result.rows[0] || null });
  } catch (error) { console.error(error); res.status(503).json({ error: 'radio_claim_failed' }); }
});
app.post('/api/radio/sync', async (req, res) => {
  const body = req.body || {};
  const sessionId = String(body.sessionId || '');
  const videoId = String(body.currentVideoId || '');
  const currentIndex = Math.max(0, Math.min(299, Math.floor(Number(body.currentIndex) || 0)));
  const position = Math.max(0, Math.min(86400, Number(body.positionSeconds) || 0));
  const queue = Array.isArray(body.queue) ? body.queue.filter(id => /^[a-zA-Z0-9_-]{6,20}$/.test(String(id))).slice(0, 300) : [];
  if (!/^[a-f0-9-]{20,40}$/i.test(sessionId) || !/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) return res.status(400).json({ error: 'invalid_radio_state' });
  try {
    const result = await pool.query(`
      UPDATE radio_state SET
        queue=CASE WHEN $6::jsonb <> '[]'::jsonb THEN $6::jsonb ELSE queue END,
        current_video_id=CASE
          WHEN $6::jsonb <> '[]'::jsonb AND NOT ($6::jsonb ? $3) THEN ($6::jsonb->>0)
          ELSE $3
        END,
        current_index=CASE
          WHEN $6::jsonb <> '[]'::jsonb AND NOT ($6::jsonb ? $3) THEN 0
          ELSE $2
        END,
        position_seconds=CASE WHEN $6::jsonb <> '[]'::jsonb AND NOT ($6::jsonb ? $3) THEN 0 ELSE $4 END,
        playing=$5, lease_until=now()+interval '12 seconds', updated_at=now()
      WHERE id=1 AND leader_id=$1 AND lease_until > now()
      RETURNING updated_at
    `, [sessionId, currentIndex, videoId, position, body.playing === true, JSON.stringify(queue)]);
    res.json({ ok: result.rowCount > 0, leader: result.rowCount > 0 });
  } catch (error) { console.error(error); res.status(503).json({ error: 'radio_sync_failed' }); }
});

const port = process.env.PORT || 10000;
app.listen(port, () => console.log('Study Drive presence API listening on', port));
