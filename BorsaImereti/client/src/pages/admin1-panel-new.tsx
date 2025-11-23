import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { ref, onValue, set } from 'firebase/database';
import { database } from '@/lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import type { Stock, AdminActivity } from '@shared/schema';
import { KBSOM_UMBRELLA_STOCKS } from '@shared/schema';
import { Plus, Minus, LogOut, TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { updateStockPrice } from '@/lib/stockUtils';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ChartTooltip } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ChartTooltip);

export default function Admin1Panel() {
  const [, setLocation] = useLocation();
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [activities, setActivities] = useState<AdminActivity[]>([]);
  const [chartTimeRange, setChartTimeRange] = useState<'1h' | '24h' | '7d'>('24h');
  const { toast } = useToast();

  useEffect(() => {
    const stocksRef = ref(database, 'stocks');
    onValue(stocksRef, (snapshot) => {
      if (snapshot.exists()) {
        const stocksData = snapshot.val();
        const stocksArray = Object.values(stocksData) as Stock[];
        setStocks(stocksArray.sort((a, b) => a.code.localeCompare(b.code)));
      }
    });

    const actRef = ref(database, 'activities');
    onValue(actRef, (snapshot) => {
      if (snapshot.exists()) {
        const actData = snapshot.val();
        const actArray = Object.values(actData) as AdminActivity[];
        setActivities(actArray.filter(a => a.adminType === 'admin1').sort((a, b) => b.timestamp - a.timestamp));
      }
    });

    return () => {};
  }, []);

  const handlePriceChange = async (stock: Stock, increase: boolean) => {
    const percentStr = prompt(
      `${stock.code} için ${increase ? 'artış' : 'azalış'} yüzdesi (-10 ile +10):`,
      increase ? '5' : '-5'
    );

    if (!percentStr) return;

    const percent = parseFloat(percentStr);
    if (isNaN(percent) || percent < -10 || percent > 10) {
      toast({
        variant: 'destructive',
        title: 'Geçersiz Yüzde',
        description: 'Lütfen -10 ile +10 arasında bir değer girin.',
      });
      return;
    }

    try {
      await updateStockPrice(stock.id, percent);

      const actId = Date.now().toString();
      const actRef = ref(database, `activities/${actId}`);
      await set(actRef, {
        id: actId,
        adminCode: 'admin1',
        adminType: 'admin1',
        action: 'price_change',
        details: {
          stockId: stock.id,
          stockCode: stock.code,
          percentChange: percent,
          newPrice: stock.price * (1 + percent / 100)
        },
        timestamp: Date.now()
      } as AdminActivity);

      toast({
        title: '✅ Fiyat Güncellendi',
        description: `${stock.code}: %${percent > 0 ? '+' : ''}${percent.toFixed(2)}`,
        className: 'border-primary/30',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Hata',
        description: 'Fiyat güncellenirken hata oluştu.',
      });
    }
  };

  const getChartData = (stock: Stock) => {
    let data = [...stock.history];
    if (chartTimeRange === '1h') data = data.slice(-12);
    else if (chartTimeRange === '24h') data = data.slice(-20);
    return data;
  };

  const handleLogout = () => {
    setLocation('/');
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-primary/20 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-primary uppercase">Admin 1</h1>
            <p className="text-sm text-muted-foreground">Fiyat Manipülasyon</p>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={handleLogout}
            className="border-destructive/50"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="flex gap-2 sticky top-20 z-10 bg-background pb-4">
              <Button variant={chartTimeRange === '1h' ? 'default' : 'outline'} size="sm" onClick={() => setChartTimeRange('1h')}>1H</Button>
              <Button variant={chartTimeRange === '24h' ? 'default' : 'outline'} size="sm" onClick={() => setChartTimeRange('24h')}>24H</Button>
              <Button variant={chartTimeRange === '7d' ? 'default' : 'outline'} size="sm" onClick={() => setChartTimeRange('7d')}>7D</Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {stocks.map((stock) => {
                const isPositive = stock.changePercent >= 0;
                return (
                  <Card key={stock.id} className="border-primary/20 hover-elevate overflow-visible" data-testid={`card-stock-${stock.id}`}>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div className="min-w-0 flex-1">
                          <CardTitle className="text-base">{stock.code}</CardTitle>
                          <p className="text-xs text-muted-foreground truncate">{stock.name}</p>
                        </div>
                        <div className={`text-right ${isPositive ? 'text-primary' : 'text-destructive'}`}>
                          {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="text-center py-2 bg-primary/10 rounded border border-primary/20">
                        <p className="text-xs text-muted-foreground">Fiyat</p>
                        <p className="text-2xl font-bold text-primary font-mono">{stock.price.toFixed(2)}₼</p>
                        <p className={`text-sm font-mono ${isPositive ? 'text-primary' : 'text-destructive'}`}>
                          {isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%
                        </p>
                      </div>

                      <div className="h-12 -mx-4">
                        <Line data={{ labels: getChartData(stock).map(() => ''), datasets: [{ data: getChartData(stock), borderColor: 'rgb(0, 255, 153)', backgroundColor: 'rgba(0, 255, 153, 0.1)', borderWidth: 2, pointRadius: 0, tension: 0.4 }] }} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { enabled: false } }, scales: { x: { display: false }, y: { display: false } } }} />
                      </div>

                      <div className="flex gap-2">
                        <Button onClick={() => handlePriceChange(stock, false)} variant="outline" className="flex-1 gap-1 border-destructive/50 text-destructive text-xs" data-testid={`button-decrease-${stock.id}`}>
                          <Minus className="w-3 h-3" />
                          Azalt
                        </Button>
                        <Button onClick={() => handlePriceChange(stock, true)} className="flex-1 gap-1 text-xs" data-testid={`button-increase-${stock.id}`}>
                          <Plus className="w-3 h-3" />
                          Artır
                        </Button>
                      </div>

                      {stock.id === 'ZEUSC' && <p className="text-xs text-primary/70 text-center">⚡ Zeus etkisi aktif</p>}
                      {KBSOM_UMBRELLA_STOCKS.includes(stock.id) && <p className="text-xs text-primary/70 text-center">🏢 KBSOM çatısı</p>}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          <div>
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Activity className="w-4 h-4" />
                  Aktivite Logları
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {activities.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">Henüz aktivite yok</p>
                  ) : (
                    activities.slice(0, 20).map((act) => (
                      <div key={act.id} className="text-xs border-b border-border/30 pb-2 last:border-0">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-primary">{act.details.stockCode}</span>
                          <span className={act.details.percentChange > 0 ? 'text-primary' : 'text-destructive'}>
                            {act.details.percentChange > 0 ? '+' : ''}{act.details.percentChange.toFixed(2)}%
                          </span>
                        </div>
                        <div className="text-muted-foreground mt-1">
                          {new Date(act.timestamp).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
