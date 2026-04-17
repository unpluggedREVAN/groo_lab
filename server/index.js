const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'grooming_workspace',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

const TABLES = [
  'tasks', 'automation_projects', 'psm_processes', 'knowledge_base',
  'people', 'vendors', 'tools_resources', 'data_sources',
  'weekly_notes', 'opportunity_tracker'
];

function parseQuery(query = {}) {
  const conditions = [];
  const values = [];
  let idx = 1;

  for (const [key, val] of Object.entries(query)) {
    if (key.startsWith('_') || key === 'select' || key === 'order' || key === 'limit') continue;
    if (typeof val === 'string' && val.startsWith('neq.')) {
      conditions.push(`${key} != $${idx++}`);
      values.push(val.replace('neq.', ''));
    } else if (typeof val === 'string' && val.startsWith('eq.')) {
      conditions.push(`${key} = $${idx++}`);
      values.push(val.replace('eq.', ''));
    } else {
      conditions.push(`${key} = $${idx++}`);
      values.push(val);
    }
  }

  return { conditions, values };
}

function buildOrderClause(orderParam) {
  if (!orderParam) return '';
  const orders = Array.isArray(orderParam) ? orderParam : [orderParam];
  const parts = orders.map((o) => {
    const [col, dir] = o.split('.');
    return `${col} ${dir === 'desc' ? 'DESC' : 'ASC'} NULLS LAST`;
  });
  return `ORDER BY ${parts.join(', ')}`;
}

app.get('/api/:table', async (req, res) => {
  const { table } = req.params;
  if (!TABLES.includes(table)) return res.status(404).json({ error: 'Table not found' });

  try {
    const { conditions, values } = parseQuery(req.query);
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const order = buildOrderClause(req.query.order);
    const limit = req.query.limit ? `LIMIT ${parseInt(req.query.limit)}` : '';
    const sql = `SELECT * FROM ${table} ${where} ${order} ${limit}`.trim();
    const result = await pool.query(sql, values);
    res.json({ data: result.rows, error: null });
  } catch (err) {
    res.status(500).json({ data: null, error: err.message });
  }
});

app.post('/api/:table', async (req, res) => {
  const { table } = req.params;
  if (!TABLES.includes(table)) return res.status(404).json({ error: 'Table not found' });

  try {
    const rows = Array.isArray(req.body) ? req.body : [req.body];
    const inserted = [];

    for (const row of rows) {
      const now = new Date().toISOString();
      const data = { ...row, created_at: row.created_at || now, updated_at: row.updated_at || now };
      delete data.id;

      const keys = Object.keys(data);
      const placeholders = keys.map((_, i) => `$${i + 1}`);
      const vals = keys.map((k) => {
        const v = data[k];
        return typeof v === 'object' && v !== null ? JSON.stringify(v) : v;
      });

      const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`;
      const result = await pool.query(sql, vals);
      inserted.push(result.rows[0]);
    }

    res.json({ data: inserted, error: null });
  } catch (err) {
    res.status(500).json({ data: null, error: err.message });
  }
});

app.patch('/api/:table', async (req, res) => {
  const { table } = req.params;
  if (!TABLES.includes(table)) return res.status(404).json({ error: 'Table not found' });

  try {
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: 'id required for update' });

    const data = { ...req.body, updated_at: new Date().toISOString() };
    const keys = Object.keys(data).filter((k) => k !== 'id');
    const sets = keys.map((k, i) => `${k} = $${i + 1}`);
    const vals = keys.map((k) => {
      const v = data[k];
      return typeof v === 'object' && v !== null ? JSON.stringify(v) : v;
    });
    vals.push(id);

    const sql = `UPDATE ${table} SET ${sets.join(', ')} WHERE id = $${vals.length} RETURNING *`;
    const result = await pool.query(sql, vals);
    res.json({ data: result.rows, error: null });
  } catch (err) {
    res.status(500).json({ data: null, error: err.message });
  }
});

app.delete('/api/:table', async (req, res) => {
  const { table } = req.params;
  if (!TABLES.includes(table)) return res.status(404).json({ error: 'Table not found' });

  try {
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: 'id required for delete' });

    await pool.query(`DELETE FROM ${table} WHERE id = $1`, [id]);
    res.json({ data: null, error: null });
  } catch (err) {
    res.status(500).json({ data: null, error: err.message });
  }
});

const PORT = process.env.API_PORT || 3001;
app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
});
