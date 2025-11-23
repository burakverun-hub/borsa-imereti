import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { ref, onValue, set } from 'firebase/database';
import { database } from '@/lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import type { UserAccount, AdminActivity } from '@shared/schema';
import { Wallet, Plus, Minus, LogOut, Activity } from 'lucide-react';

export default function Admin2Panel() {
  const [, setLocation] = useLocation();
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [amounts, setAmounts] = useState<{ [key: string]: string }>({});
  const [activities, setActivities] = useState<AdminActivity[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    const usersRef = ref(database, 'users');
    onValue(usersRef, (snapshot) => {
      if (snapshot.exists()) {
        const usersData = snapshot.val();
        const usersArray = Object.values(usersData) as UserAccount[];
        setUsers(usersArray.filter(u => u.code !== 'TEST-1409').sort((a, b) => a.code.localeCompare(b.code)));
      }
    });

    const actRef = ref(database, 'activities');
    onValue(actRef, (snapshot) => {
      if (snapshot.exists()) {
        const actData = snapshot.val();
        const actArray = Object.values(actData) as AdminActivity[];
        setActivities(actArray.filter(a => a.adminType === 'admin2').sort((a, b) => b.timestamp - a.timestamp));
      }
    });

    return () => {};
  }, []);

  const handleBalanceChange = async (user: UserAccount, isAddition: boolean) => {
    const amountStr = amounts[user.code] || '0';
    const amount = parseFloat(amountStr);

    if (isNaN(amount) || amount <= 0) {
      toast({
        variant: 'destructive',
        title: 'Geçersiz Miktar',
        description: 'Lütfen pozitif bir sayı girin.',
      });
      return;
    }

    const newBalance = isAddition ? user.balance + amount : user.balance - amount;

    if (newBalance < 0) {
      toast({
        variant: 'destructive',
        title: 'Hata',
        description: 'Bakiye negatif olamaz.',
      });
      return;
    }

    const userRef = ref(database, `users/${user.code}`);
    await set(userRef, { ...user, balance: newBalance });

    const actId = Date.now().toString();
    const actRef = ref(database, `activities/${actId}`);
    await set(actRef, {
      id: actId,
      adminCode: 'admin2',
      adminType: 'admin2',
      action: isAddition ? 'balance_added' : 'balance_removed',
      details: { userCode: user.code, amount, newBalance },
      timestamp: Date.now()
    } as AdminActivity);

    setAmounts({ ...amounts, [user.code]: '' });
    toast({
      title: '✅ Bakiye Güncellendi',
      description: `${user.code}: ${isAddition ? '+' : '-'}${amount.toFixed(2)}₼`,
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
            <h1 className="text-2xl font-bold text-primary uppercase">Admin 2</h1>
            <p className="text-sm text-muted-foreground">Bakiye Yönetimi</p>
          </div>
          <Button variant="outline" size="icon" onClick={handleLogout} className="border-destructive/50">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
            {users.map((user) => (
              <Card key={user.code} className="border-primary/20 hover-elevate overflow-visible" data-testid={`card-user-${user.code}`}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-mono">{user.code}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-3 bg-primary/10 px-3 py-2 rounded border border-primary/20">
                    <Wallet className="w-4 h-4 text-primary flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted-foreground">Bakiye</p>
                      <p className="text-lg font-bold text-primary font-mono truncate" data-testid={`text-balance-${user.code}`}>
                        {user.balance.toFixed(2)}₼
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs text-muted-foreground uppercase">Miktar</label>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      value={amounts[user.code] || ''}
                      onChange={(e) => setAmounts({ ...amounts, [user.code]: e.target.value })}
                      placeholder="100.00"
                      className="font-mono text-sm border-primary/30"
                      data-testid={`input-amount-${user.code}`}
                    />
                  </div>

                  <div className="flex gap-2 text-xs">
                    <Button onClick={() => handleBalanceChange(user, false)} variant="outline" className="flex-1 gap-1 border-destructive/50 text-destructive" data-testid={`button-subtract-${user.code}`}>
                      <Minus className="w-3 h-3" />
                      Azalt
                    </Button>
                    <Button onClick={() => handleBalanceChange(user, true)} className="flex-1 gap-1" data-testid={`button-add-${user.code}`}>
                      <Plus className="w-3 h-3" />
                      Ekle
                    </Button>
                  </div>

                  {Object.keys(user.portfolio || {}).length > 0 && (
                    <div className="pt-2 border-t border-border/30">
                      <p className="text-xs text-muted-foreground mb-1">Portföy:</p>
                      {Object.entries(user.portfolio).map(([stockId, amount]) => (
                        <div key={stockId} className="flex justify-between text-xs text-muted-foreground">
                          <span>{stockId}</span>
                          <span>{amount}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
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
                          <span className="font-mono font-bold text-primary">{act.details.userCode}</span>
                          <span className={act.action === 'balance_added' ? 'text-primary' : 'text-destructive'}>
                            {act.action === 'balance_added' ? '+' : '-'}{act.details.amount.toFixed(2)}₼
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
