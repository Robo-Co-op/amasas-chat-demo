// 各回答への可/不可+理由(複数選択)+一言修正を記録(計画書Step2の収穫形式)
const SUPABASE_URL = "https://hyedzuckgyadlpsfksrb.supabase.co";

// 選べる理由。キーはDBに保存される値なので、表示文言を変えてもキーは変えない
// (index.html の FB_REASONS と admin/shared/i18n.js の feedback.reason.* と揃える)
export const REASONS = {
  ok: ["accurate", "clear", "helpful", "fast"],
  ng: ["wrong_info", "off_topic", "unclear", "too_long", "missing_info", "other"],
};
const MAX_COMMENT = 1000;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const { messageId, verdict, comment, reasons } = req.body || {};
  if (!messageId || !["ok", "ng"].includes(verdict))
    return res.status(400).json({ error: "bad request" });
  if (reasons !== undefined && (!Array.isArray(reasons) || reasons.some((r) => !REASONS[verdict].includes(r))))
    return res.status(400).json({ error: "bad reasons" });

  const row = {
    message_id: messageId,
    verdict,
    comment: (typeof comment === "string" && comment.trim().slice(0, MAX_COMMENT)) || null,
  };
  // 理由が無いときはキーごと送らない(reasons列の追加前のDBにも書けるように)
  if (reasons && reasons.length) row.reasons = [...new Set(reasons)];

  const key = process.env.SUPABASE_SERVICE_KEY;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/amasas_chat_feedback`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: key,
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify([row]),
  });
  if (!r.ok) return res.status(502).json({ error: await r.text() });
  return res.status(200).json({ ok: true });
}
