(function (global) {
  global.SiteDom = {
    get(id) {
      return document.getElementById(id);
    },
    getAll(selector, root = document) {
      return [...root.querySelectorAll(selector)];
    },
    setText(id, value, fallback = '—') {
      const element = this.get(id);
      if (element) element.textContent = value || fallback;
    }
  };
})(window);
