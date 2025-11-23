# Borsa İmereti - Design Guidelines

## Design Approach
**System-Based with Custom Hacker Aesthetic** - This is a functional stock trading platform requiring clear data presentation and real-time updates. The design prioritizes utility while maintaining a distinctive cyberpunk/hacker visual identity.

---

## Color Palette (STRICTLY ENFORCED)
- **Background**: `#0a0a0a` (deep black)
- **Primary Accent**: `#00ff99` (neon green)
- **Text**: White (`#ffffff`)
- **Button Hover**: Neon green glow effect
- **Secondary Elements**: Dark gray (`#1a1a1a` to `#2a2a2a`)
- **Borders/Dividers**: Subtle green (`#00ff99` at 20% opacity)

**Currency Symbol**: Manat (₼)

---

## Typography
- **Primary Font**: Monospace font family (Courier New, Monaco, or Consolas) for hacker aesthetic
- **Headers**: Bold, uppercase, neon green (#00ff99)
- **Body Text**: White, medium weight
- **Data/Numbers**: Tabular numerals for alignment
- **Stock Codes**: Monospace, green accent

---

## Layout System
**Spacing Units**: Tailwind spacing - primarily use 2, 4, 6, 8, 12, 16, 20, 24 units

### Page Structures:

**index.html (Login Page)**
- Centered login box on full-screen dark background
- Minimal, focused design
- Single input field for code entry
- Large login button below
- Subtle grid or matrix rain background effect (optional)

**client.html (Trading Dashboard)**
- Top bar: User balance display (large, prominent, ₼ symbol)
- Main content: Full stock listing in table/grid format
- Each stock row contains:
  - Full company name
  - Stock code (short name)
  - Current price
  - Daily change percentage (colored: green for positive, red for negative)
  - Mini Chart.js sparkline graph
  - "Buy Lot" button (neon green accent)
- Responsive grid layout for stocks

**admin1.html (Price Control Panel)**
- List all 26 stocks vertically
- Each row: Stock name + current price + [-] button + [+] button
- Buttons trigger percentage input prompt (max ±10%)
- Real-time update indicators

**admin2.html (Balance Management)**
- User list with current balances
- Each user row: Username/Code + Balance + Textbox for amount + [Add] / [Subtract] buttons
- Pending requests section (if applicable) with [Approve] / [Reject] buttons

---

## Component Library

### Buttons
- **Primary**: Solid neon green background, black text, rounded corners
- **Secondary**: Transparent with green border, white text
- **Hover**: Glowing neon effect, slight scale transform
- **Active**: Pressed state with inner shadow

### Input Fields
- Dark background (#1a1a1a)
- Green border on focus
- White text
- Monospace font

### Tables/Lists
- Alternating row background (subtle #0f0f0f and #1a1a1a)
- Green accent headers
- Hover row highlight with green tint

### Cards (for stock items)
- Dark background with subtle border
- Green accent line on left edge
- Padding: 4-6 units
- Hover: Slight green glow

### Charts
- Chart.js sparkline graphs
- Green line color (#00ff99)
- Transparent background
- Small height (40-60px)

---

## Stock Listings (26 Companies)
Display all stocks with:
1. ZEUSFLY (ZEUSF)
2. Zeus Company (ZEUSC)
3. OTOS Savunma Sanayi (OTOSS)
4. LYNX MEDIA (LYNXM)
5. Milims A1 Team (MILMS)
6. Zeus A1 Team (ZEA1T)
7. Kutasi Spor Kulübü (KTSSK)
8. Bağdat Spor Kulübü (BGDTS)
9. Birleşmiş Ambrolauri Perakande Marketleri (BAMPE)
10. Zafer Market (ZFRMK)
11. Zümrütistan İş Bankası (ZUMIB)
12. Kafkasray Ulaşım (KFKSR)
13. Yoin Otomobil (YOINO)
14. Steak A2 Team (STEAK)
15. Reux A1 Team (RUXA1)
16. Kafkaslar Saf Su (KFKSL)
17. BURAKJET (BRKJET)
18. DernekBank (DRBNK)
19. Golden Crescent Basketbol Kulübü (GLDNC)
20. KırmızıBank (KRMZB)
21. RustaviBank (RSTVI)
22. Feet A2 Team (FEET2)
23. Zümrütistan Airways (ZUAIR)
24. PYK Beyzbol Takımı (PYKBT)
25. Zümrütistan'ın Otomobil Üreten Markası (ZOUM)

---

## Interactions
- **Minimal animations**: Subtle hover effects only
- **Real-time updates**: Data refreshes automatically from Firebase
- **Smooth transitions**: 200-300ms for state changes
- **Loading states**: Green pulsing indicator

---

## Accessibility
- High contrast (white on black with green accents)
- Clear focus states with green outline
- Monospace fonts for readability of codes/numbers
- Consistent button sizing

---

## Images
**No hero images** - This is a functional trading platform. Background may include subtle matrix-style digital rain or grid pattern for atmosphere, but focus remains on data and functionality.