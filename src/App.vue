<script setup lang="ts">
// 页面路由由 pages.json 管理，这里统一基础样式。
</script>

<style>
page {
  --ink: #203f35;
  --accent: #216953;
  --muted: #596e65;
  --line: #e1e9e2;
  --soft: #e6f1e9;
  --radius: 18px;
  --shadow: 0 3px 12px #264e3910;
  --gutter: 28px;
  background: #f7f8f3;
  color: var(--ink);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 15px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
view, text, button { box-sizing: border-box; }
page button {
  margin: 0;
  min-height: 44px;
  padding: 10px 15px;
  border-radius: 12px;
  font: inherit;
  font-size: 14px;
  line-height: 1.6;
  color: var(--accent);
  background: var(--soft);
  cursor: pointer;
  touch-action: manipulation;
  transition: background-color .15s, box-shadow .15s, filter .15s;
}
page button::after { border: 0; }
button[disabled] { cursor: default; }
button:focus-visible { outline: 3px solid #a56b34; outline-offset: 3px; }
button:not([disabled]):active { filter: brightness(.92); }
.mb-primary { background: var(--accent); color: white; font-weight: 600; }
@media (hover: hover) {
  .mb-primary:not([disabled]):hover { background: #185540; }
}
.mb-page {
  min-height: 100vh;
  min-height: 100dvh;
  max-width: 800px;
  margin: 0 auto;
  padding: env(safe-area-inset-top) max(var(--gutter), env(safe-area-inset-right)) calc(32px + env(safe-area-inset-bottom)) max(var(--gutter), env(safe-area-inset-left));
  overflow-wrap: anywhere;
}
.mb-wide { max-width: 1040px; }
.mb-brand { display: flex; align-items: center; gap: 8px; font-size: 22px; font-weight: 700; letter-spacing: -.5px; }
.mb-brand image { width: 32px; height: 32px; }
.mb-panel {
  background: white;
  padding: 24px;
  border-radius: var(--radius);
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  margin-bottom: 18px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.mb-panel.error button, .mb-panel.empty > button, .mb-title + text + .mb-primary { margin-top: 12px; }
.mb-title { display: block; font-size: 18px; font-weight: 600; margin-bottom: 12px; }
.mb-muted { display: block; color: var(--muted); font-size: 14px; line-height: 1.75; }
@media (max-width: 720px) {
  page { --gutter: 16px; --radius: 16px; }
  .mb-brand { font-size: 20px; }
  .mb-brand image { width: 28px; height: 28px; }
  .mb-panel { padding: 17px; margin-bottom: 14px; }
  .mb-panel.error button, .mb-panel.empty > button, .mb-title + text + .mb-primary { margin-top: 12px; }
.mb-title { font-size: 17px; }
}
@media (max-width: 360px) {
  page { --gutter: 12px; }
  .mb-panel { padding: 13px; }
}
@media (prefers-reduced-motion: reduce) {
  button { transition: none; }
}
</style>
