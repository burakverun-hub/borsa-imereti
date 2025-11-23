import { STOCKS_DATA, FIXED_STOCK_PRICES } from '@shared/schema';
import type { Stock, UserAccount, Transaction, AdminActivity } from '@shared/schema';

const STORAGE_KEY_STOCKS = 'borsaimereti_stocks';
const STORAGE_KEY_USERS = 'borsaimereti_users';
const STORAGE_KEY_TRANSACTIONS = 'borsaimereti_transactions';

// In-memory mock database
export const mockStore = {
  stocks: new Map<string, Stock>(),
  users: new Map<string, UserAccount>(),
  transactions: new Map<string, Map<string, Transaction>>(),
  activities: new Map<string, AdminActivity>(),
  listeners: new Map<string, Set<() => void>>(),
  initialized: false,

  loadStocksFromStorage(): Map<string, Stock> | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_STOCKS);
      if (stored) {
        const data = JSON.parse(stored);
        const map = new Map<string, Stock>();
        Object.entries(data).forEach(([id, stock]: [string, any]) => {
          map.set(id, stock);
        });
        console.log('📦 Loaded', map.size, 'stocks from localStorage');
        return map;
      }
    } catch (e) {
      console.error('❌ Failed to load stocks from localStorage:', e);
    }
    return null;
  },

  saveStocksToStorage() {
    try {
      const data: { [key: string]: Stock } = {};
      this.stocks.forEach((stock, id) => {
        data[id] = stock;
      });
      localStorage.setItem(STORAGE_KEY_STOCKS, JSON.stringify(data));
      console.log('💾 Saved', this.stocks.size, 'stocks to localStorage');
    } catch (e) {
      console.error('❌ Failed to save stocks to localStorage:', e);
    }
  },

  loadUsersFromStorage(): Map<string, UserAccount> | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_USERS);
      if (stored) {
        const data = JSON.parse(stored);
        const map = new Map<string, UserAccount>();
        Object.entries(data).forEach(([code, user]: [string, any]) => {
          map.set(code, user);
        });
        console.log('📦 Loaded', map.size, 'users from localStorage');
        return map;
      }
    } catch (e) {
      console.error('❌ Failed to load users from localStorage:', e);
    }
    return null;
  },

  saveUsersToStorage() {
    try {
      const data: { [key: string]: UserAccount } = {};
      this.users.forEach((user, code) => {
        data[code] = user;
      });
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(data));
    } catch (e) {
      console.error('❌ Failed to save users to localStorage:', e);
    }
  },

  loadTransactionsFromStorage(): Map<string, Map<string, Transaction>> | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_TRANSACTIONS);
      if (stored) {
        const data = JSON.parse(stored);
        const map = new Map<string, Map<string, Transaction>>();
        Object.entries(data).forEach(([userCode, transactions]: [string, any]) => {
          const userMap = new Map<string, Transaction>();
          Object.entries(transactions).forEach(([id, transaction]: [string, any]) => {
            userMap.set(id, transaction);
          });
          map.set(userCode, userMap);
        });
        console.log('📦 Loaded transactions from localStorage');
        return map;
      }
    } catch (e) {
      console.error('❌ Failed to load transactions from localStorage:', e);
    }
    return null;
  },

  saveTransactionsToStorage() {
    try {
      const data: { [key: string]: { [key: string]: Transaction } } = {};
      this.transactions.forEach((transMap, userCode) => {
        data[userCode] = {};
        transMap.forEach((trans, id) => {
          data[userCode][id] = trans;
        });
      });
      localStorage.setItem(STORAGE_KEY_TRANSACTIONS, JSON.stringify(data));
    } catch (e) {
      console.error('❌ Failed to save transactions to localStorage:', e);
    }
  },

  initializeStocks() {
    if (this.initialized) return;
    this.initialized = true;

    // Try to load stocks from localStorage
    const savedStocks = this.loadStocksFromStorage();
    if (savedStocks && savedStocks.size === STOCKS_DATA.length) {
      this.stocks = savedStocks;
      console.log('✅ Restored stocks from localStorage');
    } else {
      // Initialize with fixed prices if no saved data
      STOCKS_DATA.forEach(stock => {
        const basePrice = FIXED_STOCK_PRICES[stock.id] || 50;
        // Generate consistent history based on fixed price
        const history = Array.from({ length: 20 }, (_, i) => {
          const variation = (i / 20) * 0.05;
          return basePrice * (1 - 0.02 + variation);
        });
        const price = basePrice;
        const previousPrice = history[history.length - 1];

        this.stocks.set(stock.id, {
          id: stock.id,
          name: stock.name,
          code: stock.code,
          description: stock.description,
          price,
          previousPrice,
          changePercent: ((price - previousPrice) / previousPrice) * 100,
          history,
        });
      });
      this.saveStocksToStorage();
      console.log('✅ Initialized', this.stocks.size, 'stocks with fixed prices');
    }

    // Load users from localStorage
    const savedUsers = this.loadUsersFromStorage();
    if (savedUsers && savedUsers.size > 0) {
      this.users = savedUsers;
      // Delete old test accounts
      const oldAccounts = ['ZIB-2210-1647', 'ZIB-2210-2319', 'ZIB-2210-2320'];
      let deletedCount = 0;
      oldAccounts.forEach(code => {
        if (this.users.has(code)) {
          this.users.delete(code);
          deletedCount++;
        }
      });
      if (deletedCount > 0) {
        this.saveUsersToStorage();
        console.log(`✅ Deleted ${deletedCount} old accounts`);
      }
      console.log('✅ Restored', this.users.size, 'users from localStorage');
    } else {
      // Create default test accounts
      this.users.set('TEST-1409', { code: 'TEST-1409', balance: 10000, portfolio: {} });
      this.users.set('ZIB-1409-1112', { code: 'ZIB-1409-1112', balance: 100000, portfolio: {} });
      this.users.set('ZIB-2211-1656', { code: 'ZIB-2211-1656', balance: 1050, portfolio: {} });
      this.users.set('ZIB-2211-1811', { code: 'ZIB-2211-1811', balance: 100000, portfolio: {} });
      this.users.set('ZIB-2211-2319', { code: 'ZIB-2211-2319', balance: 10000, portfolio: {} });
      this.users.set('ZIB-2211-2320', { code: 'ZIB-2211-2320', balance: 5000, portfolio: {} });
      this.saveUsersToStorage();
      console.log('✅ Created default test accounts');
    }
    
    // Ensure specific accounts have correct balances
    const expectedBalances: { [key: string]: number } = {
      'ZIB-1409-1112': 100000,
      'ZIB-2211-1656': 1050,
      'ZIB-2211-1811': 100000,
      'ZIB-2211-2319': 10000,
      'ZIB-2211-2320': 5000,
    };

    let balancesUpdated = false;
    Object.entries(expectedBalances).forEach(([code, expectedBalance]) => {
      const user = this.users.get(code);
      if (user && user.balance !== expectedBalance) {
        user.balance = expectedBalance;
        balancesUpdated = true;
        console.log(`✅ Updated ${code} balance to ${expectedBalance}`);
      }
    });

    if (balancesUpdated) {
      this.saveUsersToStorage();
    }

    // Load transactions from localStorage
    const savedTransactions = this.loadTransactionsFromStorage();
    if (savedTransactions && savedTransactions.size > 0) {
      this.transactions = savedTransactions;
      console.log('✅ Restored transactions from localStorage');
    }
  },

  getStock(id: string): Stock | undefined {
    return this.stocks.get(id);
  },

  getAllStocks(): Stock[] {
    return Array.from(this.stocks.values());
  },

  updateStock(id: string, updates: Partial<Stock>) {
    const stock = this.stocks.get(id);
    if (stock) {
      const updated = { ...stock, ...updates };
      this.stocks.set(id, updated);
      this.saveStocksToStorage();
      this.notifyListeners('stocks');
      // Also notify individual stock listeners for real-time updates
      this.notifyListeners(`stock:${id}`);
    }
  },

  getUser(code: string): UserAccount | undefined {
    return this.users.get(code);
  },

  getAllUsers(): UserAccount[] {
    return Array.from(this.users.values());
  },

  createOrUpdateUser(code: string, account: UserAccount) {
    this.users.set(code, account);
    this.saveUsersToStorage();
    this.notifyListeners(`user:${code}`);
    this.notifyListeners('users');
  },

  addTransaction(userCode: string, transaction: Transaction) {
    if (!this.transactions.has(userCode)) {
      this.transactions.set(userCode, new Map());
    }
    this.transactions.get(userCode)!.set(transaction.id, transaction);
    this.saveTransactionsToStorage();
    this.notifyListeners(`transactions:${userCode}`);
  },

  getTransactions(userCode: string): Transaction[] {
    const userTrans = this.transactions.get(userCode);
    return userTrans ? Array.from(userTrans.values()) : [];
  },

  addActivity(activity: AdminActivity) {
    this.activities.set(activity.id, activity);
    this.notifyListeners('activities');
  },

  getActivities(adminType?: 'admin1' | 'admin2'): AdminActivity[] {
    const acts = Array.from(this.activities.values());
    return adminType ? acts.filter(a => a.adminType === adminType) : acts;
  },

  subscribe(key: string, callback: () => void) {
    if (!this.listeners.has(key)) {
      this.listeners.set(key, new Set());
    }
    this.listeners.get(key)!.add(callback);
    console.log(`📡 Subscribed to '${key}', total listeners: ${this.listeners.get(key)!.size}`);
    return () => {
      this.listeners.get(key)!.delete(callback);
      console.log(`📡 Unsubscribed from '${key}'`);
    };
  },

  notifyListeners(key: string) {
    const listeners = this.listeners.get(key);
    if (listeners && listeners.size > 0) {
      console.log(`📢 Broadcasting to '${key}', ${listeners.size} listener(s)`);
      listeners.forEach(cb => {
        try {
          cb();
        } catch (e) {
          console.error(`Error in listener for '${key}':`, e);
        }
      });
    }
  },
};

// Initialize on load
mockStore.initializeStocks();
