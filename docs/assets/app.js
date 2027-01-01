(function () {
  "use strict";

  // 1. Navegação mobile
  var menuToggle = document.getElementById("menuToggle");
  var siteNav = document.getElementById("siteNav");

  if (menuToggle && siteNav) {
    menuToggle.addEventListener("click", function () {
      var isOpen = siteNav.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    siteNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        siteNav.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && siteNav.classList.contains("is-open")) {
        siteNav.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.focus();
      }
    });
  }

  // 2. Copiar endereço com feedback visual
  var copyBtn = document.getElementById("copyAddressBtn");
  var copyLabel = document.getElementById("copyAddressLabel");

  if (copyBtn && copyLabel) {
    var defaultText = copyLabel.textContent;
    var timerId = null;

    copyBtn.addEventListener("click", function () {
      var address = copyBtn.getAttribute("data-address") || "";
      if (!address) return;

      var onSuccess = function () {
        copyLabel.textContent = "Endereço copiado";
        if (timerId) clearTimeout(timerId);
        timerId = setTimeout(function () {
          copyLabel.textContent = defaultText;
        }, 2200);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(address).then(onSuccess).catch(function () {
          fallbackCopy(address, onSuccess);
        });
      } else {
        fallbackCopy(address, onSuccess);
      }
    });
  }

  function fallbackCopy(text, callback) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      if (typeof callback === "function") callback();
    } catch (e) {}
    document.body.removeChild(ta);
  }
})();
