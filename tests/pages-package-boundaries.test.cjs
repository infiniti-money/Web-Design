"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { buildPages } = require("../scripts/build-pages.cjs");

test("Pages không để lại gói dở dang khi mã nguồn không hợp lệ", t => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), "atelier-pages-source-"));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  const root = path.join(fixture, "source");
  const output = path.join(fixture, "output");
  fs.mkdirSync(root);
  for (const revision of ["main", "a".repeat(39), "g".repeat(40)]) {
    assert.throws(() => buildPages({ root, output, revision }), /Invalid source revision/);
    assert.equal(fs.existsSync(output), false);
  }
});

test("Pages từ chối symlink trỏ ra ngoài thư mục nguồn trước khi sao chép", { skip: process.platform === "win32" && "Chạy trên CI Linux để không phụ thuộc quyền tạo symlink trên Windows" }, t => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), "atelier-pages-symlink-"));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  const root = path.join(fixture, "source");
  const output = path.join(fixture, "output");
  fs.mkdirSync(root);
  const outside = path.join(fixture, "sample.html");
  fs.writeFileSync(outside, "<p>Dữ liệu mẫu ngoài thư mục nguồn</p>");
  fs.symlinkSync(outside, path.join(root, "index.html"), "file");
  assert.throws(() => buildPages({ root, output, revision: "a".repeat(40) }), /Public files must not be symlinks: index\.html/);
  assert.equal(fs.existsSync(output), false);
});
