/**
 * The site's earlier cookie banners, read once in each browser that holds their answer, before the analytics bootstrap
 * runs (an inline script in the root layout's <head>):
 *
 * - "Essential only" (`manic_cookie_consent` with analytics off, or `cookie-consent` = `declined`) carries as a refusal of
 *   everything through Plausible's own flag, `plausible_ignore` = `true`, which the library reads as an answer that
 *   turns every purpose off: no count, no bar, and the footer's line says nothing is counted. Only where the browser
 *   holds no answer to the new choices yet.
 * - A yes to the earlier banner carries nothing: it was given to other words, so the new bar asks.
 * - Either way the earlier keys go, with the cookies the earlier banners and the vendors they loaded set
 *   (`manic_consent`, `manic_analytics`, `manic_marketing`, `manic_functional`, `_ga`, `_ga_<id>`, `_clck`, `_clsk`), so a
 *   visitor who answers the new bar starts from no identifier.
 *
 * Nothing runs where the browser holds neither earlier key, so a later yes to the new bar keeps its cookies. Where
 * storage refuses the write, the earlier keys stay, so the refusal is carried at a later load.
 *
 * @module lib/analytics/legacy
 */
export const LEGACY_ANSWER_SCRIPT = `(function(){try{
var s=window.localStorage,a=s.getItem('manic_cookie_consent'),b=s.getItem('cookie-consent');
if(a===null&&b===null)return;
var no=b==='declined',kept=true;
if(a!==null){try{var p=JSON.parse(a);if(p&&p.preferences&&p.preferences.analytics===false)no=true;}catch(e){}}
if(no&&s.getItem('analytics_consent_purposes')===null){try{s.setItem('plausible_ignore','true');}catch(e){kept=false;}}
if(kept){s.removeItem('manic_cookie_consent');s.removeItem('cookie-consent');}
}catch(e){}
try{
var h=location.hostname,parts=h.split('.'),doms=['',h,'.'+h];
if(parts.length>2)doms.push('.'+parts.slice(-2).join('.'));
document.cookie.split(';').forEach(function(c){
var n=c.split('=')[0].trim();
if(!/^(_ga(_.+)?|_clck|_clsk|manic_(consent|analytics|marketing|functional))$/.test(n))return;
doms.forEach(function(d){document.cookie=n+'=; Max-Age=0; path=/'+(d?'; domain='+d:'');});
});
}catch(e){}})();`;
