/** Cloudflare Worker entry point. Static files are served from the assets
 * binding; everything else is rendered by vinext. Shelf keeps all personal
 * data in the visitor's browser, so the Worker needs no other bindings. */
import handler from "vinext/server/app-router-entry";

export default handler;
