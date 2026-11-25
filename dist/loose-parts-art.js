/* Loose Parts: a read-only visual layer over Orbit's original simulation.
   No collision, input, random-number, progression or timing state is written here.
   Shapes are resolution-independent; the background and bead sprites are cached. */
(function () {
  'use strict';
  window.LoosePartsArt = function (game) {
    var TAU = Math.PI * 2, floor = null, floorW = 0, floorH = 0, beads = {};
    var C = { ink: '#273b43', blue: '#235ae2', yellow: '#f3c745', purple: '#9437ba', coral: '#c45436', green: '#267b59' };
    function circle(g, x, y, r, fill) {
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill();
    }
    function rounded(g, x, y, w, h, r, fill, stroke) {
      g.beginPath();
      if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
      g.fillStyle = fill; g.fill();
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); }
    }
    function shadow(g, r, y) {
      var gr = g.createRadialGradient(2, y || r * .38, r * .1, 2, y || r * .38, r * 1.3);
      gr.addColorStop(0, 'rgba(35,48,45,.27)'); gr.addColorStop(1, 'rgba(35,48,45,0)');
      g.save(); g.scale(1, .72); circle(g, 2, (y || r * .38) / .72, r * 1.3, gr); g.restore();
    }
    function metal(g, x, y, r, col) {
      var gr = g.createLinearGradient(x - r, y - r, x + r * .7, y + r);
      gr.addColorStop(0, '#fffdf3'); gr.addColorStop(.23, '#f2f5ef');
      gr.addColorStop(.42, col || '#abbebd'); gr.addColorStop(.62, col ? col : '#62787a');
      gr.addColorStop(.80, col ? '#cfadcd' : '#c4d4cf'); gr.addColorStop(1, '#526a70');
      circle(g, x, y + r * .18, r * 1.06, 'rgba(34,51,46,.18)');
      circle(g, x, y, r, gr);
      g.strokeStyle = col || '#60797e'; g.lineWidth = Math.max(.6, r * .07); g.stroke();
      circle(g, x - r * .31, y - r * .39, r * .24, 'rgba(255,255,255,.94)');
    }
    function face(g, r, dx, dy, angry) {
      rounded(g, -r * .64, -r * .40, r * 1.28, r * .72, r * .23, '#263d49');
      [-1, 1].forEach(function (side) {
        var ex = side * r * .29;
        circle(g, ex, -r * .06, r * .14, '#fffdf0');
        circle(g, ex + dx * r * .055, -r * .06 + dy * r * .055, r * .063, '#21333b');
        if (angry) {
          g.strokeStyle = '#e9a77e'; g.lineWidth = r * .09;
          g.beginPath(); g.moveTo(ex - r * .14, -r * .27 - side * r * .05);
          g.lineTo(ex + r * .14, -r * .27 + side * r * .05); g.stroke();
        }
      });
    }
    function puck(g, r, amount, tier, aim, low, moving) {
      shadow(g, r, r * .57);
      /* The visible reserve lives INSIDE the fixed-size body: collecting never
         makes the player's collision shape or apparent silhouette larger. */
      g.save(); g.rotate(aim);
      rounded(g, r * .67, -r * .25, r * .53, r * .5, r * .13, '#1c4dad', '#214477');
      rounded(g, r * .97, -r * .16, r * .21, r * .32, r * .07, '#f2f4e7');
      g.restore();
      circle(g, 0, r * .13, r, '#b58925');
      var gr = g.createRadialGradient(-r * .35, -r * .45, 1, 0, 0, r * 1.3);
      gr.addColorStop(0, '#ffed9a'); gr.addColorStop(.45, '#f7d14d'); gr.addColorStop(1, low ? '#df8c38' : '#deaa27');
      circle(g, 0, 0, r, gr); g.strokeStyle = '#a77723'; g.lineWidth = r * .045; g.stroke();
      g.strokeStyle = 'rgba(255,255,235,.8)'; g.lineWidth = r * .07;
      g.beginPath(); g.arc(0, 0, r * .88, Math.PI * 1.04, Math.PI * 1.85); g.stroke();
      var count = Math.min(8, Math.ceil(amount / 10));
      for (var i = 0; i < 8; i++) {
        var a = .38 + i * (Math.PI - .76) / 7;
        var x = Math.cos(a) * r * .74, y = Math.sin(a) * r * .74;
        if (i < count) metal(g, x, y, r * .105);
        else circle(g, x, y, r * .09, '#bc972e');
      }
      var visor = g.createLinearGradient(0, -r * .42, 0, r * .28);
      visor.addColorStop(0, '#4984fa'); visor.addColorStop(.3, '#235ae2'); visor.addColorStop(1, '#1747bd');
      rounded(g, -r * .69, -r * .42, r * 1.38, r * .75, r * .27, visor, '#204baf');
      [-1, 1].forEach(function (side) {
        var ex = side * r * .29 + Math.cos(aim) * r * .045, ey = -r * .04 + Math.sin(aim) * r * .035;
        circle(g, ex, ey, r * .12, '#202c3b'); circle(g, ex - r * .035, ey - r * .045, r * .032, '#9ab8e8');
      });
      g.strokeStyle = '#896f2c'; g.lineWidth = r * .055; g.lineCap = 'round';
      g.beginPath(); g.arc(0, r * .28, r * .12, .15, Math.PI - .15); g.stroke();
      for (var n = 0; n < tier; n++) circle(g, (n - (tier - 1) / 2) * r * .18, -r * .68, r * .05, '#235ae2');
    }
    function makeFloor() {
      floorW = game.W; floorH = game.H;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      floor = document.createElement('canvas'); floor.width = Math.ceil(floorW * dpr); floor.height = Math.ceil(floorH * dpr);
      var g = floor.getContext('2d'); g.scale(dpr, dpr);
      var gr = g.createLinearGradient(0, 0, floorW, floorH);
      gr.addColorStop(0, '#f1e8d5'); gr.addColorStop(1, '#ddccb1'); g.fillStyle = gr; g.fillRect(0, 0, floorW, floorH);
      /* Slim timber border; all edges remain open and wrap exactly as before. */
      g.strokeStyle = 'rgba(131,103,64,.09)'; g.lineWidth = 1;
      for (var j = 3; j < floorW; j += 6) { g.beginPath(); g.moveTo(j, 0); g.lineTo(j + 4, floorH); g.stroke(); }
      g.shadowColor = 'rgba(40,58,51,.20)'; g.shadowBlur = 12; g.shadowOffsetY = 4;
      rounded(g, 7, 7, floorW - 14, floorH - 14, 21, '#bdcec2');
      g.shadowBlur = 0; g.shadowOffsetY = 0;
      gr = g.createLinearGradient(0, 0, floorW, floorH);
      gr.addColorStop(0, '#dce8d7'); gr.addColorStop(.5, '#d2dfcd'); gr.addColorStop(1, '#c6d7c5');
      rounded(g, 10, 10, floorW - 20, floorH - 20, 19, gr);
      g.lineWidth = .7; g.strokeStyle = 'rgba(67,105,90,.055)'; g.beginPath();
      for (var x = 30; x < floorW - 15; x += 36) { g.moveTo(x, 16); g.lineTo(x, floorH - 16); }
      for (var y = 30; y < floorH - 15; y += 36) { g.moveTo(16, y); g.lineTo(floorW - 16, y); }
      g.stroke();
      for (y = 30; y < floorH - 15; y += 36) for (x = 30; x < floorW - 15; x += 36) circle(g, x, y, .8, 'rgba(67,105,90,.13)');
      g.lineWidth = 1; g.strokeStyle = 'rgba(61,91,77,.14)';
      g.beginPath(); g.roundRect ? g.roundRect(18, 18, floorW - 36, floorH - 36, 14) : g.rect(18, 18, floorW - 36, floorH - 36); g.stroke();
      g.fillStyle = 'rgba(51,83,70,.20)'; g.font = '700 11px system-ui,sans-serif';
      g.textAlign = 'center'; g.fillText('LOOSE PARTS  /  WORKBENCH 01', floorW / 2, floorH - 25);
      /* Paired ticks explain the opposite-edge return without looking like walls. */
      g.strokeStyle = 'rgba(35,90,180,.34)'; g.lineWidth = 2;
      for (var edge = 0; edge < 4; edge++) {
        g.save();
        if (edge < 2) { g.translate(floorW / 2, edge ? floorH - 12 : 12); if (edge) g.rotate(Math.PI); }
        else { g.translate(edge === 2 ? 12 : floorW - 12, floorH / 2); g.rotate(edge === 2 ? -Math.PI / 2 : Math.PI / 2); }
        for (var q = -1; q <= 1; q += 2) { g.beginPath(); g.moveTo(q * 22 - 4, 2); g.lineTo(q * 22, 6); g.lineTo(q * 22 + 4, 2); g.stroke(); }
        g.restore();
      }
    }
    function drawBackdrop() {
      if (!floor || floorW !== game.W || floorH !== game.H) makeFloor();
      game.ctx.drawImage(floor, 0, 0, game.W, game.H);
    }
    function toy(g, e, dx, dy) {
      var r = e.r, type = e.type, rot = game.reduce ? 0 : Math.sin(game.clock * 8 + e.id) * .055;
      shadow(g, r * 1.25);
      if (type === 'tank') {
        rounded(g, -r, -r * .85 + 4, r * 2, r * 1.7, r * .23, '#824c32');
        var gr = g.createLinearGradient(-r, -r, r, r);
        gr.addColorStop(0, '#e6ab7e'); gr.addColorStop(1, '#bc744e');
        rounded(g, -r, -r * .85, r * 2, r * 1.7, r * .23, gr, '#9d5f3e');
        g.strokeStyle = '#ffe2b3'; g.lineWidth = 1; g.beginPath(); g.moveTo(-r * .7, -r * .65); g.lineTo(r * .6, -r * .65); g.stroke();
        for (var q = -1; q <= 1; q += 2) metal(g, q * r * .74, r * .54, r * .12);
        face(g, r * .9, dx, dy, true);
      } else if (type === 'dasher') {
        g.rotate(e.rot || 0);
        /* The spring compresses while the original charge warning is active. */
        var compression = e.lock && !e.dash ? .6 : 1, length = r * 1.1 * compression;
        g.strokeStyle = '#5e7478'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-r * .35, 0);
        for (var n = 0; n < 7; n++) g.lineTo(-r * .35 - length * n / 6, (n % 2 ? 1 : -1) * r * .42);
        g.stroke();
        rounded(g, -r * .37 - length, -r * .65, r * .27, r * 1.3, r * .1, '#ad542f');
        rounded(g, -r * .35, -r * .72, r * 1.35, r * 1.44, r * .4, '#e89554', '#96502c');
        circle(g, r * .47, -r * .25, r * .13, '#382f2a'); circle(g, r * .47, r * .25, r * .13, '#382f2a');
        rounded(g, r * .86, -r * .55, r * .22, r * 1.1, r * .08, '#f2d9a5');
      } else if (type === 'weaver') {
        g.rotate((e.rot || 0) + rot);
        for (var a = -1; a <= 1; a += 2) {
          circle(g, 0, a * r * .77 + 2, r * .66, '#8e3e27');
          circle(g, 0, a * r * .77, r * .66, '#d17955');
          circle(g, 0, a * r * .77, r * .33, '#f6c4a2');
        }
        rounded(g, -r * .56, -r * .7, r * 1.12, r * 1.4, r * .3, '#e9ab7c', '#a06240');
        face(g, r * .8, dx, dy, false);
      } else if (type === 'splitter') {
        g.rotate(rot);
        rounded(g, -r, -r * .8 + 3, r * 2, r * 1.6, r * .32, '#9a492e');
        rounded(g, -r, -r * .8, r * .95, r * 1.6, r * .24, '#ec8e68', '#a85939');
        rounded(g, r * .05, -r * .8, r * .95, r * 1.6, r * .24, '#d97650', '#a85939');
        g.strokeStyle = '#f4d8b5'; g.lineWidth = 2; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(0, -r * .7); g.lineTo(0, r * .7); g.stroke(); g.setLineDash([]);
        circle(g, -r * .42, -r * .13, r * .13, '#343a34'); circle(g, r * .42, -r * .13, r * .13, '#343a34');
      } else if (type === 'swarm') {
        g.rotate(e.rot || 0); g.beginPath();
        for (var h = 0; h < 6; h++) { var angle = h * TAU / 6; if (!h) g.moveTo(Math.cos(angle) * r, Math.sin(angle) * r); else g.lineTo(Math.cos(angle) * r, Math.sin(angle) * r); }
        g.closePath(); g.fillStyle = '#c97851'; g.fill(); g.strokeStyle = '#904e36'; g.lineWidth = 1; g.stroke();
        circle(g, 0, 0, r * .47, '#f0c7a1'); circle(g, 0, 0, r * .25, '#7d5943');
      } else {
        /* Red rubber rollers: an immediate material/silhouette contrast to Pip. */
        g.rotate(rot);
        rounded(g, -r * .94, -r * .84 + 3, r * 1.88, r * 1.68, r * .68, '#a44830');
        var roller = g.createLinearGradient(-r, -r, r, r);
        roller.addColorStop(0, '#f8b792'); roller.addColorStop(.55, '#e18563'); roller.addColorStop(1, '#c25e41');
        rounded(g, -r * .94, -r * .84, r * 1.88, r * 1.68, r * .68, roller, '#a65a3e');
        rounded(g, -r * 1.08, -r * .6, r * .28, r * 1.2, r * .13, '#634f42');
        rounded(g, r * .8, -r * .6, r * .28, r * 1.2, r * .13, '#634f42');
        face(g, r * .9, dx, dy, false);
      }
    }
    function drawEnemy(e) {
      var g = game.ctx;
      if (e.warp > 0) {
        var progress = 1 - e.warp / e.warp0;
        g.save(); g.globalAlpha = .3 + .6 * progress;
        g.strokeStyle = C.coral; g.lineWidth = 2; g.setLineDash([4, 4]);
        g.beginPath(); g.arc(e.x, e.y, e.r + e.warp * 34, 0, TAU); g.stroke(); g.setLineDash([]);
        g.font = '700 15px system-ui'; g.textAlign = 'center'; g.fillStyle = C.coral; g.fillText('!', e.x, e.y + 5); g.restore();
        if (e.type === 'dasher') game.warnMark(e.x, e.y, [Math.PI / 2, Math.PI, -Math.PI / 2, 0][e.edge]);
        return;
      }
      var dx = game.td(e.x, game.P.x, game.W), dy = game.td(e.y, game.P.y, game.H), len = Math.hypot(dx, dy) || 1;
      dx /= len; dy /= len;
      if (e.type === 'dasher' && e.lock && !e.dash) {
        /* Keep the same authoritative warning length and wrapped paths. */
        var prog = Math.min(1, (e.st - game.LOCK_AT) / game.LOCK_T);
        game.wrapped(e.x, e.y, game.DASH_LEN + 20, function (x, y) {
          g.strokeStyle = 'rgba(142,77,6,' + (game.reduce ? .95 : .75 + .2 * prog) + ')'; g.lineWidth = 2; g.setLineDash([9, 7]);
          g.beginPath(); g.moveTo(x + e.lx * 18, y + e.ly * 18); g.lineTo(x + e.lx * game.DASH_LEN, y + e.ly * game.DASH_LEN); g.stroke(); g.setLineDash([]);
        });
        var ex = e.x + e.lx * game.DASH_LEN, ey = e.y + e.ly * game.DASH_LEN, k;
        if (ex > game.W) { k = (game.W - e.x) / (e.lx * game.DASH_LEN); game.warnMark(14, game.mod(e.y + e.ly * game.DASH_LEN * k, game.H), 0); }
        else if (ex < 0) { k = -e.x / (e.lx * game.DASH_LEN); game.warnMark(game.W - 14, game.mod(e.y + e.ly * game.DASH_LEN * k, game.H), Math.PI); }
        if (ey > game.H) { k = (game.H - e.y) / (e.ly * game.DASH_LEN); game.warnMark(game.mod(e.x + e.lx * game.DASH_LEN * k, game.W), 14, Math.PI / 2); }
        else if (ey < 0) { k = -e.y / (e.ly * game.DASH_LEN); game.warnMark(game.mod(e.x + e.lx * game.DASH_LEN * k, game.W), game.H - 14, -Math.PI / 2); }
      }
      var age = e.age === undefined ? 1 : e.age;
      var scale = Math.max(game.VS, (e.type === 'swarm' ? 8 : e.type === 'tank' ? 16 : 12) / (e.r * game.view.scale));
      var appear = game.reduce || age >= .25 ? 1 : game.pop(age / .25);
      game.wrapped(e.x, e.y, e.r * scale * 2, function (x, y) {
        g.save(); g.translate(x, y); g.scale(scale * appear, scale * appear);
        toy(g, e, dx, dy);
        if (e.hp < e.max) {
          rounded(g, -e.r * .65, e.r * 1.24, e.r * 1.3, 2.5, 1.2, '#a5b19f');
          rounded(g, -e.r * .65, e.r * 1.24, e.r * 1.3 * Math.max(0, e.hp / e.max), 2.5, 1.2, C.coral);
        }
        if (e.flash > 0 && !game.reduce) { g.globalAlpha = .45 * e.flash / .12; circle(g, 0, 0, e.r, '#fffbea'); }
        g.restore();
      });
    }
    function beadSprite(lv, tier, cssScale) {
      var live = lv > 1, key = lv + ':' + tier + ':' + cssScale.toFixed(2);
      if (beads[key]) return beads[key];
      var radius = Math.max(live ? 3.4 + (lv - 2) * .8 : [2.8, 3.1, 3.2, 4.8][tier || 0], (live ? 3.1 : 2.3) / cssScale);
      var pad = 3, tail = live ? 16 + lv * 3 : 11, w = radius * 2 + tail + pad * 2, h = radius * 2 + pad * 2, ox = tail + radius + pad, oy = radius + pad;
      var c = document.createElement('canvas'); c.width = Math.ceil(w * 2); c.height = Math.ceil(h * 2);
      var g = c.getContext('2d'); g.scale(2, 2);
      var col = live ? C.purple : tier === 3 ? '#bc810c' : C.blue;
      var gr = g.createLinearGradient(ox - tail - radius, 0, ox, 0);
      gr.addColorStop(0, 'rgba(35,59,66,0)'); gr.addColorStop(1, live ? 'rgba(148,55,186,.35)' : 'rgba(35,90,226,.22)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(ox - tail - radius, oy); g.lineTo(ox, oy - radius * .66); g.lineTo(ox, oy + radius * .66); g.fill();
      metal(g, ox, oy, radius, live ? col : null);
      g.strokeStyle = col; g.lineWidth = live ? 1.6 : 1.1; g.beginPath(); g.arc(ox, oy, radius + .5, 0, TAU); g.stroke();
      if (live && lv >= 3) { g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.arc(ox, oy, radius + 2.3, -.8, .8); g.stroke(); }
      return beads[key] = { c: c, w: w, h: h, ox: ox, oy: oy };
    }
    function drawBullet(b) {
      var g = game.ctx, lv = game.level(b), sprite = beadSprite(lv, b.tier, game.view.scale), threat = game.shotState(b);
      if (b.mag && game.magnetT > 0) {
        g.strokeStyle = 'rgba(35,90,226,.22)'; g.lineWidth = 1;
        var gx = game.td(b.x, game.P.x, game.W), gy = game.td(b.y, game.P.y, game.H);
        g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x + gx, b.y + gy); g.stroke();
        g.strokeStyle = C.blue; g.beginPath(); g.arc(b.x, b.y, Math.max(8, 4 / game.view.scale), 0, TAU); g.stroke();
      } else if (threat === 'threat') {
        var rr = Math.max(11, 6 / game.view.scale);
        g.strokeStyle = '#bd382c'; g.lineWidth = Math.max(1.8, 1.1 / game.view.scale);
        for (var q = 0; q < 4; q++) { var a = q * Math.PI / 2 + .12; g.beginPath(); g.arc(b.x, b.y, rr, a, a + .8); g.stroke(); }
      }
      g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy, b.vx)); g.drawImage(sprite.c, -sprite.ox, -sprite.oy, sprite.w, sprite.h); g.restore();
    }
    function label(text, x, y, color, minSize) {
      var g = game.ctx, size = Math.max(12, (minSize || 10) / game.view.scale);
      g.save(); g.font = '700 ' + size + 'px system-ui,sans-serif'; g.textAlign = 'center';
      var w = g.measureText(text).width + 14 / game.view.scale;
      x = Math.max(w / 2 + 4, Math.min(game.W - w / 2 - 4, x)); y = Math.max(size + 10, Math.min(game.H - 8, y));
      rounded(g, x - w / 2, y - size - 3 / game.view.scale, w, size + 9 / game.view.scale, 5 / game.view.scale, 'rgba(255,252,239,.94)');
      g.fillStyle = color; g.fillText(text, x, y); g.restore();
    }
    function drawMagField() {
      if (!(game.magnetT > 0) || !game.inRun()) return;
      var g = game.ctx, radius = game.magR(), frac = Math.max(0, game.magnetT / game.MAG_DUR), low = game.magnetT < 1.5;
      game.wrapped(game.P.x, game.P.y, radius + 30, function (x, y) {
        g.save(); circle(g, x, y, radius, 'rgba(51,101,220,.055)');
        g.strokeStyle = 'rgba(35,90,226,.27)'; g.lineWidth = 1.3; g.stroke();
        g.strokeStyle = low ? '#a96c0b' : C.blue; g.lineWidth = Math.max(3, 2 / game.view.scale);
        g.beginPath(); g.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + TAU * frac); g.stroke();
        g.lineWidth = 1.3; g.globalAlpha = .36;
        for (var j = 0; j < 8; j++) {
          var angle = j * TAU / 8, phase = game.reduce ? .45 : ((game.clock * .65 + j * .13) % 1), r = radius * (1 - phase * .58);
          g.save(); g.translate(x + Math.cos(angle) * r, y + Math.sin(angle) * r); g.rotate(angle);
          g.beginPath(); g.moveTo(4, -4); g.lineTo(0, 0); g.lineTo(4, 4); g.stroke(); g.restore();
        }
        g.restore();
        if (!game.tutorial.active && x === game.P.x && y === game.P.y) {
          var ly = y - radius - 12 < 40 || (game.cue && game.mode === 'play') ? y + radius + 24 : y - radius - 12;
          label('MAGNET ' + game.magnetT.toFixed(1) + 's', x, ly, low ? '#916015' : C.blue, 11);
        }
      });
    }
    function drawMagPickup(pk) {
      var g = game.ctx, fin = isFinite(pk.life), bob = game.reduce ? 0 : Math.sin(game.clock * 2.4 + pk.x) * 1.5;
      var x = pk.x, y = pk.y + bob, vis = Math.max(1, .9 / game.view.scale), low = fin && pk.life < 2.5;
      var age = typeof pk.born === 'number' ? Math.max(0, game.clock - pk.born) : 2;
      g.save();
      if (!game.reduce && age < 1.8) {
        g.strokeStyle = C.blue; g.lineWidth = 1.5 / game.view.scale;
        for (var pulse = 0; pulse < 2; pulse++) { var phase = age / 1.8 - pulse * .24; if (phase < 0) continue; g.globalAlpha = .5 * (1 - phase); g.beginPath(); g.arc(x, y, (24 + 28 * phase) / game.view.scale, 0, TAU); g.stroke(); }
      }
      g.globalAlpha = 1; g.translate(x, y); g.scale(vis, vis); shadow(g, 22, 12);
      circle(g, 0, 0, 24, '#fff9df'); g.strokeStyle = '#b5bda9'; g.lineWidth = 1; g.stroke();
      g.strokeStyle = low ? '#a66a0a' : '#235ae2'; g.lineWidth = 2;
      g.beginPath(); g.arc(0, 0, 25, -Math.PI / 2, -Math.PI / 2 + TAU * (fin ? Math.max(0, pk.life / pk.max) : 1)); g.stroke();
      g.lineWidth = 9; g.lineCap = 'butt'; g.strokeStyle = '#153e99';
      g.beginPath(); g.moveTo(-9, -10); g.lineTo(-9, 2); g.arc(0, 2, 9, Math.PI, 0, true); g.lineTo(9, -10); g.stroke();
      g.translate(0, -1.5); g.lineWidth = 7; g.strokeStyle = '#3b70ef'; g.stroke();
      rounded(g, -13.5, -13, 9, 7, 1, '#f0d75a'); rounded(g, 4.5, -13, 9, 7, 1, '#f0d75a');
      g.restore();
      var ly = y + Math.max(42 * vis, 30 / game.view.scale);
      if (ly > game.H - 8 / game.view.scale) ly = y - Math.max(34 * vis, 24 / game.view.scale);
      label(pk.lesson ? 'MAGNET' : 'MAGNET +' + game.MAG_SUPPLY, x, ly, C.blue, 10);
    }
    function drawPack(pk) {
      if (pk.kind === 'mag') { drawMagPickup(pk); return; }
      var g = game.ctx, y = pk.y + (game.reduce ? 0 : Math.sin(game.clock * 2.4 + pk.x) * 1.5), vis = Math.max(1, .8 / game.view.scale);
      g.save(); g.translate(pk.x, y); g.scale(vis, vis); shadow(g, 18, 8);
      rounded(g, -14, -11 + 3, 28, 22, 5, '#487b50');
      rounded(g, -14, -11, 28, 22, 5, '#f6f8de', '#70916a');
      rounded(g, -5, -15, 10, 5, 2, '#5f8561');
      g.fillStyle = C.green; g.fillRect(-7, -2.5, 14, 5); g.fillRect(-2.5, -7, 5, 14); g.restore();
      label('REPAIR +' + game.AID_GAIN, pk.x, y + Math.max(34 * vis, 25 / game.view.scale), C.green, 10);
    }
    function drawPlayer() {
      var p = game.P, g = game.ctx;
      if (p.inv > 0 && !game.reduce && Math.floor(p.inv * 12) % 2 === 0) return;
      var radius = Math.max(20, 18 / Math.max(.01, game.view.scale));
      game.wrapped(p.x, p.y, radius * 1.6, function (x, y) {
        g.save(); g.translate(x, y);
        var tilt = game.reduce ? 0 : Math.sin(game.clock * 17) * Math.min(.045, Math.hypot(p.vx, p.vy) / 9000);
        g.rotate(tilt); puck(g, radius, game.ammo, game.tier, p.aim, game.energy < 30, Math.hypot(p.vx, p.vy));
        if (p.inv > 0 && game.reduce) { g.strokeStyle = C.blue; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, radius + 3, 0, TAU); g.stroke(); }
        g.restore();
        var w = Math.max(30, 24 / game.view.scale), h = 4 / game.view.scale, yy = y + radius * 1.4;
        rounded(g, x - w / 2, yy, w, h, h / 2, '#9bab94');
        if (game.energy > 0) rounded(g, x - w / 2, yy, w * game.energy / 100, h, h / 2, game.energy < 30 ? '#bc4131' : '#2c6c50');
      });
    }
    function drawShareCard(r) {
      var c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1080; c.height = 1350;
      g.fillStyle = '#f7f1de'; g.fillRect(0, 0, 1080, 1350);
      g.textAlign = 'left'; g.fillStyle = C.ink; g.font = '900 76px system-ui,sans-serif'; g.fillText('Loose Parts', 72, 130);
      g.font = '600 25px system-ui,sans-serif'; g.fillStyle = '#60786e'; g.fillText(r.day ? 'DAILY MESS  /  DAY ' + r.day : 'SMALL PARTS. BIG TROUBLE.', 76, 178);
      g.save(); g.beginPath(); g.roundRect ? g.roundRect(60, 220, 960, 525, 32) : g.rect(60, 220, 960, 525); g.clip();
      g.fillStyle = '#d2dfcd'; g.fillRect(60, 220, 960, 525);
      if (game.deathShot && r.ship) {
        var s = game.deathShot, cw = Math.min(s.width, s.height * 960 / 525), ch = cw * 525 / 960;
        var cx = Math.max(0, Math.min(s.width - cw, r.ship.x * s.width - cw / 2)), cy = Math.max(0, Math.min(s.height - ch, r.ship.y * s.height - ch / 2));
        g.drawImage(s, cx, cy, cw, ch, 60, 220, 960, 525);
      } else { g.translate(540, 475); puck(g, 130, 60, 1, -.7, false, 0); }
      g.restore();
      g.font = '700 24px system-ui,sans-serif'; g.fillStyle = '#65776d'; g.fillText('SCORE', 72, 806);
      var num = r.score.toLocaleString('en-CA'), size = 154; g.font = '800 ' + size + 'px system-ui,sans-serif';
      if (g.measureText(num).width > 936) { size *= 936 / g.measureText(num).width; g.font = '800 ' + size + 'px system-ui,sans-serif'; }
      g.fillStyle = C.blue; g.fillText(num, 66, 963);
      g.font = '600 38px system-ui,sans-serif'; g.fillStyle = C.ink;
      var how = game.shareCause(r) + (r.cause === 'bullet' && r.p > 1 ? ' · ×' + r.p : '');
      if (g.measureText(how).width > 936) g.font = '600 ' + Math.floor(38 * 936 / g.measureText(how).width) + 'px system-ui,sans-serif';
      g.fillText(how, 72, 1032);
      g.fillStyle = '#cbd2bd'; g.fillRect(72, 1080, 936, 2);
      var stats = [['SURVIVED', game.fmtTime(r.time)], ['WAVE', String(r.wave)], ['RETURN KILLS', String(r.returns)]];
      stats.forEach(function (item, i) {
        g.font = '600 21px system-ui,sans-serif'; g.fillStyle = '#65776d'; g.fillText(item[0], 72 + 316 * i, 1134);
        g.font = '800 45px system-ui,sans-serif'; g.fillStyle = C.ink; g.fillText(item[1], 72 + 316 * i, 1200);
      });
      g.font = '700 30px system-ui,sans-serif'; g.fillStyle = C.blue; g.fillText('Make a mess. Pull it together.', 72, 1290);
      return c;
    }
    return { drawBackdrop: drawBackdrop, drawEnemy: drawEnemy, drawBullet: drawBullet, drawMagField: drawMagField,
      drawMagPickup: drawMagPickup, drawPack: drawPack, drawPlayer: drawPlayer, drawShareCard: drawShareCard };
  };
})();
