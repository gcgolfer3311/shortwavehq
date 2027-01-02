// Long-form review layout. One plain column of text, one dial, one buy button
// at the top and one after the verdict. Used when a review has a `feature` key.
module.exports = function (ctx) {
  var esc = ctx.esc;
  var CSS = "<link rel=\"stylesheet\" href=\"https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600&family=Barlow:wght@400;500;600&display=swap\"><style>"
    + "main>.kick{display:none}"
    + "main.wrap{max-width:736px}"
    + "main h1{font-family:'Barlow Condensed','Arial Narrow',sans-serif;font-weight:600;font-size:clamp(2.5rem,9vw,3.9rem);letter-spacing:-.01em;line-height:1;margin:0 0 .9rem;text-wrap:balance}"
    + ".rv{font-size:1.06rem;line-height:1.72}"
    + ".rv p{margin:0 0 1.15rem}"
    + ".rv .stand{font-size:1.24rem;line-height:1.5;margin-bottom:1rem;color:#fff}"
    + ".rv .by,.rv .fine{font-family:Barlow,sans-serif;font-size:.95rem;line-height:1.5;color:#aab4c2}"
    + ".rv h2{font-family:'Barlow Condensed','Arial Narrow',sans-serif;font-weight:600;font-size:1.95rem;line-height:1.1;letter-spacing:0;margin:2.9rem 0 .8rem;text-wrap:balance}"
    + ".rv a{text-underline-offset:3px;text-decoration-thickness:1px}"
    + ".rv .buy{display:grid;grid-template-columns:auto 1fr;gap:.9rem 1.3rem;align-items:center;margin:1.6rem 0 2.2rem}"
    + ".rv .score{font-family:'Barlow Condensed',sans-serif;font-weight:600;font-size:3.4rem;line-height:.9;color:#f3c983}"
    + ".rv .score small{display:block;font-family:Barlow,sans-serif;font-weight:400;font-size:.95rem;line-height:1.3;color:#aab4c2;margin-top:.35rem}"
    + ".rv .amz{display:block;text-align:center;background:#f5a623;color:#14100a;font-family:Barlow,sans-serif;font-weight:600;font-size:1.1rem;line-height:1.3;text-decoration:none;padding:.95rem 1.1rem;border-radius:3px}"
    + ".rv .amz:hover{background:#ffbb48}.rv a:focus-visible,.rv summary:focus-visible{outline:3px solid #fff;outline-offset:3px}"
    + ".rv .buy .fine{grid-column:1/-1;margin:0}"
    + ".rv .dial{margin:0 calc(50% - 50vw) 1.4rem}.rv .dial svg{display:block;width:100%;height:auto}"
    + ".rv .dial .wide{display:none}"
    + ".rv .vid{width:min(100%,270px);margin:1.8rem auto 1.9rem}.rv .vid div{position:relative;padding-top:177.78%;background:#000}"
    + ".rv .vid iframe{position:absolute;inset:0;width:100%;height:100%;border:0}.rv figcaption{font-family:Barlow,sans-serif;font-size:.92rem;line-height:1.45;color:#aab4c2;margin-top:.6rem}"
    + ".rv .ph{margin:1.5rem 0 1.7rem;clear:both}.rv .ph img{display:block;width:100%;height:auto}"
    + ".rv table{font-family:Barlow,sans-serif;font-size:1rem;line-height:1.4;background:none;border:0;margin:0 0 1.3rem}"
    + ".rv th{font-family:Barlow,sans-serif;font-weight:600;font-size:1rem;letter-spacing:0;text-transform:none;background:none;color:#ece6dc;border-bottom:1px solid #6b7482;padding:.5rem .8rem .5rem 0}"
    + ".rv td,.rv th{white-space:normal!important}.rv td{border-bottom:1px solid #2c3340;padding:.6rem .8rem .6rem 0}.rv td:first-child{color:#aab4c2;min-width:104px}"
    + ".rv ul,.rv ol{margin:0 0 1.2rem;padding-left:1.25rem}.rv li{margin-bottom:.55rem;padding-left:.15rem}"
    + ".rv details{border-bottom:1px solid #2c3340}.rv details:first-of-type{border-top:1px solid #2c3340}"
    + ".rv summary{cursor:pointer;font-family:Barlow,sans-serif;font-weight:600;font-size:1.08rem;line-height:1.4;padding:.85rem 0}.rv details>p{margin:0 0 1rem}"
    + "@media(min-width:700px){.rv .dial{margin:0 0 1.6rem}.rv .dial .wide{display:block}.rv .dial .narrow{display:none}.rv .vid{float:right;margin:.4rem 0 1.4rem 2rem;width:230px}.rv .buy{display:flex;flex-wrap:wrap;column-gap:2rem}.rv .buy .amz{width:340px}.rv .buy .fine{flex-basis:100%}}"
    + "</style>";

  // A slide-rule dial drawn from the radio's real coverage: one scale per band,
  // one needle across all of them.
  function dial(bands, W, cls, label) {
    var F = W < 500 ? 1 : .96, L = W < 500 ? 18 : 30, R = W - L, rowH = 78, top = 22, H = top + bands.length * rowH + 6, o = "";
    bands.forEach(function (b, i) {
      var y = top + i * rowH, base = y + 54;
      var x = function (f) { var p = b.log ? Math.log(f / b.min) / Math.log(b.max / b.min) : (f - b.min) / (b.max - b.min); return L + 4 + p * (R - L - 8); };
      o += "<text x=\"" + L + "\" y=\"" + (y + 12) + "\" font-size=\"" + 17 * F + "\" font-weight=\"600\" fill=\"#ffe3b0\">" + b.name + "</text>"
        + "<text x=\"" + R + "\" y=\"" + (y + 12) + "\" text-anchor=\"end\" font-size=\"" + 15 * F + "\" fill=\"#ffe3b0\">" + b.says + "</text>";
      o += "<line x1=\"" + L + "\" x2=\"" + R + "\" y1=\"" + base + "\" y2=\"" + base + "\" stroke=\"#c98f3c\" stroke-width=\"1\"/>";
      b.minor.forEach(function (f) { o += "<line x1=\"" + x(f).toFixed(1) + "\" x2=\"" + x(f).toFixed(1) + "\" y1=\"" + (base - 7) + "\" y2=\"" + base + "\" stroke=\"#c98f3c\"/>"; });
      b.major.forEach(function (f) { var X = x(f); o += "<line x1=\"" + X.toFixed(1) + "\" x2=\"" + X.toFixed(1) + "\" y1=\"" + (base - 13) + "\" y2=\"" + base + "\" stroke=\"#ffd48a\" stroke-width=\"1.6\"/><text x=\"" + X.toFixed(1) + "\" y=\"" + (base - 18) + "\" text-anchor=\"middle\" font-size=\"" + 13 * F + "\" fill=\"#f3c983\">" + f + "</text>"; });
    });
    var n = L + (R - L) * .46;
    return "<svg class=\"" + cls + "\" viewBox=\"0 0 " + W + " " + H + "\" role=\"img\" aria-label=\"" + esc(label) + "\" font-family=\"'Barlow Condensed','Arial Narrow',sans-serif\"><rect width=\"" + W + "\" height=\"" + H + "\" fill=\"#2a1a08\"/>" + o
      + "<line x1=\"" + n + "\" x2=\"" + n + "\" y1=\"0\" y2=\"" + H + "\" stroke=\"#ff5a3c\" stroke-width=\"2\"/></svg>";
  }

  return { page: function (rev, h) {
    var c = rev.feature === "choyong-lc100" ? require("./build_review_lc100.js") : null;
    if (!c) throw new Error("no review content for " + rev.feature);
    var label = c.bands.map(function (b) { return b.name + ", " + b.min + " to " + b.max + " " + b.unit + ": " + b.says; }).join(". ");
    var btn = "<a class=\"amz\" href=\"" + esc(h.buyUrl) + "\" target=\"_blank\" rel=\"nofollow sponsored noopener\">Check the price on Amazon</a>";
    return CSS + "<article class=\"rv\">" + c.intro
      + "<div class=\"buy\"><div class=\"score\">" + h.score + "<small>out of " + h.best + "</small></div>" + btn + "<p class=\"fine\">" + c.buyNote + "</p></div>"
      + "<figure class=\"dial\">" + dial(c.bands, 390, "narrow", label) + dial(c.bands, 696, "wide", label) + "</figure>"
      + c.body(h.video)
      + "<h2>Verdict</h2>" + c.verdict + "<p style=\"max-width:340px\">" + btn + "</p>"
      + "<h2>Questions people ask</h2>" + rev.faq.map(function (f) { return "<details><summary>" + esc(f[0]) + "</summary><p>" + esc(f[1]) + "</p></details>"; }).join("")
      + "<h2>Full specifications</h2><table><tbody>" + rev.specs.map(function (s) { return "<tr><td>" + esc(s[0]) + "</td><td>" + esc(s[1]) + "</td></tr>"; }).join("") + "</tbody></table>"
      + "<h2>How this review was done</h2>" + c.how
      + "</article>";
  } };
};
