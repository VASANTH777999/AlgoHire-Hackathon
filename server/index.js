const express = require('express')
const cors = require('cors')
const multer = require('multer')
const path = require('path')
const fs = require('fs')
const { v4: uuidv4 } = require('uuid')
const { init, getPool } = require('./src/db')
const { startWorker } = require('./src/worker')

const app = express()
app.use(cors())
app.use(express.json())

const ROOT_DIR = __dirname
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads')
const OUTPUTS_DIR = path.join(ROOT_DIR, 'outputs')
const SERVER_DATASET_DIR = path.join(ROOT_DIR, 'dataset')
const PROJECT_DATASET_DIR = path.join(path.dirname(ROOT_DIR), 'dataset')
const SPECIAL_DATASET_DIR_1 = path.join(ROOT_DIR, 'Video Testset Data_Video Forge Hackathon')
const SPECIAL_DATASET_DIR_2 = path.join(path.dirname(ROOT_DIR), 'Video Testset Data_Video Forge Hackathon')
const DATASET_ENV_DIR = process.env.DATASET_DIR || null

for (const dir of [UPLOADS_DIR, OUTPUTS_DIR, SERVER_DATASET_DIR]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
}

app.use('/outputs', express.static(OUTPUTS_DIR))

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname)
    cb(null, `${uuidv4()}${ext}`)
  }
})

const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 }
})

function isSupportedInput(originalname) {
  const ext = path.extname(originalname).toLowerCase()
  return ['.mp4', '.mov', '.webm'].includes(ext)
}

function pickDatasetDirs() {
  const candidates = [
    SERVER_DATASET_DIR,
    PROJECT_DATASET_DIR,
    SPECIAL_DATASET_DIR_1,
    SPECIAL_DATASET_DIR_2,
    DATASET_ENV_DIR
  ]
  const dirs = []
  for (const d of candidates) {
    if (d && fs.existsSync(d)) dirs.push(d)
  }
  return dirs
}

function listDatasetVideos() {
  const dirs = pickDatasetDirs()
  const exts = new Set(['.mp4', '.mov', '.webm'])
  const items = []
  for (const root of dirs) {
    const stack = [root]
    while (stack.length) {
      const dir = stack.pop()
      const entries = fs.readdirSync(dir, { withFileTypes: true })
      for (const ent of entries) {
        const full = path.join(dir, ent.name)
        if (ent.isDirectory()) {
          stack.push(full)
        } else {
          const ext = path.extname(ent.name).toLowerCase()
          if (!exts.has(ext)) continue
          const stat = fs.statSync(full)
          items.push({ filename: ent.name, size: stat.size, path: full })
        }
      }
    }
  }
  return items
}

app.get('/dataset/videos', async (req, res) => {
  try {
    const items = listDatasetVideos()
    res.json(items)
  } catch (e) {
    res.status(500).json({ error: 'dataset_list_failed' })
  }
})

app.post('/dataset/videos', async (req, res) => {
  try {
    const { filename, variants, profiles } = req.body
    if (!filename) return res.status(400).json({ error: 'filename_required' })
    const dirs = pickDatasetDirs()
    let full = null
    for (const d of dirs) {
      const candidate = path.join(d, filename)
      if (fs.existsSync(candidate)) { full = candidate ; break }
    }
    if (!full) return res.status(404).json({ error: 'file_not_found' })
    if (!isSupportedInput(filename)) return res.status(400).json({ error: 'unsupported_format' })
    let parsedVariants = []
    let parsedProfiles = []
    if (typeof variants === 'string') parsedVariants = variants.split(',').map(v => v.trim()).filter(Boolean)
    else if (Array.isArray(variants)) parsedVariants = variants
    if (typeof profiles === 'string') parsedProfiles = profiles.split(',').map(p => p.trim()).filter(Boolean)
    else if (Array.isArray(profiles)) parsedProfiles = profiles
    const validVariants = ['V1', 'V2']
    const validProfiles = ['P1', 'P2', 'P3']
    const vv = parsedVariants.filter(v => validVariants.includes(v))
    const pp = parsedProfiles.filter(p => validProfiles.includes(p))
    if (vv.length === 0 || pp.length === 0) return res.status(400).json({ error: 'invalid_variants_or_profiles' })

    const stat = fs.statSync(full)
    const videoId = uuidv4()
    const mime = extToMime(path.extname(filename).toLowerCase())
    await getPool().query(
      'INSERT INTO videos (id, original_filename, stored_filename, mime_type, size, source_path) VALUES ($1, $2, $3, $4, $5, $6)',
      [videoId, filename, filename, mime, stat.size, full]
    )

    const tasks = []
    for (const v of vv) {
      for (const p of pp) {
        const taskId = uuidv4()
        await getPool().query(
          'INSERT INTO tasks (id, video_id, variant, profile, state, queued_at) VALUES ($1, $2, $3, $4, $5, now())',
          [taskId, videoId, v, p, 'QUEUED']
        )
        tasks.push({ id: taskId, video_id: videoId, variant: v, profile: p, state: 'QUEUED' })
      }
    }

    res.json({ video: { id: videoId, original_filename: filename, size: stat.size }, tasks })
  } catch (e) {
    res.status(500).json({ error: 'dataset_create_failed' })
  }
})

