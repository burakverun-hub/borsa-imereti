import { useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { validateLoginCode } from '@shared/schema';
import { useToast } from '@/hooks/use-toast';

// Map user codes to account names
const USER_CODE_TO_ACCOUNT: { [key: string]: string } = {
  'ZIB-1409-1112': 'mertburakverun',
  'ZIB-2211-1656': 'yigitboraverun',
  'ZIB-2211-1811': 'ipekbusraozkan',
  'ZIB-2211-2319': 'hueseyinaliyucel',
  'ZIB-2211-2320': 'zeynepbilgeyucel',
  'TEST-1409': 'test',
};

export default function Login() {
  const [code, setCode] = useState('');
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    const validation = validateLoginCode(code);
    
    if (!validation.valid) {
      toast({
        variant: 'destructive',
        title: 'Geçersiz Kod',
        description: 'Lütfen geçerli bir giriş kodu girin.',
      });
      return;
    }

    if (validation.type === 'admin1') {
      setLocation('/admin1');
    } else if (validation.type === 'admin2') {
      setLocation('/admin2');
    } else if (validation.type === 'customer') {
      const userCode = validation.userCode!;
      const accountName = USER_CODE_TO_ACCOUNT[userCode];
      
      if (accountName) {
        localStorage.setItem('userCode', userCode);
        setLocation(`/client/${accountName}`);
      } else {
        toast({
          variant: 'destructive',
          title: 'Hesap Bulunamadı',
          description: 'Bu kod için bir hesap tanımlanmamıştır.',
        });
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,255,153,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,153,0.03)_1px,transparent_1px)] bg-[size:50px_50px]" />
      
      <Card className="w-full max-w-md relative z-10 border-primary/20 shadow-[0_0_30px_rgba(0,255,153,0.1)]">
        <CardHeader className="space-y-2 text-center">
          <CardTitle className="text-4xl font-bold text-primary tracking-wider uppercase">
            Borsa İmereti
          </CardTitle>
          <CardDescription className="text-muted-foreground text-sm">
            Zümrütistan Borsası Ticaret Platformu
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="code" className="text-sm font-medium text-foreground uppercase tracking-wide">
                Giriş Kodu
              </label>
              <Input
                id="code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Giriş kodunuzu girin"
                className="font-mono text-center text-lg tracking-wider border-primary/30 focus:border-primary focus:ring-primary bg-card"
                data-testid="input-login-code"
                autoComplete="off"
                autoFocus
              />
              <p className="text-xs text-muted-foreground text-center">
                Müşteri kodları: BANKA-AAYY-SSDD biçiminde
              </p>
            </div>
            
            <Button
              type="submit"
              className="w-full h-12 text-lg font-semibold uppercase tracking-wider shadow-[0_0_20px_rgba(0,255,153,0.3)] hover:shadow-[0_0_30px_rgba(0,255,153,0.5)] transition-all"
              data-testid="button-login"
            >
              Giriş Yap
            </Button>
          </form>
          
          <div className="mt-6 pt-6 border-t border-border/50">
            <p className="text-xs text-muted-foreground text-center">
              Desteklenen Bankalar: ZIB • RB • KB • DB
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
