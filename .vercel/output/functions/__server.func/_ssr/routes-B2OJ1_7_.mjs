import { i as __toESM } from "../_runtime.mjs";
import { d as require_jsx_runtime, f as require_react } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as Line, c as Tooltip, i as XAxis, n as LineChart, o as Bar, r as YAxis, s as ResponsiveContainer, t as BarChart } from "../_libs/recharts+[...].mjs";
import { a as MIN_ODDS, c as leagueName, i as MIN_GAP, l as teamLabel, n as MAX_GAP, o as MODEL_WEIGHT, r as MAX_ODDS, t as LEAGUES } from "./names-DtG_7RHT.mjs";
import { n as Route } from "./router-BnoyqmlQ.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-B2OJ1_7_.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var SIDES = [
	"1",
	"X",
	"2"
];
function pct(n) {
	return `${Math.round(n * 100)}`;
}
function signed(n, digits = 1) {
	const v = n * 100;
	return `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`;
}
function kick(date, time) {
	const [, month, day] = date.split("-");
	return `${day}.${month} ${time}`;
}
function money(n) {
	return `${n > 0 ? "+" : ""}${n.toFixed(2)}`;
}
function quarterKelly(prob, odds) {
	const b = odds - 1;
	if (b <= 0) return 0;
	return Math.max(0, Math.min(.02, (b * prob - (1 - prob)) / b * .25));
}
function Desk({ data }) {
	const [tab, setTab] = (0, import_react.useState)("slate");
	const [league, setLeague] = (0, import_react.useState)("ALL");
	const [pricedOnly, setPricedOnly] = (0, import_react.useState)(true);
	const [openId, setOpenId] = (0, import_react.useState)(null);
	const [mounted, setMounted] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => setMounted(true), []);
	const flagged = data.picks.filter((pick) => pick.flag);
	const visible = data.picks.filter((pick) => (league === "ALL" || pick.league === league) && (!pricedOnly || pick.price)).slice(0, 36);
	const powerLeague = league === "ALL" ? "T1" : league;
	const table = data.teams[powerLeague] ?? [];
	const bt = data.backtest;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "min-h-screen bg-bg text-fg",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "border-b border-line",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:px-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-end justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-xs tracking-[0.28em] text-accent",
							children: "MARJSIZ MASA"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-5xl font-semibold tracking-tight",
							children: "RHO"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "max-w-48 text-right font-mono text-xs leading-relaxed text-muted",
							children: [
								"son maç ",
								data.asOf.split("-").reverse().join("."),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
								data.live ? "canlı dosya" : "yedek dosya"
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "max-w-2xl text-lg leading-snug",
						children: "Bahis şirketi skoru bilmez. Olasılığı fiyatlar, üstüne marj koyar. RHO marjı çıkarır ve onu bu sezonun xG gücüyle karşılaştırır."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
						className: "grid grid-cols-2 gap-px bg-line sm:grid-cols-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								k: "Ham xG log-loss",
								v: bt.logLossModel?.toFixed(3) ?? "–"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								k: "Marjsız açılış",
								v: bt.logLossMarket?.toFixed(3) ?? "–"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								k: "İşaret defteri ROI",
								v: bt.roi == null ? "–" : signed(bt.roi),
								tone: toneOf(bt.roi)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								k: "Ort. CLV",
								v: bt.avgClv == null ? "–" : signed(bt.avgClv),
								tone: toneOf(bt.avgClv)
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "max-w-3xl text-sm leading-relaxed text-muted",
						children: verdict(bt)
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-px bg-accent" })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto flex max-w-6xl flex-col gap-5 px-4 py-5 md:px-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					role: "tablist",
					"aria-label": "Masa",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tab, {
							on: tab === "slate",
							onClick: () => setTab("slate"),
							children: "Fikstür"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tab, {
							on: tab === "power",
							onClick: () => setTab("power"),
							children: "Güç"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tab, {
							on: tab === "book",
							onClick: () => setTab("book"),
							children: "Defter"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "ml-auto font-mono text-xs text-muted",
							children: [
								flagged.length,
								" işaret · ",
								data.picks.filter((p) => p.watch).length,
								" izle"
							]
						})
					]
				}),
				tab === "slate" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2 overflow-x-auto pb-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
							on: league === "ALL",
							onClick: () => setLeague("ALL"),
							children: "Tümü"
						}), LEAGUES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
							on: league === item.id,
							onClick: () => setLeague(item.id),
							children: item.name
						}, item.id))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-pressed": pricedOnly,
							onClick: () => setPricedOnly((v) => !v),
							className: "min-h-11 border border-line px-3 font-mono text-xs tracking-wide text-fg",
							children: pricedOnly ? "Yalnızca fiyatlı" : "Bütün fikstür"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-mono text-xs text-muted",
							children: [
								"işaret eşiği karışım EV ≥ ",
								Math.round(3),
								"% · oran ",
								1.55.toFixed(2),
								"–",
								3.6.toFixed(2)
							]
						})]
					}),
					flagged[0] && (league === "ALL" || flagged.some((pick) => pick.league === league)) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Hero, { pick: flagged.find((pick) => league === "ALL" || pick.league === league) ?? flagged[0] }),
					visible.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Empty, {
						league,
						pricedOnly,
						onShowAll: () => setPricedOnly(false)
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "border-t border-line",
						children: visible.map((pick) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MatchRow, {
							pick,
							open: openId === pick.id,
							onToggle: () => setOpenId(openId === pick.id ? null : pick.id)
						}, pick.id))
					})
				] }),
				tab === "power" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Power, {
					table,
					league: powerLeague
				}),
				tab === "book" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Book, {
					bt,
					mounted
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
					className: "border-t border-line pt-4 text-xs leading-relaxed text-muted",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
						"Bu bir bahis tavsiyesi değildir. Şirketler sonucu önceden bilmez; RHO da bilmez. İşaret,",
						" ",
						Math.round(MODEL_WEIGHT * 100),
						"% xG + ",
						Math.round((1 - MODEL_WEIGHT) * 100),
						"% marjsız piyasa karışımıdır. Ham xG ile piyasa ",
						Math.round(MIN_GAP * 100),
						"–",
						Math.round(MAX_GAP * 100),
						" puan arasındaysa ve oran aralığa sığıyorsa yazılır. Daha büyük ayrışma eksik prior’dur (kadro, geçen sezon) — izlenir, oynanmaz."
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2",
						children: "Sonuçlar ve kapanış oranları: football-data.co.uk. Fikstür: open-matchday. xG bu sezonun ölçülen şut değeridir; gol serisi modele girmez."
					})]
				})
			]
		})]
	});
}
function toneOf(n) {
	if (n == null || Math.abs(n) < .005) return "flat";
	return n > 0 ? "up" : "down";
}
function verdict(bt) {
	if (bt.logLossModel == null || bt.logLossMarket == null) return "Defter için yeterli maç yok.";
	const gap = bt.logLossMarket - bt.logLossModel;
	const score = gap > .005 ? "Ham xG modeli bu örnekte marjsız açılıştan daha isabetli." : gap < -.005 ? "Ham xG modeli bu örnekte marjsız Bet365 açılışından daha kötü. Piyasa, 16 maçlık xG’nin görmediği priori hâlâ taşıyor." : "Ham model ile marjsız açılış bu örnekte başa baş.";
	if (!bt.bets || bt.roi == null) return score;
	return score + (bt.roi < 0 && (bt.avgClv ?? 0) > 0 ? ` Aynı kuralla ${bt.bets} bahis: CLV artı, kasa ${signed(bt.roi)}. Kapanış lehine, sonuç yememiş. Bu henüz kenar değil.` : ` Aynı kuralla ${bt.bets} bahis, ROI ${signed(bt.roi)}. Geçmiş kasa, gelecek kasa değildir.`);
}
function Stat({ k, v, tone = "flat" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-bg px-3 py-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
			className: "font-mono text-xs text-muted",
			children: k
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
			className: `mt-1 font-mono text-2xl ${tone === "up" ? "text-accent" : tone === "down" ? "text-danger" : "text-fg"}`,
			children: v
		})]
	});
}
function Tab({ on, onClick, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		role: "tab",
		"aria-selected": on,
		onClick,
		className: `min-h-11 px-3 font-medium ${on ? "bg-accent text-accent-fg" : "text-muted"}`,
		children
	});
}
function Chip({ on, onClick, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		onClick,
		className: `min-h-11 shrink-0 border px-3 font-mono text-xs ${on ? "border-accent text-accent" : "border-line text-muted"}`,
		children
	});
}
function Hero({ pick }) {
	const side = pick.bestSide ?? 0;
	const name = side === 0 ? teamLabel(pick.home) : side === 2 ? teamLabel(pick.away) : "beraberlik";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "border border-accent bg-surface px-4 py-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "font-mono text-xs tracking-widest text-accent",
				children: ["İŞARET · ", leagueName(pick.league)]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
				className: "mt-1 text-2xl font-semibold tracking-tight",
				children: [
					teamLabel(pick.home),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-muted",
						children: " – "
					}),
					teamLabel(pick.away)
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 font-mono text-sm",
				children: [
					name,
					" @ ",
					pick.price ? pick.price[side].toFixed(2) : "–",
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-accent",
						children: [" ", pick.bestEv == null ? "" : signed(pick.bestEv)]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-muted",
						children: " karışım"
					}),
					pick.rawBestEv != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-muted",
						children: [
							" · ham xG ",
							signed(pick.rawBestEv),
							" — o sayıya uyulmaz"
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-sm text-muted",
				children: [
					"λ ",
					pick.lambdaHome.toFixed(2),
					" – ",
					pick.lambdaAway.toFixed(2),
					" · ",
					kick(pick.date, pick.time)
				]
			})
		]
	});
}
function Empty({ league, pricedOnly, onShowAll }) {
	const name = league === "ALL" ? "bu pencerede" : leagueName(league);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "border border-line px-4 py-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-lg",
				children: [
					name,
					" için ",
					pricedOnly ? "açık fiyat yok" : "fikstür yok",
					"."
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 max-w-xl text-sm leading-relaxed text-muted",
				children: "Süper Lig kış arasındaysa oran dosyası da susar. Model olasılığı fiyat beklemeden de durur; filtreyi kapatınca görünür. Fiyatsız maça işaret konmaz."
			}),
			pricedOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: onShowAll,
				className: "mt-4 min-h-11 bg-accent px-4 text-accent-fg",
				children: "Model olasılıklarını göster"
			})
		]
	});
}
function MatchRow({ pick, open, onToggle }) {
	const shown = pick.blend ?? pick.probs;
	const tag = pick.flag ? "İŞARET" : pick.watch ? "İZLE" : pick.price ? "PAS" : "FİYAT YOK";
	const tagClass = pick.flag ? "bg-accent text-accent-fg" : pick.watch ? "border border-danger text-danger" : "text-muted";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
		className: "border-b border-line",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: onToggle,
			"aria-expanded": open,
			className: "w-full px-1 py-4 text-left",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-mono text-xs text-muted",
						children: [
							kick(pick.date, pick.time),
							" · ",
							leagueName(pick.league)
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `px-2 py-1 font-mono text-xs tracking-wide ${tagClass}`,
						children: tag
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex items-baseline justify-between gap-3 text-lg",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "min-w-0 truncate font-medium",
							children: teamLabel(pick.home)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "shrink-0 font-mono text-xs text-muted",
							children: [
								"λ ",
								pick.lambdaHome.toFixed(2),
								"–",
								pick.lambdaAway.toFixed(2)
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "min-w-0 truncate text-right font-medium",
							children: teamLabel(pick.away)
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-3 flex h-10 overflow-hidden font-mono text-xs",
					children: shown.map((prob, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						style: { width: `${prob * 100}%` },
						className: `flex items-center justify-center ${index === 0 ? "bg-accent text-accent-fg" : index === 1 ? "bg-fg/15 text-fg" : "bg-danger text-bg"}`,
						children: prob >= .12 ? `${SIDES[index]} ${pct(prob)}` : ""
					}, SIDES[index]))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 font-mono text-xs text-muted",
					children: pick.blend ? "çubuk = karışım" : "çubuk = ham xG"
				})
			]
		}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Detail, { pick })]
	});
}
function Detail({ pick }) {
	const side = pick.bestSide;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "border-t border-line bg-surface px-1 py-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-3 gap-2",
				children: SIDES.map((label, index) => {
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `border px-2 py-2 ${side === index && pick.flag ? "border-accent" : "border-line"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-xs text-muted",
								children: label
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-mono text-lg",
								children: [pct(pick.probs[index]), "%"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-mono text-xs text-muted",
								children: [
									"adil ",
									pick.fair ? `${pct(pick.fair[index])}%` : "–",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
									"karışım ",
									pick.blend ? `${pct(pick.blend[index])}%` : "–",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
									"fiyat ",
									pick.price ? pick.price[index].toFixed(2) : "–",
									pick.priceBook ? ` ${pick.priceBook[index]}` : "",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
									"EV ",
									pick.ev ? signed(pick.ev[index]) : "–"
								]
							})
						]
					}, label);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-4 space-y-2 text-sm leading-relaxed text-muted",
				children: signals(pick).map((line) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: line }, line))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 flex flex-wrap gap-2",
				children: pick.topScores.map((score) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "border border-line px-2 py-2 font-mono text-xs",
					children: [
						score.h,
						"-",
						score.a,
						" ",
						pct(score.p),
						"%"
					]
				}, `${score.h}-${score.a}`))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-4 font-mono text-xs text-muted",
				children: [
					"Üst 2.5 model ",
					pct(pick.over25),
					"%",
					pick.overPrice ? ` · fiyat ${pick.overPrice.toFixed(2)} (karşı taraf yok, EV yok)` : "",
					" · ",
					"KG ",
					pct(pick.btts),
					"%",
					pick.bttsPrice ? ` · evet ${pick.bttsPrice.toFixed(2)}` : "",
					pick.overround != null ? ` · marj ${(pick.overround * 100).toFixed(1)}%` : ""
				]
			}),
			pick.flag && pick.bestSide != null && pick.blend && pick.price && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 font-mono text-xs text-accent",
				children: [
					"Çeyrek Kelly tavanı, 100 birimde",
					" ",
					(quarterKelly(pick.blend[pick.bestSide], pick.price[pick.bestSide]) * 100).toFixed(1),
					" birim. Ölçek budur, emir değil."
				]
			})
		]
	});
}
function signals(pick) {
	const lines = [`Hücum ${pick.attackHome.toFixed(2)} / ${pick.attackAway.toFixed(2)}. Sızdırma ${pick.defenseHome.toFixed(2)} / ${pick.defenseAway.toFixed(2)}. 1 lig ortalaması; yüksek sızdırma daha çok gol yer.`];
	if (Math.abs(pick.luckHome) >= 2 || Math.abs(pick.luckAway) >= 2) lines.push(`Gol − xG: ${pick.luckHome.toFixed(1)} / ${pick.luckAway.toFixed(1)}. Bitiricilik şansı modele eklenmez. Piyasa bazen bu şansı fiyatlar; RHO fiyatlamaz.`);
	if (pick.restHome != null || pick.restAway != null) lines.push(`Dinlenme ${pick.restHome ?? "–"} / ${pick.restAway ?? "–"} gün. Son 14 günde ${pick.congestionHome} / ${pick.congestionAway} maç. Etki bilinçli olarak küçük.`);
	if (pick.watch) lines.push("Ham xG ile marjsız piyasa 12 puandan fazla ayrışıyor. Bu, gizli bilgi değil; modelin eksik priori. İzlenir, işaretlenmez.");
	return lines;
}
function Power({ table, league }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "text-xl font-semibold",
			children: leagueName(league)
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-1 max-w-2xl text-sm text-muted",
			children: "Sıra puana göre. Şişme, puan sırası ile xG sırası arasındaki fark. Artıysa tabela süreci şişiriyor."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-4 overflow-x-auto border border-line",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
				className: "w-full min-w-[40rem] text-left font-mono text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
					className: "text-xs text-muted",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
						className: "border-b border-line",
						children: [
							"#",
							"Takım",
							"O",
							"P",
							"xGF",
							"xGA",
							"Hücum",
							"Sızdırma",
							"Şans",
							"Şişme"
						].map((head) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
							className: "px-3 py-3 font-medium",
							children: head
						}, head))
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: table.map((row) => {
					const inflation = row.rankXg - row.rankPts;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-line last:border-b-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3 text-muted",
								children: row.rankPts
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3 font-sans font-medium",
								children: teamLabel(row.team)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3",
								children: row.played
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3",
								children: row.pts
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3",
								children: row.xgf.toFixed(1)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3",
								children: row.xga.toFixed(1)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3",
								children: row.attack.toFixed(2)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3",
								children: row.defense.toFixed(2)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
								className: `px-3 py-3 ${row.luck > 3 ? "text-danger" : row.luck < -3 ? "text-accent" : ""}`,
								children: [row.luck > 0 ? "+" : "", row.luck.toFixed(1)]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3",
								children: inflation > 0 ? `+${inflation}` : inflation
							})
						]
					}, row.team);
				}) })]
			})
		})
	] });
}
function Book({ bt, mounted }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "flex flex-col gap-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-xl font-semibold",
				children: "Aynı kural, geçmiş sezon"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 max-w-3xl text-sm leading-relaxed text-muted",
				children: [
					"Her maçtan önce model yalnızca o maçtan önceki xG ile kurulur. Fiyat Bet365 açılışıdır, kapanış değildir. Bahis, bugün fikstürde kullanılan eşiğin aynısıdır: karışım, ",
					MIN_ODDS.toFixed(2),
					"–",
					MAX_ODDS.toFixed(2),
					" oran, ",
					Math.round(MIN_GAP * 100),
					"–",
					Math.round(MAX_GAP * 100),
					" puan ayrışma. Düz 1 birim. ",
					bt.scored,
					" maçta log-loss ölçüldü."
				]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-3 sm:grid-cols-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mini, {
						k: "Bahis",
						v: `${bt.wins}/${bt.bets || 0}`
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mini, {
						k: "Kasa",
						v: money(bt.profit),
						tone: toneOf(bt.profit)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mini, {
						k: "Ort. oran",
						v: bt.avgOdds?.toFixed(2) ?? "–"
					})
				]
			}),
			mounted && bt.curve.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "h-56 border border-line bg-surface px-2 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "px-2 font-mono text-xs text-muted",
					children: "kümülatif birim"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
					width: "100%",
					height: "86%",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(LineChart, {
						data: bt.curve,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
								dataKey: "i",
								stroke: "var(--color-muted)",
								fontSize: 11,
								tickLine: false,
								axisLine: false
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
								stroke: "var(--color-muted)",
								fontSize: 11,
								width: 36,
								tickLine: false,
								axisLine: false
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, { contentStyle: {
								background: "var(--color-surface)",
								border: "1px solid var(--color-line)",
								color: "var(--color-fg)",
								fontFamily: "var(--font-mono)",
								fontSize: 12
							} }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
								type: "stepAfter",
								dataKey: "profit",
								name: "kasa",
								stroke: bt.profit >= 0 ? "var(--color-accent)" : "var(--color-danger)",
								dot: false,
								strokeWidth: 2
							})
						]
					})
				})]
			}),
			mounted && bt.calibration.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "h-64 border border-line bg-surface px-2 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "px-2 font-mono text-xs text-muted",
					children: "kalibrasyon · soluk model, lime gerçekleşen"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
					width: "100%",
					height: "88%",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
						data: bt.calibration,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
								dataKey: "label",
								stroke: "var(--color-muted)",
								fontSize: 11,
								tickLine: false,
								axisLine: false
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
								stroke: "var(--color-muted)",
								fontSize: 11,
								width: 36,
								tickLine: false,
								axisLine: false
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, { contentStyle: {
								background: "var(--color-surface)",
								border: "1px solid var(--color-line)",
								color: "var(--color-fg)",
								fontFamily: "var(--font-mono)",
								fontSize: 12
							} }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
								dataKey: "predicted",
								name: "model",
								fill: "var(--color-muted)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
								dataKey: "actual",
								name: "gerçek",
								fill: "var(--color-accent)"
							})
						]
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-x-auto border border-line",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full min-w-[36rem] text-left text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
						className: "font-mono text-xs text-muted",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
							className: "border-b border-line",
							children: [
								"Lig",
								"n",
								"ROI",
								"CLV"
							].map((head) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-3 py-3 font-medium",
								children: head
							}, head))
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", { children: [bt.byLeague.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-line font-mono last:border-b-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3 font-sans",
								children: leagueName(row.league)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3",
								children: row.bets
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: `px-3 py-3 ${toneClass(row.roi)}`,
								children: row.roi == null ? "–" : signed(row.roi)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3",
								children: row.clv == null ? "–" : signed(row.clv)
							})
						]
					}, row.league)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "font-mono",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3 font-sans",
								children: "Üst/Alt 2.5"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3",
								children: bt.ou.bets
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: `px-3 py-3 ${toneClass(bt.ou.roi)}`,
								children: bt.ou.roi == null ? "–" : signed(bt.ou.roi)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-3",
								children: bt.ou.clv == null ? "–" : signed(bt.ou.clv)
							})
						]
					})] })]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "font-medium",
				children: "Son işaretler"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-2 divide-y divide-line border-y border-line",
				children: bt.recent.map((bet) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex flex-wrap items-baseline justify-between gap-2 py-3 font-mono text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-muted",
							children: bet.date.slice(5).replace("-", ".")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "min-w-0 flex-1 truncate font-sans",
							children: [
								labelMatch(bet.match),
								" · ",
								bet.side,
								" @ ",
								bet.odds.toFixed(2)
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: bet.won ? "text-accent" : "text-danger",
							children: money(bet.pnl)
						})
					]
				}, `${bet.date}-${bet.match}-${bet.side}`))
			})] })
		]
	});
}
function Mini({ k, v, tone = "flat" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "border border-line px-3 py-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "font-mono text-xs text-muted",
			children: k
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: `mt-1 font-mono text-2xl ${tone === "up" ? "text-accent" : tone === "down" ? "text-danger" : "text-fg"}`,
			children: v
		})]
	});
}
function labelMatch(match) {
	const [home, away] = match.split(" – ");
	if (!away) return match;
	return `${teamLabel(home)} – ${teamLabel(away)}`;
}
function toneClass(n) {
	if (n == null || Math.abs(n) < .005) return "";
	return n > 0 ? "text-accent" : "text-danger";
}
function Home() {
	const data = Route.useLoaderData();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Desk, { data });
}
export { Home as component };
