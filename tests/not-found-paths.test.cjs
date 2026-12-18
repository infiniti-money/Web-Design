const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const base = "https://infiniti-money.github.io/Web-Design/";
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const hrefs = (html, tag) => [...html.matchAll(new RegExp("<" + tag + "\\b[^>]*\\bhref=\"([^\"]+)\"", "gi"))].map(match => match[1]);

test("Trang 404 giữ hai lối về đúng khi khách mở đường dẫn lỗi", () => {
  const targets = hrefs(read("404.html"), "a");
  for (const missing of ["khong-ton-tai", "du-an/da-doi-ten/", "dich-vu/noi-that/cu.html"]) {
    const current = base + missing;
    assert.deepEqual(targets.map(target => new URL(target, current).href), [base, base + "catalog.html"], current);
  }
});
test("CSS và biểu tượng của trang 404 không phụ thuộc độ sâu URL lỗi", () => {
  const links = hrefs(read("404.html"), "link");
  assert.equal(links.length, 4);
  for (const link of links) {
    const resolved = new URL(link, base + "du-an/da-doi-ten/");
    assert.ok(resolved.href.startsWith(base + "assets/"), resolved.href);
    assert.ok(fs.existsSync(path.join(__dirname, "..", resolved.pathname.slice("/Web-Design/".length))), resolved.href);
  }
});
