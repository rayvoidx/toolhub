(function () {
  function signal() {
    if (window.frames.googlefcPresent) return;
    var frame = document.createElement('iframe');
    frame.name = 'googlefcPresent';
    frame.title = 'Google Privacy & Messaging';
    frame.hidden = true;
    document.body.appendChild(frame);
  }
  if (document.body) signal();
  else document.addEventListener('DOMContentLoaded', signal, { once: true });
})();
const settings = document.getElementById("google-ad-privacy");
if (settings) {
  window.googlefc = window.googlefc || {};
  window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
  window.googlefc.callbackQueue.push({ CONSENT_API_READY: function () {
    if (typeof window.__tcfapi !== "function") return;
    window.__tcfapi("addEventListener", 2, function (data, ok) {
      if (!ok || data.gdprApplies === undefined) return;
      settings.hidden = !data.gdprApplies;
      window.__tcfapi("removeEventListener", 2, function () {}, data.listenerId);
    });
    settings.addEventListener("click", function () { window.googlefc.showRevocationMessage(); });
  }});
}
