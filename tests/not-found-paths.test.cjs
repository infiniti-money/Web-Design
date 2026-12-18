const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "404.html"), "utf8");
const script = /<script id="not-found-base">([\s\S]*?)<\/script>/.exec(html)?.[1];
const hrefs = tag => [...html.matchAll(new RegExp("<" + tag + "\\b[^>]*\\bhref=\"([^\"]+)\"", "gi"))].map(match => match[1]);

for (const mount of ["/", "/Web-Design/"]) {
  test("Trang 404 giữ đúng tài nguyên và lối về tại " + mount, () => {
    for (const missing of ["404.html", "du-an/da-doi-ten/", "dich-vu/noi-that/cu.html"]) {
      const location = new URL(mount + missing, "https://example.test");
      let base;
      assert.ok(script, "Thiếu khởi tạo đường dẫn cơ sở");
      assert.ok(html.indexOf(script) < html.indexOf("<link"), "Phải đặt base trước CSS");
      vm.runInNewContext(script, {
        location,
        document: { createElement: tag => { assert.equal(tag, "base"); return {}; }, head: { append: element => { base = new URL(element.href, location); } } },
      });
      assert.equal(base.pathname, mount);
      assert.deepEqual(hrefs("a").map(href => new URL(href, base).pathname), [mount, mount + "catalog.html"]);
      const links = hrefs("link");
      assert.equal(links.length, 4);
      for (const link of links) {
        const asset = new URL(link, base).pathname;
        assert.ok(asset.startsWith(mount + "assets/"), asset);
        assert.ok(fs.existsSync(path.join(root, asset.slice(mount.length))), asset);
      }
    }
  });
}
