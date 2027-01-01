// world-airport-database.com Pages middleware
// 1) www -> apex 301 redirect
// 2) Injects the AdSense consent banner + loader into every HTML page.
//    The AdSense script (ca-pub-9094916118868532) is loaded ONLY after the
//    visitor grants consent (pattern: tiroltourismus PR #300/#308).
//    Consent is stored in localStorage + a first-party cookie
//    (wad-consent, Domain=.world-airport-database.com on the parent domain).
//
// Prerequisite (Cloudflare dashboard, not code):
//   www.world-airport-database.com must be added as a Custom Domain
//   to the Cloudflare Pages project "airportdb". Porkbun DNS already
//   points www (CNAME) to airportdb.pages.dev; do not change DNS.
//
// Deploy note: deploy.sh runs `wrangler pages deploy dist/` from the
// repo root, so Wrangler picks up this functions/ directory alongside
// dist/. Apex and *.pages.dev hosts are not redirected (hostname check).

var CONSENT_SNIPPET = '<script>' +
  'window.__wadLoadAdsense=function(){' +
    'if(document.querySelector("script[data-wad-adsense]"))return;' +
    'var s=document.createElement("script");s.async=true;s.crossOrigin="anonymous";s.dataset.wadAdsense="1";' +
    's.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9094916118868532";' +
    'document.head.appendChild(s);};' +
  'window.__wadConsentGet=function(){' +
    'try{var m=document.cookie.match(/(?:^|; )wad-consent=(granted|denied)/);if(m)return m[1];}catch(e){}' +
    'try{return localStorage.getItem("wad-consent");}catch(e){return null;}};' +
  'window.__wadConsentSet=function(value){' +
    'try{localStorage.setItem("wad-consent",value);}catch(e){}' +
    'try{var domain=/(^|\\.)world-airport-database\\.com$/.test(location.hostname)?"; Domain=.world-airport-database.com":"";' +
    'document.cookie="wad-consent="+value+"; Path=/; Max-Age=31536000; SameSite=Lax"+domain;}catch(e){}};' +
  'if(window.__wadConsentGet()==="granted")window.__wadLoadAdsense();' +
  'document.addEventListener("DOMContentLoaded",function(){' +
    'var stored=window.__wadConsentGet();if(stored){window.__wadConsentSet(stored);return;}' +
    'var box=document.createElement("div");box.id="wadConsent";box.setAttribute("role","dialog");box.setAttribute("aria-live","polite");' +
    'box.style.cssText="position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;max-width:560px;margin:auto;background:#0B1D3A;color:#fff;padding:16px;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,.35);font:14px/1.45 system-ui,sans-serif";' +
    'box.innerHTML="<p style=\\"margin:0 0 12px\\">We use Google AdSense for advertising. Ads and their cookies load only with your consent.</p>";' +
    'var row=document.createElement("div");row.style.cssText="display:flex;gap:10px;flex-wrap:wrap";' +
    'var acc=document.createElement("button");acc.type="button";acc.textContent="Accept";acc.style.cssText="background:#2ca4dc;color:#fff;border:0;padding:10px 16px;border-radius:8px;cursor:pointer";' +
    'var dec=document.createElement("button");dec.type="button";dec.textContent="Decline";dec.style.cssText="background:#333;color:#fff;border:1px solid #666;padding:10px 16px;border-radius:8px;cursor:pointer";' +
    'var priv=document.createElement("a");priv.href="/privacy/";priv.textContent="Privacy Policy";priv.style.cssText="color:#fff;align-self:center";' +
    'function choose(v){window.__wadConsentSet(v);box.remove();if(v==="granted")window.__wadLoadAdsense();}' +
    'acc.addEventListener("click",function(){choose("granted");});' +
    'dec.addEventListener("click",function(){choose("denied");});' +
    'row.appendChild(acc);row.appendChild(dec);row.appendChild(priv);box.appendChild(row);document.body.appendChild(box);' +
  '});' +
  '<\/script>';

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === "www.world-airport-database.com") {
    url.hostname = "world-airport-database.com";
    url.protocol = "https:";
    return Response.redirect(url.toString(), 301);
  }
  // Legacy country slug: countries.js once listed "Us Virgin Islands"
  // (slug us-virgin-islands) while airport data uses "U.S. Virgin Islands"
  // (slug u-s-virgin-islands). Redirect the old country URL permanently.
  if (url.pathname === "/countries/us-virgin-islands" || url.pathname === "/countries/us-virgin-islands/") {
    url.pathname = "/countries/u-s-virgin-islands/";
    return Response.redirect(url.toString(), 301);
  }
  const response = await context.next();
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) return response;
  return new HTMLRewriter()
    .on("body", {
      element(element) {
        element.append(CONSENT_SNIPPET, { html: true });
      },
    })
    .transform(response);
}
