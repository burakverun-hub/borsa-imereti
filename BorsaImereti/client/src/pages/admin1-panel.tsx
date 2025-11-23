import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { ref, onValue } from 'firebase/database';
import { database } from '@/lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import type { Stock } from '@shared/schema';
import { KBSOM_UMBRELLA_STOCKS } from '@shared/schema';
import { Plus, Minus, LogOut, TrendingUp, TrendingDown } from 'lucide-react';
import { updateStockPrice } from '@/lib/stockUtils';

export default function Admin1Panel() {
  const [, setLocation] = useLocation();
  const [stocks, setStocks] = useState<Stock[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    const stocksRef = ref(database, 'stocks');
    const unsubscribe = onValue(stocksRef, (snapshot) => {
      if (snapshot.exists()) {
        const stocksData = snapshot.val();
        const stocksArray = Object.values(stocksData) as Stock[];
        setStocks(stocksArray);
      }
    });

    return () => unsubscribe();
  }, []);

  const handlePriceChange = async (stock: Stock, increase: boolean) => {
    const percentStr = prompt(
      `${stock.code} için ${increase ? 'artış' : 'azalış'} yüzdesi girin (-10 ile +10 arası):`,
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
      
      toast({
        title: 'Fiyat Güncellendi',
        description: `${stock.code} fiyatı %${percent > 0 ? '+' : ''}${percent.toFixed(2)} değiştirildi.`,
        className: 'border-primary/30',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Hata',
        description: 'Fiyat güncellenirken bir hata oluştu.',
      });
    }
  };

  const handleLogout = () => {
    setLocation('/');
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-primary/20 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-primary uppercase tracking-wider">Admin Panel 1</h1>
            <p className="text-sm text-muted-foreground">Fiyat Manipülasyon Kontrol Merkezi</p>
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
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stocks.map((stock) => {
            const isPositive = stock.changePercent >= 0;
            
            return (
              <Card
                key={stock.id}
                className="border-primary/20 hover-elevate overflow-visible"
                data-testid={`card-stock-${stock.id}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <CardTitle className="text-lg truncate">{stock.name}</CardTitle>
                      <Badge variant="outline" className="mt-1 font-mono border-primary/30">
                        {stock.code}
                      </Badge>
                    </div>
                    <div className={`flex items-center gap-1 ${isPositive ? 'text-primary' : 'text-destructive'}`}>
                      {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      <span className="text-sm font-bold font-mono">
                        {isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%
                      </span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center py-2 bg-primary/10 rounded-md border border-primary/20">
                    <p className="text-xs text-muted-foreground uppercase mb-1">Güncel Fiyat</p>
                    <p className="text-3xl font-bold text-primary font-mono" data-testid={`text-price-${stock.id}`}>
                      {stock.price.toFixed(2)}₼
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={() => handlePriceChange(stock, false)}
                      variant="outline"
                      className="flex-1 gap-2 border-destructive/50 hover:bg-destructive/10 text-destructive"
                      data-testid={`button-decrease-${stock.id}`}
                    >
                      <Minus className="w-4 h-4" />
                      Azalt
                    </Button>
                    <Button
                      onClick={() => handlePriceChange(stock, true)}
                      className="flex-1 gap-2"
                      data-testid={`button-increase-${stock.id}`}
                    >
                      <Plus className="w-4 h-4" />
                      Artır
                    </Button>
                  </div>

                  {stock.id === 'ZEUSC' && (
                    <p className="text-xs text-primary/70 text-center">
                      ⚡ Zeus Company etkisi aktif
                    </p>
                  )}
                  {KBSOM_UMBRELLA_STOCKS.includes(stock.id) && (
                    <p className="text-xs text-primary/70 text-center">
                      🏢 KBSOM çatısı altında
                    </p>
                  )}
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
