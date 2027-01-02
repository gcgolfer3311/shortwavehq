// Text of the ChoYong LC100 review (/reviews/choyong-lc100/). First-person lines
// are Michael's own findings; anything from another tester is named and linked.
function a(u, t) { return "<a href=\"" + u + "\" target=\"_blank\" rel=\"noopener\">" + t + "</a>"; }
var SW = "https://swling.com/blog/2026/10/a-comprehensive-review-of-the-choyong-lc100-receiver/";
var M7 = "https://tommcquiggan.blogspot.com/2026/08/choyong-lc100-first-look.html";
var MG = "https://forums.mygmrs.com/topic/12466-review-of-the-choyong-lc100/";
var BLACK = "<a href=\"https://www.amazon.com/dp/B0HDM5LJWL?tag=shortwave1877-20\" target=\"_blank\" rel=\"nofollow sponsored noopener\">black one</a>";
function photo(f, w, h, alt, cap) { return "<figure class=\"ph\"><img src=\"/media/" + f + "\" width=\"" + w + "\" height=\"" + h + "\" alt=\"" + alt + "\" loading=\"lazy\"><figcaption>" + cap + "</figcaption></figure>"; }
function r(x, y, s) { var o = []; for (var f = x; f <= y + 1e-9; f += s) o.push(Math.round(f * 10) / 10); return o; }
module.exports = {
  bands: [
    { name: "FM", unit: "MHz", says: "Excellent", min: 64, max: 108, minor: r(64, 108, 2), major: [70, 80, 90, 100] },
    { name: "Shortwave", unit: "MHz", says: "Good for casual listening", log: 1, min: 2.3, max: 30, minor: r(3, 30, 1), major: [3, 5, 7, 10, 15, 20] },
    { name: "AM", unit: "kHz", says: "Add an antenna for distance", min: 520, max: 1710, minor: r(550, 1700, 50), major: [600, 800, 1000, 1200, 1400, 1600] }
  ],
  intro: "<p class=\"stand\">Buy it for the internet radio and the sound. Treat shortwave as a bonus.</p>"
    + "<p class=\"by\">By <a href=\"/about/\">Michael Smith, KM7FMJ</a>. First published September 30, 2026. Updated January 1, 2027, for firmware 2.0.</p>",
  buyNote: "That's the silver US model. There is also a " + BLACK + ". We earn a commission if you buy through these links.",
  body: function (video) {
    return "<p>The ChoYong LC100 streams internet radio over Wi-Fi or a SIM card, and it also receives FM, AM, longwave, shortwave and SSB. It is the most ambitious portable I've tested. Whether it suits you comes down to which of those you care about most.</p>"
      + photo("choyong-lc100-front.jpg", 1400, 898, "Front of the ChoYong LC100 on a Tecsun PL-880 stand, playing Box Radio: Radio Jazz with the song title and artist on the screen", "My LC100 on a Tecsun PL-880 stand, with the song title and artist under the station name. I blurred one swear word in the title.")
      + "<h2>Firmware 2.0 finally shows the song title</h2>"
      + "<p>Until now the screen showed you the station name and nothing else. With version 2.0, internet stations can show the song and artist, as long as the station sends them. Bluetooth can show song titles and lyrics too, if your music app supports it.</p>"
      + "<p>To get it, charge the radio, connect to Wi-Fi, open Settings and choose Version Information. ChoYong also keeps the file on its " + a("https://www.choyongradio.com/support.html", "support page") + ". My reception notes below were made before 2.0, and I'll update them once I've retested.</p>"
      + "<h2>Internet radio is the reason to own one</h2>" + video
      + "<p>ChoYong lists more than 50,000 stations, plus podcasts. Voice search works. Ask for the BBC and you get a list of BBC stations instead of a menu to dig through.</p>"
      + "<p>The part that impressed me most is the archive, which plays old broadcasts. I haven't seen that on any other radio.</p>"
      + "<p>Away from home it can run on a SIM card or its built-in eSIM. You pay for the data plan, and not every carrier will work with it, so check yours first.</p>"
      + "<h2>It sounds bigger than it is</h2>"
      + "<p>Three speaker drivers and separate bass and treble knobs give it more body than the other portables I've tested, especially on FM. FM reception is strong as well, and station names came up quickly for me.</p>"
      + photo("choyong-lc100-side.jpg", 1000, 462, "Side of the ChoYong LC100 with bass and treble knobs, headphone jack, USB-C port and external antenna jack", "Left to right: bass, treble, headphones, USB-C and the external antenna jack.")
      + "<h2>Shortwave is fine, until you start hunting</h2>"
      + "<p>For the big broadcasters it does the job. The dial read slightly off in my testing, even after I used the offset setting, so check yours against WWV on <a href=\"/frequency/10000-khz/\">10000</a> or <a href=\"/frequency/15000-khz/\">15000 kHz</a>.</p>"
      + "<p>The complaint you'll hear most from owners is chuffing, a puffing noise as you turn the tuning knob. ChoYong added an AM Squelch setting to cover it. " + a(M7, "M7MCQ") + ", a British ham who otherwise loves the radio, found the setting also cuts the volume. Level 3 was noticeably quieter for him, and level 10 was nearly silent.</p>"
      + "<p>SSB tunes in 0.1 kHz steps, which is fine enough for ham conversations. " + a(SW, "SWLing Post") + " found the calibration clumsy and said the radio kept jumping back to upper sideband.</p>"
      + "<h2>AM wants help</h2>"
      + "<p>It's solid for casual listening. For distant stations, take it outside or plug in an antenna. Even ChoYong says other receivers may do better indoors where signals are weak. If AM is your main interest, start with our <a href=\"/am-radio-dx-guide/\">AM DX guide</a>.</p>"
      + "<h2>Other testers don't all agree</h2>"
      + "<p><strong>SWLing Post</strong> put its shortwave and AM close to a Sangean ATS-909X2, but behind the Panasonic, Sony and Eton portables its reviewer owns.</p>"
      + "<p><strong>M7MCQ</strong> compared it with a Tecsun PL-990X on the built-in antennas and heard almost no difference.</p>"
      + "<p><strong>" + a(MG, "Andrei on the myGMRS forum") + "</strong> rates it higher as an internet radio than as a regular one, and says AM needs an external antenna to be usable.</p>"
      + "<p>All three praise the streaming. They split on how close it gets to a good Tecsun, and your own local noise will decide a lot of that.</p>"
      + "<h2>How to hear more with it</h2>"
      + "<ul><li>Plug an antenna into the 3.5 mm jack. SWLing Post found a loop made a clear difference, because it gets away from the noise inside the radio. Our <a href=\"/best-antennas-for-apartments/\">antenna guide</a> has simple ones.</li>"
      + "<li>Use a light cable. A heavy one puts strain on that small socket, as M7MCQ points out.</li>"
      + "<li>Ease the whip out. SWLing Post found it very tight in its slot. Once it's up, it turns in every direction.</li>"
      + "<li>Keep AM Squelch off or very low for weak stations.</li></ul>"
      + "<h2>Should LC90 owners upgrade?</h2>"
      + "<p>If you mostly stream and your LC90 works, there's no hurry. The bigger screen, faster Wi-Fi and tone knobs are the real gains. The LC100 also reaches the 10 meter ham band, and the LC90 stops short of it.</p>"
      + photo("choyong-lc100-corner.jpg", 1100, 553, "Top corner of the ChoYong LC100 in hand, with the speaker grille, two ribbed knobs and the red button", "The bass and treble knobs, which the LC90 doesn't have.")
      + "<table><thead><tr><th></th><th>LC90</th><th>LC100</th></tr></thead><tbody>"
      + "<tr><td>Screen</td><td>2.4 inches</td><td>3.5 inches</td></tr><tr><td>Wi-Fi</td><td>2.4 GHz</td><td>Wi-Fi 6, 2.4 and 5 GHz</td></tr><tr><td>Shortwave</td><td>2.3 to 26.1 MHz</td><td>2.3 to 30 MHz</td></tr><tr><td>Tone knobs</td><td>No</td><td>Bass and treble</td></tr><tr><td>Weight</td><td>640 g</td><td>772 g</td></tr></tbody></table>"
      + "<h2>Before you buy</h2>"
      + "<ul><li>There's no aircraft band.</li><li>It has no stand of its own and doesn't come with a case. I use the stand from a Tecsun PL-880 with mine, and it fits.</li><li>It records internet stations only. Shortwave, AM and FM can't be recorded, according to other reviewers.</li><li>DAB comes only on the European model. You don't need it in the US.</li><li>At 1.7 pounds, it's heavy for a suitcase.</li></ul>";
  },
  verdict: "<p>This is the best all-around smart radio I've tested. If you want variety and great sound from one radio, buy it.</p>"
    + "<p>If shortwave comes first, get a dedicated portable and stream on your phone. Our <a href=\"/best-ssb-shortwave-radio/\">SSB radio picks</a> are a good place to start.</p>",
  how: "<p class=\"fine\">ChoYong sent us this radio free for review. I tested it in San Tan Valley, Arizona. Where a finding comes from someone else, they're named and linked. Specifications come from " + a("https://www.choyongradio.com/blog/detail/id/19.html", "ChoYong") + " and " + a("https://www.radioddity.com/products/choyong-lc100-internet-radio", "Radioddity") + ". We haven't measured battery life or sensitivity.</p>"
    + "<p class=\"fine\">Read this review in <a href=\"/es/reviews/choyong-lc100/\" lang=\"es\">Espa\u00f1ol</a> or <a href=\"/ja/reviews/choyong-lc100/\" lang=\"ja\">\u65e5\u672c\u8a9e</a>, or see <a href=\"/?page=reviews\">all our radio reviews</a>.</p>"
};
