/* Taco Bell Wrapped
   · a Taco Bell icon bobs gently beside the hero card like it's floating on water
   · clicking it flies the icon to the centre, blows it up to fill the screen,
     then reveals a story-style "wrapped" built from wrapped/data.js        */
(function () {
  "use strict";

  var DATA = window.TB_WRAPPED;
  var main = document.querySelector(".main");
  var card = document.querySelector(".hero .term");
  if (!DATA || !DATA.orders || !DATA.orders.length || !main || !card) return;

  var ICON = "images/pixel-taco-2026.png";
  var SLIDE_MS = 7000;
  var SIDES = ["Nacho Cheese Sauce", "Chips"];
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ================================================================ stats */
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var DAY_MS = 86400000;

  function parseDate(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function money(n) { return "$" + n.toFixed(2); }
  function shortDate(d) { return MONTHS[d.getMonth()].slice(0, 3) + " " + d.getDate(); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function tally(list) {
    var counts = {}, order = [];
    list.forEach(function (x) { if (!(x in counts)) { counts[x] = 0; order.push(x); } counts[x]++; });
    return order.map(function (k, i) { return { name: k, count: counts[k], i: i }; })
      .sort(function (a, b) { return b.count - a.count || a.i - b.i; });
  }
  function maxIndex(arr) { var m = 0; arr.forEach(function (v, i) { if (v > arr[m]) m = i; }); return m; }
  function plural(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }

  function computeStats() {
    var orders = DATA.orders.map(function (o) {
      var c = {}; for (var k in o) c[k] = o[k];
      c.d = parseDate(o.date);
      return c;
    }).sort(function (a, b) { return a.d - b.d; });
    var s = { year: DATA.year, orders: orders, count: orders.length };
    var sum = function (k) { return orders.reduce(function (t, o) { return t + (o[k] || 0); }, 0); };
    s.spent = sum("total"); s.saved = sum("savings"); s.points = sum("points");
    s.avg = s.spent / s.count;

    var all = [];
    orders.forEach(function (o) { all = all.concat(o.items); });
    s.itemCount = all.length;
    s.items = tally(all);
    s.distinct = s.items.length;
    s.oneOffs = s.items.filter(function (x) { return x.count === 1; }).length;
    s.top = s.items[0];
    s.topOrders = orders.filter(function (o) { return o.items.indexOf(s.top.name) !== -1; }).length;

    var drinks = orders.map(function (o) { return o.drink; }).filter(Boolean);
    s.drinks = tally(drinks);
    s.drinkCount = drinks.length;

    s.months = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    s.days = [0, 0, 0, 0, 0, 0, 0];
    orders.forEach(function (o) { s.months[o.d.getMonth()]++; s.days[o.d.getDay()]++; });
    s.busiest = maxIndex(s.months);
    s.favDay = maxIndex(s.days);

    s.biggest = orders.reduce(function (b, o) { return o.total > b.total ? o : b; }, orders[0]);

    s.gapMin = null; s.gapMax = null;
    for (var i = 1; i < orders.length; i++) {
      var g = Math.round((orders[i].d - orders[i - 1].d) / DAY_MS);
      var gap = { days: g, from: orders[i - 1], to: orders[i] };
      if (!s.gapMin || g < s.gapMin.days) s.gapMin = gap;
      if (!s.gapMax || g > s.gapMax.days) s.gapMax = gap;
    }

    var start = new Date(s.year, 0, 1);
    var span = Math.max(1, Math.round((orders[orders.length - 1].d - start) / DAY_MS) + 1);
    s.every = Math.max(1, Math.round(span / s.count));

    s.persona = persona(s);
    return s;
  }

  function persona(s) {
    var top = s.top.name;
    if (/chalupa/i.test(top)) return { name: "The Chalupa Loyalist", line: "You found your shell and you stuck with it." };
    if (/crunchwrap/i.test(top)) return { name: "The Crunchwrap Connoisseur", line: "Hexagonal perfection, every time." };
    if (/taco/i.test(top)) return { name: "The Taco Traditionalist", line: "Classic. Reliable. Crunchy." };
    if (/burrito/i.test(top)) return { name: "The Burrito Boss", line: "Wrapped up and ready to go." };
    return { name: "The Menu Explorer", line: "Always something new on the tray." };
  }

  /* ============================================================= graphics */
  var G = {
    taco:
      '<svg viewBox="0 0 100 100"><g fill="#4caf3a"><circle cx="20" cy="44" r="9"/><circle cx="33" cy="38" r="9"/><circle cx="47" cy="35" r="9"/><circle cx="61" cy="36" r="9"/><circle cx="74" cy="40" r="9"/><circle cx="84" cy="46" r="7"/></g>' +
      '<g fill="#e63b2e"><circle cx="28" cy="44" r="5"/><circle cx="54" cy="40" r="5"/><circle cx="72" cy="46" r="5"/></g>' +
      '<path d="M6 46a44 44 0 0 0 88 0h-9a35 35 0 0 1-70 0z" fill="#f6c14b"/><path d="M15 46a35 35 0 0 0 70 0z" fill="#e9a92e"/>' +
      '<g fill="#d9902a" opacity=".7"><circle cx="30" cy="66" r="2.5"/><circle cx="50" cy="74" r="2.5"/><circle cx="68" cy="64" r="2.5"/><circle cx="42" cy="58" r="2"/><circle cx="60" cy="56" r="2"/></g></svg>',
    pixel: '<img src="' + ICON + '" alt="">',
    sparkle:
      '<svg viewBox="0 0 100 100"><path fill="#fff" d="M50 4c4 34 12 42 46 46-34 4-42 12-46 46-4-34-12-42-46-46 34-4 42-12 46-46z"/></svg>',
    cup:
      '<svg viewBox="0 0 100 100"><path d="M58 2l-9 26" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M24 30h52l-7 64H31z" fill="#19d3c5"/><path d="M27 52h46l-2 16H29z" fill="#0fa79c"/><rect x="18" y="23" width="64" height="10" rx="4" fill="#fff"/></svg>',
    coin:
      '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#ffd23f" stroke="#e0a800" stroke-width="6"/><circle cx="50" cy="50" r="32" fill="none" stroke="#f2b705" stroke-width="3"/><text x="50" y="67" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="48" fill="#b37a00">$</text></svg>',
    chili:
      '<svg viewBox="0 0 100 100"><path d="M68 22c-4 32-22 56-58 70 30 0 62-20 68-60z" fill="#e8322a"/><path d="M60 40c-6 18-18 32-34 42" stroke="#ff7b6e" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M66 24c1-9 7-15 17-16" stroke="#3a9b35" stroke-width="7" fill="none" stroke-linecap="round"/></svg>',
    crown:
      '<svg viewBox="0 0 100 100"><path d="M10 72L16 26l22 26 12-34 12 34 22-26 6 46z" fill="#ffd23f" stroke="#e0a800" stroke-width="3" stroke-linejoin="round"/><rect x="10" y="72" width="80" height="12" rx="3" fill="#f2b705"/><circle cx="50" cy="60" r="5" fill="#e63b8e"/><circle cx="30" cy="64" r="4" fill="#19d3c5"/><circle cx="70" cy="64" r="4" fill="#19d3c5"/></svg>',
    burrito:
      '<svg viewBox="0 0 100 100"><g transform="rotate(-20 50 50)"><rect x="8" y="32" width="84" height="36" rx="18" fill="#eac17d"/><path d="M50 32h24a18 18 0 0 1 0 36H50z" fill="#c9ced6"/><path d="M56 36l6 28M66 35l5 30" stroke="#e6e9ee" stroke-width="3"/><path d="M18 42q8 6 0 14M30 40q8 8 0 18" stroke="#d6a35a" stroke-width="3" fill="none"/></g></svg>',
    clock:
      '<svg viewBox="0 0 100 100"><circle cx="50" cy="52" r="40" fill="#fff"/><circle cx="50" cy="52" r="34" fill="none" stroke="#2a0b44" stroke-width="3"/><path d="M50 52V30M50 52l15 10" stroke="#2a0b44" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="52" r="4" fill="#e63b8e"/><rect x="40" y="4" width="20" height="10" rx="3" fill="#fff"/></svg>',
    calendar:
      '<svg viewBox="0 0 100 100"><rect x="10" y="16" width="80" height="76" rx="10" fill="#fff"/><path d="M10 26a10 10 0 0 1 10-10h60a10 10 0 0 1 10 10v12H10z" fill="#e63b8e"/><rect x="28" y="8" width="8" height="18" rx="4" fill="#2a0b44"/><rect x="64" y="8" width="8" height="18" rx="4" fill="#2a0b44"/><g fill="#2a0b4455"><rect x="20" y="48" width="12" height="10" rx="2"/><rect x="44" y="48" width="12" height="10" rx="2"/><rect x="68" y="48" width="12" height="10" rx="2"/><rect x="20" y="68" width="12" height="10" rx="2"/><rect x="68" y="68" width="12" height="10" rx="2"/></g><rect x="44" y="68" width="12" height="10" rx="2" fill="#ffb000"/></svg>',
    nacho:
      '<svg viewBox="0 0 100 100"><path d="M50 8L93 88H7z" fill="#f6c14b" stroke="#e0a22e" stroke-width="5" stroke-linejoin="round"/><path d="M33 40h34l-4 8c-2 4-6 4-6 0v-3c0 9-8 9-8 0v6c0 6-8 6-8 0z" fill="#ff9f1c"/><g fill="#d9902a" opacity=".7"><circle cx="40" cy="66" r="2.5"/><circle cx="58" cy="72" r="2.5"/><circle cx="50" cy="58" r="2"/><circle cx="66" cy="62" r="2"/></g></svg>',
    avocado:
      '<svg viewBox="0 0 100 100"><path d="M50 6c-14 0-20 14-24 28-5 16-16 22-16 38 0 14 14 24 40 24s40-10 40-24c0-16-11-22-16-38C70 20 64 6 50 6z" fill="#3e7d2c"/><path d="M50 14c-10 0-14 11-18 23-4 13-13 19-13 33 0 10 11 18 31 18s31-8 31-18c0-14-9-20-13-33-4-12-8-23-18-23z" fill="#c4e07a"/><circle cx="50" cy="66" r="15" fill="#8a5a2b"/><circle cx="45" cy="61" r="4" fill="#b07a44"/></svg>',
    cheese:
      '<svg viewBox="0 0 100 100"><path d="M18 40h64l-6 46a6 6 0 0 1-6 5H30a6 6 0 0 1-6-5z" fill="#fff"/><ellipse cx="50" cy="40" rx="32" ry="8" fill="#ffb41f"/><path d="M28 42q4 12 0 16M62 44q3 9 0 12" stroke="#ffb41f" stroke-width="6" stroke-linecap="round" fill="none"/></svg>',
    bubble: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="rgba(255,255,255,.18)" stroke="#fff" stroke-width="4"/><circle cx="36" cy="34" r="8" fill="#fff" opacity=".8"/></svg>'
  };

  /* deco item: [graphic, left%, top%, size px, rotate deg, animation, delay s] */
  function deco(items) {
    return items.map(function (d, k) {
      return '<i class="g" style="left:' + d[1] + '%;top:' + d[2] + '%;width:' + d[3] + 'px;--r:' + (d[4] || 0) + 'deg;--k:' + k + '">' +
        '<b class="a-' + (d[5] || "float") + '" style="--dl:' + (d[6] || 0) + 's">' + G[d[0]] + "</b></i>";
    }).join("");
  }
  function rain(gfx, n, size) {
    var out = [];
    for (var k = 0; k < n; k++) {
      // spread start times evenly over the 6s fall so the shower never has gaps
      out.push([gfx[k % gfx.length], (k * 37) % 94 - 4, -18, size + ((k * 13) % 3) * 8, 0, "fall", -((k * 6) / n)]);
    }
    return out;
  }

  /* ================================================================ slides */
  function buildSlides(s) {
    var S = [];
    var pct = Math.round((s.topOrders / s.count) * 100);

    S.push({ bg: 0, fx: "zoom", deco: deco([
        ["pixel", 52, 6, 180, 6, "bob"], ["taco", 6, 74, 110, -14, "float", 0.4], ["chili", 74, 78, 70, 20, "float", 1.1],
        ["sparkle", 20, 14, 28, 0, "twinkle"], ["sparkle", 86, 40, 20, 0, "twinkle", 0.7], ["sparkle", 48, 88, 16, 0, "twinkle", 1.3]]),
      html:
      '<p class="k">' + s.year + ' wrapped</p>' +
      '<h2 class="t">Your year in <b class="nw">Taco Bell</b></h2>' +
      '<p class="p">' + plural(s.count, "order") + '. ' + plural(s.itemCount, "item") + '. One bell.<br>Let\'s dig in.</p>' });

    S.push({ bg: 1, fx: "circle", confetti: true, deco: deco([
        ["taco", 68, 8, 80, -14, "float"], ["burrito", 6, 10, 64, 14, "float", 0.6], ["cup", 78, 78, 56, 10, "bob", 1.2],
        ["sparkle", 30, 84, 22, 0, "twinkle"], ["sparkle", 60, 20, 18, 0, "twinkle", 0.9]]),
      html:
      '<p class="k">orders</p>' +
      '<p class="p">You answered the call of the bell</p>' +
      '<div class="big" data-to="' + s.count + '">0</div>' +
      '<p class="p">times this year. That\'s about once every <b>' + plural(s.every, "day") + '</b>.</p>' });

    S.push({ bg: 3, fx: "wipe", deco: deco(rain(["coin"], 9, 38)),
      html:
      '<p class="k">the damage</p>' +
      '<p class="p">All in, you spent</p>' +
      '<div class="big money" data-to="' + s.spent.toFixed(2) + '" data-money>$0.00</div>' +
      '<p class="p">That\'s <b>' + money(s.avg) + '</b> an order. Deals and rewards saved you <b>' + money(s.saved) + '</b>.</p>' });

    S.push({ bg: 4, fx: "circle", confetti: true, deco: deco([
        ["crown", 8, 14, 96, -12, "bob"], ["taco", 52, 70, 170, 10, "float", 0.3],
        ["sparkle", 80, 12, 30, 0, "twinkle"], ["sparkle", 34, 22, 18, 0, "twinkle", 0.8], ["sparkle", 12, 86, 22, 0, "twinkle", 1.4]]),
      html:
      '<p class="k">your #1 item</p>' +
      '<h2 class="t">' + esc(s.top.name) + '</h2>' +
      '<p class="p">You ordered it <b>' + plural(s.top.count, "time") + '</b>. It showed up in <b>' + pct + '%</b> of your orders.</p>' });

    // sides and add-ons don't count toward the heavy rotation list
    var mains = s.items.filter(function (x) { return SIDES.indexOf(x.name) === -1; });
    var top5 = mains.slice(0, 5).map(function (x, i) {
      return '<li style="--i:' + i + '"><span class="n">' + (i + 1) + '</span><span>' + esc(x.name) + '</span><span class="c">×' + x.count + '</span><span class="bar" style="--w:' + Math.round((x.count / mains[0].count) * 100) + '%"></span></li>';
    }).join("");
    S.push({ bg: 1, fx: "wipe", deco: deco([
        ["chili", 76, 6, 70, 24, "float"], ["cheese", 6, 80, 70, -10, "bob", 0.5], ["taco", 70, 82, 80, 12, "float", 1]]),
      html: '<p class="k">top items</p><h2 class="t">Your heavy rotation</h2><ol class="tbw-rank">' + top5 + '</ol>' });

    if (s.drinks.length) {
      var d = s.drinks[0];
      var bubbles = [];
      for (var b = 0; b < 8; b++) bubbles.push(["bubble", 8 + ((b * 37) % 84), 100, 14 + (b % 3) * 10, 0, "rise", -(b * 0.8)]);
      S.push({ bg: 2, fx: "zoom", deco: deco([["cup", 60, 6, 150, 8, "bob"]].concat(bubbles)),
        html:
        '<p class="k">drink of choice</p>' +
        '<h2 class="t">' + esc(d.name) + '</h2>' +
        '<p class="p"><b>' + d.count + '</b> of your ' + plural(s.drinkCount, "drink") + '. Some things never change.</p>' +
        (s.count - s.drinkCount > 0 ? '<p class="p">You skipped the drink on ' + plural(s.count - s.drinkCount, "order") + '.</p>' : "") });
    }

    var maxM = Math.max.apply(null, s.months) || 1;
    var cols = s.months.map(function (n, i) {
      return '<div class="col' + (i === s.busiest ? " hi" : "") + '" style="--k:' + i + '"><em>' + (n || "") + '</em><i style="--h:' + Math.max(n ? 6 : 2, (n / maxM) * 100) + '%"></i><span>' + MONTHS[i][0] + '</span></div>';
    }).join("");
    S.push({ bg: 5, fx: "circle", deco: deco([["calendar", 70, 7, 84, 10, "bob"], ["sparkle", 14, 12, 20, 0, "twinkle"], ["sparkle", 86, 70, 16, 0, "twinkle", 1]]),
      html:
      '<p class="k">month by month</p>' +
      '<h2 class="t"><b>' + MONTHS[s.busiest] + '</b> was your peak</h2>' +
      '<p class="p">' + plural(s.months[s.busiest], "order") + ' in one month.</p>' +
      '<div class="tbw-chart">' + cols + '</div>' });

    var maxD = Math.max.apply(null, s.days) || 1;
    var dcols = s.days.map(function (n, i) {
      return '<div class="col' + (i === s.favDay ? " hi" : "") + '" style="--k:' + i + '"><em>' + (n || "") + '</em><i style="--h:' + Math.max(n ? 6 : 2, (n / maxD) * 100) + '%"></i><span>' + DAYS[i].slice(0, 2) + '</span></div>';
    }).join("");
    S.push({ bg: 2, fx: "wipe", deco: deco([["avocado", 74, 7, 66, 16, "bob"], ["taco", 4, 6, 70, -16, "float", 0.6]]),
      html:
      '<p class="k">your taco bell day</p>' +
      '<h2 class="t">' + DAYS[s.favDay] + 's hit <b>different</b></h2>' +
      '<p class="p">' + plural(s.days[s.favDay], "order") + ' landed on a ' + DAYS[s.favDay] + '.</p>' +
      '<div class="tbw-chart">' + dcols + '</div>' });

    var bo = s.biggest;
    var rows = bo.items.map(function (x) { return '<div class="row"><span>' + esc(x) + '</span></div>'; }).join("") +
      (bo.drink ? '<div class="row"><span>' + esc(bo.drink) + '</span></div>' : "");
    S.push({ bg: 3, fx: "zoom", deco: deco(rain(["taco", "taco", "burrito", "taco", "chili", "taco", "nacho"], 22, 44)),
      html:
      '<p class="k">biggest order</p>' +
      '<h2 class="t">' + shortDate(bo.d) + ' went <b>big</b></h2>' +
      '<div class="tbw-receipt"><div class="head">TACO BELL · ' + shortDate(bo.d).toUpperCase() + '</div>' + rows +
        (bo.savings ? '<div class="row"><span>savings</span><span>-' + money(bo.savings) + '</span></div>' : "") +
        '<div class="row tot"><span>TOTAL</span><span>' + money(bo.total) + '</span></div></div>' });

    if (s.gapMin && s.gapMax) {
      S.push({ bg: 4, fx: "circle", deco: deco([["clock", 66, 6, 110, 10, "tick"], ["sparkle", 10, 84, 22, 0, "twinkle"], ["sparkle", 84, 86, 16, 0, "twinkle", 0.9]]),
        html:
        '<p class="k">timing</p>' +
        '<h2 class="t">' + (s.gapMin.days <= 1 ? "Back-to-back" : "Quick return") + '</h2>' +
        '<p class="p">Your fastest comeback was <b>' + plural(s.gapMin.days, "day") + '</b>: ' + shortDate(s.gapMin.from.d) + ' then ' + shortDate(s.gapMin.to.d) + '.</p>' +
        '<p class="p">Your longest break was <b>' + plural(s.gapMax.days, "day") + '</b>, from ' + shortDate(s.gapMax.from.d) + ' to ' + shortDate(s.gapMax.to.d) + '. We missed you.</p>' });
    }

    S.push({ bg: 1, fx: "wipe", confetti: true, deco: '<div class="orbit">' + deco([
        ["taco", 0, 0, 64, 0, "spin"], ["burrito", 0, 0, 64, 0, "spin"], ["cup", 0, 0, 56, 0, "spin"],
        ["chili", 0, 0, 52, 0, "spin"], ["cheese", 0, 0, 56, 0, "spin"], ["nacho", 0, 0, 50, 0, "spin"]]) + "</div>",
      html:
      '<p class="k">variety</p>' +
      '<p class="p">You tried</p>' +
      '<div class="big" data-to="' + s.distinct + '">0</div>' +
      '<p class="p">different menu items, and <b>' + s.oneOffs + '</b> of them only once.</p>' });

    S.push({ bg: 2, fx: "zoom", confetti: true, deco: deco([
        ["nacho", 70, 8, 80, 14, "spinslow"], ["avocado", 8, 12, 50, -10, "bob", 0.5], ["coin", 76, 78, 60, 0, "flip"],
        ["coin", 10, 80, 44, 0, "flip", 0.7], ["sparkle", 44, 16, 20, 0, "twinkle"], ["sparkle", 54, 88, 16, 0, "twinkle", 1]]),
      html:
      '<p class="k">rewards</p>' +
      '<p class="p">You racked up</p>' +
      '<div class="big" data-to="' + s.points + '">0</div>' +
      '<p class="p">rewards points.</p>' });

    S.push({ bg: 0, fx: "circle", last: true, confetti: true, deco: deco([
        ["pixel", 56, 4, 150, 6, "bob"], ["sparkle", 14, 8, 24, 0, "twinkle"], ["sparkle", 88, 52, 18, 0, "twinkle", 0.8], ["sparkle", 40, 92, 16, 0, "twinkle", 1.5]]),
      html:
      '<p class="k">' + s.year + ' wrapped</p>' +
      '<h2 class="t">' + esc(s.persona.name) + '</h2>' +
      '<p class="p">' + esc(s.persona.line) + '</p>' +
      '<div class="tbw-grid">' +
        '<div><small>orders</small><strong>' + s.count + '</strong></div>' +
        '<div><small>spent</small><strong>' + money(s.spent) + '</strong></div>' +
        '<div class="wide"><small>top item</small><strong>' + esc(s.top.name) + '</strong></div>' +
        (s.drinks.length ? '<div class="wide"><small>top drink</small><strong>' + esc(s.drinks[0].name) + '</strong></div>' : "") +
        '<div><small>peak month</small><strong>' + MONTHS[s.busiest] + '</strong></div>' +
        '<div><small>saved</small><strong>' + money(s.saved) + '</strong></div>' +
      '</div>' +
      '<div class="tbw-actions"><button type="button" class="tbw-btn" data-act="replay">Replay</button><button type="button" class="tbw-btn ghost" data-act="close">Close</button></div>' });

    return S;
  }

  /* ========================================================= floating icon */
  var year = DATA.year;
  var floater = document.createElement("button");
  floater.type = "button";
  floater.className = "tb-float";
  floater.setAttribute("aria-label", "Open my " + year + " Taco Bell Wrapped");
  floater.innerHTML = '<img src="' + ICON + '" alt=""><span class="tb-tip">' + year + " Wrapped</span>";
  main.appendChild(floater);

  var zone = null, raf = 0, t0 = performance.now(), rot = 0, docked = false, followY = null;

  function measure() {
    var m = main.getBoundingClientRect();
    var c = card.getBoundingClientRect();
    var size = 100, pad = 28;
    var left = c.right - m.left + pad, right = m.width - pad;
    docked = right - left < size + 40;
    floater.classList.toggle("dock", docked);
    zone = {
      left: left, top: c.top - m.top,
      w: Math.max(0, right - left - size),
      h: Math.max(0, c.height - size),
      mainTop: m.top + window.scrollY,   // where .main starts in the page
      maxY: m.height - size - 60         // stop before the bottom of the page
    };
  }

  function frame(now) {
    var t = (now - t0) / 1000;
    // gentle bob in place: a little up/down, a slight sway and tilt, no wandering
    var bob = Math.sin(t * 1.4) * 5 + Math.sin(t * 0.7 + 1) * 2;
    var sway = Math.sin(t * 0.6) * 3;
    rot = Math.sin(t * 1.1 + 0.5) * 4;
    if (docked) {
      floater.style.transform = "translate3d(" + sway.toFixed(2) + "px," + bob.toFixed(2) + "px,0) rotate(" + rot.toFixed(2) + "deg)";
    } else {
      var x = zone.left + zone.w * 0.5 + sway;
      // rests a fixed distance below the card's top edge (so it doesn't drift while the card types out);
      // once the page scrolls past that spot it follows the viewport down, gliding to catch up like it's floating
      var anchor = zone.top + 70;
      var target = Math.min(zone.maxY, Math.max(anchor, window.scrollY - zone.mainTop + 90));
      followY = followY === null || reduce ? target : followY + (target - followY) * 0.06;
      var y = followY + bob;
      floater.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + rot.toFixed(2) + "deg)";
    }
    raf = requestAnimationFrame(frame);
  }

  function startFloat() {
    measure();
    if (reduce) { frame(t0); cancelAnimationFrame(raf); return; }
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }
  function stopFloat() { cancelAnimationFrame(raf); raf = 0; }

  window.addEventListener("resize", measure);
  // the card grows as the terminal is used, so re-measure now and then
  setInterval(function () { if (raf) measure(); }, 1000);
  startFloat();

  /* ============================================================= confetti */
  var COLORS = ["#ffe45c", "#ff3d8b", "#19d3c5", "#b16cff", "#ffffff", "#ff8a1f"];
  var confetti = { canvas: null, ctx: null, parts: [], raf: 0 };

  function burst(x, y, n) {
    if (reduce || !confetti.ctx) return;
    for (var k = 0; k < n; k++) {
      var a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 9;
      confetti.parts.push({
        x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6,
        r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
        w: 6 + Math.random() * 6, h: 4 + Math.random() * 4,
        c: COLORS[k % COLORS.length], life: 1
      });
    }
    if (!confetti.raf) confetti.raf = requestAnimationFrame(tickConfetti);
  }
  function tickConfetti() {
    var cv = confetti.canvas, ctx = confetti.ctx;
    if (!cv || !cv.isConnected) { confetti.parts = []; confetti.raf = 0; return; }
    ctx.clearRect(0, 0, cv.width, cv.height);
    var dpr = cv.width / cv.clientWidth || 1;
    confetti.parts = confetti.parts.filter(function (p) {
      p.vy += 0.32; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= 0.006;
      if (p.life <= 0 || p.y > cv.clientHeight + 20) return false;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.translate(p.x * dpr, p.y * dpr);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w * dpr / 2, -p.h * dpr / 2, p.w * dpr, p.h * dpr * Math.abs(Math.cos(p.r * 2)));
      ctx.restore();
      return true;
    });
    confetti.raf = confetti.parts.length ? requestAnimationFrame(tickConfetti) : 0;
  }

  /* =============================================================== overlay */
  var overlay = null, stage = null, cardEl = null, slidesEl = null, barsEl = null, current = null;
  var slides = [], idx = 0, isOpen = false, pressAt = 0, origin = null;

  function buildOverlay() {
    overlay = document.createElement("div");
    overlay.className = "tbw";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Taco Bell Wrapped " + year);
    overlay.innerHTML =
      '<div class="tbw-dim"></div><div class="tbw-burst"></div><img class="tbw-fly" src="' + ICON + '" alt="">' +
      '<div class="tbw-stage" hidden><div class="tbw-card">' +
        '<div class="tbw-slides" aria-live="polite"></div>' +
        '<canvas class="tbw-confetti" aria-hidden="true"></canvas>' +
        '<div class="tbw-bars"></div>' +
        '<button type="button" class="tbw-close" aria-label="Close wrapped">&times;</button>' +
        '<div class="tbw-hint">tap to continue</div>' +
      '</div></div>';
    document.body.appendChild(overlay);
    stage = overlay.querySelector(".tbw-stage");
    cardEl = overlay.querySelector(".tbw-card");
    slidesEl = overlay.querySelector(".tbw-slides");
    barsEl = overlay.querySelector(".tbw-bars");
    confetti.canvas = overlay.querySelector(".tbw-confetti");
    confetti.ctx = confetti.canvas.getContext && confetti.canvas.getContext("2d");

    overlay.querySelector(".tbw-close").addEventListener("click", function (e) { e.stopPropagation(); close(); });
    slidesEl.addEventListener("click", function (e) {
      var act = e.target.closest && e.target.closest("[data-act]");
      if (act) { e.stopPropagation(); if (act.dataset.act === "replay") show(0, 1); else close(); }
    });
    cardEl.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button")) return;
      pressAt = Date.now();
      cardEl.classList.add("paused");
    });
    cardEl.addEventListener("pointerup", function (e) {
      if (!pressAt) return;
      var held = Date.now() - pressAt;
      pressAt = 0;
      cardEl.classList.remove("paused");
      if (held > 300 || e.target.closest("button")) return; // a long press only pauses
      var r = cardEl.getBoundingClientRect();
      origin = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (e.clientX - r.left < r.width * 0.3) show(idx - 1, -1); else show(idx + 1, 1);
    });
    cardEl.addEventListener("pointerleave", function () { pressAt = 0; cardEl.classList.remove("paused"); });
    barsEl.addEventListener("animationend", function () { if (!slides[idx].last) { origin = null; show(idx + 1, 1); } });
  }

  function sizeCanvas() {
    var cv = confetti.canvas, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr;
  }

  /* wrap each word of a headline so it can rise into place one by one */
  function splitWords(el) {
    var n = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement("span"); w.className = "w";
            var inner = document.createElement("span"); inner.textContent = part; inner.style.setProperty("--w", n++);
            w.appendChild(inner); frag.appendChild(w);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1 && c.tagName !== "BR") walk(c);
      });
    })(el);
  }

  function countUp(el, onDone) {
    var to = parseFloat(el.dataset.to), isMoney = el.hasAttribute("data-money");
    var fmt = function (v) { return isMoney ? money(v) : Math.round(v).toLocaleString(); };
    if (reduce) { el.textContent = fmt(to); return; }
    var start = performance.now(), dur = 1400, delay = 450, mine = current;
    (function step(now) {
      if (!isOpen || current !== mine) return;
      var p = Math.min(1, Math.max(0, (now - start - delay) / dur));
      el.textContent = fmt(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
      else {
        // little "thump" when the number lands
        if (el.animate) el.animate([
          { transform: "scale(1)", textShadow: "5px 5px 0 #2a0b44, 0 0 0 rgba(255,228,92,0)" },
          { transform: "scale(1.1)", textShadow: "5px 5px 0 #2a0b44, 0 0 34px rgba(255,228,92,.85)" },
          { transform: "scale(1)", textShadow: "5px 5px 0 #2a0b44, 0 0 0 rgba(255,228,92,0)" }
        ], { duration: 500, easing: "ease-out" });
        if (onDone) onDone();
      }
    })(start);
  }

  function makeSlide(sl) {
    var el = document.createElement("div");
    el.className = "tbw-slide bg" + sl.bg;
    el.innerHTML = '<div class="tbw-blobs"><i></i><i></i><i></i></div><div class="tbw-deco">' + (sl.deco || "") + '</div><div class="tbw-content">' + sl.html + "</div>";
    var content = el.querySelector(".tbw-content");
    Array.prototype.forEach.call(content.children, function (c, k) {
      if (c.classList.contains("t")) splitWords(c);
      else c.classList.add("tbw-in");
      c.style.setProperty("--d", k);
    });
    return el;
  }

  function transitionIn(next, prev, dir, fx) {
    if (!prev || reduce || !next.animate) { if (prev) prev.remove(); return; }
    var w = cardEl.clientWidth, h = cardEl.clientHeight;
    var o = origin || { x: w / 2, y: h / 2 };
    var frames;
    if (dir < 0) frames = [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }];
    else if (fx === "circle") frames = [{ clipPath: "circle(0px at " + o.x + "px " + o.y + "px)" }, { clipPath: "circle(" + Math.hypot(w, h) * 1.05 + "px at " + o.x + "px " + o.y + "px)" }];
    else if (fx === "wipe") frames = [{ clipPath: "polygon(0 100%, 100% 100%, 100% 100%, 0 100%)" }, { clipPath: "polygon(0 -40%, 100% 0, 100% 100%, 0 100%)" }];
    else frames = [{ transform: "scale(1.25)", opacity: 0, filter: "blur(8px)" }, { transform: "none", opacity: 1, filter: "blur(0)" }];
    var a = next.animate(frames, { duration: 720, easing: "cubic-bezier(.7,0,.2,1)" });
    prev.classList.add("leaving");
    prev.animate([{ transform: "none", filter: "brightness(1)" }, { transform: "scale(.9) translateY(" + (dir < 0 ? 0 : -3) + "%)", filter: "brightness(.55)" }],
      { duration: 720, easing: "cubic-bezier(.7,0,.2,1)", fill: "forwards" });
    a.onfinish = a.oncancel = function () { prev.remove(); };
  }

  function show(i, dir) {
    if (i < 0) i = 0;
    if (i >= slides.length) { close(); return; }
    var same = i === idx && current;
    idx = i;
    var sl = slides[i];
    barsEl.innerHTML = slides.map(function (x, k) {
      return '<span class="' + (k < i ? "done" : k === i ? "active" : "") + '"' + (k === i && x.last ? ' style="--dur:0s"' : "") + '><i></i></span>';
    }).join("");
    barsEl.style.setProperty("--dur", SLIDE_MS + "ms");
    if (same && dir < 0) return; // already on the first slide

    // drop any slide still mid-exit so rapid taps don't stack layers
    Array.prototype.forEach.call(slidesEl.querySelectorAll(".leaving"), function (n) { n.remove(); });
    var prev = current;
    var next = makeSlide(sl);
    slidesEl.appendChild(next);
    current = next;
    transitionIn(next, prev, dir || 1, sl.fx);

    var nums = next.querySelectorAll("[data-to]");
    Array.prototype.forEach.call(nums, function (el) {
      countUp(el, sl.confetti ? function () {
        var r = el.getBoundingClientRect(), c = cardEl.getBoundingClientRect();
        burst(r.left - c.left + r.width / 2, r.top - c.top + r.height / 2, 90);
      } : null);
    });
    if (sl.confetti && !nums.length) {
      setTimeout(function () { if (current === next) burst(cardEl.clientWidth / 2, cardEl.clientHeight * 0.35, 120); }, 650);
    }
    overlay.querySelector(".tbw-hint").hidden = !!sl.last;
  }

  function onKey(e) {
    if (e.key === "Escape") { e.stopPropagation(); close(); }
    else if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); origin = null; show(idx + 1, 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); origin = null; show(idx - 1, -1); }
  }

  function revealStage() {
    stage.hidden = false;
    sizeCanvas();
    if (stage.animate && !reduce) stage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease-out" });
    idx = 0; current = null;
    show(0, 1);
    overlay.querySelector(".tbw-close").focus({ preventScroll: true });
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    if (window.dpTrack) window.dpTrack("wrapped-open", "Taco Bell Wrapped opened");
    var r = floater.querySelector("img").getBoundingClientRect();
    var startRot = rot;
    stopFloat();
    floater.classList.add("gone");
    slides = buildSlides(computeStats());
    buildOverlay();
    document.documentElement.classList.add("tbw-lock");
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", sizeCanvas);

    var fly = overlay.querySelector(".tbw-fly");
    var burstEl = overlay.querySelector(".tbw-burst");
    var dim = overlay.querySelector(".tbw-dim");
    if (reduce || !fly.animate) { fly.remove(); revealStage(); return; }

    var vw = window.innerWidth, vh = window.innerHeight;
    fly.style.left = r.left + "px"; fly.style.top = r.top + "px";
    fly.style.width = r.width + "px"; fly.style.height = r.height + "px";
    var dx = vw / 2 - (r.left + r.width / 2), dy = vh / 2 - (r.top + r.height / 2);
    var lift = (Math.min(vw, vh) * 0.3) / r.width;          // size once it reaches the centre
    var cover = (Math.hypot(vw, vh) / r.width) * 1.5;        // big enough to fill the screen
    var at = function (s, deg) { return "translate(" + dx + "px," + dy + "px) rotate(" + deg + "deg) scale(" + s + ")"; };

    dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, fill: "forwards" });
    // 1. drift to the centre, still rocking a little like it's on water
    var move = fly.animate([
      { transform: "translate(0,0) rotate(" + startRot + "deg) scale(1)" },
      { transform: "translate(" + dx * 0.55 + "px," + (dy * 0.55 - 30) + "px) rotate(-10deg) scale(" + (1 + (lift - 1) * 0.5) + ")", offset: 0.5 },
      { transform: at(lift * 1.06, 6), offset: 0.82 },
      { transform: at(lift, 0) }
    ], { duration: 1100, easing: "cubic-bezier(.45,0,.25,1)", fill: "forwards" });

    move.onfinish = function () {
      // 2. expand until it swallows the screen
      var bs = r.width * lift;
      burstEl.style.width = bs + "px"; burstEl.style.height = bs + "px";
      burstEl.animate([
        { transform: "translate(-50%,-50%) scale(0.6)" },
        { transform: "translate(-50%,-50%) scale(" + (Math.hypot(vw, vh) / bs) * 1.05 + ")" }
      ], { duration: 750, delay: 120, easing: "cubic-bezier(.7,0,.3,1)", fill: "forwards" });
      var grow = fly.animate([
        { transform: at(lift, 0), opacity: 1 },
        { transform: at(lift * 0.9, 0), opacity: 1, offset: 0.15 },
        { transform: at(cover, 0), opacity: 1, offset: 0.85 },
        { transform: at(cover * 1.1, 0), opacity: 0 }
      ], { duration: 950, easing: "cubic-bezier(.6,0,.35,1)", fill: "forwards" });
      grow.onfinish = function () { fly.remove(); revealStage(); };
    };
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    document.removeEventListener("keydown", onKey, true);
    window.removeEventListener("resize", sizeCanvas);
    var done = function () {
      if (overlay) overlay.remove();
      overlay = null; current = null;
      document.documentElement.classList.remove("tbw-lock");
      floater.classList.remove("gone");
      startFloat();
      floater.focus({ preventScroll: true });
    };
    if (overlay.animate && !reduce) overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, easing: "ease-in" }).onfinish = done;
    else done();
  }

  floater.addEventListener("click", open);
})();
