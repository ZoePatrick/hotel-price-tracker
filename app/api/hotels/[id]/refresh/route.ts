import { kv } from '@vercel/kv';
import { NextRequest, NextResponse } from 'next/server';

async function scrapePrice(url: string): Promise<number | null> {
  // Mock scraping - in production would use Playwright
  const hash = url.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return 80 + (hash % 150);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const hotel = await kv.get(`hotel-tracker:hotel:${id}`) as any;
    if (!hotel) {
      return NextResponse.json({ error: 'Hotel not found' }, { status: 404 });
    }
    
    // Scrape new price
    const newPrice = await scrapePrice(hotel.url);
    
    if (newPrice) {
      hotel.currentPrice = newPrice;
      hotel.priceHistory.push({
        date: new Date().toISOString(),
        price: newPrice
      });
      hotel.lastChecked = new Date().toISOString();
      
      await kv.set(`hotel-tracker:hotel:${id}`, hotel);
    }
    
    return NextResponse.json(hotel);
  } catch (error) {
    console.error('Refresh error:', error);
    return NextResponse.json({ error: 'Failed to refresh' }, { status: 500 });
  }
}