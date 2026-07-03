/* Sniplink frontend — talks to the serverless API at /api/shorten */

(function () {
  "use strict";

  var form = document.getElementById("shorten-form");
  var input = document.getElementById("long-url");
  var alias = document.getElementById("alias");
  var submitBtn = document.getElementById("submit-btn");
  var errorEl = document.getElementById("form-error");
  var result = document.getElementById("result");
  var shortLink = document.getElementById("short-link");
  var copyBtn = document.getElementById("copy-btn");

  function showError(msg) {
    errorEl.textContent = msg;
    errorEl.removeAttribute("hidden");
  }
  function clearError() {
    errorEl.setAttribute("hidden", "");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearError();
    result.setAttribute("hidden", "");

    var url = input.value.trim();
    if (!url) {
      showError("Please enter a URL.");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Shortening…";

    fetch("/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: url, alias: alias.value.trim() }),
    })
      .then(function (r) {
        return r.json().then(function (data) {
          return { ok: r.ok, data: data };
        });
      })
      .then(function (res) {
        if (!res.ok) {
          showError(res.data.error || "Something went wrong.");
          return;
        }
        shortLink.textContent = res.data.shortUrl;
        shortLink.href = res.data.shortUrl;
        result.removeAttribute("hidden");
        copyBtn.textContent = "Copy";
        copyBtn.classList.remove("copied");
      })
      .catch(function () {
        showError("Network error. Please try again.");
      })
      .finally(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = "Shorten";
      });
  });

  copyBtn.addEventListener("click", function () {
    var text = shortLink.href;

    function done() {
      copyBtn.textContent = "Copied!";
      copyBtn.classList.add("copied");
      window.setTimeout(function () {
        copyBtn.textContent = "Copy";
        copyBtn.classList.remove("copied");
      }, 1800);
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      done();
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else {
      fallback();
    }
  });
})();
