const { send } = require("./_http.js"), g = require("./_gemini.js");
module.exports = (req, res) => send(res, 200, { ok: true, app: "recall-loop", live: g.hasKey(), model: g.hasKey() ? g.MODEL() : null });
