import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { ref, onValue, set, get, runTransaction } from 'firebase/database';
import { database } from '@/lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Line, LineChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ChartTooltip,
  Filler,
} from 'chart.js';
import type { Stock, UserAccount, Transaction } from '@shared/schema';
import { TrendingUp, TrendingDown, Wallet, LogOut, ArrowUp, ArrowDown, History, Clock } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ChartTooltip, Filler);

export default function ClientDashboard() {
  const [, setLocation] = useLocation();
  const [userCode, setUserCode] = useState('');
  const [balance, setBalance] = useState(0);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [portfolio, setPortfolio] = useState<{ [key: string]: number }>({});
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [buyQuantities, setBuyQuantities] = useState<{ [key: string]: number }>({});
  const [chartTimeRange, setChartTimeRange] = useState<'1h' | '24h' | '7d'>('24h');
  const { toast } = useToast();

  useEffect(() => {
    const code = localStorage.getItem('userCode');
    if (!code) {
      setLocation('/');
      return;
    }
    setUserCode(code);

    const userRef = ref(database, `users/${code}`);
    get(userRef).then((snapshot) => {
      if (!snapshot.exists()) {
        set(userRef, {
          code,
          balance: 10000,
          portfolio: {}
        });
      }
    });

    onValue(userRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val() as UserAccount;
        setBalance(data.balance || 0);
        setPortfolio(data.portfolio || {});
      }
    });

    const stocksRef = ref(database, 'stocks');
    onValue(stocksRef, (snapshot) => {
      if (snapshot.exists()) {
        const stocksData = snapshot.val();
        const stocksArray = Object.values(stocksData) as Stock[];
        setStocks(stocksArray.sort((a, b) => a.code.localeCompare(b.code)));
      }
    });

    const transRef = ref(database, `transactions/${code}`);
    onValue(transRef, (snapshot) => {
      if (snapshot.exists()) {
        const transData = snapshot.val();
        const transArray = Object.values(transData) as Transaction[];
        setTransactions(transArray.sort((a, b) => b.timestamp - a.timestamp));
      }
    });

    return () => {};
  }, [setLocation]);

  const handleBuyLot = async (stock: Stock) => {
    const quantity = buyQuantities[stock.id] || 1;
    if (quantity <= 0) {
      toast({
        variant: 'destructive',
        title: 'Geçersiz Miktar',
        description: 'Lütfen pozitif bir sayı girin.',
      });
      return;
    }

    const totalCost = stock.price * quantity;
    if (balance < totalCost) {
      toast({
        variant: 'destructive',
        title: 'Yetersiz Bakiye',
        description: `${totalCost.toFixed(2)}₼ gerekiyor, var: ${balance.toFixed(2)}₼`,
      });
      return;
    }

    const userRef = ref(database, `users/${userCode}`);
    const newPortfolio = { ...portfolio };
    newPortfolio[stock.id] = (newPortfolio[stock.id] || 0) + quantity;

    await set(userRef, {
      code: userCode,
      balance: balance - totalCost,
      portfolio: newPortfolio
    });

    const transId = Date.now().toString();
    const transRef = ref(database, `transactions/${userCode}/${transId}`);
    await set(transRef, {
      id: transId,
      userCode,
      type: 'buy',
      stockId: stock.id,
      stockCode: stock.code,
      quantity,
      pricePerUnit: stock.price,
      totalAmount: totalCost,
      timestamp: Date.now()
    } as Transaction);

    setBuyQuantities({ ...buyQuantities, [stock.id]: 1 });
    toast({
      title: '✅ Satın Alım Başarılı',
      description: `${stock.code} × ${quantity} adet = ${totalCost.toFixed(2)}₼`,
      className: 'border-primary/30',
    });
  };

  const handleSellLot = async (stock: Stock) => {
    const quantity = buyQuantities[stock.id] || 1;
    const currentHolding = portfolio[stock.id] || 0;
    
    if (quantity <= 0 || currentHolding < quantity) {
      toast({
        variant: 'destructive',
        title: 'Yetersiz Hisse',
        description: `Satmak için ${quantity} adet gerekiyor, var: ${currentHolding}`,
      });
      return;
    }

    const saleProceeds = stock.price * quantity;
    const userRef = ref(database, `users/${userCode}`);
    const newPortfolio = { ...portfolio };
    newPortfolio[stock.id] = newPortfolio[stock.id] - quantity;
    if (newPortfolio[stock.id] === 0) delete newPortfolio[stock.id];

    await set(userRef, {
      code: userCode,
      balance: balance + saleProceeds,
      portfolio: newPortfolio
    });

    const transId = Date.now().toString();
    const transRef = ref(database, `transactions/${userCode}/${transId}`);
    await set(transRef, {
      id: transId,
      userCode,
      type: 'sell',
      stockId: stock.id,
      stockCode: stock.code,
      quantity,
      pricePerUnit: stock.price,
      totalAmount: saleProceeds,
      timestamp: Date.now()
    } as Transaction);

    setBuyQuantities({ ...buyQuantities, [stock.id]: 1 });
    toast({
      title: '✅ Satış Başarılı',
      description: `${stock.code} × ${quantity} adet = ${saleProceeds.toFixed(2)}₼`,
      className: 'border-primary/30',
    });
  };

  const getChartData = (stock: Stock) => {
    let data = [...stock.history];
    if (chartTimeRange === '1h') data = data.slice(-12);
    else if (chartTimeRange === '24h') data = data.slice(-20);
    return data.map((price, i) => ({ value: price, time: i }));
  };

  const handleLogout = () => {
    localStorage.removeItem('userCode');
    setLocation('/');
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-primary/20 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-primary uppercase tracking-wider">Borsa İmereti</h1>
            <p className="text-sm text-muted-foreground font-mono">{userCode}</p>
          </div>
          <div className="flex items-center gap-6 flex-wrap">
            <div className="flex items-center gap-3 bg-primary/10 px-6 py-3 rounded-md border border-primary/30">
              <Wallet className="w-5 h-5 text-primary flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground uppercase">Bakiye</p>
                <p className="text-2xl font-bold text-primary font-mono" data-testid="text-balance">
                  {balance.toFixed(2)}₼
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={handleLogout}
              className="border-destructive/50"
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="flex gap-2 sticky top-20 z-10 bg-background pb-4">
              <Button
                variant={chartTimeRange === '1h' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setChartTimeRange('1h')}
              >
                1H
              </Button>
              <Button
                variant={chartTimeRange === '24h' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setChartTimeRange('24h')}
              >
                24H
              </Button>
              <Button
                variant={chartTimeRange === '7d' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setChartTimeRange('7d')}
              >
                7D
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {stocks.map((stock) => {
                const holding = portfolio[stock.id] || 0;
                const isPositive = stock.changePercent >= 0;

                return (
                  <Card
                    key={stock.id}
                    className="border-primary/20 hover-elevate overflow-visible flex flex-col"
                    data-testid={`card-stock-${stock.id}`}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div className="min-w-0 flex-1">
                          <CardTitle className="text-base">{stock.code}</CardTitle>
                          <p className="text-xs text-muted-foreground truncate">{stock.name}</p>
                        </div>
                        {holding > 0 && (
                          <Badge className="bg-primary/20 text-primary ml-2 flex-shrink-0">
                            {holding}
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="flex-1 space-y-3">
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-xs text-muted-foreground">Fiyat</p>
                          <p className="text-lg font-bold text-primary font-mono">
                            {stock.price.toFixed(2)}₼
                          </p>
                        </div>
                        <div className={`text-right ${isPositive ? 'text-primary' : 'text-destructive'}`}>
                          <p className="text-xs">Değişim</p>
                          <div className="flex items-center justify-end gap-1">
                            {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                            <span className="text-sm font-bold">{stock.changePercent.toFixed(2)}%</span>
                          </div>
                        </div>
                      </div>

                      <div className="h-12 -mx-4">
                        <Line
                          data={{
                            labels: getChartData(stock).map((_, i) => ''),
                            datasets: [{
                              data: getChartData(stock).map(d => d.value),
                              borderColor: 'rgb(0, 255, 153)',
                              backgroundColor: 'rgba(0, 255, 153, 0.1)',
                              borderWidth: 2,
                              pointRadius: 0,
                              tension: 0.4,
                            }]
                          }}
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: { legend: { display: false }, tooltip: { enabled: false } },
                            scales: { x: { display: false }, y: { display: false } }
                          }}
                        />
                      </div>

                      <div className="space-y-2 pt-2">
                        <div className="flex gap-2">
                          <Input
                            type="number"
                            min="1"
                            value={buyQuantities[stock.id] || 1}
                            onChange={(e) => setBuyQuantities({ ...buyQuantities, [stock.id]: parseInt(e.target.value) || 1 })}
                            className="h-8 text-sm font-mono border-primary/30"
                            data-testid={`input-quantity-${stock.id}`}
                          />
                          <span className="text-sm font-mono text-muted-foreground flex items-center whitespace-nowrap">
                            × {stock.price.toFixed(2)}₼
                          </span>
                        </div>
                        <div className="flex gap-2 text-xs">
                          <Button
                            onClick={() => handleBuyLot(stock)}
                            size="sm"
                            className="flex-1"
                            data-testid={`button-buy-${stock.id}`}
                          >
                            <ArrowDown className="w-3 h-3 mr-1" />
                            Al
                          </Button>
                          {holding > 0 && (
                            <Button
                              onClick={() => handleSellLot(stock)}
                              size="sm"
                              variant="outline"
                              className="flex-1 border-primary/30"
                              data-testid={`button-sell-${stock.id}`}
                            >
                              <ArrowUp className="w-3 h-3 mr-1" />
                              Sat
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <History className="w-4 h-4" />
                  İşlem Geçmişi
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {transactions.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">Henüz işlem yok</p>
                  ) : (
                    transactions.slice(0, 10).map((trans) => (
                      <div key={trans.id} className="text-xs border-b border-border/30 pb-2 last:border-0">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-primary">{trans.stockCode}</span>
                          <Badge variant={trans.type === 'buy' ? 'default' : 'outline'} className="text-xs">
                            {trans.type === 'buy' ? 'AL' : 'SAT'}
                          </Badge>
                        </div>
                        <div className="flex justify-between mt-1 text-muted-foreground">
                          <span>{trans.quantity} adet</span>
                          <span className="font-mono">{trans.totalAmount.toFixed(2)}₼</span>
                        </div>
                        <div className="flex items-center gap-1 text-muted-foreground/70 mt-1">
                          <Clock className="w-3 h-3" />
                          <span>
                            {new Date(trans.timestamp).toLocaleTimeString('tr-TR', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {Object.keys(portfolio).length > 0 && (
              <Card className="border-primary/20">
                <CardHeader>
                  <CardTitle className="text-lg">Portföy</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {Object.entries(portfolio).map(([stockId, amount]) => {
                      const stock = stocks.find(s => s.id === stockId);
                      if (!stock) return null;
                      return (
                        <div key={stockId} className="flex justify-between text-sm p-2 rounded bg-card/50 border border-border/30">
                          <span className="font-mono font-bold text-primary">{stock.code}</span>
                          <span className="text-muted-foreground">{amount} adet</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
