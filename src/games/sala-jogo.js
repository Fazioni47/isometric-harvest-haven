// Ponte do multijogador dentro do "Fazioni: Mercado e Assadão" (29/12/2026, pedido do Guilherme).
// O jogo inteiro roda dentro de um bloco { ... } (as variáveis não são globais), então a rota
// /jogos/fazioni cola este arquivo no fim desse bloco (insertBridge em src/lib/fazioni.ts). Daqui
// ele lê e troca as variáveis do jogo (S, custs, staff, FILA, CAIXAS, SERV, restockQ, pendingR,
// paused) e as funções step, save, draw, openModal e enterLive. A conexão ao vivo fica na página /fazioni (Sala.tsx),
// que conversa com esta ponte por postMessage.
//
// Quem cria a sala é o dono: o jogo dele roda de verdade e manda o mundo para os outros.
// Quem entra (convidado) não simula: vê o mundo do dono, e o que ele mexe no estado do jogo
// (cozinhar, comprar, repor, construir) vai como diferença para todos. A loja 3D (o construtor)
// é a mesma montagem para todos: a do dono, guardada no aparelho dele.
(function () {
  "use strict";
  var LAYKEY = "fazioni-loja3d-jogo";
  var BACKUP = "fazioni-loja3d-jogo-antes-da-sala";
  var NOME = "fz-sala-nome";
  var TICK_MS = 333;
  var FULL_EVERY = 45; // ticks (~15 s): o estado inteiro de novo, para corrigir o que se perdeu

  // Se o aparelho saiu de uma sala sem voltar (aba fechada), a loja dele volta antes do jogo ler.
  try {
    var bk = localStorage.getItem(BACKUP);
    if (bk) {
      var o = JSON.parse(bk);
      if (o && o.v) localStorage.setItem(LAYKEY, o.v);
      else localStorage.removeItem(LAYKEY);
      localStorage.removeItem(BACKUP);
    }
  } catch (e) {}

  var papel = null; // 'host' | 'guest' | null
  var eu = null; // {id, nome, cor}
  var jogadores = [];
  var code = null;
  var pronto = false; // convidado: já recebeu o jogo do dono
  var last = null; // cópia do estado compartilhado na última troca
  var lastLay = null;
  var ticks = 0;
  var maos = {}; // id -> {x, y, at}
  var orig = {};
  var timer = 0;

  var post = function (msg) {
    try {
      msg.fz = "sala";
      parent.postMessage(msg, location.origin);
    } catch (e) {}
  };
  var enviar = function (ev, d) {
    post({ t: "enviar", ev: ev, d: d });
  };
  var $ = function (id) {
    return document.getElementById(id);
  };
  var clone = function (v) {
    return v === undefined ? v : JSON.parse(JSON.stringify(v));
  };
  var dica = function (m, k) {
    try {
      toast(m, k || "good");
    } catch (e) {}
  };

  // ---------- diff e patch (o mesmo de src/lib/sala.ts)
  var isObj = function (v) {
    return typeof v === "object" && v !== null && !Array.isArray(v);
  };
  function diff(a, b, path, out, skip) {
    if (skip && path.length && skip(path)) return out;
    if (a === b) return out;
    if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
      for (var i = 0; i < a.length; i++) diff(a[i], b[i], path.concat([i]), out, skip);
      return out;
    }
    if (isObj(a) && isObj(b)) {
      var k;
      for (k in a) {
        if (b[k] === undefined && a[k] !== undefined) {
          if (!(skip && skip(path.concat([k])))) out.push({ p: path.concat([k]), x: 1 });
        } else diff(a[k], b[k], path.concat([k]), out, skip);
      }
      for (k in b)
        if (a[k] === undefined && b[k] !== undefined)
          diff(undefined, b[k], path.concat([k]), out, skip);
      return out;
    }
    if (typeof a === "number" && typeof b === "number" && a !== a && b !== b) return out;
    out.push({ p: path, v: b === undefined ? null : clone(b) });
    return out;
  }
  function patch(root, ops) {
    for (var n = 0; n < ops.length; n++) {
      var op = ops[n];
      if (!op.p.length) {
        root = clone(op.v);
        continue;
      }
      var o = root,
        ok = true;
      for (var i = 0; i < op.p.length - 1; i++) {
        var k = op.p[i];
        if (o[k] === undefined || o[k] === null || typeof o[k] !== "object") {
          if (op.x) {
            ok = false;
            break;
          }
          o[k] = typeof op.p[i + 1] === "number" ? [] : {};
        }
        o = o[k];
      }
      if (!ok) continue;
      var lk = op.p[op.p.length - 1];
      if (op.x) delete o[lk];
      else o[lk] = clone(op.v);
    }
    return root;
  }
  // o que cada aparelho guarda para si: som e a pausa do modo construir
  var skip = function (p) {
    return p[0] === "S" && (p[1] === "sound" || p[1] === "bPrev");
  };

  // ---------- estado compartilhado: o save do jogo e a fila de reposição
  function root() {
    return { S: S, rq: restockQ, pr: pendingR };
  }
  function setRoot(r) {
    if (r.S) {
      var keep = S && { sound: S.sound, bPrev: S.bPrev };
      S = r.S;
      if (keep) {
        S.sound = keep.sound;
        if (keep.bPrev !== undefined) S.bPrev = keep.bPrev;
      }
    }
    if (r.rq) restockQ = r.rq;
    if (r.pr) pendingR = r.pr;
    try {
      hudSig = "";
    } catch (e) {}
  }
  function ativo() {
    return papel && !(typeof LIVE !== "undefined" && LIVE) && (papel === "host" || pronto);
  }

  // ---------- o mundo (clientes, funcionários, filas), só do dono para os convidados
  var dropKeys = { steps: 1, path: 1 };
  function plain(o) {
    var r = {};
    for (var k in o) if (!dropKeys[k] && k.charAt(0) !== "_") r[k] = o[k];
    return r;
  }
  function mundo() {
    var novos = [];
    for (var i = 0; i < fx.length; i++) {
      var f = fx[i];
      if (!f._env) {
        f._env = 1;
        novos.push({ x: f.x, y: f.y, text: f.text, ic: f.ic, col: f.col });
      }
    }
    var sv = {};
    for (var ck in SERV)
      sv[ck] = SERV[ck].map(function (s) {
        return { c: s.c ? s.c.id : null, t: s.t, i: s.i };
      });
    return {
      c: custs.map(plain),
      s: staff.map(plain),
      f: FILA.map(function (c) {
        return c.id;
      }),
      cx: CAIXAS.map(function (k) {
        return { c: k.c ? k.c.id : null, tm: k.tm };
      }),
      sv: sv,
      p: !!paused,
      u: uid,
      fx: novos,
    };
  }
  function aplicaMundo(w) {
    var by = {};
    custs.forEach(function (c) {
      by[c.id] = c;
    });
    custs = w.c.map(function (n) {
      var c = by[n.id];
      if (!c) {
        n._tx = n.x;
        n._ty = n.y;
        n.path = [];
        n.steps = [];
        return n;
      }
      var x = c.x,
        y = c.y;
      for (var k in n) c[k] = n[k];
      c._tx = n.x;
      c._ty = n.y;
      c.x = x;
      c.y = y;
      return c;
    });
    by = {};
    custs.forEach(function (c) {
      by[c.id] = c;
    });
    var ns = w.s.map(function (n, i) {
      var s = staff[i];
      if (!s || s.role !== n.role) {
        n._tx = n.x;
        n._ty = n.y;
        n.path = [];
        return n;
      }
      var x = s.x,
        y = s.y;
      for (var k in n) s[k] = n[k];
      s._tx = n.x;
      s._ty = n.y;
      s.x = x;
      s.y = y;
      return s;
    });
    staff = ns;
    FILA = w.f
      .map(function (id) {
        return by[id];
      })
      .filter(Boolean);
    w.cx.forEach(function (k, i) {
      if (CAIXAS[i]) {
        CAIXAS[i].c = k.c ? by[k.c] || null : null;
        CAIXAS[i].tm = k.tm;
      }
    });
    for (var ck in w.sv)
      SERV[ck] = w.sv[ck].map(function (s) {
        return { c: s.c ? by[s.c] || null : null, t: s.t, i: s.i };
      });
    paused = w.p;
    uid = w.u;
    (w.fx || []).forEach(function (f) {
      f.t = 0;
      f._env = 1;
      fx.push(f);
    });
  }
  // convidado: em vez de simular, desliza cada um até onde o dono mandou
  function guestStep(dtReal) {
    var dt = Math.min(dtReal, 0.1),
      a = Math.min(1, dt * 8);
    var mv = function (o) {
      if (o._tx === undefined) return;
      var dx = o._tx - o.x,
        dy = o._ty - o.y;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        o.x = o._tx;
        o.y = o._ty;
      } else {
        o.x += dx * a;
        o.y += dy * a;
      }
      if (!paused && (Math.abs(dx) > 0.02 || Math.abs(dy) > 0.02)) o.ph = (o.ph || 0) + dt * 6;
    };
    custs.forEach(mv);
    staff.forEach(mv);
    for (var i = 0; i < fx.length; i++) fx[i].t += dtReal;
    fx = fx.filter(function (f) {
      return f.t < 1.6;
    });
  }

  // ---------- troca de diferenças
  function tick() {
    if (!ativo()) return;
    ticks++;
    var r = root();
    var ops = diff(last, r, [], [], skip);
    var full = papel === "host" && ticks % FULL_EVERY === 0;
    if (ops.length || papel === "host") last = clone(r);
    if (papel === "host") {
      if (jogadores.length < 2) return;
      var d = { w: mundo() };
      if (full) d.k = clone(r);
      else if (ops.length) d.ops = ops;
      enviar("tick", d);
    } else if (ops.length) enviar("muda", { ops: ops });
  }
  function aplicaOps(ops) {
    var r = root();
    r = patch(r, ops);
    setRoot(r);
    if (last) last = patch(last, clone(ops));
  }

  // ---------- a loja 3D (construtor): a montagem é a mesma para todos
  function lerLay() {
    try {
      return localStorage.getItem(LAYKEY);
    } catch (e) {
      return null;
    }
  }
  function gravaLay(v) {
    if (!v || v === lastLay) return;
    lastLay = v;
    try {
      localStorage.setItem(LAYKEY, v);
    } catch (e) {}
    try {
      applyBuild();
    } catch (e) {}
  }
  addEventListener("storage", function (e) {
    if (e.key !== LAYKEY || !ativo() || !e.newValue || e.newValue === lastLay) return;
    lastLay = e.newValue;
    enviar("lay", { lay: e.newValue });
  });

  // ---------- mensagens da rede
  function rede(ev, d) {
    if (!d || (eu && d.de === eu.id)) return;
    if (ev === "ola" && papel === "host") {
      lastLay = lerLay();
      last = clone(root());
      enviar("tudo", { para: d.de, k: last, lay: lastLay, w: mundo() });
    } else if (ev === "tudo" && papel === "guest" && eu && d.para === eu.id) {
      try {
        if (!localStorage.getItem(BACKUP))
          localStorage.setItem(BACKUP, JSON.stringify({ v: lerLay() }));
      } catch (e) {}
      try {
        if (typeof LIVE !== "undefined" && LIVE) exitLive();
      } catch (e) {}
      try {
        if (BUILD) toggleBuild(false);
      } catch (e) {}
      gravaLay(d.lay);
      setRoot(clone(d.k));
      custs = [];
      staff = [];
      aplicaMundo(d.w);
      last = clone(root());
      pronto = true;
      try {
        buildWalls();
        applyBuild();
        fitCam();
        closeModal();
      } catch (e) {}
      post({ t: "entrou" });
      esperando = "";
      fecha();
      dica("Você entrou na loja de " + (dono() || "seu amigo") + ".");
      ui();
    } else if (!ativo()) return;
    else if (ev === "tick" && papel === "guest") {
      if (d.k) {
        setRoot(clone(d.k));
        last = clone(d.k);
      } else if (d.ops) aplicaOps(d.ops);
      if (d.w) aplicaMundo(d.w);
      if (S && S.ended && !avisouFim) {
        avisouFim = true;
        dica("Fim do dia! " + (dono() || "O dono") + " abre o próximo dia.");
      }
      if (S && !S.ended) avisouFim = false;
    } else if (ev === "muda") aplicaOps(d.ops || []);
    else if (ev === "lay") gravaLay(d.lay);
    else if (ev === "acao" && papel === "host") {
      if (d.a === "pausa" && !S.ended) {
        paused = !paused;
        hudSig = "";
      }
    } else if (ev === "mao") {
      maos[d.de] = { x: d.x, y: d.y, at: performance.now() };
    }
  }
  var avisouFim = false;
  function dono() {
    for (var i = 0; i < jogadores.length; i++) if (jogadores[i].host) return jogadores[i].nome;
    return "";
  }

  // ---------- mãozinha de cada jogador no mapa
  var maoT = 0;
  function mandaMao(e) {
    if (!ativo() || jogadores.length < 2) return;
    var now = performance.now();
    if (now - maoT < 200) return;
    maoT = now;
    var r = cv.getBoundingClientRect();
    enviar("mao", {
      x: (e.clientX - r.left - cam.x) / cam.z,
      y: (e.clientY - r.top - cam.y) / cam.z,
    });
  }
  function desenhaMaos() {
    if (!ativo() || jogadores.length < 2) return;
    var now = performance.now();
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (var i = 0; i < jogadores.length; i++) {
      var j = jogadores[i];
      if (eu && j.id === eu.id) continue;
      var m = maos[j.id];
      if (!m || now - m.at > 6000) continue;
      var sx = m.x * cam.z + cam.x,
        sy = m.y * cam.z + cam.y;
      ctx.globalAlpha = now - m.at > 4000 ? (6000 - (now - m.at)) / 2000 : 1;
      ctx.fillStyle = j.cor;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = "bold 13px system-ui, sans-serif";
      var w = ctx.measureText(j.nome).width + 14;
      ctx.beginPath();
      ctx.roundRect(sx + 10, sy - 26, w, 22, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.fillText(j.nome, sx + 17, sy - 10);
    }
    ctx.restore();
  }

  // ---------- botão e janela da sala, no jeito do jogo
  var css =
    "#fzSalaBtn{cursor:pointer;border:0;font:inherit;gap:6px}#fzSalaBtn .n{font-weight:800}" +
    "#fzSalaBox{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;background:rgba(20,30,10,.45);padding:16px}" +
    "#fzSalaBox .cx{background:#fffaf0;border-radius:22px;max-width:380px;width:100%;padding:20px 18px;box-shadow:0 10px 40px rgba(0,0,0,.3);font-family:inherit;color:#3b2a14}" +
    "#fzSalaBox h3{margin:0 0 6px;font-size:22px}#fzSalaBox p{margin:6px 0;font-size:14px;line-height:1.35}" +
    "#fzSalaBox input{width:100%;box-sizing:border-box;font:inherit;font-size:18px;padding:10px 12px;border:2px solid #e3c79a;border-radius:12px;margin:6px 0;background:#fff}" +
    "#fzSalaBox .cod{font-size:40px;font-weight:900;letter-spacing:8px;text-align:center;margin:8px 0;color:#f28a1a}" +
    "#fzSalaBox button{font:inherit;font-weight:800;font-size:16px;border:0;border-radius:14px;padding:11px 14px;margin:5px 0;width:100%;cursor:pointer;background:#1d8a3a;color:#fff}" +
    "#fzSalaBox button.o{background:#f28a1a}#fzSalaBox button.s{background:#efe2c8;color:#3b2a14}#fzSalaBox button.r{background:#fff;color:#b7262e;border:2px solid #f1c3c3}" +
    "#fzSalaBox .row{display:flex;gap:8px}#fzSalaBox .row button{flex:1}" +
    "#fzSalaBox ul{list-style:none;padding:0;margin:8px 0}#fzSalaBox li{display:flex;align-items:center;gap:8px;padding:5px 0;font-weight:700}" +
    "#fzSalaBox li i{width:14px;height:14px;border-radius:50%;display:inline-block;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.15)}" +
    "#fzSalaBox li small{font-weight:600;color:#8a6a3a}#fzSalaBox .err{color:#b7262e;font-weight:700}" +
    "#fz3d{position:fixed;inset:0;z-index:8500;border:0;width:100%;height:100%;background:#79b84a}";
  var erro = "",
    esperando = "",
    convite = null;
  function ui() {
    var b = $("fzSalaBtn");
    if (!b) return;
    b.innerHTML = papel
      ? '<span>👥</span><span class="n">' + code + " · " + jogadores.length + "</span>"
      : '<span>👥</span><span class="n">Jogar junto</span>';
    var box = $("fzSalaBox");
    if (box) render();
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function nomeSalvo() {
    try {
      return localStorage.getItem(NOME) || "";
    } catch (e) {
      return "";
    }
  }
  function link() {
    return location.origin + "/fazioni?sala=" + code;
  }
  function render() {
    var box = $("fzSalaBox");
    var h = '<div class="cx">';
    if (esperando) {
      h +=
        "<h3>Jogar junto</h3><p>" +
        esc(esperando) +
        "</p>" +
        '<button class="r" data-s="sair">Cancelar</button>';
    } else if (!papel) {
      h +=
        "<h3>Jogar junto</h3><p>Crie uma sala e mande o convite. Quem entrar joga na sua loja, ao mesmo tempo que você.</p>" +
        '<input id="fzNome" maxlength="16" placeholder="Seu nome" value="' +
        esc(nomeSalvo() || (eu && eu.nome) || "") +
        '">' +
        (erro ? '<p class="err">' + esc(erro) + "</p>" : "") +
        (convite
          ? "<p>Você foi chamado para a sala <b>" +
            esc(convite) +
            '</b>.</p><button data-s="entrar">Entrar na sala ' +
            esc(convite) +
            "</button>"
          : '<button class="o" data-s="criar">Criar sala</button><p>Ou entre na sala de alguém:</p><input id="fzCod" maxlength="40" placeholder="Código, ex.: K7PM" autocapitalize="characters"><button data-s="entrar">Entrar</button>') +
        '<button class="s" data-s="fechar">Fechar</button>';
    } else {
      h +=
        "<h3>" +
        (papel === "host" ? "Sua sala" : "Sala de " + esc(dono() || "")) +
        '</h3><div class="cod">' +
        esc(code) +
        "</div><p>" +
        (papel === "host"
          ? "Mande o link para quem vai jogar com você. Todos jogam na sua loja e veem tudo ao vivo."
          : "Você está jogando na loja de " +
            esc(dono() || "seu amigo") +
            ". O seu jogo continua guardado.") +
        "</p>" +
        '<div class="row"><button class="o" data-s="copiar">Copiar convite</button>' +
        (navigator.share ? '<button class="s" data-s="share">Enviar</button>' : "") +
        "</div><ul>" +
        jogadores
          .map(function (j) {
            return (
              '<li><i style="background:' +
              esc(j.cor) +
              '"></i>' +
              esc(j.nome) +
              (j.host ? " <small>dono da loja</small>" : "") +
              (eu && j.id === eu.id ? " <small>(você)</small>" : "") +
              "</li>"
            );
          })
          .join("") +
        '</ul><button class="r" data-s="sair">Sair da sala</button><button class="s" data-s="fechar">Fechar</button>';
    }
    box.innerHTML = h + "</div>";
  }
  function abre() {
    if (!$("fzSalaBox")) {
      var d = document.createElement("div");
      d.id = "fzSalaBox";
      d.addEventListener("click", clique);
      document.body.appendChild(d);
    }
    render();
  }
  function fecha() {
    var b = $("fzSalaBox");
    if (b) b.remove();
  }
  function lerNome() {
    var i = $("fzNome");
    var n = ((i && i.value) || "").replace(/\s+/g, " ").trim().slice(0, 16);
    if (!n) {
      erro = "Escreva seu nome para os outros verem.";
      render();
      return null;
    }
    try {
      localStorage.setItem(NOME, n);
    } catch (e) {}
    erro = "";
    return n;
  }
  function clique(e) {
    if (e.target.id === "fzSalaBox") return fecha();
    var b = e.target.closest("[data-s]");
    if (!b) return;
    var a = b.dataset.s;
    if (a === "fechar") fecha();
    else if (a === "criar") {
      var n = lerNome();
      if (!n) return;
      if (typeof LIVE !== "undefined" && LIVE) exitLive();
      esperando = "Criando a sala…";
      render();
      post({ t: "criar", nome: n });
    } else if (a === "entrar") {
      var n2 = lerNome();
      if (!n2) return;
      var c = convite || ($("fzCod") || {}).value || "";
      esperando = "Entrando na sala…";
      render();
      post({ t: "entrar", code: c, nome: n2 });
    } else if (a === "sair") {
      esperando = "";
      post({ t: "sair" });
      if (!papel) render();
    } else if (a === "copiar") {
      var l = link();
      try {
        navigator.clipboard.writeText(
          "Vem jogar comigo no Mercado Fazioni! Sala " + code + ": " + l,
        );
        dica("Convite copiado.");
      } catch (err) {
        prompt("Copie o convite:", l);
      }
    } else if (a === "share") {
      navigator
        .share({
          title: "Mercado Fazioni",
          text: "Vem jogar comigo no Mercado Fazioni! Sala " + code,
          url: link(),
        })
        .catch(function () {});
    }
  }

  // ---------- o construtor 3D abre por cima do jogo (um jogo só)
  function abre3d() {
    if ($("fz3d")) return;
    try {
      if (typeof LIVE !== "undefined" && LIVE) exitLive();
    } catch (e) {}
    var f = document.createElement("iframe");
    f.id = "fz3d";
    f.title = "Construir a loja em 3D";
    f.src = "/montar?modo=jogo&dentro=1";
    document.body.appendChild(f);
  }
  function fecha3d() {
    var f = $("fz3d");
    if (f) f.remove();
    try {
      applyBuild();
      if (papel !== "guest") staff = fixedStaff();
      hudSig = "";
      fitCam();
    } catch (e) {}
  }
  document.addEventListener(
    "click",
    function (e) {
      var a = e.target.closest && e.target.closest('a[href^="/montar"]');
      if (!a || /comparacao/.test(a.getAttribute("href"))) return;
      e.preventDefault();
      e.stopPropagation();
      abre3d();
    },
    true,
  );

  // ---------- mensagens da página
  addEventListener("message", function (e) {
    if (e.origin !== location.origin || !e.data) return;
    var m = e.data;
    if (m.fz === "fechar3d") return fecha3d();
    if (m.fz !== "sala") return;
    if (m.t === "papel") {
      var era = papel;
      papel = m.papel || null;
      eu = m.eu || eu;
      code = m.code || null;
      esperando = papel === "guest" && !pronto ? "Entrando na sala " + code + "…" : "";
      if (papel) convite = null;
      if (papel === "host" && era !== "host") {
        last = clone(root());
        lastLay = lerLay();
        dica("Sala " + code + " criada. Mande o convite!");
        abre();
      }
      if (!papel && era === "guest") {
        // volta para o jogo e a loja dele
        try {
          var bk2 = localStorage.getItem(BACKUP);
          if (bk2) {
            var o2 = JSON.parse(bk2);
            if (o2 && o2.v) localStorage.setItem(LAYKEY, o2.v);
            else localStorage.removeItem(LAYKEY);
            localStorage.removeItem(BACKUP);
          }
        } catch (err) {}
        location.reload();
        return;
      }
      if (!papel) {
        pronto = false;
        last = null;
      }
      ui();
    } else if (m.t === "jogadores") {
      jogadores = m.lista || [];
      ui();
    } else if (m.t === "rede") rede(m.ev, m.d);
    else if (m.t === "erro") {
      esperando = "";
      erro = m.msg || "";
      if (!$("fzSalaBox")) abre();
      else render();
      if (m.msg) dica(m.msg, "bad");
    } else if (m.t === "convite") {
      convite = m.code;
      var n = nomeSalvo();
      if (n && !papel) {
        esperando = "Entrando na sala " + m.code + "…";
        abre();
        post({ t: "entrar", code: m.code, nome: n });
      } else abre();
    }
  });

  // ---------- liga no jogo quando ele terminar de carregar
  function liga() {
    if (typeof S === "undefined" || !S) return setTimeout(liga, 200);
    var st = document.createElement("style");
    st.textContent = css;
    document.head.appendChild(st);
    var hud = $("hud");
    if (hud && !(typeof TEST !== "undefined" && TEST)) {
      var b = document.createElement("button");
      b.id = "fzSalaBtn";
      b.className = "pill";
      b.setAttribute("aria-label", "Jogar junto com outras pessoas");
      b.addEventListener("click", function () {
        erro = "";
        abre();
      });
      hud.appendChild(b);
    }
    orig.step = step;
    step = function (dt) {
      if (papel === "guest" && pronto && !(typeof LIVE !== "undefined" && LIVE))
        return guestStep(dt);
      if (papel === "guest" && !pronto) return;
      return orig.step(dt);
    };
    orig.save = save;
    save = function () {
      if (papel === "guest") return; // o jogo do convidado fica como estava
      return orig.save.apply(this, arguments);
    };
    orig.draw = draw;
    draw = function () {
      orig.draw.apply(this, arguments);
      try {
        desenhaMaos();
      } catch (e) {}
    };
    orig.openModal = openModal;
    openModal = function (kind) {
      var r = orig.openModal.apply(this, arguments);
      // numa sala, abrir uma janela não para a loja dos outros (só o fim do dia para)
      if (papel === "host" && kind !== "dia" && pausedByModal) {
        paused = false;
        pausedByModal = false;
      }
      return r;
    };
    // numa sala, o modo construir do dono não para a loja dos outros (pedido do Guilherme, 29/12)
    if (typeof toggleBuild === "function") {
      orig.toggleBuild = toggleBuild;
      toggleBuild = function (on) {
        var era = paused;
        var r = orig.toggleBuild.apply(this, arguments);
        if (papel === "host" && on) {
          paused = era;
          try {
            hudSig = "";
          } catch (e) {}
        }
        return r;
      };
    }
    if (typeof enterLive === "function") {
      orig.enterLive = enterLive;
      enterLive = function () {
        if (papel) return dica("Saia da sala para ver o Ao vivo.", "bad");
        return orig.enterLive.apply(this, arguments);
      };
      var bl = $("bLive");
      if (bl) bl.onclick = enterLive;
    }
    // a pausa do convidado vai para o dono
    var bp = $("bPause");
    if (bp)
      bp.addEventListener(
        "click",
        function (e) {
          if (papel === "guest" && pronto) {
            e.stopImmediatePropagation();
            enviar("acao", { a: "pausa" });
          }
        },
        true,
      );
    var bs = $("bSpeed");
    if (bs)
      bs.addEventListener(
        "click",
        function (e) {
          if (papel === "guest" && !pronto) e.stopImmediatePropagation();
        },
        true,
      );
    cv.addEventListener("pointermove", mandaMao);
    cv.addEventListener("pointerdown", function (e) {
      maoT = 0;
      mandaMao(e);
    });
    timer = setInterval(function () {
      try {
        tick();
      } catch (e) {
        console.warn("sala", e);
      }
    }, TICK_MS);
    ui();
    if (/[?&]construir=1/.test(location.search)) setTimeout(abre3d, 300);
    post({ t: "pronto" });
  }
  if (document.readyState === "complete") liga();
  else addEventListener("load", liga);
})();
