import { kv } from '@vercel/kv';
import { NextRequest, NextResponse } from 'next/server';
import { chromium } from 'playwright';

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

function detectPlatform(url: string): 'google' | 'booking' | null {
  if (url.includes('google.com/travel/hotels')) return 'google';
  if (url.includes('booking.com/hotel')) return 'booking';
  return null;
}

async function scrapePrice(url: string, platform: 'google' | 'booking'): Promise<number | null> {
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    
    await page.goto(url, { waitUntil: 'networkidle', timeout: 15000 });
    
    let price: number | null = null;
    
    if (platform === 'google') {
      // Try to find price on Google Hotels
      const priceElement = await page.$('[data-test-id="price-label"], .price, [class*="price"]');
      if (priceElement) {
        const priceText = await priceElement.textContent();
        const match = priceText?.match(/(\d+[.,]?\d*)/);
        if (match) {
          price = parseFloat(match[1].replace(',', '.'));
        }
      }
    } else if (platform === 'booking') {
      // Try to find price on Booking.com
      const priceElement = await page.$('.prco-valign-middle-helper, .bui-price-display__value, [data-testid="price-and-discounted-price"]');
      if (priceElement) {
        const priceText = await priceElement.textContent();
        const match = priceText?.match(/(\d+[.,]?\d*)/);
        if (match) {
          price = parseFloat(match[1].replace(',', '.'));
        }
      }
    }
    
    await browser.close();
    return price;
  } catch (error) {
    console.error('Scraping error:', error);
    if (browser) await browser.close();
    return null;
  }
}

export async function GET() {
  try {
    const hotelIds = await kv.smembers('hotel-tracker:hotels');
    const hotels = [];
    
    for (const id of hotelIds) {
      const hotel = await kv.get(`hotel-tracker:hotel:${id}`);
      if (hotel) {
        hotels.push(hotel);
      }
    }
    
    return NextResponse.json(hotels);
  } catch (error) {
    console.error('Database error:', error);
    return NextResponse.json({ error: 'Failed to fetch hotels' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();
    
    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }
    
    const platform = detectPlatform(url);
    if (!platform) {
      return NextResponse.json({ error: 'Unsupported platform. Use Google Hotels or Booking.com' }, { status: 400 });
    }
    
    // Scrape price with Playwright
    const price = await scrapePrice(url, platform);
    
    const hotelId = generateId();
    const hotelName = platform === 'google' 
      ? 'Google Hotels Listing'
      : 'Booking.com Hotel';
    
    const hotel = {
      id: hotelId,
      name: hotelName,
      url,
      platform,
      currentPrice: price,
      priceHistory: price ? [{ date: new Date().toISOString(), price }] : [],
      lastChecked: new Date().toISOString()
    };
    
    // Store in KV
    await kv.set(`hotel-tracker:hotel:${hotelId}`, hotel);
    await kv.sadd('hotel-tracker:hotels', hotelId);
    
    return NextResponse.json(hotel, { status: 201 });
  } catch (error) {
    console.error('Create hotel error:', error);
    return NextResponse.json({ error: 'Failed to add hotel' }, { status: 500 });
  }
}