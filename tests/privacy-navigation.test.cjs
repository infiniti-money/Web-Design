"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function check(html, assert) {
  const nav = /<nav aria-label="Mục lục quyền riêng tư">([\s\S]*?)<\/nav>/.exec(html);
  assert.ok(nav, "Thiếu mục lục có tên trợ năng");
  const ids = [...nav[1].matchAll(/<a href="#([a-z-]+)">[^<]+<\/a>/g)].map(x => x[1]);
  assert.equal(ids.join(","), "operator-title,tai-khoan,du-lieu,muc-dich,luu-tru,truy-cap,thoi-han,quyen-cua-ban,an-toan,cap-nhat,tu-van-ai");
  for (const id of ids) {
    const matches = [...html.matchAll(new RegExp('<h2 id="' + id + '" tabindex="-1"[^>]*>', "g"))];
    assert.equal(matches.length, 1, "Mỗi liên kết có đúng một tiêu đề có thể nhận focus: " + id);
  }
}

test("Mục lục quyền riêng tư dẫn đến các tiêu đề thật mà không cần JavaScript", () => {
  check(fs.readFileSync(path.join(__dirname, "..", "privacy.html"), "utf8"), assert);
});
