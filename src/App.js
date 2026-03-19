import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import "./App.css";

const COINS = ["bitcoin", "ethereum", "solana", "cardano", "dogecoin", "ripple", "polkadot", "chainlink", "avalanche-2", "matic-network"];

const COIN_SYMBOLS = {
  bitcoin: "BTC", ethereum: "ETH", solana: "SOL", cardano: "ADA",
  dogecoin: "DOGE", ripple: "XRP", polkadot: "DOT", chainlink: "LINK",
  "avalanche-2": "AVAX", "matic-network": "MATIC",
};

const fmt = (n) =>
  !n ? "$0" :
  n >= 1e9 ? `$${(n / 1e9).toFixed(2)}B` :
  n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` :
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtPrice = (n) =>
  !n ? "$0.00" : n < 1 ? `$${n.toFixed(4)}` : `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function App() {
  const [coins, setCoins] = useState([]);
  const [selected, setSelected] = useState("bitcoin");
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [range, setRange] = useState(7);

  const fetchCoins = useCallback(async () => {
    try {
      const { data } = await axios.get(
        `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${COINS.join(",")}&order=market_cap_desc&sparkline=false&price_change_percentage=24h`
      );
      setCoins(data);
      setLastUpdated(new Date());
      setLoading(false);
    } catch (e) {
      setLoading(false);
    }
  }, []);

  const fetchChart = useCallback(async (coinId, days) => {
    setChartLoading(true);
    try {
      const { data } = await axios.get(
        `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=${days}`
      );
      const formatted = data.prices.map(([ts, price]) => ({
        date: new Date(ts).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" }),
        price: parseFloat(price.toFixed(4)),
      }));
      const step = Math.max(1, Math.floor(formatted.length / 60));
      setChartData(formatted.filter((_, i) => i % step === 0));
    } catch (e) {}
    setChartLoading(false);
  }, []);

  useEffect(() => { fetchCoins(); const t = setInterval(fetchCoins, 60000); return () => clearInterval(t); }, [fetchCoins]);
  useEffect(() => { fetchChart(selected, range); }, [selected, range, fetchChart]);

  const selectedCoin = coins.find((c) => c.id === selected);
  const isPositive = selectedCoin?.price_change_percentage_24h >= 0;

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <div className="logo">◈ CRYPTEX</div>
          <span className="tagline">Mercado en tiempo real</span>
        </div>
        {lastUpdated && (
          <div className="last-updated">
            Actualizado: {lastUpdated.toLocaleTimeString("es-AR")}
          </div>
        )}
      </header>

      <main className="main">
        {loading ? (
          <div className="loading-screen">
            <div className="spinner" />
            <p>Cargando mercado...</p>
          </div>
        ) : (
          <>
            {selectedCoin && (
              <section className="hero">
                <div className="hero-info">
                  <img src={selectedCoin.image} alt={selectedCoin.name} className="coin-img-large" />
                  <div>
                    <h1 className="coin-name-large">{selectedCoin.name}</h1>
                    <span className="coin-symbol-large">{COIN_SYMBOLS[selected]}</span>
                  </div>
                  <div className="hero-price">
                    <span className="price-large">{fmtPrice(selectedCoin.current_price)}</span>
                    <span className={`change-badge ${isPositive ? "pos" : "neg"}`}>
                      {isPositive ? "▲" : "▼"} {Math.abs(selectedCoin.price_change_percentage_24h).toFixed(2)}%
                    </span>
                  </div>
                  <div className="hero-stats">
                    <div className="stat"><span className="stat-label">Cap. de mercado</span><span className="stat-val">{fmt(selectedCoin.market_cap)}</span></div>
                    <div className="stat"><span className="stat-label">Vol. 24h</span><span className="stat-val">{fmt(selectedCoin.total_volume)}</span></div>
                    <div className="stat"><span className="stat-label">Máx. 24h</span><span className="stat-val">{fmtPrice(selectedCoin.high_24h)}</span></div>
                    <div className="stat"><span className="stat-label">Mín. 24h</span><span className="stat-val">{fmtPrice(selectedCoin.low_24h)}</span></div>
                  </div>
                </div>

                <div className="chart-container">
                  <div className="chart-header">
                    <span className="chart-title">Precio histórico</span>
                    <div className="range-btns">
                      {[{l:"7D",v:7},{l:"30D",v:30},{l:"90D",v:90}].map(({l,v}) => (
                        <button key={v} className={`range-btn ${range===v?"active":""}`} onClick={() => setRange(v)}>{l}</button>
                      ))}
                    </div>
                  </div>
                  {chartLoading ? (
                    <div className="chart-loading"><div className="spinner small" /></div>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={isPositive ? "#00e8a2" : "#ff5e5e"} stopOpacity={0.3} />
                            <stop offset="95%" stopColor={isPositive ? "#00e8a2" : "#ff5e5e"} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="date" tick={{ fill: "#666", fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                        <YAxis tick={{ fill: "#666", fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v >= 1000 ? (v/1000).toFixed(0)+"k" : v}`} width={60} />
                        <Tooltip
                          contentStyle={{ background: "#1a1a2e", border: "1px solid #333", borderRadius: 8, color: "#fff" }}
                          formatter={(v) => [fmtPrice(v), "Precio"]}
                        />
                        <Area type="monotone" dataKey="price" stroke={isPositive ? "#00e8a2" : "#ff5e5e"} strokeWidth={2} fill="url(#grad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </section>
            )}

            <section className="table-section">
              <h2 className="section-title">Top 10 Criptomonedas</h2>
              <div className="table-wrapper">
                <table className="coin-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Moneda</th>
                      <th>Precio</th>
                      <th>24h %</th>
                      <th>Cap. mercado</th>
                      <th>Volumen 24h</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coins.map((coin, i) => {
                      const pos = coin.price_change_percentage_24h >= 0;
                      return (
                        <tr key={coin.id} className={`coin-row ${selected === coin.id ? "active" : ""}`} onClick={() => setSelected(coin.id)}>
                          <td className="rank">{i + 1}</td>
                          <td className="coin-cell">
                            <img src={coin.image} alt={coin.name} className="coin-img" />
                            <div>
                              <span className="coin-name">{coin.name}</span>
                              <span className="coin-sym">{COIN_SYMBOLS[coin.id]}</span>
                            </div>
                          </td>
                          <td className="price">{fmtPrice(coin.current_price)}</td>
                          <td className={`change ${pos ? "pos" : "neg"}`}>
                            {pos ? "▲" : "▼"} {Math.abs(coin.price_change_percentage_24h).toFixed(2)}%
                          </td>
                          <td className="muted">{fmt(coin.market_cap)}</td>
                          <td className="muted">{fmt(coin.total_volume)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
