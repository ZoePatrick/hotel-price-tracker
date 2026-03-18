'use client';

import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Plus, Trash2, RefreshCw, ExternalLink, TrendingUp, TrendingDown } from 'lucide-react';

interface PricePoint {
  date: string;
  price: number;
}

interface Hotel {
  id: string;
  name: string;
  url: string;
  platform: 'google' | 'booking';
  currentPrice: number | null;
  priceHistory: PricePoint[];
  lastChecked: string;
}

export default function Home() {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [newUrl, setNewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedHotel, setSelectedHotel] = useState<Hotel | null>(null);

  useEffect(() => {
    loadHotels();
  }, []);

  const loadHotels = async () => {
    const res = await fetch('/api/hotels');
    if (res.ok) {
      const data = await res.json();
      setHotels(data);
    }
  };

  const addHotel = async () => {
    if (!newUrl) return;
    
    setLoading(true);
    const res = await fetch('/api/hotels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: newUrl })
    });
    
    if (res.ok) {
      setNewUrl('');
      await loadHotels();
    }
    setLoading(false);
  };

  const refreshHotel = async (id: string) => {
    setLoading(true);
    await fetch(`/api/hotels/${id}/refresh`, { method: 'POST' });
    await loadHotels();
    setLoading(false);
  };

  const deleteHotel = async (id: string) => {
    await fetch(`/api/hotels/${id}`, { method: 'DELETE' });
    await loadHotels();
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPriceChange = (hotel: Hotel) => {
    if (hotel.priceHistory.length < 2) return null;
    const current = hotel.priceHistory[hotel.priceHistory.length - 1].price;
    const previous = hotel.priceHistory[hotel.priceHistory.length - 2].price;
    const change = ((current - previous) / previous) * 100;
    return change;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            🏨 Hotel Preis-Tracker
          </h1>
          <p className="text-slate-400">
            Konkurrenz-Preise im Blick behalten. Trage einfach den Google Hotels oder Booking.com Link ein.
          </p>
        </div>

        {/* Add Hotel */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 mb-8">
          <div className="flex gap-4">
            <input
              type="text"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="https://www.google.com/travel/hotels/... oder https://www.booking.com/hotel/..."
              className="flex-1 bg-slate-900 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
            <button
              onClick={addHotel}
              disabled={loading || !newUrl}
              className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 disabled:opacity-50 text-white font-semibold px-6 py-3 rounded-lg flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              {loading ? 'Scraping...' : 'Hotel hinzufügen'}
            </button>
          </div>
          <p className="text-slate-500 text-sm mt-2">
            Unterstützt: Google Hotels, Booking.com
          </p>
        </div>

        {/* Hotel List */}
        <div className="grid gap-4">
          {hotels.map((hotel) => {
            const priceChange = getPriceChange(hotel);
            
            return (
              <div
                key={hotel.id}
                className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 hover:border-slate-600 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h2 className="text-xl font-semibold text-white">{hotel.name}</h2>
                      <span className={`text-xs px-2 py-1 rounded ${
                        hotel.platform === 'google' 
                          ? 'bg-blue-500/20 text-blue-400' 
                          : 'bg-orange-500/20 text-orange-400'
                      }`}>
                        {hotel.platform === 'google' ? 'Google' : 'Booking.com'}
                      </span>
                    </div>
                    
                    <a 
                      href={hotel.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-slate-400 hover:text-blue-400 text-sm flex items-center gap-1 mb-4"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Link öffnen
                    </a>
                    
                    <div className="flex items-center gap-4">
                      {hotel.currentPrice ? (
                        <>
                          <span className="text-3xl font-bold text-white">
                            {hotel.currentPrice.toFixed(2)} €
                          </span>
                          
                          {priceChange !== null && (
                            <span className={`flex items-center gap-1 ${
                              priceChange > 0 ? 'text-red-400' : 'text-green-400'
                            }`}>
                              {priceChange > 0 ? (
                                <><TrendingUp className="w-4 h-4" /> +{priceChange.toFixed(1)}%</>
                              ) : (
                                <><TrendingDown className="w-4 h-4" /> {priceChange.toFixed(1)}%</>
                              )}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-slate-500">Noch kein Preis</span>
                      )}
                    </div>
                    
                    <p className="text-slate-500 text-sm mt-2">
                      Letzte Prüfung: {formatDate(hotel.lastChecked)}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedHotel(hotel)}
                      className="p-2 text-slate-400 hover:text-white bg-slate-700 hover:bg-slate-600 rounded-lg"
                    >
                      📊 Verlauf
                    </button>
                    
                    <button
                      onClick={() => refreshHotel(hotel.id)}
                      disabled={loading}
                      className="p-2 text-slate-400 hover:text-white bg-slate-700 hover:bg-slate-600 rounded-lg"
                    >
                      <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                    
                    <button
                      onClick={() => deleteHotel(hotel.id)}
                      className="p-2 text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 rounded-lg"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {hotels.length === 0 && (
          <div className="text-center py-16 bg-slate-800/30 rounded-2xl border border-slate-700">
            <p className="text-slate-400 text-lg mb-2">Noch keine Hotels getrackt</p>
            <p className="text-slate-500">Füge oben einen Link hinzu, um zu starten</p>
          </div>
        )}

        {/* Price History Modal */}
        {selectedHotel && selectedHotel.priceHistory.length > 0 && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-slate-800 rounded-xl p-6 max-w-2xl w-full">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-white">{selectedHotel.name} - Preisverlauf</h3>
                <button
                  onClick={() => setSelectedHotel(null)}
                  className="text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
              
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={selectedHotel.priceHistory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis 
                      dataKey="date" 
                      stroke="#94a3b8"
                      tickFormatter={(value) => new Date(value).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}
                    />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                      labelFormatter={(value) => new Date(value).toLocaleString('de-DE')}
                      formatter={(value) => [`${value} €`, 'Preis']}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="price" 
                      stroke="#3b82f6" 
                      strokeWidth={2}
                      dot={{ fill: '#3b82f6' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}