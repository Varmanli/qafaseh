import DOMPurify from "isomorphic-dompurify";
export function sanitizeClassicsSvg(value: string): string {
 const svg=DOMPurify.sanitize(value,{
  USE_PROFILES:{svg:true},
  FORBID_TAGS:["foreignObject","script","style","image","use","a","animate","animateMotion","animateTransform","set"],
  FORBID_ATTR:["style","href","xlink:href"],
 });
 return svg.replace(/\s[\w:-]+="[^"]*url\(\s*(?!#)[^"]*"/gi, "");
}
export function sanitizeClassicsHtml(value: string): string {
 const html=DOMPurify.sanitize(value,{ALLOWED_TAGS:["p","br","strong","b","em","i","u","s","del","sub","sup","code","pre","mark","h1","h2","h3","h4","h5","h6","ul","ol","li","blockquote","hr","a","img","div","span"],ALLOWED_ATTR:["href","src","alt","title","target","rel","id","class","style","data-story-character","width","height"]});
 return html.replace(/style="([^"]*)"/gi,(_match,styles:string)=>{
 const safe=styles.split(";").map(rule=>rule.trim()).filter(rule=>/^(?:text-align:\s*(?:left|right|center|justify)|(?:background-)?color:\s*#[0-9a-f]{3,8}|font-weight:\s*(?:bold|normal|[1-9]00))$/i.test(rule));
 return safe.length ? `style="${safe.join(";")}"` : "";
 });
}
