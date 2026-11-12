import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import mongoose from 'mongoose';

export async function GET() {
  try {
    await connectDB();
    const isConnected = mongoose.connection.readyState === 1;

    return NextResponse.json({
      success: true,
      status: isConnected ? 'connected' : 'connecting',
      database: mongoose.connection.name || 'expense_tracker',
      host: mongoose.connection.host || 'localhost',
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        status: 'disconnected',
        error: error instanceof Error ? error.message : 'Database connection error',
        hint: 'Make sure your MongoDB server is running (e.g. mongod) or verify MONGODB_URI in .env.local',
      },
      { status: 503 }
    );
  }
}

