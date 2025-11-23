import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { ResponsiveContainer, LineChart, Line } from 'recharts';
import type { Stock, AdminActivity } from '@shared/schema';
import { KBSOM_UMBRELLA_STOCKS, ZEUS_COMPANY_AFFECTED_STOCKS } from '@shared/schema';
import { mockStore } from '@/lib/mockStore';
import { Plus, Minus, LogOut, TrendingUp, TrendingDown, Activity } from 'lucide-react';

export default function Admin1Panel() {
  const [, setLocation] = useLocation();
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [activities, setActivities] = useState<AdminActivity[]>([]);
  const [chartTimeRange, setChartTimeRange] = useState<'1h' | '24h' | '7d'>('24h');
  const { toast } = useToast();

  useEffect(() => {
    setStocks([...mockStore.getAllStocks()]);
    setActivities(mockStore.getActivities('admin1').slice(0, 20));

    const unsubStocks = mockStore.subscribe('stocks', () => {
      setStocks([...mockStore.getAllStocks()]);
    });

    const unsubAct = mockStore.subscribe('activities', () => {
      setActivities(mockStore.getActivities('admin1').slice(0, 20));
    });

    return () => {
      unsubStocks();
      unsubAct();
    };
  }, []);


  const handlePriceChange = (stock: Stock, increase: boolean) => {
    const percentStr = prompt(`${stock.code} fiyat değişimi (-10 ile +10):`, increase ? '5' : '-5');
    if (!percentStr) return;

    const percent = parseFloat(percentStr);
    if (isNaN(percent) || percent < -10 || percent > 10) {
      toast({
        variant: 'destructive',
        title: 'Geçersiz Yüzde',
        description: '-10 ile +10 arasında girin.',
      });
      return;
    }

    const multiplier = 1 + (percent / 100);
    const oldPrice = stock.price;
    const newPrice = oldPrice * multiplier;
    const changePercent = ((newPrice - oldPrice) / oldPrice) * 100;

    console.log(`⚡ Changing ${stock.code} from ${oldPrice.toFixed(2)}₼ to ${newPrice.toFixed(2)}₼`);
    
    mockStore.updateStock(stock.id, {
      price: newPrice,
      previousPrice: oldPrice,
      changePercent,
      history: [...stock.history.slice(-19), newPrice],
    });


    mockStore.addActivity({
      id: Date.now().toString(),
      adminCode: 'admin1',
      adminType: 'admin1',
      action: 'price_change',
      details: {
        stockId: stock.id,
        stockCode: stock.code,
        percentChange: percent,
        newPrice,
      },
      timestamp: Date.now(),
    });

    toast({
      title: '✅ Fiyat Güncellendi',
      description: `${stock.code}: %${percent > 0 ? '+' : ''}${percent.toFixed(2)}`,
      className: 'border-primary/30',
    });
  };

  const getChartData = (stock: Stock) => {
    let data = [...stock.history];
    if (chartTimeRange === '1h') data = data.slice(-12);
    else if (chartTimeRange === '24h') data = data.slice(-20);
    return data.map((price, i) => ({ value: price }));
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-primary/20 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-primary uppercase">Admin 1</h1>
            <p className="text-sm text-muted-foreground">Fiyat Manipülasyon</p>
          </div>
          <Button variant="outline" size="icon" onClick={() => setLocation('/')} className="border-destructive/50">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="flex gap-2">
              <Button variant={chartTimeRange === '1h' ? 'default' : 'outline'} size="sm" onClick={() => setChartTimeRange('1h')}>1H</Button>
              <Button variant={chartTimeRange === '24h' ? 'default' : 'outline'} size="sm" onClick={() => setChartTimeRange('24h')}>24H</Button>
              <Button variant={chartTimeRange === '7d' ? 'default' : 'outline'} size="sm" onClick={() => setChartTimeRange('7d')}>7D</Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {stocks.map((stock) => {
                const isPositive = stock.changePercent >= 0;
                return (
                  <Card key={stock.id} className="border-primary/20 hover-elevate">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div className="min-w-0 flex-1">
                          <CardTitle className="text-base">{stock.code}</CardTitle>
                          <p className="text-xs text-muted-foreground truncate">{stock.name}</p>
                        </div>
                        <div className={isPositive ? 'text-primary' : 'text-destructive'}>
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

                      <div className="h-12">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={getChartData(stock)}>
                            <Line type="monotone" dataKey="value" stroke="rgb(0, 255, 153)" dot={false} strokeWidth={2} isAnimationActive={false} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="flex gap-2">
                        <Button onClick={() => handlePriceChange(stock, false)} variant="outline" className="flex-1 gap-1 border-destructive/50 text-destructive text-xs">
                          <Minus className="w-3 h-3" />
                          Azalt
                        </Button>
                        <Button onClick={() => handlePriceChange(stock, true)} className="flex-1 gap-1 text-xs">
                          <Plus className="w-3 h-3" />
                          Artır
                        </Button>
                      </div>

                      <div className="space-y-1 text-center">
                        {stock.id === 'ZEUSC' && <p className="text-xs text-primary/70">⚡ Zeus</p>}
                        {ZEUS_COMPANY_AFFECTED_STOCKS.includes(stock.id) && <p className="text-xs text-primary/70">⚡ Zeus</p>}
                        {KBSOM_UMBRELLA_STOCKS.includes(stock.id) && <p className="text-xs text-primary/70">🏢 KBSOM</p>}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          <Card className="border-primary/20 h-fit">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Activity className="w-4 h-4" />
                Loglar
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {activities.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Aktivite yok</p>
                ) : (
                  activities.map((act) => (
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
      </main>
    </div>
  );
}
