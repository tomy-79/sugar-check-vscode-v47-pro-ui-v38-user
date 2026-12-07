export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const activeKey = process.env.GEMINI_API_KEY;
  return res.status(200).json({
    ok: true,
    service: 'Sugar Check! Gulu AI Proxy',
    geminiConfigured: Boolean(activeKey),
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  });
}
