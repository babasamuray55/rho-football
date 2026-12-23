import { useCallback, useEffect, useState } from "react";
import { refreshDesk } from "@/lib/football/desk";
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { LEAGUES, leagueName, teamLabel } from "@/lib/football/names";
import {
  MAX_GAP,
  MAX_ODDS,
  MIN_EV,
  MIN_GAP,
  MIN_ODDS,
  MODEL_WEIGHT,
  type Backtest,
  type DeskResponse,
  type Pick,
} from "@/lib/football/types";

const SIDES = ["1", "X", "2"] as const;

function pct(n: number): string {
  return `${Math.round(n * 100)}`;
}

function signed(n: number, digits = 1): string {
  const v = n * 100;
  return `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`;
}

function kick(_date: string, _time: string, ts: number): string {
  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(ts));
}

function money(n: number): string {
  return `${n > 0 ? "+" : ""}${n.toFixed(2)}`;
}

function quarterKelly(prob: number, odds: number): number {
  const b = odds - 1;
  if (b <= 0) return 0;
  return Math.max(0, Math.min(0.02, ((b * prob - (1 - prob)) / b) * 0.25));
}

export function Desk({ data }: { data: DeskResponse }) {
  const [tab, setTab] = useState<"slate" | "power" | "book">("slate");
  const [league, setLeague] = useState("ALL");
  const [pricedOnly, setPricedOnly] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [deskData, setDeskData] = useState(data);
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => setDeskData(data), [data]);

  const refresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      setDeskData(await refreshDesk());
    } catch {
      // Keep the last verified payload visible if a refresh fails.
    } finally {
      setRefreshing(false);
    }
  }, [refreshing]);
  useEffect(() => {
    const timer = window.setInterval(() => { void refresh(); }, 30 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const current = deskData;
  const flagged = current.picks.filter((pick) => pick.flag);
  const visible = current.picks
    .filter((pick) => (league === "ALL" || pick.league === league) && (!pricedOnly || pick.price))
    .slice(0, 36);
  const powerLeague = league === "ALL" ? "T1" : league;
  const table = current.teams[powerLeague] ?? [];
  const bt = current.backtest;
  const xgRows = current.dataStatus.reduce((sum, row) => sum + row.xgRows, 0);
  const resultRows = current.dataStatus.reduce((sum, row) => sum + row.resultRows, 0);
  const xgCoverage = resultRows ? xgRows / resultRows : 0;

  return (
    <main className="min-h-screen bg-bg text-fg">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:px-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs tracking-[0.28em] text-accent">MARJSIZ MASA</p>
              <h1 className="text-5xl font-semibold tracking-tight">RHO</h1>
            </div>
            <p className="max-w-48 text-right font-mono text-xs leading-relaxed text-muted">
              son maç {current.asOf.split("-").reverse().join(".")}
              <br />
              {current.mode === "snapshot" ? "sabit yedek veri" : current.mode === "mixed" ? "karışık kaynak · yedekli" : "ağdan alındı"}
              <br />
              {current.providerStatus === "fresh" ? "sağlayıcı verisi güncel" : current.providerStatus === "stale" ? "sağlayıcı damgası eski" : "sağlayıcı damgası bilinmiyor"}
            </p>
          </div>
          <p className="max-w-2xl text-lg leading-snug">
            Bahis şirketi skoru bilmez. Olasılığı fiyatlar, üstüne marj koyar. RHO marjı çıkarır ve onu
            bu sezonun xG gücüyle karşılaştırır.
          </p>
          <dl className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
            <Stat k="Ham xG log-loss" v={bt.logLossModel?.toFixed(3) ?? "–"} />
            <Stat k="Marjsız piyasa log-loss" v={bt.logLossMarket?.toFixed(3) ?? "–"} />
            <Stat k="İşaret defteri ROI" v={bt.roi == null ? "–" : signed(bt.roi)} tone={toneOf(bt.roi)} />
            <Stat k="Ort. CLV (n)" v={bt.avgClv == null ? "–" : `${signed(bt.avgClv)} · ${bt.clvOddsCount}`} tone={toneOf(bt.avgClv)} />
          </dl>
          <p className="max-w-3xl text-sm leading-relaxed text-muted">{verdict(bt)}</p>
          {current.providerStatus !== "fresh" && (
            <p className="border border-danger/50 px-3 py-2 text-xs leading-relaxed text-danger">
              {current.providerStatus === "stale" ? "Sağlayıcı verisinin yayın damgası izin verilen 36 saatlik aralığın dışında. Olasılıklar gösterilir; değer işaretleri kapalıdır." : "Sağlayıcı yayın damgası doğrulanamadı. Olasılıklar gösterilir; değer işaretleri kapalıdır."}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
            <div className="font-mono text-xs text-muted">
              xG kapsamı {Math.round(xgCoverage * 100)}% · {xgRows}/{resultRows} maç
              <span className="mx-2">·</span>
              sağlayıcı üretimi {current.providerGeneratedAt ? new Date(current.providerGeneratedAt).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" }) : "bilinmiyor"}
              {current.sourceAgeHours != null ? ` · ${current.sourceAgeHours.toFixed(1)} saat önce` : ""}
              <span className="mx-2">·</span>
              son indirme {new Date(current.fetchedAt).toLocaleTimeString("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" })}
            </div>
            <button type="button" onClick={() => void refresh()} disabled={refreshing} className="min-h-11 border border-line px-3 font-mono text-xs text-fg disabled:opacity-50">
              {refreshing ? "YENİLENİYOR…" : "VERİYİ YENİLE"}
            </button>
          </div>
          <details className="border-t border-line pt-3 text-sm">
            <summary className="min-h-11 cursor-pointer font-mono text-xs text-muted">VERİ KAYNAKLARI VE LİG BAZINDA KALİTE</summary>
            <div className="mt-2 grid gap-2">
              {current.dataStatus.map((status) => (
                <div key={status.id} className="grid gap-1 border border-line bg-surface p-3 text-xs sm:grid-cols-[5rem_1fr_1fr]">
                  <strong className="font-mono">{status.id}</strong>
                  <span className="text-muted">Son sonuç: {status.latestResultDate ?? "yok"} · xG {status.xgRows}/{status.resultRows} ({Math.round(status.xgCoverage * 100)}%)</span>
                  <span className="text-muted">{status.resultsSource} · {status.fixturesSource} · {status.oddsSource} · {status.pricedFixtures} fiyatlı fikstür</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">Sayfa açıkken 30 dakikada bir ve bu düğmeyle elle yenilenir. “Ağdan alındı” indirme işleminin başarılı olduğunu belirtir; maç verisinin anlık olduğu anlamına gelmez. Open-Matchday günlük derlenir. Sağlayıcı damgası eski/belirsizse veya veri yedekten geliyorsa RHO değer işareti üretmez.</p>
          </details>
        </div>
        <div className="h-px bg-accent" />
      </header>

      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-5 md:px-6">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Masa">
          <Tab on={tab === "slate"} onClick={() => setTab("slate")}>
            Fikstür
          </Tab>
          <Tab on={tab === "power"} onClick={() => setTab("power")}>
            Güç
          </Tab>
          <Tab on={tab === "book"} onClick={() => setTab("book")}>
            Defter
          </Tab>
          <span className="ml-auto font-mono text-xs text-muted">
            {flagged.length} işaret · {current.picks.filter((p) => p.watch).length} izle
          </span>
        </div>

        {tab === "slate" && (
          <>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <Chip on={league === "ALL"} onClick={() => setLeague("ALL")}>
                Tümü
              </Chip>
              {LEAGUES.map((item) => (
                <Chip key={item.id} on={league === item.id} onClick={() => setLeague(item.id)}>
                  {item.name}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                aria-pressed={pricedOnly}
                onClick={() => setPricedOnly((v) => !v)}
                className="min-h-11 border border-line px-3 font-mono text-xs tracking-wide text-fg"
              >
                {pricedOnly ? "Yalnızca fiyatlı" : "Bütün fikstür"}
              </button>
              <p className="font-mono text-xs text-muted">
                işaret eşiği karışım EV ≥ {Math.round(MIN_EV * 100)}% · oran {MIN_ODDS.toFixed(2)}–
                {MAX_ODDS.toFixed(2)}
              </p>
            </div>
            {flagged[0] && (league === "ALL" || flagged.some((pick) => pick.league === league)) && (
              <Hero pick={flagged.find((pick) => league === "ALL" || pick.league === league) ?? flagged[0]} />
            )}
            {visible.length === 0 ? (
              <Empty
                league={league}
                pricedOnly={pricedOnly}
                onShowAll={() => setPricedOnly(false)}
              />
            ) : (
              <ul className="border-t border-line">
                {visible.map((pick) => (
                  <MatchRow
                    key={pick.id}
                    pick={pick}
                    open={openId === pick.id}
                    onToggle={() => setOpenId(openId === pick.id ? null : pick.id)}
                  />
                ))}
              </ul>
            )}
          </>
        )}

        {tab === "power" && (
          <Power table={table} league={powerLeague} />
        )}

        {tab === "book" && <Book bt={bt} mounted={mounted} />}

        <footer className="border-t border-line pt-4 text-xs leading-relaxed text-muted">
          <p>
            Bu bir bahis tavsiyesi değildir. Şirketler sonucu önceden bilmez; RHO da bilmez. İşaret,{" "}
            {Math.round(MODEL_WEIGHT * 100)}% xG + {Math.round((1 - MODEL_WEIGHT) * 100)}% marjsız piyasa
            karışımıdır. Ham xG ile piyasa {Math.round(MIN_GAP * 100)}–{Math.round(MAX_GAP * 100)} puan
            arasındaysa ve oran aralığa sığıyorsa yazılır. Daha büyük ayrışma kadro/önceki sezon bilgisinin eksikliğinden
            veya model hatasından kaynaklanabilir; izlenir, otomatik işaretlenmez.
          </p>
          <p className="mt-2">
            Sonuçlar ve B365 açılış/kapanış: football-data.co.uk; xG tamamlaması, günlük derlenen Open-Matchday sonuç dosyaları; yaklaşan maç oranları Open-Matchday odds_1x2 dosyası. Kaynakların hiçbiri saniyelik canlı bahis akışı değildir.
          </p>
        </footer>
      </div>
    </main>
  );
}

function toneOf(n: number | null): "up" | "down" | "flat" {
  if (n == null || Math.abs(n) < 0.005) return "flat";
  return n > 0 ? "up" : "down";
}

function verdict(bt: Backtest): string {
  if (bt.logLossModel == null || bt.logLossMarket == null) return "Defter için yeterli maç yok.";
  const gap = bt.logLossMarket - bt.logLossModel;
  const score =
    gap > 0.005
      ? "Ham xG modeli bu örneklemde marjsız piyasa referansından daha düşük log-loss üretti."
      : gap < -0.005
        ? "Ham xG modeli bu örneklemde marjsız piyasa referansından daha yüksek log-loss üretti; piyasa modelin yakalayamadığı bilgi taşıyor olabilir."
        : "Ham model ile marjsız piyasa referansı bu örneklemde yakın sonuç verdi.";
  if (!bt.bets || bt.roi == null) return score;
  const cash =
    bt.roi < 0 && bt.avgClv != null && bt.avgClv > 0 && bt.clvOddsCount > 0
      ? ` Aynı kuralla ${bt.bets} bahis: oran CLV ${signed(bt.avgClv)} (n=${bt.clvOddsCount}), kasa ${signed(bt.roi)}. Kapanış lehine hareket, gerçekleşmiş kâr değildir.`
      : ` Aynı kuralla ${bt.bets} bahis, ROI ${signed(bt.roi)}. Geçmiş kasa, gelecek kasa değildir.`;
  return score + cash;
}

function Stat({ k, v, tone = "flat" }: { k: string; v: string; tone?: "up" | "down" | "flat" }) {
  const color = tone === "up" ? "text-accent" : tone === "down" ? "text-danger" : "text-fg";
  return (
    <div className="bg-bg px-3 py-3">
      <dt className="font-mono text-xs text-muted">{k}</dt>
      <dd className={`mt-1 font-mono text-2xl ${color}`}>{v}</dd>
    </div>
  );
}

function Tab({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={on}
      onClick={onClick}
      className={`min-h-11 px-3 font-medium ${on ? "bg-accent text-accent-fg" : "text-muted"}`}
    >
      {children}
    </button>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-11 shrink-0 border px-3 font-mono text-xs ${on ? "border-accent text-accent" : "border-line text-muted"}`}
    >
      {children}
    </button>
  );
}

function Hero({ pick }: { pick: Pick }) {
  const side = pick.bestSide ?? 0;
  const name = side === 0 ? teamLabel(pick.home) : side === 2 ? teamLabel(pick.away) : "beraberlik";
  return (
    <section className="border border-accent bg-surface px-4 py-4">
      <p className="font-mono text-xs tracking-widest text-accent">İŞARET · {leagueName(pick.league)}</p>
      <h2 className="mt-1 text-2xl font-semibold tracking-tight">
        {teamLabel(pick.home)}
        <span className="text-muted"> – </span>
        {teamLabel(pick.away)}
      </h2>
      <p className="mt-2 font-mono text-sm">
        {name} @ {pick.price ? pick.price[side].toFixed(2) : "–"}
        <span className="text-accent"> {pick.bestEv == null ? "" : signed(pick.bestEv)}</span>
        <span className="text-muted"> karışım</span>
        {pick.rawBestEv != null && (
          <span className="text-muted"> · ham xG {signed(pick.rawBestEv)} — o sayıya uyulmaz</span>
        )}
      </p>
      <p className="mt-2 text-sm text-muted">
        λ {pick.lambdaHome.toFixed(2)} – {pick.lambdaAway.toFixed(2)} · {kick(pick.date, pick.time, pick.ts)}
      </p>
    </section>
  );
}

function Empty({
  league,
  pricedOnly,
  onShowAll,
}: {
  league: string;
  pricedOnly: boolean;
  onShowAll: () => void;
}) {
  const name = league === "ALL" ? "bu pencerede" : leagueName(league);
  return (
    <div className="border border-line px-4 py-8">
      <p className="text-lg">
        {name} için {pricedOnly ? "açık fiyat yok" : "fikstür yok"}.
      </p>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
        Süper Lig kış arasındaysa oran dosyası da susar. Model olasılığı fiyat beklemeden de durur; filtreyi
        kapatınca görünür. Fiyatsız maça işaret konmaz.
      </p>
      {pricedOnly && (
        <button type="button" onClick={onShowAll} className="mt-4 min-h-11 bg-accent px-4 text-accent-fg">
          Model olasılıklarını göster
        </button>
      )}
    </div>
  );
}

function MatchRow({ pick, open, onToggle }: { pick: Pick; open: boolean; onToggle: () => void }) {
  const shown = pick.blend ?? pick.probs;
  const tag = pick.flag ? "İŞARET" : pick.watch ? "İZLE" : pick.price ? "PAS" : "FİYAT YOK";
  const tagClass = pick.flag
    ? "bg-accent text-accent-fg"
    : pick.watch
      ? "border border-danger text-danger"
      : "text-muted";
  return (
    <li className="border-b border-line">
      <button type="button" onClick={onToggle} aria-expanded={open} className="w-full px-1 py-4 text-left">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-mono text-xs text-muted">
            {kick(pick.date, pick.time, pick.ts)} · {leagueName(pick.league)}
          </p>
          <span className={`px-2 py-1 font-mono text-xs tracking-wide ${tagClass}`}>{tag}</span>
        </div>
        <div className="mt-2 flex items-baseline justify-between gap-3 text-lg">
          <span className="min-w-0 truncate font-medium">{teamLabel(pick.home)}</span>
          <span className="shrink-0 font-mono text-xs text-muted">
            λ {pick.lambdaHome.toFixed(2)}–{pick.lambdaAway.toFixed(2)}
          </span>
          <span className="min-w-0 truncate text-right font-medium">{teamLabel(pick.away)}</span>
        </div>
        <div className="mt-3 flex h-10 overflow-hidden font-mono text-xs">
          {shown.map((prob, index) => (
            <div
              key={SIDES[index]}
              style={{ width: `${prob * 100}%` }}
              className={`flex items-center justify-center ${
                index === 0 ? "bg-accent text-accent-fg" : index === 1 ? "bg-fg/15 text-fg" : "bg-danger text-bg"
              }`}
            >
              {prob >= 0.12 ? `${SIDES[index]} ${pct(prob)}` : ""}
            </div>
          ))}
        </div>
        <p className="mt-2 font-mono text-xs text-muted">{pick.blend ? "çubuk = karışım" : "çubuk = ham xG"}</p>
      </button>
      {open && <Detail pick={pick} />}
    </li>
  );
}

function Detail({ pick }: { pick: Pick }) {
  const side = pick.bestSide;
  return (
    <div className="border-t border-line bg-surface px-1 py-4">
      <div className="grid grid-cols-3 gap-2">
        {SIDES.map((label, index) => {
          const on = side === index;
          return (
            <div key={label} className={`border px-2 py-2 ${on && pick.flag ? "border-accent" : "border-line"}`}>
              <p className="font-mono text-xs text-muted">{label}</p>
              <p className="font-mono text-lg">{pct(pick.probs[index])}%</p>
              <p className="font-mono text-xs text-muted">
                adil {pick.fair ? `${pct(pick.fair[index])}%` : "–"}
                <br />
                karışım {pick.blend ? `${pct(pick.blend[index])}%` : "–"}
                <br />
                fiyat {pick.price ? pick.price[index].toFixed(2) : "–"}
                {pick.priceBook ? ` ${pick.priceBook[index]}` : ""}
                <br />
                EV {pick.ev ? signed(pick.ev[index]) : "–"}
              </p>
            </div>
          );
        })}
      </div>
      <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted">
        {signals(pick).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        {pick.topScores.map((score) => (
          <span key={`${score.h}-${score.a}`} className="border border-line px-2 py-2 font-mono text-xs">
            {score.h}-{score.a} {pct(score.p)}%
          </span>
        ))}
      </div>
      <p className="mt-4 font-mono text-xs text-muted">
        Üst 2.5 model {pct(pick.over25)}%{pick.overPrice ? ` · fiyat ${pick.overPrice.toFixed(2)} (karşı taraf yok, EV yok)` : ""}
        {" · "}KG {pct(pick.btts)}%{pick.bttsPrice ? ` · evet ${pick.bttsPrice.toFixed(2)}` : ""}
        {pick.overround != null ? ` · marj ${(pick.overround * 100).toFixed(1)}%` : ""}
      </p>
      {pick.flag && pick.bestSide != null && pick.blend && pick.price && (
        <p className="mt-2 font-mono text-xs text-accent">
          Çeyrek Kelly tavanı, 100 birimde{" "}
          {(quarterKelly(pick.blend[pick.bestSide], pick.price[pick.bestSide]) * 100).toFixed(1)} birim. Ölçek
          budur, emir değil.
        </p>
      )}
    </div>
  );
}

function signals(pick: Pick): string[] {
  const lines = [
    `Hücum ${pick.attackHome.toFixed(2)} / ${pick.attackAway.toFixed(2)}. Sızdırma ${pick.defenseHome.toFixed(2)} / ${pick.defenseAway.toFixed(2)}. xG kapsamı ${Math.round(pick.xgCoverage * 100)}%. 1.00 lig ortalaması; yüksek sızdırma daha çok xG verir.`,
  ];
  if ((pick.luckHome != null && Math.abs(pick.luckHome) >= 2) || (pick.luckAway != null && Math.abs(pick.luckAway) >= 2)) {
    lines.push(
      `Gol − xG: ${pick.luckHome?.toFixed(1) ?? "yok"} / ${pick.luckAway?.toFixed(1) ?? "yok"}. Yalnızca xG ölçülen maçlar hesaplanır.`,
    );
  }
  if (pick.restHome != null || pick.restAway != null) {
    lines.push(
      `Dinlenme ${pick.restHome ?? "–"} / ${pick.restAway ?? "–"} gün. Son 14 günde ${pick.congestionHome} / ${pick.congestionAway} maç. Etki bilinçli olarak küçük.`,
    );
  }
  if (pick.watch) {
    lines.push("Ham xG ile marjsız piyasa 12 puandan fazla ayrışıyor. Bu, modelin eksik prior riski olabilir; izlenir, işaretlenmez.");
  }
  lines.push(`Karar denetimi: ${pick.judgeReason}.`);
  return lines;
}

function Power({ table, league }: { table: DeskResponse["teams"][string]; league: string }) {
  return (
    <section>
      <h2 className="text-xl font-semibold">{leagueName(league)}</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Sıra puana göre. xGF/xGA ve Gol−xG yalnızca xG verisi bulunan maçları kapsar; xG bulunmayan maçlar sıfır sayılmaz.
      </p>
      <div className="mt-4 overflow-x-auto border border-line">
        <table className="w-full min-w-[40rem] text-left font-mono text-sm">
          <thead className="text-xs text-muted">
            <tr className="border-b border-line">
              {["#", "Takım", "O", "P", "xGF", "xGA", "Hücum", "Sızdırma", "Şans", "Şişme"].map((head) => (
                <th key={head} className="px-3 py-3 font-medium">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.map((row) => {
              const inflation = row.rankXg == null ? null : row.rankXg - row.rankPts;
              return (
                <tr key={row.team} className="border-b border-line last:border-b-0">
                  <td className="px-3 py-3 text-muted">{row.rankPts}</td>
                  <td className="px-3 py-3 font-sans font-medium">{teamLabel(row.team)}</td>
                  <td className="px-3 py-3">{row.played} <span className="text-muted">({row.xgPlayed} xG)</span></td>
                  <td className="px-3 py-3">{row.pts}</td>
                  <td className="px-3 py-3">{row.xgf?.toFixed(1) ?? "—"}</td>
                  <td className="px-3 py-3">{row.xga?.toFixed(1) ?? "—"}</td>
                  <td className="px-3 py-3">{row.attack.toFixed(2)}</td>
                  <td className="px-3 py-3">{row.defense.toFixed(2)}</td>
                  <td className={`px-3 py-3 ${row.luck != null && row.luck > 3 ? "text-danger" : row.luck != null && row.luck < -3 ? "text-accent" : ""}`}>
                    {row.luck == null ? "—" : `${row.luck > 0 ? "+" : ""}${row.luck.toFixed(1)}`}
                  </td>
                  <td className="px-3 py-3">
                    {inflation == null ? "—" : inflation > 0 ? `+${inflation}` : inflation}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Book({ bt, mounted }: { bt: Backtest; mounted: boolean }) {
  return (
    <section className="flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-semibold">Aynı kural, geçmiş maçlarda walk-forward</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          Her maçtan önce model yalnızca o maçtan önceki xG ile kurulur. Olasılık kalitesi için Avg varsa onun, yoksa B365 açılışının marjsız referansı kullanılır. Bahis ROI ve CLV ise B365 açılış/kapanış fiyatlarıyla hesaplanır. Düz 1 birim. {bt.scored} maçta log-loss ve üç sonuçlı (multiclass) Brier ölçüldü. ROI güven aralığı yaklaşık normal yaklaşımıdır; bağımsız bahis varsayımı kusurlu olabilir.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Mini k="Kazanç / Bahis" v={`${bt.wins}/${bt.bets || 0}`} />
        <Mini k="Kasa" v={money(bt.profit)} tone={toneOf(bt.profit)} />
        <Mini k="Ort. oran" v={bt.avgOdds?.toFixed(2) ?? "–"} />
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat k="ROI %95 yaklaşık aralık" v={bt.roiCiLow == null || bt.roiCiHigh == null ? "—" : `${signed(bt.roiCiLow)} / ${signed(bt.roiCiHigh)}`} />
        <Stat k="Multiclass Brier · model / piyasa" v={`${bt.brierModel?.toFixed(3) ?? "—"} / ${bt.brierMarket?.toFixed(3) ?? "—"}`} />
        <Stat k="Oran CLV · örneklem" v={`${bt.avgClv == null ? "—" : signed(bt.avgClv)} · n=${bt.clvOddsCount}`} tone={toneOf(bt.avgClv)} />
        <Stat k="No-vig CLV · örneklem" v={`${bt.avgClvProbability == null ? "—" : signed(bt.avgClvProbability)} · n=${bt.clvProbabilityCount}`} tone={toneOf(bt.avgClvProbability)} />
      </div>
      {mounted && bt.curve.length > 1 && (
        <div className="h-56 border border-line bg-surface px-2 py-3">
          <p className="px-2 font-mono text-xs text-muted">kümülatif birim</p>
          <ResponsiveContainer width="100%" height="86%">
            <LineChart data={bt.curve}>
              <XAxis dataKey="i" stroke="var(--color-muted)" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--color-muted)" fontSize={11} width={36} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-line)",
                  color: "var(--color-fg)",
                  fontFamily: "var(--font-mono)",
                  fontSize: 12,
                }}
              />
              <Line
                type="stepAfter"
                dataKey="profit"
                name="kasa"
                stroke={bt.profit >= 0 ? "var(--color-accent)" : "var(--color-danger)"}
                dot={false}
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      {mounted && bt.calibration.length > 0 && (
        <div className="h-64 border border-line bg-surface px-2 py-3">
          <p className="px-2 font-mono text-xs text-muted">kalibrasyon · soluk model, lime gerçekleşen</p>
          <ResponsiveContainer width="100%" height="88%">
            <BarChart data={bt.calibration}>
              <XAxis dataKey="label" stroke="var(--color-muted)" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="var(--color-muted)" fontSize={11} width={36} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-line)",
                  color: "var(--color-fg)",
                  fontFamily: "var(--font-mono)",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="predicted" name="model" fill="var(--color-muted)" />
              <Bar dataKey="actual" name="gerçek" fill="var(--color-accent)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      <div className="overflow-x-auto border border-line">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead className="font-mono text-xs text-muted">
            <tr className="border-b border-line">
              {["Lig", "n", "ROI", "CLV (n)"].map((head) => (
                <th key={head} className="px-3 py-3 font-medium">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bt.byLeague.map((row) => (
              <tr key={row.league} className="border-b border-line font-mono last:border-b-0">
                <td className="px-3 py-3 font-sans">{leagueName(row.league)}</td>
                <td className="px-3 py-3">{row.bets}</td>
                <td className={`px-3 py-3 ${toneClass(row.roi)}`}>{row.roi == null ? "–" : signed(row.roi)}</td>
                <td className="px-3 py-3">{row.clv == null ? "–" : `${signed(row.clv)} (${row.clvCount})`}</td>
              </tr>
            ))}
            <tr className="font-mono">
              <td className="px-3 py-3 font-sans">Üst/Alt 2.5</td>
              <td className="px-3 py-3">{bt.ou.bets}</td>
              <td className={`px-3 py-3 ${toneClass(bt.ou.roi)}`}>{bt.ou.roi == null ? "–" : signed(bt.ou.roi)}</td>
              <td className="px-3 py-3">{bt.ou.clv == null ? "–" : `${signed(bt.ou.clv)} (${bt.ou.clvCount})`}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div>
        <h3 className="font-medium">Son işaretler</h3>
        <ul className="mt-2 divide-y divide-line border-y border-line">
          {bt.recent.map((bet) => (
            <li key={`${bet.date}-${bet.match}-${bet.side}`} className="flex flex-wrap items-baseline justify-between gap-2 py-3 font-mono text-sm">
              <span className="text-muted">{bet.date.slice(5).replace("-", ".")}</span>
              <span className="min-w-0 flex-1 truncate font-sans">{labelMatch(bet.match)} · {bet.side} @ {bet.odds.toFixed(2)}</span>
              <span className={bet.won ? "text-accent" : "text-danger"}>{money(bet.pnl)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Mini({ k, v, tone = "flat" }: { k: string; v: string; tone?: "up" | "down" | "flat" }) {
  return (
    <div className="border border-line px-3 py-3">
      <p className="font-mono text-xs text-muted">{k}</p>
      <p className={`mt-1 font-mono text-2xl ${tone === "up" ? "text-accent" : tone === "down" ? "text-danger" : "text-fg"}`}>
        {v}
      </p>
    </div>
  );
}

function labelMatch(match: string): string {
  const [home, away] = match.split(" – ");
  if (!away) return match;
  return `${teamLabel(home)} – ${teamLabel(away)}`;
}

function toneClass(n: number | null): string {
  if (n == null || Math.abs(n) < 0.005) return "";
  return n > 0 ? "text-accent" : "text-danger";
}
