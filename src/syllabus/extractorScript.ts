// Runs inside the pdf viewer page (it already loads pdf.js). Text pieces on one row are joined in reading order; a wide gap becomes
// " | " so table columns stay apart. Posts "text:{pages, lines}" back, or "texterror:...".
export function extractorScript(base64: string) {
  return `(async function () {
    try {
      var binary = atob(${JSON.stringify(base64)});
      var bytes = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      var pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
      var lines = [];
      for (var n = 1; n <= pdf.numPages; n += 1) {
        var page = await pdf.getPage(n);
        var content = await page.getTextContent();
        var rows = [];
        content.items.forEach(function (item) {
          if (!item.str || !item.str.trim()) return;
          var y = item.transform[5];
          var row = rows.find(function (r) { return Math.abs(r.y - y) <= 3; });
          if (!row) { row = { y: y, parts: [] }; rows.push(row); }
          row.parts.push({ x: item.transform[4], w: item.width, s: item.str });
        });
        rows.sort(function (a, b) { return b.y - a.y; });
        rows.forEach(function (row) {
          row.parts.sort(function (a, b) { return a.x - b.x; });
          var text = '';
          row.parts.forEach(function (part, index) {
            if (index > 0) {
              var previous = row.parts[index - 1];
              var gap = part.x - (previous.x + previous.w);
              text += gap > 12 ? ' | ' : gap > 1 ? ' ' : '';
            }
            text += part.s;
          });
          lines.push(text);
        });
      }
      window.ReactNativeWebView.postMessage('text:' + JSON.stringify({ pages: pdf.numPages, lines: lines }));
    } catch (error) {
      window.ReactNativeWebView.postMessage('texterror:' + String((error && error.message) || error));
    }
  })(); true;`;
}
