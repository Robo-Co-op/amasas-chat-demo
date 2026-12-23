// node --test test/  — /api/feedback の入力チェックと、Supabaseへ送る行の形
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

process.env.SUPABASE_SERVICE_KEY = "service-test";

const { default: handler } = await import("../api/feedback.js");

let sent;
beforeEach(() => {
  sent = [];
  globalThis.fetch = async (url, init = {}) => {
    sent.push({ url, body: JSON.parse(init.body) });
    return new Response("", { status: 201 });
  };
});

async function call(body, method = "POST") {
  const res = {
    statusCode: 0, payload: null,
    status(c) { this.statusCode = c; return this; },
    json(p) { this.payload = p; return this; },
  };
  await handler({ method, body }, res);
  return res;
}

test("rejects non-POST and bad verdicts", async () => {
  assert.equal((await call({}, "GET")).statusCode, 405);
  assert.equal((await call({ messageId: 1, verdict: "meh" })).statusCode, 400);
  assert.equal((await call({ verdict: "ok" })).statusCode, 400);
  assert.equal(sent.length, 0);
});

test("saves verdict + comment without a reasons key when none are chosen", async () => {
  const res = await call({ messageId: 7, verdict: "ok", comment: " 良い " });
  assert.equal(res.statusCode, 200);
  assert.match(sent[0].url, /amasas_chat_feedback$/);
  assert.deepEqual(sent[0].body, [{ message_id: 7, verdict: "ok", comment: "良い" }]);
});

test("saves reasons that match the verdict, de-duplicated", async () => {
  await call({ messageId: 7, verdict: "ng", reasons: ["wrong_info", "too_long", "wrong_info"] });
  assert.deepEqual(sent[0].body, [{ message_id: 7, verdict: "ng", comment: null, reasons: ["wrong_info", "too_long"] }]);
});

test("rejects unknown reasons and reasons from the other thumb", async () => {
  assert.equal((await call({ messageId: 7, verdict: "ng", reasons: ["hacked"] })).statusCode, 400);
  assert.equal((await call({ messageId: 7, verdict: "ok", reasons: ["wrong_info"] })).statusCode, 400);
  assert.equal((await call({ messageId: 7, verdict: "ok", reasons: "accurate" })).statusCode, 400);
  assert.equal(sent.length, 0);
});

test("caps comment length", async () => {
  await call({ messageId: 7, verdict: "ng", comment: "あ".repeat(5000) });
  assert.equal(sent[0].body[0].comment.length, 1000);
});
