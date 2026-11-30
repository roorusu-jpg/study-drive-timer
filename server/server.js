import express from 'express';
import cors from 'cors';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

const app = express();
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 5 });
const allowed = (process.env.ALLOWED_ORIGIN || '').split(',').map(x => x.trim()).filter(Boolean);
app.use(cors({ origin(origin, cb) { if (!origin || !allowed.length || allowed.includes(origin)) return cb(null, true); cb(new Error('Origin not allowed')); } }));
app.use(express.json({ limit: '8kb' }));

app.get('/health', (_req, res) => res.json({ ok: true }));
app.get('/api/presence', async (_req, res) => {
  try {
    await pool.query("DELETE FROM drive_presence WHERE updated_at < now() - interval '90 seconds'");
    const result = await pool.query("SELECT session_id AS id, nickname, lat, lon, running, destination FROM drive_presence WHERE updated_at >= now() - interval '90 seconds' ORDER BY updated_at DESC LIMIT 100");
    res.json({ users: result.rows });
  } catch (error) { console.error(error); res.status(503).json({ error: 'presence_unavailable' }); }
});
app.post('/api/presence', async (req, res) => {
  const { sessionId, nickname, lat, lon, running, destination } = req.body || {};
  if (typeof sessionId !== 'string' || !/^[a-f0-9-]{20,40}$/i.test(sessionId)) return res.status(400).json({ error: 'invalid_session' });
  const cleanName = String(nickname || '').trim().replace(/[<>]/g, '').slice(0, 16);
  if (!cleanName || !Number.isFinite(lat) || !Number.isFinite(lon) || lat < 20 || lat > 50 || lon < 120 || lon > 155) return res.status(400).json({ error: 'invalid_presence' });
  try {
    await pool.query("INSERT INTO drive_presence(session_id,nickname,lat,lon,running,destination,updated_at) VALUES($1,$2,$3,$4,$5,$6,now()) ON CONFLICT(session_id) DO UPDATE SET nickname=EXCLUDED.nickname,lat=EXCLUDED.lat,lon=EXCLUDED.lon,running=EXCLUDED.running,destination=EXCLUDED.destination,updated_at=now()", [sessionId, cleanName, lat, lon, running === true, String(destination || '').slice(0, 60)]);
    res.json({ ok: true });
  } catch (error) { console.error(error); res.status(503).json({ error: 'presence_unavailable' }); }
});
app.delete('/api/presence/:sessionId', async (req, res) => {
  if (!/^[a-f0-9-]{20,40}$/i.test(req.params.sessionId)) return res.status(400).json({ error: 'invalid_session' });
  try { await pool.query('DELETE FROM drive_presence WHERE session_id=$1', [req.params.sessionId]); res.json({ ok: true }); }
  catch (error) { console.error(error); res.status(503).json({ error: 'presence_unavailable' }); }
});
const port = process.env.PORT || 10000;
app.listen(port, () => console.log('Study Drive presence API listening on', port));
