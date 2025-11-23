import { z } from "zod";

export interface Stock {
  id: string;
  name: string;
  code: string;
  price: number;
  previousPrice: number;
  changePercent: number;
  history: number[];
  description: string;
}

export interface Lot {
  quantity: number;
  purchasePrice: number;
  purchaseTime: number;
}

export interface UserAccount {
  code: string;
  balance: number;
  portfolio: {
    [stockId: string]: Lot[];
  };
}

export interface DepositRequest {
  id: string;
  userCode: string;
  amount: number;
  type: 'deposit' | 'withdrawal';
  status: 'pending' | 'approved' | 'rejected';
  timestamp: number;
}

export interface Transaction {
  id: string;
  userCode: string;
  type: 'buy' | 'sell';
  stockId: string;
  stockCode: string;
  quantity: number;
  pricePerUnit: number;
  totalAmount: number;
  timestamp: number;
  profitLoss?: number;
}

export interface AdminActivity {
  id: string;
  adminCode: string;
  adminType: 'admin1' | 'admin2';
  action: string;
  details: Record<string, any>;
  timestamp: number;
}

export const BANK_CODES = ['ZIB', 'RB', 'KB', 'DB'] as const;
export const TEST_CODE = 'TEST-1409';
export const ADMIN_CODES = {
  admin1: 'mbverun',
  admin2: 'ibozkan'
} as const;

export const STOCKS_DATA: Omit<Stock, 'price' | 'previousPrice' | 'changePercent' | 'history'>[] = [
  { id: 'ZEUSF', name: 'ZEUSFLY', code: 'ZEUSF', description: 'En zengin uçak üreticilerinden' },
  { id: 'ZEUSC', name: 'Zeus Company', code: 'ZEUSC', description: 'Tüm Zeus markalarının çatısı' },
  { id: 'OTOSS', name: 'OTOS Savunma Sanayi', code: 'OTOSS', description: 'Savunma sanayi lideri' },
  { id: 'LYNXM', name: 'LYNX MEDIA', code: 'LYNXM', description: 'Medya holding şirketi' },
  { id: 'MILMS', name: 'Milims A1 Team', code: 'MILMS', description: '1. Lig takımı' },
  { id: 'ZEA1T', name: 'Zeus A1 Team', code: 'ZEA1T', description: 'İlk ve 2 kere şampiyon, inanılmaz zengin bir yarış takımı, 1. Lig' },
  { id: 'KTSSK', name: 'Kutasi Spor Kulübü', code: 'KTSSK', description: 'İlk ve tek şampiyon' },
  { id: 'BGDTS', name: 'Bağdat Spor Kulübü', code: 'BGDTS', description: 'Spor kulübü' },
  { id: 'BAMPE', name: 'Birleşmiş Ambrolauri Perakande Marketleri', code: 'BAMPE', description: 'Perakende market zinciri' },
  { id: 'ZFRMK', name: 'Zafer Market', code: 'ZFRMK', description: 'Market zinciri' },
  { id: 'ZUMIB', name: 'Zümrütistan İş Bankası', code: 'ZUMIB', description: 'İş bankası' },
  { id: 'KFKSR', name: 'Kafkasray Ulaşım', code: 'KFKSR', description: '1 hat var, 2 yeni hat planı' },
  { id: 'YOINO', name: 'Yoin Otomobil', code: 'YOINO', description: 'Otomobil üreticisi' },
  { id: 'STEAK', name: 'Steak A2 Team', code: 'STEAK', description: '2. Lig takımı' },
  { id: 'RUXA1', name: 'Reux A1 Team', code: 'RUXA1', description: 'Kendini gösteremeyen 1. Lig takımı' },
  { id: 'KFKSL', name: 'Kafkaslar Saf Su', code: 'KFKSL', description: 'Su üretimi' },
  { id: 'BRKJT', name: 'BURAKJET', code: 'BRKJT', description: 'Havayolu şirketi' },
  { id: 'DRBNK', name: 'DernekBank', code: 'DRBNK', description: 'Banka' },
  { id: 'GLDNC', name: 'Golden Crescent Basketbol Kulübü', code: 'GLDNC', description: 'Ligin tarihinin tek şampiyonu, 3 kere üst üste şampiyon' },
  { id: 'KRMZB', name: 'KırmızıBank', code: 'KRMZB', description: 'Banka' },
  { id: 'RSTVI', name: 'RustaviBank', code: 'RSTVI', description: 'Banka' },
  { id: 'FEET2', name: 'Feet A2 Team', code: 'FEET2', description: 'İkinci lig takımı' },
  { id: 'ZUAIR', name: 'Zümrütistan Airways', code: 'ZUAIR', description: 'Ulusal havayolu' },
  { id: 'PYKBT', name: 'PYK Beyzbol Takımı', code: 'PYKBT', description: 'İlk maçlarını 117-98 yendiler' },
  { id: 'ZOUM', name: "Zümrütistan'ın Otomobil Üreten Markası", code: 'ZOUM', description: 'Yeni kurulan şirket, 3 prototipi var' },
];

// Fixed initial prices for all stocks
export const FIXED_STOCK_PRICES: { [key: string]: number } = {
  'ZEUSF': 156.50,
  'ZEUSC': 298.75,
  'OTOSS': 87.25,
  'LYNXM': 45.80,
  'MILMS': 123.40,
  'ZEA1T': 267.90,
  'KTSSK': 52.30,
  'BGDTS': 38.60,
  'BAMPE': 91.70,
  'ZFRMK': 104.20,
  'ZUMIB': 178.50,
  'KFKSR': 62.90,
  'YOINO': 134.10,
  'STEAK': 41.70,
  'RUXA1': 156.80,
  'KFKSL': 28.40,
  'BRKJT': 198.60,
  'DRBNK': 85.30,
  'GLDNC': 212.40,
  'KRMZB': 76.50,
  'RSTVI': 94.20,
  'FEET2': 39.10,
  'ZUAIR': 247.80,
  'PYKBT': 57.60,
  'ZOUM': 22.50,
};

export const ZEUS_COMPANY_AFFECTED_STOCKS = ['ZEUSF', 'ZEA1T', 'YOINO'];
export const ZEUS_COMPANY_PARTIAL_AFFECTED = {
  'RUXA1': 0.85,
  'FEET2': 0.25
};

export const KBSOM_UMBRELLA_STOCKS = [
  'ZEUSC', 'KTSSK', 'ZFRMK', 'ZUMIB', 'KFKSR', 
  'KFKSL', 'BRKJT', 'DRBNK', 'GLDNC', 'KRMZB', 
  'RSTVI', 'ZUAIR', 'PYKBT', 'ZOUM'
];

export function validateLoginCode(code: string): { valid: boolean; type: 'customer' | 'admin1' | 'admin2' | 'invalid'; userCode?: string } {
  const trimmedCode = code.trim();
  
  if (trimmedCode === ADMIN_CODES.admin1) {
    return { valid: true, type: 'admin1' };
  }
  
  if (trimmedCode === ADMIN_CODES.admin2) {
    return { valid: true, type: 'admin2' };
  }
  
  if (trimmedCode === TEST_CODE) {
    return { valid: true, type: 'customer', userCode: TEST_CODE };
  }
  
  const customerCodePattern = /^(ZIB|RB|KB|DB)-\d{4}-\d{4}$/;
  if (customerCodePattern.test(trimmedCode)) {
    return { valid: true, type: 'customer', userCode: trimmedCode };
  }
  
  return { valid: false, type: 'invalid' };
}

export type { Stock as StockType, UserAccount as UserAccountType, DepositRequest as DepositRequestType };
