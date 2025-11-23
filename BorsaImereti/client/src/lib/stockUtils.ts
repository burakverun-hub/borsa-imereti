import { ref, get, set, runTransaction } from 'firebase/database';
import { database } from './firebase';
import { ZEUS_COMPANY_AFFECTED_STOCKS, ZEUS_COMPANY_PARTIAL_AFFECTED, KBSOM_UMBRELLA_STOCKS } from '@shared/schema';
import type { Stock } from '@shared/schema';

export async function updateStockPrice(stockId: string, percentChange: number): Promise<void> {
  if (percentChange < -10 || percentChange > 10) {
    throw new Error('Percent change must be between -10 and +10');
  }

  const multiplier = 1 + (percentChange / 100);
  
  const stockRef = ref(database, `stocks/${stockId}`);
  await runTransaction(stockRef, (currentStock) => {
    if (!currentStock) return currentStock;
    
    const oldPrice = currentStock.price;
    const newPrice = oldPrice * multiplier;
    const changePercent = ((newPrice - oldPrice) / oldPrice) * 100;
    const newHistory = [...currentStock.history.slice(-19), newPrice];
    
    return {
      ...currentStock,
      previousPrice: oldPrice,
      price: newPrice,
      changePercent,
      history: newHistory,
    };
  });

  if (stockId === 'ZEUSC') {
    await applyZeusCompanyEffect(multiplier);
  }

  if (KBSOM_UMBRELLA_STOCKS.includes(stockId)) {
    await applyKBSOMEffect(multiplier, stockId);
  }
}

async function applyZeusCompanyEffect(multiplier: number) {
  const stocksRef = ref(database, 'stocks');
  const snapshot = await get(stocksRef);
  
  if (!snapshot.exists()) return;
  
  const allStocks = snapshot.val() as Record<string, Stock>;
  
  const updates: Promise<void>[] = [];
  
  for (const affectedCode of ZEUS_COMPANY_AFFECTED_STOCKS) {
    if (allStocks[affectedCode]) {
      updates.push(applyMultiplierToStock(affectedCode, multiplier));
    }
  }
  
  for (const [code, factor] of Object.entries(ZEUS_COMPANY_PARTIAL_AFFECTED)) {
    if (allStocks[code]) {
      const partialMultiplier = 1 + ((multiplier - 1) * factor);
      updates.push(applyMultiplierToStock(code, partialMultiplier));
    }
  }
  
  await Promise.all(updates);
}

async function applyKBSOMEffect(multiplier: number, excludeId: string) {
  const kbsomMultiplier = 1 + ((multiplier - 1) * 0.3);
  const stocksRef = ref(database, 'stocks');
  const snapshot = await get(stocksRef);
  
  if (!snapshot.exists()) return;
  
  const allStocks = snapshot.val() as Record<string, Stock>;
  const updates: Promise<void>[] = [];
  
  for (const code of KBSOM_UMBRELLA_STOCKS) {
    if (code !== excludeId && allStocks[code]) {
      updates.push(applyMultiplierToStock(code, kbsomMultiplier));
    }
  }
  
  await Promise.all(updates);
}

async function applyMultiplierToStock(stockId: string, multiplier: number) {
  const stockRef = ref(database, `stocks/${stockId}`);
  await runTransaction(stockRef, (currentStock) => {
    if (!currentStock) return currentStock;
    
    const oldPrice = currentStock.price;
    const newPrice = oldPrice * multiplier;
    const changePercent = ((newPrice - oldPrice) / oldPrice) * 100;
    const newHistory = [...currentStock.history.slice(-19), newPrice];
    
    return {
      ...currentStock,
      previousPrice: oldPrice,
      price: newPrice,
      changePercent,
      history: newHistory,
    };
  });
}

export function getUserRole(): 'customer' | 'admin1' | 'admin2' | null {
  const userCode = localStorage.getItem('userCode');
  const currentPath = window.location.pathname;
  
  if (currentPath === '/admin1') return 'admin1';
  if (currentPath === '/admin2') return 'admin2';
  if (userCode && currentPath === '/client') return 'customer';
  
  return null;
}

export function requireRole(requiredRole: 'customer' | 'admin1' | 'admin2'): boolean {
  const currentRole = getUserRole();
  return currentRole === requiredRole;
}
