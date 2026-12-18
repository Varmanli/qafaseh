const url = process.argv[2];
if (!url) throw new Error("Provide one Ganjoor page URL");
const html = await fetch(url, { headers: { "user-agent": "Ghafaseh Shahnameh caption review/1.0" } }).then(response => response.text());
const visible = html
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "\n")
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "\n")
  .replace(/<br\s*\/?\s*>/gi, "\n")
  .replace(/<\/(?:p|div|h[1-6]|li|tr|td|summary)>/gi, "\n")
  .replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;|&#160;/g, " ").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
const lines = visible.split(/\r?\n/).map(line => line.replace(/\s+/g, " ").trim()).filter(Boolean);
console.log(lines.slice(0, 130).join("\n"));
