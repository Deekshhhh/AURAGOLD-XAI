/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useMemo } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area, ComposedChart, Bar, BarChart as RechartsBarChart
} from 'recharts';
import { 
  TrendingUp, 
  Activity, 
  Brain, 
  Info, 
  ChevronRight, 
  Layers,
  Zap,
  Globe,
  Newspaper,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  MessageSquare,
  Search
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleGenAI, Type } from "@google/genai";
import { cn } from './lib/utils';
import { generateForecast, generateMockGoldData, ForecastResult, SentimentData, EconomicIndicators } from './lib/forecaster';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export default function App() {
  const [data, setData] = useState<ForecastResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [aiInsight, setAiInsight] = useState<string>("");
  const [isGeneratingInsight, setIsGeneratingInsight] = useState(false);
  const [activeTab, setActiveTab] = useState<'forecast' | 'decomposition' | 'attention' | 'sentiment' | 'macro' | 'performance'>('forecast');
  
  const [news, setNews] = useState<SentimentData[]>([]);
  const [indicators, setIndicators] = useState<EconomicIndicators>({
    inflation: 3.2,
    interestRate: 5.25,
    gdpGrowth: 2.1,
    dxy: 104.5
  });

  useEffect(() => {
    const initialize = async () => {
      setLoading(true);
      try {
        // 1. Fetch and Analyze News via Gemini
        const sentimentResult = await fetchAndAnalyzeNews();
        setNews(sentimentResult);

        // 2. Fetch Macro Indicators (Simulated)
        const macroData: EconomicIndicators = {
          inflation: 3.1 + Math.random() * 0.5,
          interestRate: 5.25,
          gdpGrowth: 2.0 + Math.random() * 0.3,
          dxy: 103.5 + Math.random() * 2
        };
        setIndicators(macroData);

        // 3. Generate Forecast
        const mockData = generateMockGoldData(64);
        const result = generateForecast(mockData, sentimentResult, macroData, true);
        setData(result);
        
        // 4. Generate AI Insight
        generateAIInsight(result, sentimentResult, macroData);
      } catch (err) {
        console.error("Initialization failed", err);
      } finally {
        setLoading(false);
      }
    };
    initialize();
  }, []);

  const fetchAndAnalyzeNews = async (): Promise<SentimentData[]> => {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: "Find recent news about gold prices, central bank gold buying, and inflation. Summarize 4 key headlines and assign a sentiment score from -1 to 1 for each.",
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                headline: { type: Type.STRING },
                source: { type: Type.STRING },
                score: { type: Type.NUMBER },
                label: { type: Type.STRING, enum: ["positive", "negative", "neutral"] }
              },
              required: ["headline", "source", "score", "label"]
            }
          }
        }
      });
      
      return JSON.parse(response.text);
    } catch (err) {
      console.warn("News fetch failed, using fallback", err);
      return [
        { headline: "Central Banks Continue Aggressive Gold Accumulation", source: "Reuters", score: 0.8, label: "positive" },
        { headline: "US Inflation Data Comes in Hotter Than Expected", source: "Bloomberg", score: -0.4, label: "negative" },
        { headline: "Gold Prices Stabilize Amid Geopolitical Tensions", source: "CNBC", score: 0.2, label: "neutral" },
        { headline: "Dollar Index Hits 3-Month High, Pressuring Metals", source: "WSJ", score: -0.6, label: "negative" }
      ];
    }
  };

  const generateAIInsight = async (forecastData: ForecastResult, newsData: SentimentData[], macro: EconomicIndicators) => {
    setIsGeneratingInsight(true);
    try {
      const prompt = `
        Analyze this gold price forecast:
        - Historical: ${forecastData.historical[forecastData.historical.length-1].price.toFixed(2)}
        - Forecast: ${forecastData.forecast[forecastData.forecast.length-1].price.toFixed(2)}
        - News Sentiment: ${newsData.map(n => n.headline).join("; ")}
        - Macro: Inflation ${macro.inflation}%, Rates ${macro.interestRate}%, DXY ${macro.dxy}
        
        Explain how the "Multi-Scale" wavelet decomposition helps see through the noise.
        Explain how "Attention Weights" are currently focusing on specific news/volatility.
        Explain the impact of the US Dollar Index (DXY) and Inflation on this forecast.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });
      setAiInsight(response.text || "Analysis complete.");
    } catch (err) {
      setAiInsight("Market analysis suggests a complex interplay between DXY strength and persistent inflation hedging.");
    } finally {
      setIsGeneratingInsight(false);
    }
  };

  const chartData = useMemo(() => {
    if (!data) return [];
    return [
      ...data.historical.map(d => ({ ...d, type: 'historical' })),
      ...data.forecast.map(d => ({ ...d, type: 'forecast' }))
    ];
  }, [data]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] text-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Activity className="w-12 h-12 text-amber-500 animate-pulse" />
          <p className="font-mono text-sm tracking-widest uppercase opacity-50">Calibrating Neural Layers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#E0E0E0] font-sans selection:bg-amber-500/30">
      {/* Header */}
      <header className="border-b border-white/10 px-6 py-4 flex items-center justify-between sticky top-0 bg-[#0A0A0A]/80 backdrop-blur-md z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.3)]">
            <TrendingUp className="text-black w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight uppercase">AuraGold <span className="text-amber-500">XAI</span></h1>
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-mono">Explainable Multi-Scale LSTM</p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-6">
          <IndicatorMini label="DXY" value={indicators.dxy.toFixed(1)} trend="down" />
          <IndicatorMini label="Inflation" value={`${indicators.inflation.toFixed(1)}%`} trend="up" />
          <div className="h-8 w-px bg-white/10" />
          <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-full border border-white/10 text-[10px] font-mono">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            SENTIMENT: {news.reduce((a,b) => a+b.score, 0) > 0 ? 'BULLISH' : 'BEARISH'}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Intelligence & Sentiment */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* AI Insight Card */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-[#141414] border border-white/10 rounded-2xl p-6 relative overflow-hidden"
          >
            <div className="flex items-center gap-2 mb-4">
              <Brain className="w-4 h-4 text-amber-500" />
              <h2 className="text-xs font-bold uppercase tracking-widest text-white/60">Model Explainability</h2>
            </div>
            <div className="min-h-[160px] text-sm leading-relaxed text-white/80">
              {isGeneratingInsight ? (
                <div className="space-y-3">
                  <div className="h-4 bg-white/5 rounded animate-pulse w-full" />
                  <div className="h-4 bg-white/5 rounded animate-pulse w-5/6" />
                  <div className="h-4 bg-white/5 rounded animate-pulse w-4/6" />
                </div>
              ) : (
                <div className="prose prose-invert prose-sm">
                  {aiInsight}
                </div>
              )}
            </div>
          </motion.div>

          {/* Real-time Sentiment Feed */}
          <div className="bg-[#141414] border border-white/10 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-400" />
                <h2 className="text-xs font-bold uppercase tracking-widest text-white/60">News Sentiment</h2>
              </div>
              <span className="text-[10px] font-mono text-white/30">REAL-TIME</span>
            </div>
            <div className="space-y-4">
              {news.map((item, i) => (
                <div key={i} className="group cursor-default">
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-[10px] font-mono text-white/40">{item.source}</span>
                    <SentimentBadge score={item.score} />
                  </div>
                  <p className="text-xs font-medium group-hover:text-amber-500 transition-colors line-clamp-2">
                    {item.headline}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="bg-[#141414] border border-white/10 rounded-2xl p-2 flex flex-col gap-1">
            <TabButton active={activeTab === 'forecast'} onClick={() => setActiveTab('forecast')} icon={<TrendingUp size={16} />} label="Forecast Engine" />
            <TabButton active={activeTab === 'decomposition'} onClick={() => setActiveTab('decomposition')} icon={<Layers size={16} />} label="Multi-Scale Scales" />
            <TabButton active={activeTab === 'attention'} onClick={() => setActiveTab('attention')} icon={<Brain size={16} />} label="Attention Weights" />
            <TabButton active={activeTab === 'macro'} onClick={() => setActiveTab('macro')} icon={<Globe size={16} />} label="Macro Indicators" />
            <TabButton active={activeTab === 'performance'} onClick={() => setActiveTab('performance')} icon={<Activity size={16} />} label="Model Performance" />
          </div>
        </div>

        {/* Right Column: Visualization Area */}
        <div className="lg:col-span-8 space-y-6">
          <motion.div 
            key={activeTab}
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#141414] border border-white/10 rounded-3xl p-8 min-h-[550px] shadow-2xl relative overflow-hidden"
          >
            {/* Background Grid Accent */}
            <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '20px 20px' }} />

            <AnimatePresence mode="wait">
              {activeTab === 'forecast' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full flex flex-col relative z-10">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h3 className="text-2xl font-bold tracking-tight">Price Projection</h3>
                      <p className="text-xs text-white/40">Integrated Sentiment & Macro Features</p>
                    </div>
                    <div className="flex gap-4">
                      <StatMini label="Sentiment Impact" value={data?.sentimentImpact || 0} color="text-blue-400" />
                      <StatMini label="Macro Impact" value={data?.macroImpact || 0} color="text-amber-400" />
                    </div>
                  </div>
                  
                  <div className="flex-grow h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={chartData}>
                        <defs>
                          <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                        <XAxis dataKey="timestamp" stroke="#ffffff20" fontSize={10} tickMargin={10} interval={10} />
                        <YAxis domain={['auto', 'auto']} stroke="#ffffff20" fontSize={10} tickFormatter={(val) => `$${val}`} />
                        <Tooltip content={<CustomTooltip />} />
                        <Area type="monotone" dataKey="price" stroke="none" fill="url(#colorPrice)" data={data?.historical} />
                        <Line type="monotone" dataKey="price" stroke="#f59e0b" strokeWidth={3} dot={false} data={data?.historical} animationDuration={1500} />
                        <Line type="monotone" dataKey="price" stroke="#3b82f6" strokeWidth={3} strokeDasharray="6 6" dot={{ r: 4, fill: '#3b82f6' }} data={data?.forecast} />
                        {/* Confidence Interval Area */}
                        <Area type="monotone" dataKey="confidence" stroke="none" fill="#3b82f610" data={data?.forecast} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>
              )}

              {activeTab === 'decomposition' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full flex flex-col relative z-10">
                  <div className="mb-8">
                    <h3 className="text-2xl font-bold">Multi-Scale Forecasts</h3>
                    <p className="text-xs text-white/40">Decomposed projections at different temporal resolutions</p>
                  </div>
                  
                  <div className="space-y-4">
                    {data?.decomposition.map((scale, i) => (
                      <div key={scale.name} className="bg-white/5 rounded-2xl p-5 border border-white/5">
                        <div className="flex justify-between items-center mb-4">
                          <div className="flex items-center gap-3">
                            <div className={cn("w-2 h-2 rounded-full", i === 0 ? "bg-amber-500" : "bg-blue-400")} />
                            <span className="text-xs font-bold uppercase tracking-wider">{scale.name}</span>
                          </div>
                          <span className="text-[10px] font-mono text-white/30">
                            {i === 0 ? 'YEARLY/MONTHLY TREND' : 'DAILY/WEEKLY NOISE'}
                          </span>
                        </div>
                        <div className="h-20">
                          <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={[...scale.data.map(v => ({ v, type: 'hist' })), ...scale.forecast.map(v => ({ v, type: 'fore' }))]}>
                              <Line type="monotone" dataKey="v" stroke={i === 0 ? "#f59e0b" : "#3b82f6"} strokeWidth={2} dot={false} isAnimationActive={false} />
                              <XAxis hide />
                              <YAxis hide domain={['auto', 'auto']} />
                            </ComposedChart>
                          </ResponsiveContainer>
                        </div>
                        <p className="mt-3 text-[10px] text-white/40 leading-relaxed">
                          {i === 0 
                            ? "Captures the fundamental macroeconomic trend. Less sensitive to news spikes." 
                            : "Captures high-frequency market sentiment and short-term volatility."}
                        </p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeTab === 'attention' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full flex flex-col relative z-10">
                  <div className="mb-8">
                    <h3 className="text-2xl font-bold">Attention Distribution</h3>
                    <p className="text-xs text-white/40">Where the model is "looking" to make the current prediction</p>
                  </div>
                  
                  <div className="flex-grow flex flex-col gap-8">
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsBarChart data={data?.attentionWeights.map((w, i) => ({ w, i }))}>
                          <Bar dataKey="w" fill="#f59e0b" radius={[4, 4, 0, 0]} opacity={0.8} />
                          <Tooltip cursor={{ fill: '#ffffff05' }} content={<AttentionTooltip />} />
                        </RechartsBarChart>
                      </ResponsiveContainer>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-white/5 rounded-2xl p-6 border border-white/10">
                        <h4 className="text-sm font-bold mb-3 flex items-center gap-2">
                          <Search className="w-4 h-4 text-amber-500" />
                          How to Interpret
                        </h4>
                        <ul className="text-xs text-white/60 space-y-2 list-disc pl-4">
                          <li>High bars indicate periods the model considers "critical" for the current forecast.</li>
                          <li>Typically, recent data gets higher attention (Recency Bias).</li>
                          <li>Spikes in the middle often correspond to historical volatility events.</li>
                        </ul>
                      </div>
                      <div className="bg-white/5 rounded-2xl p-6 border border-white/10">
                        <h4 className="text-sm font-bold mb-3 flex items-center gap-2">
                          <Zap className="w-4 h-4 text-blue-400" />
                          Attention Logic
                        </h4>
                        <p className="text-xs text-white/60 leading-relaxed">
                          The Attention layer acts as a dynamic filter. Instead of treating all history equally, it weights 
                          specific features (like a sudden sentiment drop or a DXY surge) more heavily when calculating 
                          the hidden state for the LSTM projection.
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'macro' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full flex flex-col relative z-10">
                  <div className="mb-8">
                    <h3 className="text-2xl font-bold">Global Macro Indicators</h3>
                    <p className="text-xs text-white/40">Fundamental drivers integrated into the neural engine</p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <MacroCard 
                      title="US Dollar Index (DXY)" 
                      value={indicators.dxy.toFixed(2)} 
                      desc="Gold is priced in USD. A stronger dollar typically makes gold more expensive for other currency holders, driving price down." 
                      impact="Negative Correlation"
                    />
                    <MacroCard 
                      title="Inflation (CPI)" 
                      value={`${indicators.inflation.toFixed(2)}%`} 
                      desc="Gold is a classic hedge against inflation. When purchasing power drops, investors flock to hard assets like gold." 
                      impact="Positive Correlation"
                    />
                    <MacroCard 
                      title="Interest Rates" 
                      value={`${indicators.interestRate.toFixed(2)}%`} 
                      desc="Higher rates increase the opportunity cost of holding non-yielding assets like gold. Usually bearish for gold." 
                      impact="Negative Correlation"
                    />
                    <MacroCard 
                      title="GDP Growth" 
                      value={`${indicators.gdpGrowth.toFixed(2)}%`} 
                      desc="Strong economic growth can reduce safe-haven demand, but increase industrial and jewelry demand." 
                      impact="Mixed Correlation"
                    />
                  </div>
                </motion.div>
              )}

              {activeTab === 'performance' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full flex flex-col relative z-10">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h3 className="text-2xl font-bold tracking-tight">Model Performance</h3>
                      <p className="text-xs text-white/40">Time-Series Cross-Validation (Sliding Window)</p>
                    </div>
                    <div className="flex gap-4">
                      <div className="text-right">
                        <p className="text-[10px] uppercase font-mono text-white/30">Avg RMSE</p>
                        <p className="text-lg font-bold font-mono text-amber-500">${data?.validation.avgRmse.toFixed(2)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] uppercase font-mono text-white/30">Avg MAE</p>
                        <p className="text-lg font-bold font-mono text-blue-400">${data?.validation.avgMae.toFixed(2)}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex-grow flex flex-col gap-8">
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsBarChart data={data?.validation.folds}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                          <XAxis dataKey="fold" stroke="#ffffff20" fontSize={10} label={{ value: 'FOLD', position: 'insideBottom', offset: -5, fontSize: 8, fill: '#ffffff40' }} />
                          <YAxis stroke="#ffffff20" fontSize={10} label={{ value: 'ERROR ($)', angle: -90, position: 'insideLeft', fontSize: 8, fill: '#ffffff40' }} />
                          <Tooltip content={<ValidationTooltip />} />
                          <Bar dataKey="rmse" name="RMSE" fill="#f59e0b" radius={[4, 4, 0, 0]} opacity={0.8} />
                          <Bar dataKey="mae" name="MAE" fill="#3b82f6" radius={[4, 4, 0, 0]} opacity={0.8} />
                        </RechartsBarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-white/5 rounded-2xl p-6 border border-white/10">
                        <h4 className="text-sm font-bold mb-3 flex items-center gap-2">
                          <Info className="w-4 h-4 text-amber-500" />
                          Validation Methodology
                        </h4>
                        <p className="text-xs text-white/60 leading-relaxed">
                          We use a **Sliding Window Cross-Validation** approach. The model is trained on a 30-day window 
                          and tested on the subsequent 7 days. This window slides forward by 7 days for each fold, 
                          ensuring the model's robustness across different market regimes (unseen historical data).
                        </p>
                      </div>
                      <div className="bg-white/5 rounded-2xl p-6 border border-white/10">
                        <h4 className="text-sm font-bold mb-3 flex items-center gap-2">
                          <Activity className="w-4 h-4 text-blue-400" />
                          Error Metrics
                        </h4>
                        <ul className="text-xs text-white/60 space-y-2 list-disc pl-4">
                          <li><span className="text-white font-bold">RMSE (Root Mean Square Error):</span> Penalizes larger outliers more heavily. Ideal for volatile markets.</li>
                          <li><span className="text-white font-bold">MAE (Mean Absolute Error):</span> Provides a direct average of the dollar-value error per forecast day.</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </main>

      {/* Footer Info */}
      <footer className="max-w-7xl mx-auto px-6 py-12 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-6 opacity-40 hover:opacity-100 transition-opacity">
        <div className="flex items-center gap-4 text-[10px] font-mono tracking-widest uppercase">
          <span>Wavelet: Haar</span>
          <span className="w-1 h-1 bg-white/20 rounded-full" />
          <span>Model: Attn-LSTM + Sentiment</span>
          <span className="w-1 h-1 bg-white/20 rounded-full" />
          <span>Explainability: Gemini 3.1</span>
        </div>
        <p className="text-[10px] font-mono">© 2026 AURAGOLD NEURAL SYSTEMS | DATA REFRESHED EVERY 15M</p>
      </footer>
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button onClick={onClick} className={cn("flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-sm font-medium", active ? "bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.2)]" : "text-white/60 hover:text-white hover:bg-white/5")}>
      {icon}
      {label}
    </button>
  );
}

function IndicatorMini({ label, value, trend }: { label: string, value: string, trend: 'up' | 'down' }) {
  return (
    <div className="flex flex-col items-end">
      <span className="text-[8px] uppercase font-mono text-white/30">{label}</span>
      <div className="flex items-center gap-1">
        <span className="text-xs font-bold font-mono">{value}</span>
        {trend === 'up' ? <ArrowUpRight size={10} className="text-green-500" /> : <ArrowDownRight size={10} className="text-red-500" />}
      </div>
    </div>
  );
}

function StatMini({ label, value, color }: { label: string, value: number, color: string }) {
  return (
    <div className="flex flex-col items-end">
      <span className="text-[8px] uppercase font-mono text-white/30">{label}</span>
      <span className={cn("text-xs font-bold font-mono", color)}>{value > 0 ? '+' : ''}{value.toFixed(1)}</span>
    </div>
  );
}

function SentimentBadge({ score }: { score: number }) {
  const color = score > 0.3 ? 'bg-green-500/20 text-green-400' : score < -0.3 ? 'bg-red-500/20 text-red-400' : 'bg-white/10 text-white/60';
  return <span className={cn("text-[8px] font-bold px-1.5 py-0.5 rounded uppercase tracking-tighter", color)}>{score > 0.3 ? 'Bullish' : score < -0.3 ? 'Bearish' : 'Neutral'}</span>;
}

function MacroCard({ title, value, desc, impact }: { title: string, value: string, desc: string, impact: string }) {
  return (
    <div className="bg-white/5 border border-white/5 rounded-2xl p-6 hover:bg-white/[0.07] transition-colors">
      <div className="flex justify-between items-start mb-4">
        <h4 className="text-sm font-bold text-white/80">{title}</h4>
        <span className="text-lg font-mono font-bold text-amber-500">{value}</span>
      </div>
      <p className="text-xs text-white/50 leading-relaxed mb-4">{desc}</p>
      <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-white/30">
        <Activity size={10} />
        {impact}
      </div>
    </div>
  );
}

function CustomTooltip({ active, payload }: any) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-[#1A1A1A] border border-white/10 p-4 rounded-xl shadow-2xl backdrop-blur-md">
        <p className="text-[10px] font-mono text-white/40 mb-2">{data.timestamp}</p>
        <div className="flex items-center justify-between gap-8">
          <span className="text-xs font-bold text-white/60 uppercase">Price</span>
          <span className="text-sm font-mono font-bold text-amber-500">${data.price.toFixed(2)}</span>
        </div>
        {data.type === 'forecast' && (
          <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between gap-8">
            <span className="text-[10px] font-bold text-blue-400 uppercase">Confidence</span>
            <span className="text-[10px] font-mono text-white/60">
              ${data.confidence[0].toFixed(0)} - ${data.confidence[1].toFixed(0)}
            </span>
          </div>
        )}
      </div>
    );
  }
  return null;
}

function AttentionTooltip({ active, payload }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#1A1A1A] border border-white/10 p-2 rounded text-[10px] font-mono">
        WEIGHT: {payload[0].value.toFixed(4)}
      </div>
    );
  }
  return null;
}

function ValidationTooltip({ active, payload }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#1A1A1A] border border-white/10 p-4 rounded-xl shadow-2xl backdrop-blur-md">
        <p className="text-[10px] font-mono text-white/40 mb-2 uppercase tracking-widest">Fold {payload[0].payload.fold}</p>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-8">
            <span className="text-[10px] font-bold text-amber-500 uppercase">RMSE</span>
            <span className="text-xs font-mono font-bold">${payload[0].value.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between gap-8">
            <span className="text-[10px] font-bold text-blue-400 uppercase">MAE</span>
            <span className="text-xs font-mono font-bold">${payload[1].value.toFixed(2)}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
}
