import { kv } from '@vercel/kv';
import { NextRequest, NextResponse } from 'next/server';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    await kv.del(`hotel-tracker:hotel:${id}`);
    await kv.srem('hotel-tracker:hotels', id);
    
    return NextResponse.json({ message: 'Hotel deleted' });
  } catch (error) {
    console.error('Delete error:', error);
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 });
  }
}