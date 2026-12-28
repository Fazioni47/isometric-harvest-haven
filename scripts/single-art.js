// Versão de arquivo único: as artes vêm embutidas (window.__ARTE) e cada pedido de
// "/sitio-arte/..." é trocado pela arte embutida, antes de o jogo carregar.
(function () {
  var A = window.__ARTE || {};
  function fix(u) {
    if (typeof u !== "string") return u;
    var i = u.indexOf("/sitio-arte/");
    if (i < 0) i = u.indexOf("/__l5e/");
    if (i < 0) return u;
    var k = u.slice(i).split(/[?#]/)[0];
    return A[k] || u;
  }
  function fixCss(v) {
    return typeof v === "string" && (v.indexOf("/sitio-arte/") >= 0 || v.indexOf("/__l5e/") >= 0)
      ? v.replace(/url\((['"]?)([^'")]*\/(?:sitio-arte|__l5e)\/[^'")]*)\1\)/g, function (_, q, p) {
          return "url(" + q + fix(p) + q + ")";
        })
      : v;
  }
  var d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
  if (d && d.set)
    Object.defineProperty(HTMLImageElement.prototype, "src", {
      configurable: true,
      enumerable: d.enumerable,
      get: d.get,
      set: function (v) {
        d.set.call(this, fix(v));
      },
    });
  var setAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (n, v) {
    if (n === "src" || n === "href" || n === "xlink:href") v = fix(v);
    else if (n === "style") v = fixCss(v);
    return setAttr.call(this, n, v);
  };
  var open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) {
    var a = Array.prototype.slice.call(arguments);
    a[1] = fix(String(u));
    return open.apply(this, a);
  };
  var f = window.fetch;
  if (f)
    window.fetch = function (r, o) {
      return f.call(this, typeof r === "string" ? fix(r) : r, o);
    };
  ["backgroundImage", "maskImage", "webkitMaskImage", "WebkitMaskImage", "background"].forEach(
    function (p) {
      var proto = Object.getPrototypeOf(document.documentElement.style);
      var s = null;
      while (proto && !(s = Object.getOwnPropertyDescriptor(proto, p)))
        proto = Object.getPrototypeOf(proto);
      if (proto && s && s.set)
        Object.defineProperty(proto, p, {
          configurable: true,
          enumerable: s.enumerable,
          get: s.get,
          set: function (v) {
            s.set.call(this, fixCss(v));
          },
        });
    },
  );
  var sp = CSSStyleDeclaration.prototype.setProperty;
  CSSStyleDeclaration.prototype.setProperty = function (n, v, pr) {
    return sp.call(this, n, fixCss(v), pr);
  };
  // Reserva: o que ainda passar pelo atributo style é corrigido aqui. O React monta
  // os elementos fora da página e só depois os insere, então olhamos também o que entra.
  function fixEl(el) {
    var st = el.getAttribute && el.getAttribute("style");
    if (st && (st.indexOf("/sitio-arte/") >= 0 || st.indexOf("/__l5e/") >= 0))
      setAttr.call(el, "style", fixCss(st));
  }
  function fixTree(n) {
    if (n.nodeType !== 1) return;
    fixEl(n);
    var all = n.querySelectorAll("[style]");
    for (var i = 0; i < all.length; i++) fixEl(all[i]);
  }
  new MutationObserver(function (list) {
    list.forEach(function (m) {
      if (m.type === "attributes") fixEl(m.target);
      else for (var i = 0; i < m.addedNodes.length; i++) fixTree(m.addedNodes[i]);
    });
  }).observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["style"],
  });
})();
