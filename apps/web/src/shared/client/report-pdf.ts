export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

type OpenPrintReportWindowInput = {
  title: string;
  bodyHtml: string;
};

export function openPrintReportWindow(input: OpenPrintReportWindowInput): boolean {
  const popup = window.open("about:blank", "_blank", "width=960,height=1280");
  if (!popup) return false;

  const html = `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <title>${escapeHtml(input.title)}</title>
    <style>
      @page { size: A4; margin: 16mm; }
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; line-height: 1.45; }
      h1,h2,h3,p,ul { margin: 0; }
      .wrap { display: flex; flex-direction: column; gap: 16px; }
      .card { border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px; }
      .muted { color: #475569; font-size: 12px; }
      .title { font-size: 24px; font-weight: 700; }
      .sub { font-size: 14px; color: #334155; }
      .badge { display: inline-block; font-size: 12px; background: #f1f5f9; padding: 4px 8px; border-radius: 999px; }
      img { width: 100%; border-radius: 12px; border: 1px solid #cbd5e1; object-fit: cover; }
      ul { padding-left: 18px; display: flex; flex-direction: column; gap: 8px; }
      .notice { font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 10px; }
      .grid { display: grid; gap: 10px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    </style>
  </head>
  <body>
    <div class="wrap">${input.bodyHtml}</div>
    <script>window.onload = () => { window.print(); };</script>
  </body>
</html>`;

  try {
    popup.document.open();
    popup.document.write(html);
    popup.document.close();
  } catch {
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const blobUrl = URL.createObjectURL(blob);
    popup.location.href = blobUrl;
    setTimeout(() => URL.revokeObjectURL(blobUrl), 15_000);
  }

  return true;
}