function extToMime(ext) {
  if (ext === '.mp4') return 'video/mp4'
  if (ext === '.mov') return 'video/quicktime'
  if (ext === '.webm') return 'video/webm'
  return 'application/octet-stream'
}

app.post('/videos', upload.single('file'), async (req, res) => {
  try {
    const file = req.file
    const { variants, profiles } = req.body
    if (!file) return res.status(400).json({ error: 'file_required' })
    if (!isSupportedInput(file.originalname)) return res.status(400).json({ error: 'unsupported_format' })
    let parsedVariants = []
    let parsedProfiles = []
    if (typeof variants === 'string') parsedVariants = variants.split(',').map(v => v.trim()).filter(Boolean)
    else if (Array.isArray(variants)) parsedVariants = variants
    if (typeof profiles === 'string') parsedProfiles = profiles.split(',').map(p => p.trim()).filter(Boolean)
    else if (Array.isArray(profiles)) parsedProfiles = profiles
    const validVariants = ['V1', 'V2']
    const validProfiles = ['P1', 'P2', 'P3']
    const vv = parsedVariants.filter(v => validVariants.includes(v))
    const pp = parsedProfiles.filter(p => validProfiles.includes(p))
    if (vv.length === 0 || pp.length === 0) return res.status(400).json({ error: 'invalid_variants_or_profiles' })

    const videoId = uuidv4()
    await getPool().query(
      'INSERT INTO videos (id, original_filename, stored_filename, mime_type, size) VALUES ($1, $2, $3, $4, $5)',
      [videoId, file.originalname, file.filename, file.mimetype, file.size]
    )

    const tasks = []
    for (const v of vv) {
      for (const p of pp) {
        const taskId = uuidv4()
        await getPool().query(
          'INSERT INTO tasks (id, video_id, variant, profile, state, queued_at) VALUES ($1, $2, $3, $4, $5, now())',
          [taskId, videoId, v, p, 'QUEUED']
        )
        tasks.push({ id: taskId, video_id: videoId, variant: v, profile: p, state: 'QUEUED' })
      }
    }

    const video = { id: videoId, original_filename: file.originalname, stored_filename: file.filename, mime_type: file.mimetype, size: file.size }
    res.json({ video, tasks })
  } catch (e) {
    res.status(500).json({ error: 'upload_failed' })
  }
})

app.get('/videos', async (req, res) => {
  try {
    const vids = await getPool().query('SELECT * FROM videos ORDER BY created_at DESC')
    const tasks = await getPool().query('SELECT * FROM tasks ORDER BY queued_at DESC')
    const byVideo = {}
    for (const v of vids.rows) byVideo[v.id] = { video: v, tasks: [] }
    for (const t of tasks.rows) {
      if (!byVideo[t.video_id]) continue
      byVideo[t.video_id].tasks.push({
        ...t,
        download_url: t.output_path ? `/outputs/${path.basename(t.output_path)}` : null
      })
    }
    res.json(Object.values(byVideo))
  } catch (e) {
    res.status(500).json({ error: 'list_failed' })
  }
})

app.get('/videos/:id/tasks', async (req, res) => {
  try {
    const { id } = req.params
    const tasks = await getPool().query('SELECT * FROM tasks WHERE video_id=$1 ORDER BY queued_at ASC', [id])
    const mapped = tasks.rows.map(t => ({
      ...t,
      download_url: t.output_path ? `/outputs/${path.basename(t.output_path)}` : null
    }))
    res.json(mapped)
  } catch (e) {
    res.status(500).json({ error: 'tasks_failed' })
  }
})

app.get('/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params
    const r = await getPool().query('SELECT * FROM tasks WHERE id=$1', [id])
    if (r.rows.length === 0) return res.status(404).json({ error: 'not_found' })
    const t = r.rows[0]
    res.json({
      ...t,
      download_url: t.output_path ? `/outputs/${path.basename(t.output_path)}` : null
    })
  } catch (e) {
    res.status(500).json({ error: 'task_failed' })
  }
})

const PORT = process.env.PORT || 4000

init().then(() => {
  app.listen(PORT, () => {
    startWorker({ pool: getPool(), uploadsDir: UPLOADS_DIR, outputsDir: OUTPUTS_DIR, concurrency: 3 })
  })
})
