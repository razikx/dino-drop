/* Classic (non-module) boot guard: shows a readable message if the game fails to start. */
(function () {
  var started = false;
  var shown = false;

  function showPanel(message) {
    if (shown || !document.body) return;
    shown = true;
    var panel = document.createElement('div');
    panel.className = 'boot-error';
    panel.setAttribute('role', 'alert');
    var card = document.createElement('div');
    card.className = 'boot-error-card';
    var title = document.createElement('h1');
    title.textContent = 'Oops! The game could not start.';
    var detail = document.createElement('p');
    detail.className = 'boot-error-message';
    detail.textContent = String(message || 'Unknown error');
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'boot-error-button';
    button.textContent = 'Reload';
    button.onclick = function () {
      window.location.reload();
    };
    card.appendChild(title);
    card.appendChild(detail);
    card.appendChild(button);
    panel.appendChild(card);
    document.body.appendChild(panel);
  }

  function describe(value) {
    if (value && value.message) return value.message;
    return value ? String(value) : 'Unknown error';
  }

  // Called by the app once React has mounted successfully.
  window.__dinoGameStarted = function () {
    started = true;
  };

  window.addEventListener(
    'error',
    function (event) {
      var target = event.target;
      // Failed <script>/<link> loads fire error events on the element itself.
      if (target && target !== window && (target.tagName === 'SCRIPT' || target.tagName === 'LINK')) {
        showPanel('Could not load ' + (target.src || target.href || 'a game file') + '. Check your connection and reload.');
        return;
      }
      if (!started) showPanel(event.message || describe(event.error));
    },
    true,
  );

  window.addEventListener('unhandledrejection', function (event) {
    if (!started) showPanel(describe(event.reason));
  });

  function checkMounted() {
    var root = document.getElementById('root');
    if (!started && (!root || root.childNodes.length === 0)) {
      showPanel('The game did not start. This browser may be unsupported or a file failed to load.');
    }
  }

  window.addEventListener('load', function () {
    setTimeout(checkMounted, 4000);
  });
})();
