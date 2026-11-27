import assert from "node:assert/strict";
import test from "node:test";
import {sanitizeClassicsHtml, sanitizeClassicsSvg} from "./html";
test("SVG uploads preserve vector paths and remove executable or external content",()=>{
 const svg=sanitizeClassicsSvg('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><path d="M0 0L10 10" fill="red"/><script>alert(1)</script><image href="https://example.com/a"/><foreignObject><p>unsafe</p></foreignObject><rect fill="url(https://example.com/x)"/></svg>');
 assert.ok(svg.includes('<path'));assert.ok(svg.includes('M0 0L10 10'));
 for(const bad of ['onload','<script','<image','foreignObject','https://example.com'])assert.ok(!svg.includes(bad),bad);
});
test("literary HTML preserves verses, emphasis, images and alignment",()=>{
 const source='<h2>آغاز</h2><p style="text-align: center"><mark>بیت نخست</mark><br><u>بیت دوم</u></p><img src="/uploads/a.png" alt="نگاره">';
 const html=sanitizeClassicsHtml(source);
 for(const expected of ['<h2>آغاز</h2>','<mark>بیت نخست</mark>','<u>بیت دوم</u>','text-align: center','src="/uploads/a.png"'])assert.ok(html.includes(expected),expected);
});
test("imported HTML cannot execute scripts, handlers or unsafe CSS",()=>{
 const html=sanitizeClassicsHtml('<script>alert(1)</script><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">نام</a><p style="background-image:url(javascript:alert(1));position:fixed;text-align:right">متن</p>');
 for(const bad of ['<script','onerror','javascript:','background-image','position:'])assert.ok(!html.includes(bad),bad);
 assert.ok(html.includes('text-align:right'));assert.ok(html.includes('متن'));
});
test("malformed HTML is repaired without deleting Persian text",()=>{
 const html=sanitizeClassicsHtml('<p>کیومرث <strong>شاه <em>ایران');assert.ok(html.includes('کیومرث'));assert.ok(html.includes('ایران'));assert.ok(html.endsWith('</p>'));
});
