import { ref, set, get } from 'firebase/database';
import { database } from './firebase';
import { STOCKS_DATA } from '@shared/schema';

export async function initializeFirebaseData() {
  try {
    console.log('Connecting to Firebase Realtime Database...');
    const stocksRef = ref(database, 'stocks');
    const snapshot = await get(stocksRef);
    
    if (!snapshot.exists()) {
      console.log('Initializing Firebase with stock data...');
      
      const initialStocks = STOCKS_DATA.map(stock => {
        const basePrice = Math.random() * 90 + 10;
        const history = Array.from({ length: 20 }, (_, i) => {
          const variation = (Math.random() - 0.5) * 5;
          return Math.max(5, basePrice + variation - (10 - i) * 0.5);
        });
        const currentPrice = history[history.length - 1];
        const previousPrice = history[history.length - 2];
        const changePercent = ((currentPrice - previousPrice) / previousPrice) * 100;
        
        return {
          id: stock.id,
          name: stock.name,
          code: stock.code,
          description: stock.description,
          price: currentPrice,
          previousPrice: previousPrice,
          changePercent,
          history,
        };
      });
      
      const stocksObject = initialStocks.reduce((acc, stock) => {
        acc[stock.id] = stock;
        return acc;
      }, {} as any);
      
      await set(stocksRef, stocksObject);
      console.log('✅ Firebase initialized with', initialStocks.length, 'stocks');
    } else {
      console.log('✅ Firebase stocks data already exists');
    }
  } catch (error) {
    console.error('❌ Firebase initialization error:', error);
    throw error;
  }
}

export function startPriceFluctuations() {
  setInterval(async () => {
    const stocksRef = ref(database, 'stocks');
    const snapshot = await get(stocksRef);
    
    if (snapshot.exists()) {
      const stocks = snapshot.val();
      const stockIds = Object.keys(stocks);
      
      const randomStockId = stockIds[Math.floor(Math.random() * stockIds.length)];
      const stock = stocks[randomStockId];
      
      const fluctuation = (Math.random() - 0.5) * 0.02;
      const newPrice = stock.price * (1 + fluctuation);
      const changePercent = ((newPrice - stock.previousPrice) / stock.previousPrice) * 100;
      const newHistory = [...stock.history.slice(-19), newPrice];
      
      const stockRef = ref(database, `stocks/${randomStockId}`);
      await set(stockRef, {
        ...stock,
        price: newPrice,
        changePercent,
        history: newHistory,
      });
    }
  }, 5000);
}
