const { Pool } = require('pg')
const { newDb } = require('pg-mem')

let pool

async function initPg(poolRef) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS videos (
      id uuid PRIMARY KEY,
      original_filename text NOT NULL,
      stored_filename text NOT NULL,
      mime_type text,
      size bigint NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `)
  await pool.query(`ALTER TABLE videos ADD COLUMN IF NOT EXISTS source_path text`)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id uuid PRIMARY KEY,
      video_id uuid NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
      variant text NOT NULL,
      profile text NOT NULL,
      state text NOT NULL,
      queued_at timestamptz NOT NULL,
      processing_at timestamptz,
      completed_at timestamptz,
      failed_at timestamptz,
      error text,
      output_path text
    );
  `)
  await pool.query('CREATE INDEX IF NOT EXISTS idx_tasks_video ON tasks(video_id)')
}

async function init() {
  if (process.env.DATABASE_URL) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL })
  } else {
    const db = newDb()
    const pgAdapter = db.adapters.createPg()
    const MemPool = pgAdapter.Pool
    pool = new MemPool()
  }
  await initPg(pool)
}

function getPool() { return pool }

module.exports = { init, getPool }
