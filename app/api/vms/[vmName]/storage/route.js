import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const QUOTA_LIMIT = 10 * 1024 * 1024; // 10MB

const BASE_DIR = path.join(process.cwd(), '..');

function calculateVMUsage(vmName) {
  const vmPath = path.join(BASE_DIR, vmName);
  if (!fs.existsSync(vmPath)) return 0;
  
  let totalSize = 0;
  try {
    const files = fs.readdirSync(vmPath);
    for (const file of files) {
      const filePath = path.join(vmPath, file);
      const stats = fs.statSync(filePath);
      if (stats.isFile()) {
        totalSize += stats.size;
      }
    }
  } catch (error) {
    console.error('Error calculating VM usage:', error);
  }
  return totalSize;
}

// GET - Get storage usage
export async function GET(request, { params }) {
  try {
    
    const resolvedParams = params instanceof Promise ? await params : params;
    const { vmName } = resolvedParams;
    
    console.log('Storage GET - params:', resolvedParams, 'vmName:', vmName);
    
    if (!vmName || vmName.trim() === '') {
      console.error('Storage GET - VM name is missing or empty');
      return NextResponse.json({ error: 'VM name is required' }, { status: 400 });
    }
    
    const vmPath = path.join(BASE_DIR, vmName);
    if (!fs.existsSync(vmPath)) {
      return NextResponse.json({ error: 'VM not found' }, { status: 404 });
    }
    
    const usage = calculateVMUsage(vmName);
    
    return NextResponse.json({
      usage,
      quota_limit: QUOTA_LIMIT,
      percentage: (usage / QUOTA_LIMIT) * 100,
    });
  } catch (error) {
    console.error('Error getting storage:', error);
    return NextResponse.json({ error: 'Failed to get storage usage: ' + error.message }, { status: 500 });
  }
}

