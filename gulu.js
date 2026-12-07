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

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = process.env.GEMINI_API_KEY;
  const models = [process.env.GEMINI_MODEL, 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'].filter(Boolean);
  if (!apiKey) {
    return res.status(503).json({ error: 'GEMINI_API_KEY belum diatur di environment server.' });
  }

  const { query, context, history } = req.body || {};
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ error: 'Query tidak boleh kosong.' });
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

  try {
    let geminiRes = null; let usedModel = models[0];
    for (const m of models) {
      usedModel = m;
      const urls = String(apiKey).startsWith('AQ.')
        ? [
            `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(apiKey)}`,
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(apiKey)}`
          ]
        : [
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(apiKey)}`,
            `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(apiKey)}`
          ];
      for (const url of urls) {
        geminiRes = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ systemInstruction: { parts: [{ text: GULU_SYSTEM_INSTRUCTION }] }, contents, generationConfig: { temperature: 0.35, maxOutputTokens: 550 } }) });
        if (geminiRes.ok) break;
        if (geminiRes.status !== 400 && geminiRes.status !== 403 && geminiRes.status !== 404) break;
      }
      if (geminiRes && geminiRes.ok) break;
      if (geminiRes && geminiRes.status !== 404 && geminiRes.status !== 429 && geminiRes.status < 500) break;
    }

    if (!geminiRes || !geminiRes.ok) {
      const errBody = await geminiRes.text();
      return res.status(502).json({ error: 'Gemini API error', detail: errBody.slice(0, 300) });
    }

    const data = await geminiRes.json();
    const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
    if (!text) {
      return res.status(502).json({ error: 'Respons Gemini kosong.' });
    }

    return res.status(200).json({
      text,
      linkTopic: pickLinkTopic(query, text),
      model: usedModel
    });
  } catch (err) {
    return res.status(500).json({ error: 'Gagal menghubungi Gemini API', detail: String(err.message || err) });
  }
}
