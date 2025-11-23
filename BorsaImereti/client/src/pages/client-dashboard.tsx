import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { ref, onValue, set, get } from 'firebase/database';
import { database } from '@/lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
} from 'chart.js';
import type { Stock, UserAccount } from '@shared/schema';
import { TrendingUp, TrendingDown, Wallet, LogOut, ArrowUp, ArrowDown } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip);

export default function ClientDashboard() {
  const [, setLocation] = useLocation();
  const [userCode, setUserCode] = useState('');
  const [balance, setBalance] = useState(0);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [portfolio, setPortfolio] = useState<{ [key: string]: number }>({});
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
        console.log('Creating new user:', code);
        set(userRef, {
          code,
          balance: 10000,
          portfolio: {}
        }).then(() => {
          console.log('✅ New user created with 10000₼ balance');
        }).catch((error) => {
          console.error('❌ Error creating user:', error);
        });
      } else {
        console.log('✅ User exists:', code);
      }
    }).catch((error) => {
      console.error('❌ Error checking user:', error);
    });

    const unsubscribeUser = onValue(userRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val() as UserAccount;
        console.log('User data updated:', data);
        setBalance(data.balance || 0);
        setPortfolio(data.portfolio || {});
      } else {
        console.log('User snapshot does not exist yet');
      }
    }, (error) => {
      console.error('❌ Error listening to user:', error);
    });

    const stocksRef = ref(database, 'stocks');
    const unsubscribeStocks = onValue(stocksRef, (snapshot) => {
      if (snapshot.exists()) {
        const stocksData = snapshot.val();
        const stocksArray = Object.values(stocksData) as Stock[];
        console.log('✅ Loaded', stocksArray.length, 'stocks');
        setStocks(stocksArray);
      } else {
        console.log('No stocks data in Firebase');
      }
    }, (error) => {
      console.error('❌ Error listening to stocks:', error);
    });

    return () => {
      unsubscribeUser();
      unsubscribeStocks();
    };
  }, [setLocation]);

  const handleBuyLot = async (stock: Stock) => {
    const lotPrice = stock.price * 100;
    if (balance < lotPrice) {
      toast({
        variant: 'destructive',
        title: 'Yetersiz Bakiye',
        description: `Bu lot için ${lotPrice.toFixed(2)}₼ gerekiyor.`,
      });
      return;
    }

    const userRef = ref(database, `users/${userCode}`);
    const newBalance = balance - lotPrice;
    const newPortfolio = { ...portfolio };
    newPortfolio[stock.id] = (newPortfolio[stock.id] || 0) + 100;

    await set(userRef, {
      code: userCode,
      balance: newBalance,
      portfolio: newPortfolio
    });

    toast({
      title: 'Lot Satın Alındı',
      description: `${stock.code} hissesinden 100 adet satın aldınız.`,
      className: 'border-primary/30',
    });
  };

  const handleSellLot = async (stock: Stock) => {
    const currentHolding = portfolio[stock.id] || 0;
    if (currentHolding < 100) {
      toast({
        variant: 'destructive',
        title: 'Yetersiz Hisse',
        description: 'Satmak için en az 100 adet hisseniz olmalı.',
      });
      return;
    }

    const lotPrice = stock.price * 100;
    const userRef = ref(database, `users/${userCode}`);
    const newBalance = balance + lotPrice;
    const newPortfolio = { ...portfolio };
    newPortfolio[stock.id] = newPortfolio[stock.id] - 100;
    if (newPortfolio[stock.id] === 0) {
      delete newPortfolio[stock.id];
    }

    await set(userRef, {
      code: userCode,
      balance: newBalance,
      portfolio: newPortfolio
    });

    toast({
      title: 'Lot Satıldı',
      description: `${stock.code} hissesinden 100 adet sattınız.`,
      className: 'border-primary/30',
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('userCode');
    setLocation('/');
  };

  const createSparklineData = (history: number[]) => {
    return {
      labels: history.map((_, i) => ''),
      datasets: [
        {
          data: history,
          borderColor: 'rgb(0, 255, 153)',
          backgroundColor: 'rgba(0, 255, 153, 0.1)',
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.4,
        },
      ],
    };
  };

  const sparklineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { enabled: false },
    },
    scales: {
      x: { display: false },
      y: { display: false },
    },
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-primary/20 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-primary uppercase tracking-wider">Borsa İmereti</h1>
            <p className="text-sm text-muted-foreground font-mono">{userCode}</p>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3 bg-primary/10 px-6 py-3 rounded-md border border-primary/30">
              <Wallet className="w-5 h-5 text-primary" />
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
              className="border-destructive/50 hover:bg-destructive/10"
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 gap-4">
          {stocks.map((stock) => {
            const holding = portfolio[stock.id] || 0;
            const isPositive = stock.changePercent >= 0;

            return (
              <Card
                key={stock.id}
                className="border-primary/20 hover-elevate overflow-visible"
                data-testid={`card-stock-${stock.id}`}
              >
                <CardContent className="p-6">
                  <div className="grid grid-cols-12 gap-4 items-center">
                    <div className="col-span-12 md:col-span-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-foreground truncate">{stock.name}</h3>
                          <Badge variant="outline" className="mt-1 font-mono border-primary/30">
                            {stock.code}
                          </Badge>
                        </div>
                        {holding > 0 && (
                          <Badge className="bg-primary/20 text-primary border-primary/40 flex-shrink-0">
                            {holding} adet
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">{stock.description}</p>
                    </div>

                    <div className="col-span-6 md:col-span-2 text-center">
                      <p className="text-xs text-muted-foreground uppercase mb-1">Fiyat</p>
                      <p className="text-xl font-bold text-primary font-mono" data-testid={`text-price-${stock.id}`}>
                        {stock.price.toFixed(2)}₼
                      </p>
                    </div>

                    <div className="col-span-6 md:col-span-2 text-center">
                      <p className="text-xs text-muted-foreground uppercase mb-1">Değişim</p>
                      <div className={`flex items-center justify-center gap-1 ${isPositive ? 'text-primary' : 'text-destructive'}`}>
                        {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                        <span className="text-lg font-bold font-mono" data-testid={`text-change-${stock.id}`}>
                          {isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%
                        </span>
                      </div>
                    </div>

                    <div className="col-span-12 md:col-span-2">
                      <p className="text-xs text-muted-foreground uppercase mb-2 text-center">Trend</p>
                      <div className="h-12">
                        <Line data={createSparklineData(stock.history)} options={sparklineOptions} />
                      </div>
                    </div>

                    <div className="col-span-12 md:col-span-3 flex flex-col gap-2">
                      <Button
                        onClick={() => handleBuyLot(stock)}
                        className="w-full gap-2"
                        data-testid={`button-buy-${stock.id}`}
                      >
                        <ArrowDown className="w-4 h-4" />
                        Lot Al (100 adet)
                      </Button>
                      {holding >= 100 && (
                        <Button
                          onClick={() => handleSellLot(stock)}
                          variant="outline"
                          className="w-full gap-2 border-primary/30"
                          data-testid={`button-sell-${stock.id}`}
                        >
                          <ArrowUp className="w-4 h-4" />
                          Lot Sat (100 adet)
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {stocks.length === 0 && (
          <Card className="border-primary/20">
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Hisse yükleniyor...</p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
