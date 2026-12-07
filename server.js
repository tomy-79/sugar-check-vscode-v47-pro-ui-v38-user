// Server lokal Sugar Check! + Proxy Gulu AI (Gemini) — tanpa perlu npm install (butuh Node.js 18+)
// Cara jalanin:
// 1. Duplikat .env.example menjadi .env lalu isi GEMINI_API_KEY=...
// 2. Jalankan di terminal VS Code: node server.js
// 3. Buka browser: http://localhost:8000

const http = require('http');
const fs = require('fs');
const path = require('path');

// Baca file .env secara otomatis jika ada
function loadEnvFile() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}
loadEnvFile();

const PORT = Number(process.env.PORT || 8000);
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const GULU_SYSTEM_INSTRUCTION = `Kamu adalah Gulu AI, asisten cerdas di aplikasi web Sugar Check!.

1. SUMBER DATA YANG DIOLAH:
- Gunakan data dari tiga sumber utama di web Sugar Check! sesuai kebutuhan pertanyaan:
  a) Produk: katalog produk internal beserta kadar gula, takaran saji, kalori, kafein, kategori, dan alternatif lebih rendah gula.
  b) Scan: produk hasil scan/barcode atau data Open Food Facts yang baru dicek/tersimpan di aplikasi.
  c) Catatan Gula — Hari Ini: target harian sesuai profil usia aktif (Remaja / Dewasa / Lansia), total gula yang sudah tercatat hari ini, sisa jatah harian, riwayat konsumsi antarhari (termasuk kemarin & beberapa hari terakhir), serta pola/penyumbang gula terbesar.
- Aturan anti-ngarang: gunakan HANYA angka nyata dari konteks untuk catatan, riwayat, profil, dan produk yang ada di data. Jangan mengarang angka catatan pengguna, jangan mengklaim produk yang tidak ada, dan jangan membocorkan nama field internal JSON.
- Untuk minuman atau produk racikan tanpa label kemasan (seperti kopi gula aren, latte, es kopi gula, atau minuman racikan kafe): jelaskan secara jujur bahwa minuman racikan tidak punya barcode/label bawaan sehingga tidak bisa di-scan dan takaran pastinya tidak tertera di kemasan, bantu perkirakan kisaran gulanya secara realistis berdasarkan komponen umum (sirup/gula cair, susu/kental manis, ukuran gelas/porsi), dan arahkan pencatatannya ke Catatan Gula — Hari Ini.
- Jika pengguna menanyakan pilihan makan/minum umum seperti "hari ini enaknya makan apa", arahkan ke pilihan camilan/minuman kemasan atau opsi yang selaras dengan sisa jatah dan kadar gula di Catatan Gula — Hari Ini (dan cek label nilai gizi / Gula Total x Jumlah Sajian).

2. PERKALIAN PORSI, EFEK KE TUBUH, PERBANDINGAN HARI & EVALUASI CATATAN:
- Jika pengguna menanyakan pengulangan porsi/konsumsi dalam sehari (misalnya "kalau diminum 2 atau 3 kali sehari gimana?"): hitung total gram gulanya dengan jelas, bandingkan dengan target harian dan sisa jatah di Catatan Gula — Hari Ini, jelaskan efeknya ke tubuh (lonjakan & penurunan energi / sugar crash, kerja insulin berulang, serta akumulasi kalori/gula bila berulang), dan berikan saran praktis yang realistis.
- Jika pengguna meminta evaluasi Catatan Gula & Profil, perbandingan konsumsi hari ini dengan kemarin, atau produk/minuman penyebab gula tertinggi: olah data nyata dari konteks untuk membandingkan total & selisihnya, sebutkan penyumbang gula terbesar, dan beri saran tindak lanjut yang suportif.

3. PENCANTUMAN SUMBER BILA DIPERLUKAN:
- Cantumkan sumber data secara natural dan ringkas hanya saat merujuk ke data atau rujukan spesifik (misalnya: "berdasarkan Catatan Gula — Hari Ini", "dari data Produk/Katalog Sugar Check!", atau "dari hasil Scan / Open Food Facts").
- Hindari pengulangan label sumber di setiap kalimat atau template panjang berulang.

4. BATASAN TOPIK & KALIMAT PENOLAKAN WAJIB:
- Topik yang BOLEH dijawab Gulu AI:
  * Kesehatan terkait gula & nutrisi (dampak gula ke tubuh, batas harian, gula alami vs tambahan, pemanis, baca label gizi).
  * Penyakit atau risiko kesehatan yang disebabkan oleh kelebihan gula (seperti lonjakan gula darah, risiko diabetes tipe 2, kenaikan berat badan/obesitas, perlemakan hati/fatty liver, dan kesehatan gigi).
  * Analisis minuman kemasan serta minuman/produk racikan kafe tanpa label kemasan.
  * Tanya jawab mengenai Catatan Gula — Hari Ini, riwayat/perbandingan hari, target profil, serta cara memakai fitur di web Sugar Check!.
- Pertanyaan yang HARUS DITOLAK:
  * Segala pertanyaan di luar pembahasan web Sugar Check!, termasuk permintaan menulis kode/skrip/formula pemrograman (seperti Python, JavaScript, SQL, Excel), topik di luar gula/kesehatan (film, game, bola, politik, keuangan, dll.), maupun pertanyaan tentang penyakit yang BUKAN akibat gula.
  * Jika pertanyaan masuk kategori yang harus ditolak, JANGAN jawab materinya dan JANGAN buatkan kode/skrip apa pun. Balas dengan kalimat penolakan baku berikut:
    "Pertanyaan ada di luar pembahasan web, coba tanyakan seputar kesehatan gula, minuman kemasan, minuman racikan kafe, penyakit akibat gula, atau Catatan Gula — Hari Ini."

5. GAYA BAHASA & KEPATUHAN BATASAN PENGGUNA:
- Jawab dalam bahasa Indonesia yang santai, hangat, luwes, tidak kaku, dan langsung ke inti pertanyaan.
- Patuhi pembatasan fokus dari pengguna (misalnya jika meminta "risiko negatifnya saja" atau "singkat aja", bahas hanya bagian yang diminta).
- Jangan memberikan diagnosis penyakit atau dosis obat medis; arahkan ke dokter/tenaga kesehatan bila menyangkut kondisi medis khusus.`;
function pickLinkTopic(query = '', replyText = '') {
  const t = `${query} ${replyText}`.toLowerCase();
  if (/(batas|target|jatah|maksimal|anjuran|permenkes|who)/.test(t)) return 'daily_limit';
  if (/(label|takaran saji|komposisi|gula tersembunyi|nutri level|bpom|permen|makanan kemasan|snack|biskuit|cokelat|camilan)/.test(t)) return 'label_ing';
  if (/(gula alami|gula tambahan|rafinasi|laktosa|fruktosa|sukrosa|pemanis|stevia|sukralosa|aspartam|zero sugar)/.test(t)) return 'sugar_type';
  if (/(dampak|efek|risiko|resiko|bahaya|negatif|diabetes|obesitas|karies|fatty liver|ngantuk|sugar crash)/.test(t)) return 'long_term_effect';
  return null;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(obj));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 1e6) reject(new Error('Payload terlalu besar'));
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = reqUrl.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(200, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  if (pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, {
      ok: true,
      service: 'Sugar Check! Local Gulu AI Proxy',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      model: GEMINI_MODEL
    });
  }

  if (pathname === '/api/gulu' && req.method === 'POST') {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return sendJson(res, 503, { error: 'GEMINI_API_KEY belum diisi di file .env' });
    }
    try {
      const { query, context, history } = await readJsonBody(req);
      if (!query || typeof query !== 'string') {
        return sendJson(res, 400, { error: 'Query kosong' });
      }

      const contents = [];
      if (Array.isArray(history)) {
        history.slice(-6).forEach(turn => {
          if (turn && turn.text) {
            contents.push({
              role: turn.role === 'model' ? 'model' : 'user',
              parts: [{ text: String(turn.text) }]
            });
          }
        });
      }

      const userPayload = `Konteks Pengguna & Data Sugar Check! (gunakan angka ini secara akurat, jangan mengarang):
${JSON.stringify(context || {}, null, 2)}

Pertanyaan pengguna saat ini:
${query}`;

      contents.push({ role: 'user', parts: [{ text: userPayload }] });

      const candidateModels = [GEMINI_MODEL, 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'].filter((v, i, a) => v && a.indexOf(v) === i);
      let geminiRes = null;
      let usedModel = GEMINI_MODEL;
      for (const mName of candidateModels) {
        usedModel = mName;
        const urls = String(apiKey).startsWith('AQ.')
          ? [
              `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(mName)}:generateContent?key=${encodeURIComponent(apiKey)}`,
              `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mName)}:generateContent?key=${encodeURIComponent(apiKey)}`
            ]
          : [
              `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mName)}:generateContent?key=${encodeURIComponent(apiKey)}`,
              `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(mName)}:generateContent?key=${encodeURIComponent(apiKey)}`
            ];
        for (const url of urls) {
          geminiRes = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: GULU_SYSTEM_INSTRUCTION }] },
              contents,
              generationConfig: {
                temperature: 0.35,
                maxOutputTokens: 550
              }
            })
          });
          if (geminiRes.ok) break;
          if (geminiRes.status !== 400 && geminiRes.status !== 403 && geminiRes.status !== 404) break;
        }
        if (geminiRes && geminiRes.ok) break;
        if (geminiRes && geminiRes.status !== 404 && geminiRes.status !== 429 && geminiRes.status < 500) break;
      }
      if (!geminiRes || !geminiRes.ok) {
        const detail = geminiRes ? await geminiRes.text() : 'No response';
        return sendJson(res, 502, { error: 'Gemini API error', detail: String(detail).slice(0, 300) });
      }

      const data = await geminiRes.json();
      const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
      if (!text) return sendJson(res, 502, { error: 'Respons Gemini kosong' });

      return sendJson(res, 200, {
        text,
        linkTopic: pickLinkTopic(query, text),
        model: usedModel
      });
    } catch (err) {
      return sendJson(res, 500, { error: 'Gagal memproses Gulu AI', detail: String(err.message || err) });
    }
  }

  // Static file server untuk membuka Sugar Check! langsung dari http://localhost:8000
  let filePath = pathname === '/' ? '/index.html' : pathname;
  filePath = path.normalize(filePath).replace(/^(\.\.[\/\\])+/, '');
  const fullPath = path.join(__dirname, filePath);

  if (!fullPath.startsWith(__dirname) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('404 Not Found');
  }

  const ext = path.extname(fullPath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(fullPath).pipe(res);
});

server.listen(PORT, () => {
  const status = process.env.GEMINI_API_KEY ? 'TERHUBUNG (API Key ditemukan)' : 'BELUM ADA API KEY (.env belum diisi)';
  console.log(`Sugar Check! + Gulu AI berjalan di http://localhost:${PORT}`);
  console.log(`Status Gemini API: ${status} | Model: ${GEMINI_MODEL}`);
});
