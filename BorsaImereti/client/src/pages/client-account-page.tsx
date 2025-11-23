import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import type { Stock, UserAccount, Transaction, Lot } from '@shared/schema';
import { KBSOM_UMBRELLA_STOCKS, ZEUS_COMPANY_AFFECTED_STOCKS } from '@shared/schema';
import { mockStore } from '@/lib/mockStore';
import { TrendingUp, TrendingDown, Wallet, LogOut, ArrowUp, ArrowDown, History, Clock } from 'lucide-react';

// Account name to user code mapping
const ACCOUNT_MAP: { [key: string]: string } = {
  'mertburakverun': 'ZIB-1409-1112',
  'yigitboraverun': 'ZIB-2211-1656',
  'ipekbusraozkan': 'ZIB-2211-1811',
  'hueseyinaliyucel': 'ZIB-2211-2319',
  'zeynepbilgeyucel': 'ZIB-2211-2320',
};

interface ClientAccountPageProps {
  accountName: string;
}

export default function ClientAccountPage({ accountName }: ClientAccountPageProps) {
  const [, setLocation] = useLocation();
  const userCode = ACCOUNT_MAP[accountName.toLowerCase()];
  
  // Redirect if invalid account
  useEffect(() => {
    if (!userCode) {
      setLocation('/');
    }
  }, [userCode, setLocation]);

  const [balance, setBalance] = useState(0);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [portfolio, setPortfolio] = useState<{ [key: string]: Lot[] }>({});
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [buyQuantities, setBuyQuantities] = useState<{ [key: string]: string }>({});
  const [sellQuantities, setSellQuantities] = useState<{ [key: string]: string }>({});
  const [chartTimeRange, setChartTimeRange] = useState<'1h' | '24h' | '7d'>('24h');
  const { toast } = useToast();

  useEffect(() => {
    if (!userCode) return;

    let user = mockStore.getUser(userCode);
    if (!user) {
      user = { code: userCode, balance: 10000, portfolio: {} };
      mockStore.createOrUpdateUser(userCode, user);
      console.log('✅ New user created:', userCode);
    }
    setBalance(user.balance);
    setPortfolio(user.portfolio);

    const unsubUser = mockStore.subscribe(`user:${userCode}`, () => {
      const updated = mockStore.getUser(userCode);
      if (updated) {
        setBalance(updated.balance);
        setPortfolio(updated.portfolio);
      }
    });

    const allStocks = mockStore.getAllStocks();
    setStocks(allStocks);

    const unsubStocks = mockStore.subscribe('stocks', () => {
      console.log('💰 Stock prices updated, refreshing client view');
      setStocks([...mockStore.getAllStocks()]);
    });

    const userTrans = mockStore.getTransactions(userCode);
    setTransactions(userTrans.sort((a, b) => b.timestamp - a.timestamp));
    const unsubTrans = mockStore.subscribe(`transactions:${userCode}`, () => {
      const trans = mockStore.getTransactions(userCode);
      setTransactions(trans.sort((a, b) => b.timestamp - a.timestamp));
    });

    return () => {
      unsubUser();
      unsubStocks();
      unsubTrans();
    };
  }, [userCode]);

  const handleBuyLot = (stock: Stock) => {
    const quantityStr = buyQuantities[stock.id] || '';
    const quantity = quantityStr ? parseInt(quantityStr) : 0;
    if (quantity <= 0) {
      toast({
        variant: 'destructive',
        title: 'Geçersiz Miktar',
        description: 'Pozitif bir sayı girin.',
      });
      return;
    }

    const totalCost = stock.price * quantity;
    if (balance < totalCost) {
      toast({
        variant: 'destructive',
        title: 'Yetersiz Bakiye',
        description: `Gerekli: ${totalCost.toFixed(2)}₼, Mevcut: ${balance.toFixed(2)}₼`,
      });
      return;
    }

    const newPortfolio = { ...portfolio };
    if (!newPortfolio[stock.id]) newPortfolio[stock.id] = [];
    newPortfolio[stock.id].push({ quantity, purchasePrice: stock.price, purchaseTime: Date.now() });

    mockStore.createOrUpdateUser(userCode, {
      code: userCode,
      balance: balance - totalCost,
      portfolio: newPortfolio,
    });

    const transaction: Transaction = {
      id: Date.now().toString(),
      userCode,
      type: 'buy',
      stockId: stock.id,
      stockCode: stock.code,
      quantity,
      pricePerUnit: stock.price,
      totalAmount: totalCost,
      timestamp: Date.now(),
    };
    mockStore.addTransaction(userCode, transaction);

    setBuyQuantities({ ...buyQuantities, [stock.id]: '' });
    toast({
      title: '✅ Satın Alım Başarılı',
      description: `${stock.code} × ${quantity} = ${totalCost.toFixed(2)}₼`,
      className: 'border-primary/30',
    });
  };

  const handleSellQuantity = (stock: Stock) => {
    const lots = portfolio[stock.id] || [];
    if (lots.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Hisse Yok',
        description: 'Satacak hisse bulunmamaktadır.',
      });
      return;
    }

    const totalAvailable = getTotalHolding(stock.id);
    const quantityStr = sellQuantities[stock.id] || '';
    const quantity = quantityStr ? parseInt(quantityStr) : 0;

    if (quantity <= 0) {
      toast({
        variant: 'destructive',
        title: 'Geçersiz Miktar',
        description: 'Pozitif bir sayı girin.',
      });
      return;
    }

    if (quantity > totalAvailable) {
      toast({
        variant: 'destructive',
        title: 'Yetersiz Hisse',
        description: `Mevcut: ${totalAvailable}, İstenen: ${quantity}`,
      });
      return;
    }

    // Sell from lots in FIFO order
    let remainingToSell = quantity;
    let totalProfit = 0;
    const newPortfolio = { ...portfolio };
    let newLots = [...lots];

    for (let i = 0; i < newLots.length && remainingToSell > 0; i++) {
      const lot = newLots[i];
      const sellFromThisLot = Math.min(remainingToSell, lot.quantity);
      const profit = (stock.price - lot.purchasePrice) * sellFromThisLot;
      totalProfit += profit;
      lot.quantity -= sellFromThisLot;
      remainingToSell -= sellFromThisLot;
    }

    // Remove empty lots
    newLots = newLots.filter(lot => lot.quantity > 0);

    if (newLots.length === 0) {
      delete newPortfolio[stock.id];
    } else {
      newPortfolio[stock.id] = newLots;
    }

    const newBalance = balance + (quantity * stock.price);
    mockStore.createOrUpdateUser(userCode, {
      code: userCode,
      balance: newBalance,
      portfolio: newPortfolio,
    });

    const transaction: Transaction = {
      id: Date.now().toString(),
      userCode,
      type: 'sell',
      stockId: stock.id,
      stockCode: stock.code,
      quantity,
      pricePerUnit: stock.price,
      totalAmount: quantity * stock.price,
      timestamp: Date.now(),
      profitLoss: totalProfit,
    };
    mockStore.addTransaction(userCode, transaction);

    const profitText = totalProfit >= 0 ? `+${totalProfit.toFixed(2)}₼` : `${totalProfit.toFixed(2)}₼`;

    toast({
      title: '✅ Satış Başarılı',
      description: `${stock.code} × ${quantity} = ${(quantity * stock.price).toFixed(2)}₼ (Kar/Zarar: ${profitText})`,
      className: 'border-primary/30',
    });

    setSellQuantities({ ...sellQuantities, [stock.id]: '' });
  };

  const getTotalHolding = (stockId: string) => {
    return (portfolio[stockId] || []).reduce((sum, lot) => sum + lot.quantity, 0);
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
        <div className="container mx-auto px-4 py-4 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-primary uppercase">Borsa İmereti</h1>
            <p className="text-sm text-muted-foreground font-mono">{userCode}</p>
          </div>
          <div className="flex items-center gap-6 flex-wrap">
            <div className="flex items-center gap-3 bg-primary/10 px-6 py-3 rounded border border-primary/30">
              <Wallet className="w-5 h-5 text-primary flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground uppercase">Bakiye</p>
                <p className="text-2xl font-bold text-primary font-mono">{balance.toFixed(2)}₼</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setLocation('/')}
              className="border-destructive/50"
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
              <Button variant={chartTimeRange === '1h' ? 'default' : 'outline'} size="sm" onClick={() => setChartTimeRange('1h')}>1H</Button>
              <Button variant={chartTimeRange === '24h' ? 'default' : 'outline'} size="sm" onClick={() => setChartTimeRange('24h')}>24H</Button>
              <Button variant={chartTimeRange === '7d' ? 'default' : 'outline'} size="sm" onClick={() => setChartTimeRange('7d')}>7D</Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {stocks.map((stock) => {
                const holding = getTotalHolding(stock.id);
                const isPositive = stock.changePercent >= 0;

                return (
                  <Card key={stock.id} className="border-primary/20 hover-elevate flex flex-col">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div className="min-w-0 flex-1">
                          <CardTitle className="text-base">{stock.code}</CardTitle>
                          <p className="text-xs text-muted-foreground truncate">{stock.name}</p>
                          <div className="flex gap-2 mt-1">
                            {stock.id === 'ZEUSC' && <span className="text-xs text-primary/70">⚡ Zeus</span>}
                            {ZEUS_COMPANY_AFFECTED_STOCKS.includes(stock.id) && <span className="text-xs text-primary/70">⚡ Zeus</span>}
                            {KBSOM_UMBRELLA_STOCKS.includes(stock.id) && <span className="text-xs text-primary/70">🏢 KBSOM</span>}
                          </div>
                        </div>
                        {holding > 0 && <Badge className="bg-primary/20 text-primary ml-2">{holding}</Badge>}
                      </div>
                    </CardHeader>
                    <CardContent className="flex-1 space-y-3">
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-xs text-muted-foreground">Fiyat</p>
                          <p className="text-lg font-bold text-primary font-mono">{stock.price.toFixed(2)}₼</p>
                        </div>
                        <div className={`text-right ${isPositive ? 'text-primary' : 'text-destructive'}`}>
                          <p className="text-xs">Değişim</p>
                          <div className="flex items-center justify-end gap-1">
                            {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                            <span className="text-sm font-bold">{stock.changePercent.toFixed(2)}%</span>
                          </div>
                        </div>
                      </div>

                      <div className="h-12">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={getChartData(stock)}>
                            <Line type="monotone" dataKey="value" stroke="rgb(0, 255, 153)" dot={false} strokeWidth={2} isAnimationActive={false} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="space-y-2 pt-2">
                        <div className="flex gap-2">
                          <Input
                            type="number"
                            min="1"
                            value={buyQuantities[stock.id] || ''}
                            onChange={(e) => setBuyQuantities({ ...buyQuantities, [stock.id]: e.target.value })}
                            className="h-8 text-sm font-mono border-primary/30"
                          />
                          <span className="text-sm font-mono text-muted-foreground flex items-center whitespace-nowrap">× {stock.price.toFixed(2)}₼</span>
                        </div>
                        <div className="flex gap-2 text-xs">
                          <Button onClick={() => handleBuyLot(stock)} size="sm" className="flex-1">
                            <ArrowDown className="w-3 h-3 mr-1" />
                            Al
                          </Button>
                        </div>
                        {holding > 0 && (
                          <div className="flex gap-2">
                            <Input
                              type="number"
                              min="1"
                              max={holding}
                              value={sellQuantities[stock.id] || ''}
                              onChange={(e) => setSellQuantities({ ...sellQuantities, [stock.id]: e.target.value })}
                              className="h-8 text-sm font-mono border-primary/30"
                            />
                            <span className="text-sm font-mono text-muted-foreground flex items-center whitespace-nowrap">/{holding}</span>
                          </div>
                        )}
                        {holding > 0 && (
                          <Button onClick={() => handleSellQuantity(stock)} size="sm" variant="outline" className="w-full border-primary/30">
                            <ArrowUp className="w-3 h-3 mr-1" />
                            Sat
                          </Button>
                        )}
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
                          <span>{trans.quantity} adet × {trans.pricePerUnit.toFixed(2)}₼</span>
                          <span className={`font-mono font-bold ${trans.type === 'buy' ? 'text-destructive' : 'text-primary'}`}>
                            {trans.type === 'buy' ? '-' : '+'}{trans.totalAmount.toFixed(2)}₼
                          </span>
                        </div>
                        {trans.profitLoss !== undefined && (
                          <div className={`text-xs ${trans.profitLoss >= 0 ? 'text-primary' : 'text-destructive'}`}>
                            K/Z: {trans.profitLoss >= 0 ? '+' : ''}{trans.profitLoss.toFixed(2)}₼
                          </div>
                        )}
                        <div className="flex items-center gap-1 text-muted-foreground/70 mt-1">
                          <Clock className="w-3 h-3" />
                          <span>{new Date(trans.timestamp).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span>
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
                  <div className="space-y-3">
                    {Object.entries(portfolio).map(([stockId, lots]) => {
                      const stock = stocks.find(s => s.id === stockId);
                      const totalQty = lots.reduce((sum, lot) => sum + lot.quantity, 0);
                      return (
                        <div key={stockId} className="p-2 rounded bg-card/50 border border-border/30">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-mono font-bold text-primary text-sm">{stock?.code || stockId}</span>
                            <span className="text-xs text-muted-foreground">{totalQty} adet</span>
                          </div>
                          {lots.map((lot, idx) => (
                            <div key={idx} className="text-xs text-muted-foreground ml-2 py-0.5">
                              {lot.quantity} adet @ {lot.purchasePrice.toFixed(2)}₼
                            </div>
                          ))}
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
