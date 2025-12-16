const fs = require('fs')
const path = require('path')

const profileDelayMs = { P1: 3000, P2: 6000, P3: 9000 }

function extForVariant(variant) {
  if (variant === 'V1') return '.mp4'
  if (variant === 'V2') return '.webm'
  return '.mp4'
}

async function processOne({ pool, task, uploadsDir, outputsDir }) {
  const videoRes = await pool.query('SELECT * FROM videos WHERE id=$1', [task.video_id])
  if (videoRes.rows.length === 0) throw new Error('video_not_found')
  const video = videoRes.rows[0]

  await pool.query('UPDATE tasks SET state=$1, processing_at=now() WHERE id=$2', ['PROCESSING', task.id])

  const delay = profileDelayMs[task.profile] || 5000
  const outName = `${task.id}_${task.variant}_${task.profile}${extForVariant(task.variant)}`
  const srcPath = video.source_path ? video.source_path : path.join(uploadsDir, video.stored_filename)
  const outPath = path.join(outputsDir, outName)

  await new Promise((resolve) => setTimeout(resolve, delay))

  await new Promise((resolve, reject) => {
    fs.copyFile(srcPath, outPath, (err) => {
      if (err) reject(err)
      else resolve()
    })
  })

  await pool.query('UPDATE tasks SET state=$1, completed_at=now(), output_path=$2 WHERE id=$3', ['COMPLETED', outPath, task.id])
}

function startWorker({ pool, uploadsDir, outputsDir, concurrency = 3 }) {
  const running = new Set()

  async function poll() {
    try {
      const capacity = concurrency - running.size
      if (capacity <= 0) return
      const res = await pool.query("SELECT * FROM tasks WHERE state='QUEUED' ORDER BY queued_at ASC LIMIT $1", [capacity])
      for (const t of res.rows) {
        if (running.has(t.id)) continue
        running.add(t.id)
        processOne({ pool, task: t, uploadsDir, outputsDir })
          .catch(async (err) => {
            await pool.query('UPDATE tasks SET state=$1, failed_at=now(), error=$2 WHERE id=$3', ['FAILED', String(err && err.message ? err.message : err), t.id])
          })
          .finally(() => {
            running.delete(t.id)
          })
      }
    } catch (_) {}
  }

  setInterval(poll, 1000)
}

module.exports = { startWorker }
