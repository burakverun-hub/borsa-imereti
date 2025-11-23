import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { ref, onValue, set } from 'firebase/database';
import { database } from '@/lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import type { UserAccount } from '@shared/schema';
import { Wallet, Plus, Minus, LogOut } from 'lucide-react';

export default function Admin2Panel() {
  const [, setLocation] = useLocation();
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [amounts, setAmounts] = useState<{ [key: string]: string }>({});
  const { toast } = useToast();

  useEffect(() => {
    const usersRef = ref(database, 'users');
    const unsubscribe = onValue(usersRef, (snapshot) => {
      if (snapshot.exists()) {
        const usersData = snapshot.val();
        const usersArray = Object.values(usersData) as UserAccount[];
        setUsers(usersArray.filter(u => u.code !== 'TEST-1409'));
      }
    });

    return () => unsubscribe();
  }, []);

  const handleBalanceChange = async (user: UserAccount, isAddition: boolean) => {
    const amountStr = amounts[user.code] || '0';
    const amount = parseFloat(amountStr);

    if (isNaN(amount) || amount <= 0) {
      toast({
        variant: 'destructive',
        title: 'Geçersiz Miktar',
        description: 'Lütfen geçerli bir pozitif sayı girin.',
      });
      return;
    }

    const newBalance = isAddition ? user.balance + amount : user.balance - amount;

    if (newBalance < 0) {
      toast({
        variant: 'destructive',
        title: 'Yetersiz Bakiye',
        description: 'Kullanıcının bakiyesi negatif olamaz.',
      });
      return;
    }

    const userRef = ref(database, `users/${user.code}`);
    await set(userRef, {
      ...user,
      balance: newBalance,
    });

    setAmounts({ ...amounts, [user.code]: '' });

    toast({
      title: 'Bakiye Güncellendi',
      description: `${user.code} kullanıcısının bakiyesi ${isAddition ? 'artırıldı' : 'azaltıldı'}.`,
      className: 'border-primary/30',
    });
  };

  const handleLogout = () => {
    setLocation('/');
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-primary/20 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-primary uppercase tracking-wider">Admin Panel 2</h1>
            <p className="text-sm text-muted-foreground">Bakiye Yönetim Merkezi</p>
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {users.map((user) => (
            <Card
              key={user.code}
              className="border-primary/20 hover-elevate overflow-visible"
              data-testid={`card-user-${user.code}`}
            >
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-mono">{user.code}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 bg-primary/10 px-4 py-3 rounded-md border border-primary/20">
                  <Wallet className="w-5 h-5 text-primary flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground uppercase">Güncel Bakiye</p>
                    <p className="text-2xl font-bold text-primary font-mono truncate" data-testid={`text-balance-${user.code}`}>
                      {user.balance.toFixed(2)}₼
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs text-muted-foreground uppercase">Miktar (₼)</label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={amounts[user.code] || ''}
                    onChange={(e) => setAmounts({ ...amounts, [user.code]: e.target.value })}
                    placeholder="100.00"
                    className="font-mono border-primary/30"
                    data-testid={`input-amount-${user.code}`}
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={() => handleBalanceChange(user, false)}
                    variant="outline"
                    className="flex-1 gap-2 border-destructive/50 hover:bg-destructive/10 text-destructive"
                    data-testid={`button-subtract-${user.code}`}
                  >
                    <Minus className="w-4 h-4" />
                    Azalt
                  </Button>
                  <Button
                    onClick={() => handleBalanceChange(user, true)}
                    className="flex-1 gap-2"
                    data-testid={`button-add-${user.code}`}
                  >
                    <Plus className="w-4 h-4" />
                    Ekle
                  </Button>
                </div>

                {Object.keys(user.portfolio || {}).length > 0 && (
                  <div className="pt-3 border-t border-border/50">
                    <p className="text-xs text-muted-foreground uppercase mb-2">Portföy</p>
                    <div className="space-y-1">
                      {Object.entries(user.portfolio).map(([stockId, amount]) => (
                        <div key={stockId} className="flex justify-between text-sm">
                          <span className="text-muted-foreground font-mono">{stockId}</span>
                          <span className="text-foreground font-mono">{amount} adet</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {users.length === 0 && (
          <Card className="border-primary/20">
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Henüz kayıtlı kullanıcı yok.</p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
