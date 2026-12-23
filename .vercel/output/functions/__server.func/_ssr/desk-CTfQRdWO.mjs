import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
// node_modules/.nitro/vite/services/ssr/assets/desk-CTfQRdWO.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var getDesk_createServerFn_handler = createServerRpc({
	id: "cdd79affaf069715bc907ddd63a51c967878ed8093fbe0320f23a7f68abbe4e3",
	name: "getDesk",
	filename: "src/lib/football/desk.ts"
}, (opts) => getDesk.__executeServer(opts));
var getDesk = createServerFn({ method: "GET" }).handler(getDesk_createServerFn_handler, async () => {
	const { loadAndAnalyze } = await import("./analyze.server-Z39CVNUy.mjs");
	return loadAndAnalyze();
});
export { getDesk_createServerFn_handler };
