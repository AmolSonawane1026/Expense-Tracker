import mongoose from 'mongoose';
import dns from 'dns';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/expense_tracker';

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongooseCache || { conn: null, promise: null };

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

async function connectWithSrvFallback(opts: mongoose.ConnectOptions): Promise<typeof mongoose> {
  try {
    return await mongoose.connect(MONGODB_URI, opts);
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    const isSrvDnsError =
      MONGODB_URI.startsWith('mongodb+srv://') &&
      (message.includes('querySrv') ||
        message.includes('ECONNREFUSED') ||
        message.includes('ENOTFOUND') ||
        message.includes('ETIMEOUT'));

    if (!isSrvDnsError) {
      throw err;
    }

    // Fallback to public DNS resolvers when system DNS refuses SRV lookups on Windows
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    return await mongoose.connect(MONGODB_URI, opts);
  }
}

export async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts: mongoose.ConnectOptions = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5000,
    };

    cached.promise = connectWithSrvFallback(opts);
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}
